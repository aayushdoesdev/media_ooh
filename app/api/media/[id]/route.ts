import { eq, sql } from "drizzle-orm";
import { getDb } from "../../../../db";
import { files } from "../../../../db/schema";
import { HttpError, route } from "../../../lib/http";
import { runtime } from "../../../lib/runtime";
export const dynamic = "force-dynamic";

const PUBLIC_IMAGES = new Set(["image/jpeg", "image/png", "image/webp"]);

// Public delivery of uploaded site photographs. A file is public only while it is an
// image attached to a listed (non-inactive) site; everything else stays behind sign-in.
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) { return route(async () => {
  const { id } = await context.params;
  if (!/^[a-zA-Z0-9-]{1,100}$/.test(id)) throw new HttpError(404, "File not found");
  const db = getDb();
  const metadata = await db.select().from(files).where(eq(files.id, id)).get();
  if (!metadata || !PUBLIC_IMAGES.has(metadata.mimeType)) throw new HttpError(404, "File not found");
  const url = `/api/files/${id}`;
  const attached = await db.get<{ ok: number } | undefined>(sql`
    SELECT 1 AS ok FROM sites
    WHERE status <> 'inactive' AND (image_url = ${url} OR instr(coalesce(source_metadata, ''), ${`"${url}"`}) > 0)
    LIMIT 1
  `);
  if (!attached) throw new HttpError(404, "File not found");
  if (!runtime.BUCKET) throw new HttpError(503, "File storage is not available");
  const object = await runtime.BUCKET.get(metadata.objectKey);
  if (!object) throw new HttpError(404, "File not found");
  return new Response(object.body, { headers: {
    "Content-Type": metadata.mimeType, "Content-Length": String(metadata.size), "X-Content-Type-Options": "nosniff",
    "Cache-Control": "public, max-age=3600", "Content-Security-Policy": "default-src 'none'; sandbox",
  } });
}); }
