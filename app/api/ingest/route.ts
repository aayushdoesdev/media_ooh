import { and, eq, sql } from "drizzle-orm";
import { first, getDb } from "../../../db";
import { cameras, trafficEvents } from "../../../db/schema";
import { ingestInput, validateIngest } from "../../lib/domain";
import { body, HttpError, json, route, secretMatches } from "../../lib/http";
import { runtime } from "../../lib/runtime";
export const dynamic = "force-dynamic";

/** Authenticated machine endpoint. Does not accept camera URLs or run video inference. */
export async function POST(request: Request) { return route(async () => {
  if (!runtime.CAMERA_INGEST_KEY) throw new HttpError(503, "Camera ingestion is not configured");
  const authorization = request.headers.get("authorization") ?? "";
  if (!authorization.startsWith("Bearer ") || !await secretMatches(authorization.slice(7), runtime.CAMERA_INGEST_KEY)) {
    throw new HttpError(401, "Valid camera ingestion credentials required");
  }
  const input = await body(request, ingestInput);
  let event;
  try { event = validateIngest(input); } catch (error) { throw new HttpError(400, error instanceof Error ? error.message : "Invalid observation interval"); }
  const db = getDb();
  const camera = await db.select({ id: cameras.id }).from(cameras).where(eq(cameras.externalId, event.cameraExternalId)).then(first);
  if (!camera) throw new HttpError(404, "Camera external ID is not registered");
  const payload = JSON.stringify({ direction: event.direction, intervalStart: event.intervalStart, intervalEnd: event.intervalEnd, counts: event.counts });
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(payload)));
  const payloadHash = Array.from(digest, byte => byte.toString(16).padStart(2, "0")).join("");
  const receivedAt = new Date().toISOString();
  const inserted = await db.insert(trafficEvents).values({
    id: crypto.randomUUID(), eventId: event.eventId, cameraId: camera.id, direction: event.direction,
    intervalStart: event.intervalStart, intervalEnd: event.intervalEnd,
    minute: new Date(Math.floor(Date.parse(event.intervalStart) / 60000) * 60000).toISOString(),
    receivedAt, payloadHash, car: event.counts.car, motorcycle: event.counts.motorcycle,
    bus: event.counts.bus, truck: event.counts.truck, autoRickshaw: event.counts.auto_rickshaw,
    bicycle: event.counts.bicycle, other: event.counts.other,
  }).onConflictDoNothing().returning({ id: trafficEvents.id }).then(first);
  if (!inserted) {
    const previous = await db.select({ payloadHash: trafficEvents.payloadHash }).from(trafficEvents)
      .where(and(eq(trafficEvents.cameraId, camera.id), eq(trafficEvents.eventId, event.eventId))).then(first);
    if (!previous || previous.payloadHash !== payloadHash) throw new HttpError(409, "Event ID or observation interval already exists with a different submission");
  }
  await db.update(cameras).set({ lastSeenAt: receivedAt,
    lastCapturedAt: sql`CASE WHEN ${cameras.lastCapturedAt} IS NULL OR ${cameras.lastCapturedAt} < ${event.intervalEnd} THEN ${event.intervalEnd} ELSE ${cameras.lastCapturedAt} END`,
  }).where(eq(cameras.id, camera.id));
  return json({ accepted: true, duplicate: !inserted, eventId: event.eventId, cameraId: camera.id }, inserted ? 201 : 200);
}); }
