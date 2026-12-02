import { getDb } from "../../../../../db";
import { files } from "../../../../../db/schema";
import { deleteHeroVideo, getHeroSettings, heroAdminState, MAX_HERO_VIDEOS, saveHeroSettings } from "../../../../lib/hero";
import { registerDirectUpload, stagedInput } from "../../../../lib/direct-upload";
import { authenticated, body, HttpError, json, route, sameOrigin } from "../../../../lib/http";
import { runtime } from "../../../../lib/runtime";
import { storageUnavailable } from "../../../../lib/storage";
import { MAX_VIDEO_BYTES, validateVideo } from "../../../../lib/uploads";
export const dynamic = "force-dynamic";

// v39: uploads a video for the home page's opening (one MP4 or WebM, 40 MB at most) into the library. The opening does
// not change: the administrator previews it and saves the choice (PUT ../). Earlier videos are kept, up to
// MAX_HERO_VIDEOS; past that the oldest one that is not the opening is removed.
export async function POST(request: Request) { return route(async () => {
  sameOrigin(request);
  const { user } = await authenticated(true);
  if (!runtime.BUCKET) throw new HttpError(503, storageUnavailable());
  const contentType = request.headers.get("content-type") ?? "", bucket = runtime.BUCKET;
  let upload: { id: string; objectKey: string; name: string; size: number; mimeType: string };
  if (contentType.toLowerCase().startsWith("application/json")) {
    // v40: a video the browser stored directly in Vercel Blob (lib/direct-upload.ts).
    const direct = await registerDirectUpload(bucket, "hero", await body(request, stagedInput, 2048), validateVideo);
    upload = { id: direct.id, objectKey: direct.objectKey, name: direct.name, size: direct.size, mimeType: direct.validated.mimeType };
  } else {
  if (!contentType.toLowerCase().startsWith("multipart/form-data;")) throw new HttpError(415, "Upload multipart form data with a file field");
  const maxRequest = MAX_VIDEO_BYTES + 65536, tooLarge = "The video is larger than 40 MB";
  if (Number(request.headers.get("content-length")) > maxRequest) throw new HttpError(413, tooLarge);
  if (!request.body) throw new HttpError(400, "Video required");
  let received = 0;
  const bounded = request.body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      received += chunk.byteLength;
      if (received > maxRequest) throw new HttpError(413, tooLarge);
      controller.enqueue(chunk);
    },
  }));
  let form: FormData;
  try { form = await new Response(bounded, { headers: { "content-type": contentType } }).formData(); }
  catch (error) { if (received > maxRequest || error instanceof HttpError) throw new HttpError(413, tooLarge); throw new HttpError(400, "Invalid multipart upload"); }
  const file = form.get("file");
  if (!file || typeof file === "string" || form.getAll("file").length !== 1) throw new HttpError(400, "Upload exactly one video");
  let validated;
  try { validated = validateVideo(file.name, file.type, new Uint8Array(await file.slice(0, 16).arrayBuffer()), file.size); }
  catch (error) { throw new HttpError(file.size > MAX_VIDEO_BYTES ? 413 : 400, error instanceof Error ? error.message : "Unsupported video"); }

  const id = crypto.randomUUID(), objectKey = `hero/${id}.${validated.extension}`;
  const name = file.name.replace(/[^a-zA-Z0-9._ -]/g, "_").slice(0, 160);
  await bucket.put(objectKey, file, { httpMetadata: { contentType: validated.mimeType } });
  upload = { id, objectKey, name, size: file.size, mimeType: validated.mimeType };
  }
  const { id, objectKey, name, size, mimeType } = upload, now = new Date().toISOString();
  const previous = await getHeroSettings(), added = { id, name, size, mimeType, uploadedAt: now };
  let videos = [added, ...previous.videos];
  const dropped = videos.length > MAX_HERO_VIDEOS ? [...videos].reverse().find(item => item.id !== previous.current) ?? null : null;
  if (dropped) videos = videos.filter(item => item !== dropped);
  let saved;
  try {
    await getDb().insert(files).values({ id, objectKey, name, mimeType, size, uploadedBy: user.userId, createdAt: now });
    saved = await saveHeroSettings({ ...previous, videos }, user.userId);
  } catch (error) { await bucket.delete(objectKey); throw error; }
  await deleteHeroVideo(dropped);
  return json({ ...heroAdminState(saved), uploaded: id }, 201);
}); }
