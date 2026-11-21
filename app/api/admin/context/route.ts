import { eq, ne } from "drizzle-orm";
import { getDb } from "../../../../db";
import { siteContexts, sites } from "../../../../db/schema";
import { presentSite } from "../../../lib/catalogue";
import { authenticated, body, HttpError, json, route, sameOrigin } from "../../../lib/http";
import { CONTEXT_MAX_BYTES, contextKey, contextSaveInput } from "../../../lib/site-context";
export const dynamic = "force-dynamic";

// The administrator prepares 3D context once per map pin. Visitors then load it from
// here instead of each browser querying OpenStreetMap's public servers.
async function pins() {
  const rows = await getDb().select().from(sites).where(ne(sites.status, "inactive")).all();
  const groups = new Map<string, { key: string; lat: number; lng: number; codes: string[] }>();
  for (const row of rows) {
    const site = presentSite(row);
    if (site.lat === null || site.lng === null) continue;
    const key = contextKey(site.lat, site.lng);
    const group = groups.get(key) ?? { key, lat: site.lat, lng: site.lng, codes: [] };
    group.codes.push(site.mediaCode ?? site.name);
    groups.set(key, group);
  }
  return groups;
}

export async function GET() { return route(async () => {
  await authenticated(true);
  const [groups, saved] = await Promise.all([
    pins(),
    getDb().select({ key: siteContexts.key, fetchedAt: siteContexts.fetchedAt, savedAt: siteContexts.savedAt, bytes: siteContexts.bytes }).from(siteContexts).all(),
  ]);
  const byKey = new Map(saved.map(row => [row.key, row]));
  return json({
    pins: [...groups.values()].map(group => ({ ...group, saved: byKey.get(group.key) ?? null })).sort((a, b) => a.codes[0].localeCompare(b.codes[0])),
    orphaned: saved.filter(row => !groups.has(row.key)).map(row => row.key),
  });
}); }

export async function PUT(request: Request) { return route(async () => {
  sameOrigin(request);
  const { user } = await authenticated(true);
  const input = await body(request, contextSaveInput, CONTEXT_MAX_BYTES + 4096);
  const key = contextKey(input.lat, input.lng);
  // Only a listed site's pin may be cached, which bounds the table to the size of the inventory.
  if (!(await pins()).has(key)) throw new HttpError(400, "These coordinates do not match a listed site");
  if (Math.abs(input.payload.origin.lat - input.lat) > 1e-4 || Math.abs(input.payload.origin.lng - input.lng) > 1e-4) throw new HttpError(400, "Context origin does not match the site pin");
  const payload = JSON.stringify(input.payload), bytes = new TextEncoder().encode(payload).byteLength;
  if (bytes > CONTEXT_MAX_BYTES) throw new HttpError(413, "Context is too large. Reduce the radius and try again.");
  const now = new Date().toISOString();
  const values = { key, lat: input.lat, lng: input.lng, radius: input.payload.radius, payload, bytes, source: input.payload.source, fetchedAt: input.payload.fetchedAt, savedBy: user.userId, savedAt: now };
  await getDb().insert(siteContexts).values(values).onConflictDoUpdate({ target: siteContexts.key, set: values }).run();
  return json({ saved: { key, bytes, fetchedAt: values.fetchedAt, savedAt: now, roads: input.payload.roads.length, buildings: input.payload.buildings.length } });
}); }

export async function DELETE(request: Request) { return route(async () => {
  sameOrigin(request); await authenticated(true);
  const key = new URL(request.url).searchParams.get("key") ?? "";
  if (!/^-?\d{1,2}\.\d{5},-?\d{1,3}\.\d{5}$/.test(key)) throw new HttpError(400, "Invalid context key");
  await getDb().delete(siteContexts).where(eq(siteContexts.key, key)).run();
  return json({ removed: key });
}); }
