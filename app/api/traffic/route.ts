import { and, eq, gte, lte, ne, sql, asc } from "drizzle-orm";
import { first, getDb } from "../../../db";
import { cameras, sites, trafficEvents } from "../../../db/schema";
import { cameraConnected, totalCounts } from "../../lib/domain";
import { authenticated, HttpError, json, route } from "../../lib/http";
export const dynamic = "force-dynamic";
const aggregate = {
  car: sql<number>`SUM(${trafficEvents.car})`.mapWith(Number), motorcycle: sql<number>`SUM(${trafficEvents.motorcycle})`.mapWith(Number),
  bus: sql<number>`SUM(${trafficEvents.bus})`.mapWith(Number), truck: sql<number>`SUM(${trafficEvents.truck})`.mapWith(Number),
  auto_rickshaw: sql<number>`SUM(${trafficEvents.autoRickshaw})`.mapWith(Number), bicycle: sql<number>`SUM(${trafficEvents.bicycle})`.mapWith(Number), other: sql<number>`SUM(${trafficEvents.other})`.mapWith(Number),
};
export async function GET(request: Request) { return route(async () => {
  const { role } = await authenticated();
  const params = new URL(request.url).searchParams, now = Date.now();
  const end = params.has("to") ? Date.parse(params.get("to")!) : now;
  const start = params.has("from") ? Date.parse(params.get("from")!) : end - 86400000;
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start || end - start > 7 * 86400000 || end > now + 120000) throw new HttpError(400, "Select a valid time range of no more than seven days");
  const from = new Date(start).toISOString(), to = new Date(end).toISOString();
  const siteId = params.get("siteId");
  const visible = and(role === "admin" ? undefined : ne(sites.status, "inactive"), siteId ? eq(sites.id, siteId) : undefined);
  const db = getDb();
  const devices = await db.select({ id: cameras.id, siteId: cameras.siteId, name: cameras.name, externalId: cameras.externalId, lastSeenAt: cameras.lastSeenAt, lastCapturedAt: cameras.lastCapturedAt })
    .from(cameras).innerJoin(sites, eq(cameras.siteId, sites.id)).where(visible);
  // Include only whole measured intervals. No prorating or invented counts at boundaries.
  const timeWindow = and(visible, gte(trafficEvents.intervalStart, from), lte(trafficEvents.intervalEnd, to));
  const joinCameras = eq(trafficEvents.cameraId, cameras.id), joinSites = eq(cameras.siteId, sites.id);
  const [sum, rows] = await Promise.all([
    db.select({ ...aggregate, records: sql<number>`COUNT(*)`.mapWith(Number), updatedAt: sql<string | null>`MAX(${trafficEvents.receivedAt})` }).from(trafficEvents)
      .innerJoin(cameras, joinCameras).innerJoin(sites, joinSites).where(timeWindow).then(first),
    db.select({ ...aggregate, timestamp: trafficEvents.minute, cameraId: cameras.id, siteId: cameras.siteId, direction: trafficEvents.direction,
      intervalStart: sql<string>`MIN(${trafficEvents.intervalStart})`, intervalEnd: sql<string>`MAX(${trafficEvents.intervalEnd})`, reports: sql<number>`COUNT(*)`.mapWith(Number),
    }).from(trafficEvents).innerJoin(cameras, joinCameras).innerJoin(sites, joinSites).where(timeWindow)
      .groupBy(trafficEvents.minute, cameras.id, cameras.siteId, trafficEvents.direction).orderBy(asc(trafficEvents.minute)).limit(10001),
  ]);
  const statuses = devices.map(camera => ({ ...camera, status: cameraConnected(camera.lastSeenAt, camera.lastCapturedAt, now) ? "connected" : "disconnected" }));
  return json({
    cameras: statuses, connected: statuses.some(camera => camera.status === "connected"),
    totals: sum && Number(sum.records) > 0 ? totalCounts([sum]) : null,
    buckets: rows.slice(0, 10000).map(row => ({ ...row, ...totalCounts([row])! })),
    updatedAt: sum?.updatedAt ?? null, interval: { start: from, end: to, bucketSeconds: 60 },
    bucketsTruncated: rows.length > 10000, metric: "vehicle_passages", inferenceConnected: statuses.some(camera => camera.status === "connected"),
  });
}); }
