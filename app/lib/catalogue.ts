import { eq, ne, inArray } from "drizzle-orm";
import { first, getDb } from "../../db";
import { sites } from "../../db/schema";
import { demoSites } from "./demo-sites";
import { HttpError } from "./http";
import { resolveStation } from "./station-data";

export function presentSite(site: typeof sites.$inferSelect) {
  const { sourceMetadata, sourceDataset: _dataset, sourceDigest: _digest, ...record } = site;
  const hasPin = site.lat !== null && site.lng !== null;
  // An administrator's dated confirmation supersedes the source review flag for the pin they saved.
  const verified = Boolean(site.coordinatesVerifiedAt) && hasPin;
  const coordinateStatus = verified ? "verified" : sourceMetadata?.coordinateStatus ?? (hasPin ? "provided" : "missing");
  const suppressed = coordinateStatus === "needs_review";
  const lat = suppressed ? null : site.lat, lng = suppressed ? null : site.lng;
  // v20: train media have no place on the map ("none"); everything else without a pin searches its address.
  const mapMode = sourceMetadata?.mapMode === "none" && !hasPin ? "none" : suppressed || lat === null || lng === null ? "address_search" : verified ? "pin" : sourceMetadata?.mapMode ?? "pin";
  const mapQuery = mapMode === "pin" ? `${lat},${lng}` : `${site.address}, ${site.city}`;
  return {
    ...record, isDemo: false,
    area: sourceMetadata?.area ?? null, mediaType: sourceMetadata?.mediaType ?? null,
    lighting: sourceMetadata?.lighting ?? null, traffic: sourceMetadata?.traffic ?? null,
    quantity: sourceMetadata?.quantity ?? null, totalAreaSqft: sourceMetadata?.totalAreaSqft ?? null,
    dimensionUnit: sourceMetadata?.dimensionUnit ?? null, dimensionUnitInferred: sourceMetadata?.dimensionUnitInferred ?? false,
    resolution: sourceMetadata?.resolution ?? null, slotSeconds: sourceMetadata?.slotSeconds ?? null, loopSeconds: sourceMetadata?.loopSeconds ?? null,
    lat, lng, coordinateStatus, coordinateNotes: sourceMetadata?.coordinateNotes ?? null,
    sourceLat: sourceMetadata?.sourceLat ?? null, sourceLng: sourceMetadata?.sourceLng ?? null,
    mapMode, mapUrl: mapMode === "none" ? null : mapMode === "address_search" && sourceMetadata?.mapUrl ? sourceMetadata.mapUrl : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`,
    photoStatus: sourceMetadata?.photoStatus ?? ((sourceMetadata?.photos?.length || site.imageUrl) ? "supplied" : "awaited"), sheet: sourceMetadata?.sheet ?? null,
    photos: sourceMetadata?.photos ?? [], sourceReference: sourceMetadata?.sourceReference ?? null, sourceIssues: sourceMetadata?.sourceIssues ?? [],
    // Railway station (v12): the administrator's entry, else the bundled reading of the catalogue address.
    ...resolveStation(site.mediaCode, sourceMetadata),
  };
}

export async function listSites(isAdmin = false, includeExamples = false) {
  const records = await getDb().select().from(sites).where(isAdmin ? undefined : ne(sites.status, "inactive"));
  const real = records.map(presentSite);
  return [...real, ...(!real.length || includeExamples ? demoSites : [])];
}
export async function assertSelectable(siteIds: string[]) {
  const demoIds = new Set(demoSites.map(site => site.id));
  const realIds = siteIds.filter(id => !demoIds.has(id));
  if (!realIds.length) return;
  const rows = await getDb().select({ id: sites.id, status: sites.status }).from(sites).where(inArray(sites.id, realIds));
  const valid = new Set(rows.filter(row => row.status !== "inactive").map(row => row.id));
  if (realIds.some(id => !valid.has(id))) throw new HttpError(400, "One or more locations are unavailable");
}
export async function assertRealSite(siteId: string) {
  const site = await getDb().select({ id: sites.id }).from(sites).where(eq(sites.id, siteId)).then(first);
  if (!site) throw new HttpError(400, "Select a saved inventory location; example locations cannot have live cameras");
}
