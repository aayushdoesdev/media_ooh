import { getDb } from "../../../db";
import { files } from "../../../db/schema";
import { registerDirectUpload, stagedInput } from "../../lib/direct-upload";
import { authenticated, body, HttpError, json, route, sameOrigin } from "../../lib/http";
import { runtime } from "../../lib/runtime";
import { storageUnavailable } from "../../lib/storage";
import { MAX_FILE_BYTES, validateUpload } from "../../lib/uploads";
export const dynamic = "force-dynamic";
export async function POST(request: Request) { return route(async () => {
  sameOrigin(request); const { user } = await authenticated(true);
  if (!runtime.BUCKET) throw new HttpError(503, storageUnavailable());
  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.toLowerCase().startsWith("application/json")) {
    // v40: a file the browser stored directly in Vercel Blob (lib/direct-upload.ts); a workbook is checked whole.
    const input = await body(request, stagedInput, 2048);
    const direct = await registerDirectUpload(runtime.BUCKET, "file", input, validateUpload, input.name.toLowerCase().endsWith(".xlsx"));
    try {
      await getDb().insert(files).values({ id: direct.id, objectKey: direct.objectKey, name: direct.name, mimeType: direct.validated.mimeType, size: direct.size, uploadedBy: user.userId, createdAt: new Date().toISOString() });
    } catch (error) { await runtime.BUCKET.delete(direct.objectKey); throw error; }
    return json({ id: direct.id, url: `/api/files/${direct.id}`, mimeType: direct.validated.mimeType, size: direct.size, name: direct.name }, 201);
  }
  if (!contentType.toLowerCase().startsWith("multipart/form-data;")) throw new HttpError(415, "Upload multipart form data with a file field");
  const maxRequest = MAX_FILE_BYTES + 65536;
  if (Number(request.headers.get("content-length")) > maxRequest) throw new HttpError(413, "File exceeds the 25 MB limit");
  if (!request.body) throw new HttpError(400, "File required");
  let received = 0;
  const bounded = request.body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      received += chunk.byteLength;
      if (received > maxRequest) throw new HttpError(413, "File exceeds the 25 MB limit");
      controller.enqueue(chunk);
    },
  }));
  let form: FormData;
  try { form = await new Response(bounded, { headers: { "content-type": contentType } }).formData(); }
  catch (error) { if (received > maxRequest || error instanceof HttpError) throw new HttpError(413, "File exceeds the 25 MB limit"); throw new HttpError(400, "Invalid multipart upload"); }
  const file = form.get("file");
  if (!file || typeof file === "string" || form.getAll("file").length !== 1) throw new HttpError(400, "Upload exactly one file");
  let validated;
  try { validated = validateUpload(file.name, file.type, new Uint8Array(await (file.name.toLowerCase().endsWith('.xlsx') ? file : file.slice(0, 32)).arrayBuffer()), file.size); }
  catch (error) { throw new HttpError(file.size > MAX_FILE_BYTES ? 413 : 400, error instanceof Error ? error.message : "Unsupported file"); }
  const id = crypto.randomUUID(), objectKey = `inventory/${id}.${validated.extension}`;
  const name = file.name.replace(/[^a-zA-Z0-9._ -]/g, "_").slice(0, 160);
  await runtime.BUCKET.put(objectKey, file, { httpMetadata: { contentType: validated.mimeType } });
  try {
    await getDb().insert(files).values({ id, objectKey, name, mimeType: validated.mimeType, size: file.size, uploadedBy: user.userId, createdAt: new Date().toISOString() });
  } catch (error) { await runtime.BUCKET.delete(objectKey); throw error; }
  return json({ id, url: `/api/files/${id}`, mimeType: validated.mimeType, size: file.size, name }, 201);
}); }
