import { eq } from "drizzle-orm";
import { first, getDb } from "../../../../../db";
import { files } from "../../../../../db/schema";
import { getHeroSettings } from "../../../../lib/hero";
import { HttpError, route } from "../../../../lib/http";
import { runtime } from "../../../../lib/runtime";
export const dynamic = "force-dynamic";

// v39: public delivery of the home page's opening videos. Only videos in the library are served (a removed one is
// not; the admin panel previews the others here before one is chosen), with byte ranges so browsers can stream and seek it (Safari asks for ranges).
export async function GET(request: Request, context: { params: Promise<{ id: string }> }) { return route(async () => {
  const { id } = await context.params;
  if (!/^[a-zA-Z0-9-]{1,100}$/.test(id)) throw new HttpError(404, "Video not found");
  const settings = await getHeroSettings();
  if (!settings.videos.some(item => item.id === id)) throw new HttpError(404, "Video not found");
  const metadata = await getDb().select().from(files).where(eq(files.id, id)).then(first);
  if (!metadata || !metadata.mimeType.startsWith("video/")) throw new HttpError(404, "Video not found");
  if (!runtime.BUCKET) throw new HttpError(503, "File storage is not available");
  // v40: with Blob, send the browser to Blob's CDN (a signed address for a private store); it streams and seeks there.
  // The redirect is cached for an hour, well inside the address's six hours. Without one, the bytes are relayed below.
  const direct = await runtime.BUCKET.signedUrl?.(metadata.objectKey);
  if (direct) return new Response(null, { status: 307, headers: { Location: direct, "Cache-Control": "private, max-age=3600" } });

  const size = metadata.size, headers: Record<string, string> = {
    "Content-Type": metadata.mimeType, "Accept-Ranges": "bytes", "X-Content-Type-Options": "nosniff",
    // The address changes with every upload, so a long cache is safe.
    "Cache-Control": "public, max-age=86400", "Content-Security-Policy": "default-src 'none'; sandbox",
  };
  const asked = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range")?.trim() ?? "");
  if (asked && (asked[1] || asked[2])) {
    let start: number, end: number;
    if (asked[1]) { start = Number(asked[1]); end = asked[2] ? Math.min(Number(asked[2]), size - 1) : size - 1; }
    else { const suffix = Number(asked[2]); start = Math.max(0, size - suffix); end = size - 1; }
    if (!(start <= end) || start >= size) return new Response(null, { status: 416, headers: { ...headers, "Content-Range": `bytes */${size}` } });
    const object = await runtime.BUCKET.get(metadata.objectKey, { range: { offset: start, length: end - start + 1 } });
    if (!object) throw new HttpError(404, "Video not found");
    return new Response(object.body, { status: 206, headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${size}`, "Content-Length": String(end - start + 1) } });
  }
  const object = await runtime.BUCKET.get(metadata.objectKey);
  if (!object) throw new HttpError(404, "Video not found");
  return new Response(object.body, { headers: { ...headers, "Content-Length": String(size) } });
}); }
