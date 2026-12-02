import { eq } from "drizzle-orm";
import { first, getDb } from "../../../../db";
import { files } from "../../../../db/schema";
import { authenticated, HttpError, route } from "../../../lib/http";
import { runtime } from "../../../lib/runtime";
import { DOCUMENT_MIMES } from "../../../lib/uploads";
export const dynamic = "force-dynamic";
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) { return route(async () => {
  await authenticated();
  const { id } = await context.params;
  if (!/^[a-zA-Z0-9-]{1,100}$/.test(id)) throw new HttpError(404, "File not found");
  const metadata = await getDb().select().from(files).where(eq(files.id, id)).then(first);
  if (!metadata) throw new HttpError(404, "File not found");
  if (!runtime.BUCKET) throw new HttpError(503, "File storage is not available");
  const object = await runtime.BUCKET.get(metadata.objectKey);
  if (!object) throw new HttpError(404, "File not found");
  return new Response(object.body, { headers: {
    "Content-Type": metadata.mimeType, "Content-Length": String(metadata.size), "X-Content-Type-Options": "nosniff",
    "Content-Disposition": `${DOCUMENT_MIMES.includes(metadata.mimeType) ? 'attachment' : 'inline'}; filename="${metadata.name.replace(/["\\]/g, "_")}"`,
    "Cache-Control": "private, max-age=300", "Content-Security-Policy": "default-src 'none'; sandbox", "Vary": "Cookie",
  } });
}); }
