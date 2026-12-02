import { and, desc, eq, inArray, lt, or, sql } from "drizzle-orm";
import { getChatGPTUser } from "../../chatgpt-auth";
import { first, getDb, queryOne } from "../../../db";
import { availabilityBlocks, bookingRequests, sites } from "../../../db/schema";
import { bookingInput, bookingReference, bookingUpdateInput } from "../../lib/bookings";
import { decodeEnquiryCursor, encodeEnquiryCursor, PRIVACY_VERSION } from "../../lib/enquiries";
import { authenticated, body, HttpError, json, route, sameOrigin } from "../../lib/http";
import { overlaps, todayInIndia } from "../../lib/marketplace";
export const dynamic = "force-dynamic";

// POST is public: a visitor asks for a quote for chosen sites and dates.
// It saves an enquiry only. Nothing is reserved and no message is sent.
export async function POST(request: Request) { return route(async () => {
  sameOrigin(request);
  const input = await body(request, bookingInput, 16384);
  const now = new Date(), createdAt = now.toISOString();
  const yesterday = todayInIndia(now.getTime() - 86400000);
  if (input.startDate < yesterday) throw new HttpError(400, "Choose a start date that is today or later");

  const db = getDb();
  const rows = await db.select({ id: sites.id, mediaCode: sites.mediaCode, status: sites.status }).from(sites).where(inArray(sites.id, input.siteIds));
  const listed = new Map(rows.filter(row => row.status !== "inactive").map(row => [row.id, row]));
  if (input.siteIds.some(id => !listed.has(id))) throw new HttpError(400, "One or more sites are no longer listed. Refresh your plan and try again.");
  const siteCodes = input.siteIds.map(id => listed.get(id)!.mediaCode ?? id);

  // Tell the visitor about dates the team has already marked, without refusing the enquiry.
  const blocks = await db.select().from(availabilityBlocks).where(inArray(availabilityBlocks.siteId, input.siteIds));
  const conflicts = blocks.filter(block => overlaps(block.startDate, block.endDate, input.startDate, input.endDate))
    .map(block => ({ siteId: block.siteId, start: block.startDate, end: block.endDate, kind: block.kind }));

  const user = await getChatGPTUser();
  const id = crypto.randomUUID(), since = new Date(now.getTime() - 3600000).toISOString();
  let saved: { id: string; reference: string } | undefined;
  for (let attempt = 0; attempt < 3 && !saved; attempt++) {
    const reference = bookingReference(now);
    try {
      // One atomic INSERT ... SELECT enforces the hourly cap across isolates and concurrent requests.
      saved = await queryOne<{ id: string; reference: string }>(sql`
        INSERT INTO booking_requests (id, reference, name, company, email, phone, start_date, end_date, site_ids, site_codes, message, status, user_id, privacy_consent, privacy_version, created_at, updated_at)
        SELECT ${id}, ${reference}, ${input.name}, ${input.company}, ${input.email}, ${input.phone}, ${input.startDate}, ${input.endDate},
               ${JSON.stringify(input.siteIds)}::jsonb, ${JSON.stringify(siteCodes)}::jsonb, ${input.message}, 'new', ${user?.userId ?? null}, true, ${PRIVACY_VERSION}, ${createdAt}, ${createdAt}
        WHERE (SELECT COUNT(*) FROM booking_requests WHERE email = ${input.email} AND created_at >= ${since}) < 3
        RETURNING id, reference
      `);
      if (!saved) throw new HttpError(429, "You've sent several booking enquiries recently. Please try again in an hour.");
    } catch (error) {
      if (error instanceof HttpError) throw error;
      // A reference collision is astronomically unlikely; retry with a new one rather than fail the visitor.
      if (attempt === 2) throw error;
    }
  }
  return json({
    booking: { id: saved!.id, reference: saved!.reference, createdAt, startDate: input.startDate, endDate: input.endDate, siteCodes },
    conflicts, message: "Your booking enquiry has been saved for the AD Media team. It does not reserve a site.",
  }, 201);
}); }

export async function GET(request: Request) { return route(async () => {
  await authenticated(true);
  const cursorValue = new URL(request.url).searchParams.get("cursor");
  let cursor;
  if (cursorValue) {
    try { cursor = decodeEnquiryCursor(cursorValue); }
    catch { throw new HttpError(400, "Invalid booking cursor"); }
  }
  const records = await getDb().select().from(bookingRequests).where(cursor ? or(
    lt(bookingRequests.createdAt, cursor.createdAt),
    and(eq(bookingRequests.createdAt, cursor.createdAt), lt(bookingRequests.id, cursor.id)),
  ) : undefined).orderBy(desc(bookingRequests.createdAt), desc(bookingRequests.id)).limit(51);
  const page = records.slice(0, 50), last = page[page.length - 1];
  return json({ bookings: page, nextCursor: records.length > 50 && last ? encodeEnquiryCursor({ createdAt: last.createdAt, id: last.id }) : null });
}); }

export async function PUT(request: Request) { return route(async () => {
  sameOrigin(request); await authenticated(true);
  const { id, ...changes } = await body(request, bookingUpdateInput);
  const updated = await getDb().update(bookingRequests).set({ ...changes, updatedAt: new Date().toISOString() }).where(eq(bookingRequests.id, id)).returning().then(first);
  if (!updated) throw new HttpError(404, "Booking enquiry not found");
  return json({ booking: updated });
}); }
