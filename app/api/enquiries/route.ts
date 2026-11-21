import { and, desc, eq, lt, or, sql } from "drizzle-orm";
import { getDb } from "../../../db";
import { enquiries } from "../../../db/schema";
import { briefAsText, compactBrief } from "../../lib/brief";
import { decodeEnquiryCursor, encodeEnquiryCursor, enquiryInput, PRIVACY_VERSION } from "../../lib/enquiries";
import { authenticated, body, HttpError, json, route, sameOrigin } from "../../lib/http";

export const dynamic = "force-dynamic";

export async function POST(request: Request) { return route(async () => {
  sameOrigin(request);
  const input = await body(request, enquiryInput, 16384);
  const now = new Date(), createdAt = now.toISOString(), id = crypto.randomUUID();
  const since = new Date(now.getTime() - 3600000).toISOString();
  const brief = compactBrief(input.brief);
  // One atomic INSERT ... SELECT enforces the cap across isolates and concurrent requests.
  // Reuses the supplied contact email; no IP address or browser fingerprint is collected.
  const insert = (withBrief: boolean, message: string) => withBrief ? getDb().get<{ id: string } | undefined>(sql`
    INSERT INTO enquiries (id, name, email, phone, service, message, brief, privacy_consent, privacy_version, created_at)
    SELECT ${id}, ${input.name}, ${input.email}, ${input.phone}, ${input.service}, ${message}, ${brief ? JSON.stringify(brief) : null}, 1, ${PRIVACY_VERSION}, ${createdAt}
    WHERE (SELECT COUNT(*) FROM enquiries WHERE email = ${input.email} AND created_at >= ${since}) < 3
    RETURNING id
  `) : getDb().get<{ id: string } | undefined>(sql`
    INSERT INTO enquiries (id, name, email, phone, service, message, privacy_consent, privacy_version, created_at)
    SELECT ${id}, ${input.name}, ${input.email}, ${input.phone}, ${input.service}, ${message}, 1, ${PRIVACY_VERSION}, ${createdAt}
    WHERE (SELECT COUNT(*) FROM enquiries WHERE email = ${input.email} AND created_at >= ${since}) < 3
    RETURNING id
  `);
  let saved: { id: string } | undefined;
  try { saved = await insert(true, input.message); }
  catch (error) {
    // A database that has not yet received migration 0005 has no brief column. An enquiry must never
    // be lost to that, so the brief is kept as text at the top of the message instead.
    const detail = `${error instanceof Error ? error.message : error} ${error instanceof Error && error.cause instanceof Error ? error.cause.message : ""}`;
    if (!/no column named brief|no such column: brief/i.test(detail)) throw error;
    const folded = brief ? `${briefAsText(brief)}\n\n${input.message}`.slice(0, 3000) : input.message;
    saved = await insert(false, folded);
  }
  if (!saved) throw new HttpError(429, "You've sent several enquiries recently. Please try again in an hour.");
  return json({ enquiry: { id: saved.id, createdAt }, message: "Your enquiry has been saved for the AD Media team." }, 201);
}); }

export async function GET(request: Request) { return route(async () => {
  await authenticated(true);
  const cursorValue = new URL(request.url).searchParams.get("cursor");
  let cursor;
  if (cursorValue) {
    try { cursor = decodeEnquiryCursor(cursorValue); }
    catch { throw new HttpError(400, "Invalid enquiry cursor"); }
  }
  const records = await getDb().select().from(enquiries).where(cursor ? or(
    lt(enquiries.createdAt, cursor.createdAt),
    and(eq(enquiries.createdAt, cursor.createdAt), lt(enquiries.id, cursor.id)),
  ) : undefined).orderBy(desc(enquiries.createdAt), desc(enquiries.id)).limit(51).all();
  const page = records.slice(0, 50), last = page[page.length - 1];
  return json({ enquiries: page, nextCursor: records.length > 50 && last ? encodeEnquiryCursor({ createdAt: last.createdAt, id: last.id }) : null });
}); }
