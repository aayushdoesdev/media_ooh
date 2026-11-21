import { z } from "zod";

export const vehicleClasses = ["car", "motorcycle", "bus", "truck", "auto_rickshaw", "bicycle", "other"] as const;
export type VehicleClass = typeof vehicleClasses[number];
export type Counts = Record<VehicleClass, number> & { total: number };
export type Role = "admin" | "client";
const identifier = z.string().trim().min(1).max(100).regex(/^[a-zA-Z0-9._:-]+$/);
const cleanText = (max: number) => z.string().trim().min(1).max(max);
const assetUrl = z.string().max(2000).refine((v) => {
  if (v.startsWith("/") && !v.startsWith("//") && !v.includes("\\")) return true;
  try { return new URL(v).protocol === "https:"; } catch { return false; }
}, "Use a relative asset path or an HTTPS URL").nullable().optional();

export const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(v => {
  const d = new Date(`${v}T00:00:00Z`); return Number.isFinite(+d) && d.toISOString().slice(0, 10) === v;
}, "Invalid calendar date");
const verifiedOn = dateOnly.nullable().optional();

export const siteInput = z.object({
  name: cleanText(150), city: cleanText(100), address: cleanText(500),
  lat: z.number().finite().min(-90).max(90).nullable().optional(), lng: z.number().finite().min(-180).max(180).nullable().optional(),
  width: z.number().finite().positive().max(500).nullable().optional(), height: z.number().finite().positive().max(500).nullable().optional(),
  elevation: z.number().finite().min(0).max(1000).nullable().optional(), facing: cleanText(500).nullable().optional(),
  format: z.enum(["static", "digital", "unipole", "transit", "station", "activation", "street", "other"]), status: z.enum(["available", "booked", "maintenance", "inactive", "unconfirmed"]),
  imageUrl: assetUrl, modelUrl: assetUrl, rate: z.number().finite().min(0).max(1e10).nullable().optional(),
  // Marketplace additions. headingDeg: compass bearing the display face points towards (0 = north).
  // The *VerifiedAt dates record when the administrator last confirmed a value; null means unverified.
  headingDeg: z.number().finite().min(0).max(360).nullable().optional(),
  rateVerifiedAt: verifiedOn, availabilityVerifiedAt: verifiedOn, coordinatesVerifiedAt: verifiedOn,
}).strict();
export const siteUpdateInput = siteInput.partial().extend({ id: identifier }).strict();
export const shortlistInput = z.object({ siteId: identifier, selected: z.boolean() }).strict();
export const proposalInput = z.object({
  title: cleanText(150), company: cleanText(200), startDate: dateOnly, endDate: dateOnly,
  budget: z.number().finite().min(0).max(1e12).nullable().optional(), message: z.string().trim().max(5000).default(""),
  siteIds: z.array(identifier).min(1).max(50).refine(v => new Set(v).size === v.length, "Duplicate site"),
}).strict().refine(v => v.endDate >= v.startDate, { message: "End date must follow start date", path: ["endDate"] });
export const cameraInput = z.object({ siteId: identifier, name: cleanText(150), externalId: identifier }).strict();
export const claimInput = z.object({ key: z.string().min(20).max(500) }).strict();
const count = z.number().int().min(0).max(100000);
export const ingestInput = z.object({
  eventId: identifier, cameraExternalId: identifier, direction: cleanText(60),
  intervalStart: z.string().datetime({ offset: true }), intervalEnd: z.string().datetime({ offset: true }),
  counts: z.object({ car: count, motorcycle: count, bus: count, truck: count, auto_rickshaw: count, bicycle: count, other: count }).strict(),
}).strict();
export type IngestInput = z.infer<typeof ingestInput>;

/** One complete UTC minute per camera/direction. Never turn missing reports into zeros. */
export function validateIngest(value: unknown, now = Date.now()): IngestInput {
  const event = ingestInput.parse(value);
  const start = Date.parse(event.intervalStart), end = Date.parse(event.intervalEnd);
  if (end - start !== 60000 || start % 60000 !== 0) throw new Error("Report one complete 60-second UTC minute, aligned to minute boundaries");
  if (start < now - 7 * 86400000 || end > now + 120000) throw new Error("Observation timestamps must be within the previous 7 days and no more than 2 minutes in the future");
  return { ...event, intervalStart: new Date(start).toISOString(), intervalEnd: new Date(end).toISOString() };
}

export function roleFor(userId: string, ownerId: string | null | undefined): Role { return userId === ownerId ? "admin" : "client"; }
export function mayReadOwned(userId: string, ownerId: string): boolean { return userId === ownerId; }
export function emptyCounts(): Counts { return { total: 0, car: 0, motorcycle: 0, bus: 0, truck: 0, auto_rickshaw: 0, bicycle: 0, other: 0 }; }
export function totalCounts(rows: Array<Partial<Record<VehicleClass, number>>>): Counts | null {
  if (!rows.length) return null;
  const sums = emptyCounts();
  for (const row of rows) for (const key of vehicleClasses) sums[key] += Number(row[key] ?? 0);
  sums.total = vehicleClasses.reduce((sum, key) => sum + sums[key], 0);
  return sums;
}
export function cameraConnected(lastSeenAt: string | null, lastCapturedAt: string | null, now = Date.now()): boolean {
  if (!lastSeenAt || !lastCapturedAt) return false;
  const received = Date.parse(lastSeenAt), captured = Date.parse(lastCapturedAt);
  return received <= now + 120000 && captured <= now + 120000 && received >= now - 180000 && captured >= now - 180000;
}
