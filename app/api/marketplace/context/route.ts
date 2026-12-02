import { and, eq, ne, or } from "drizzle-orm";
import { first, getDb } from "../../../../db";
import { siteContexts, sites } from "../../../../db/schema";
import { presentSite } from "../../../lib/catalogue";
import { HttpError, route } from "../../../lib/http";
import { contextKey } from "../../../lib/site-context";
export const dynamic = "force-dynamic";

// Saved OpenStreetMap context for one listed site's map pin. 404 means none has been saved yet.
export async function GET(request: Request) { return route(async () => {
  const code = new URL(request.url).searchParams.get("code") ?? "";
  if (!/^[a-zA-Z0-9._:-]{1,100}$/.test(code)) throw new HttpError(400, "Supply a site code");
  const row = await getDb().select().from(sites).where(and(or(eq(sites.mediaCode, code), eq(sites.id, code)), ne(sites.status, "inactive"))).then(first);
  if (!row) throw new HttpError(404, "Site not found");
  const site = presentSite(row);
  if (site.lat === null || site.lng === null) throw new HttpError(404, "This site has no confirmed map pin");
  const saved = await getDb().select({ payload: siteContexts.payload }).from(siteContexts).where(eq(siteContexts.key, contextKey(site.lat, site.lng))).then(first);
  if (!saved) throw new HttpError(404, "No saved context for this site");
  return new Response(saved.payload, { headers: {
    "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=3600", "X-Content-Type-Options": "nosniff",
  } });
}); }
