import { ne } from "drizzle-orm";
import { getDb } from "../../../../db";
import { sites } from "../../../../db/schema";
import { featuredMediaCodes } from "../../../lib/inventory-import";
import { route } from "../../../lib/http";
export const dynamic = "force-dynamic";

export async function GET() { return route(async () => {
  const records = await getDb().select().from(sites).where(ne(sites.status, "inactive")).all();
  const real = records.filter(row => row.mediaCode && row.sourceImportedAt);
  const ranked = [...real].sort((a, b) => {
    const rank = (code: string | null) => { const index = featuredMediaCodes.indexOf(code ?? ""); return index < 0 ? 999 : index; };
    return rank(a.mediaCode) - rank(b.mediaCode) || (a.mediaCode ?? "").localeCompare(b.mediaCode ?? "");
  });
  const preview = ranked.slice(0, 6).map(row => ({
    mediaCode: row.mediaCode, name: row.name, city: row.city, area: row.sourceMetadata?.area ?? null, format: row.format,
    photos: (row.sourceMetadata?.photos ?? []).map(photo => ({ url: photo.url, ...(photo.thumb ? { thumb: photo.thumb } : {}), caption: row.name })),
    imageUrl: row.imageUrl,
  }));
  return Response.json({ sites: preview, total: real.length }, { headers: { "Cache-Control": "public, max-age=60", "X-Content-Type-Options": "nosniff" } });
}); }
