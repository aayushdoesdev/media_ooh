import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { first, getDb } from "../../../../db";
import { availabilityBlocks, sites } from "../../../../db/schema";
import { dateOnly } from "../../../lib/domain";
import { authenticated, body, HttpError, json, route, sameOrigin } from "../../../lib/http";
export const dynamic = "force-dynamic";

const identifier = z.string().trim().min(1).max(100).regex(/^[a-zA-Z0-9._:-]+$/);
const blockInput = z.object({
  siteId: identifier, startDate: dateOnly, endDate: dateOnly,
  kind: z.enum(["booked", "hold", "maintenance"]),
  note: z.string().trim().max(300).nullable().optional().transform(value => value || null),
}).strict().refine(value => value.endDate >= value.startDate, { message: "End date must be on or after the start date", path: ["endDate"] });

// Administrator calendar of dates on which a site cannot be offered.
export async function GET(request: Request) { return route(async () => {
  await authenticated(true);
  const siteId = new URL(request.url).searchParams.get("siteId");
  if (siteId && !identifier.safeParse(siteId).success) throw new HttpError(400, "Invalid site");
  const blocks = await getDb().select().from(availabilityBlocks).where(siteId ? eq(availabilityBlocks.siteId, siteId) : undefined)
    .orderBy(asc(availabilityBlocks.startDate));
  return json({ blocks });
}); }

export async function POST(request: Request) { return route(async () => {
  sameOrigin(request);
  const { user } = await authenticated(true);
  const input = await body(request, blockInput);
  const db = getDb();
  const site = await db.select({ id: sites.id }).from(sites).where(eq(sites.id, input.siteId)).then(first);
  if (!site) throw new HttpError(404, "Location not found");
  const block = { ...input, id: crypto.randomUUID(), createdBy: user.userId, createdAt: new Date().toISOString() };
  await db.insert(availabilityBlocks).values(block);
  return json({ block }, 201);
}); }

export async function DELETE(request: Request) { return route(async () => {
  sameOrigin(request); await authenticated(true);
  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!/^[a-f0-9-]{36}$/.test(id)) throw new HttpError(400, "Invalid availability entry");
  const removed = await getDb().delete(availabilityBlocks).where(eq(availabilityBlocks.id, id)).returning({ id: availabilityBlocks.id }).then(first);
  if (!removed) throw new HttpError(404, "Availability entry not found");
  return json({ removed: removed.id });
}); }
