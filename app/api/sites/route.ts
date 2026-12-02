import { eq } from "drizzle-orm";
import { first, getDb } from "../../../db";
import { sites } from "../../../db/schema";
import { listSites, presentSite } from "../../lib/catalogue";
import { siteInput, siteUpdateInput } from "../../lib/domain";
import { authenticated, body, HttpError, json, route, sameOrigin } from "../../lib/http";
export const dynamic = "force-dynamic";
export async function GET(request: Request) { return route(async () => {
  const { role } = await authenticated();
  return json({ sites: await listSites(role === "admin", new URL(request.url).searchParams.get("examples") === "1") });
}); }
export async function POST(request: Request) { return route(async () => {
  sameOrigin(request); await authenticated(true);
  const input = await body(request, siteInput), now = new Date().toISOString();
  const site = { ...input, imageUrl: input.imageUrl ?? null, modelUrl: input.modelUrl ?? null, rate: input.rate ?? null, id: crypto.randomUUID(), createdAt: now, updatedAt: now };
  const created = await getDb().insert(sites).values(site).returning().then(first);
  if (!created) throw new HttpError(500, "Location could not be saved");
  return json({ site: presentSite(created) }, 201);
}); }
export async function PUT(request: Request) { return route(async () => {
  sameOrigin(request); await authenticated(true);
  const { id, ...input } = await body(request, siteUpdateInput);
  if (!Object.keys(input).length) throw new HttpError(400, "Supply at least one updated field");
  const db = getDb();
  const current = await db.select().from(sites).where(eq(sites.id, id)).then(first);
  if (!current) throw new HttpError(404, "Location not found");
  // A "confirmed on" date vouches for one value. When that value changes and the request does not
  // confirm the new one, the old date must not keep vouching for it.
  const changes: typeof input = { ...input };
  if (input.rate !== undefined && (input.rate ?? null) !== current.rate && input.rateVerifiedAt === undefined) changes.rateVerifiedAt = null;
  if (input.status !== undefined && input.status !== current.status && input.availabilityVerifiedAt === undefined) changes.availabilityVerifiedAt = null;
  const moved = (input.lat !== undefined && (input.lat ?? null) !== current.lat) || (input.lng !== undefined && (input.lng ?? null) !== current.lng);
  if (moved && input.coordinatesVerifiedAt === undefined) changes.coordinatesVerifiedAt = null;
  const updated = await db.update(sites).set({ ...changes, updatedAt: new Date().toISOString() }).where(eq(sites.id, id)).returning().then(first);
  if (!updated) throw new HttpError(404, "Location not found");
  return json({ site: presentSite(updated) });
}); }
