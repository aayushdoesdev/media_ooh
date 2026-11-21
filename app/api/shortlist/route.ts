import { and, eq } from "drizzle-orm";
import { getDb } from "../../../db";
import { shortlist } from "../../../db/schema";
import { assertSelectable } from "../../lib/catalogue";
import { shortlistInput } from "../../lib/domain";
import { authenticated, body, json, route, sameOrigin } from "../../lib/http";
export const dynamic = "force-dynamic";
export async function GET() { return route(async () => {
  const { user } = await authenticated();
  const selected = await getDb().select({ siteId: shortlist.siteId }).from(shortlist).where(eq(shortlist.userId, user.userId)).all();
  return json({ siteIds: selected.map(site => site.siteId) });
}); }
export async function POST(request: Request) { return route(async () => {
  sameOrigin(request); const { user } = await authenticated();
  const { siteId, selected } = await body(request, shortlistInput);
  const db = getDb();
  if (selected) {
    await assertSelectable([siteId]);
    await db.insert(shortlist).values({ userId: user.userId, siteId, createdAt: new Date().toISOString() }).onConflictDoNothing().run();
  } else await db.delete(shortlist).where(and(eq(shortlist.userId, user.userId), eq(shortlist.siteId, siteId))).run();
  const rows = await db.select({ siteId: shortlist.siteId }).from(shortlist).where(eq(shortlist.userId, user.userId)).all();
  return json({ siteIds: rows.map(site => site.siteId) });
}); }
