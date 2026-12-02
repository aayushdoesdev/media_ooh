import { eq } from "drizzle-orm";
import { z } from "zod";
import { first, getDb } from "../../../../db";
import { sites, type InventoryMetadata, type InventoryPhoto, type PhotoQuad } from "../../../../db/schema";
import { presentSite } from "../../../lib/catalogue";
import { authenticated, body, HttpError, json, route, sameOrigin } from "../../../lib/http";
import { cleanLines, cleanStationName, RAIL_LINES } from "../../../lib/stations";
export const dynamic = "force-dynamic";

// Administrator edits to the descriptive record of a site: its photographs (with the
// display-face corners used by the real-photo mockup) and its catalogue specifications.
const identifier = z.string().trim().min(1).max(100).regex(/^[a-zA-Z0-9._:-]+$/);
const assetUrl = z.string().max(2000).refine(value => {
  if (value.startsWith("/") && !value.startsWith("//") && !value.includes("\\")) return true;
  try { return new URL(value).protocol === "https:"; } catch { return false; }
}, "Use a relative asset path or an HTTPS URL");
const unit = z.number().finite().min(-0.25).max(1.25); // a corner may sit slightly outside a cropped photograph
const corner = z.tuple([unit, unit]);
const photoInput = z.object({
  url: assetUrl, thumb: assetUrl.nullable().optional(), caption: z.string().trim().max(600).optional(),
  quad: z.tuple([corner, corner, corner, corner]).nullable().optional(),
  // "off": never offer a mockup on this photograph, even when draft marks are bundled for it.
  quadStatus: z.enum(["draft", "confirmed", "off"]).optional(),
}).strict();
const text = (max: number) => z.string().trim().max(max).nullable().optional().transform(value => value === undefined ? undefined : value || null);
const detailsInput = z.object({
  area: text(150), mediaType: text(80), lighting: text(40), traffic: text(80), resolution: text(60),
  quantity: z.number().int().min(1).max(10000).nullable().optional(),
  slotSeconds: z.number().finite().min(1).max(86400).nullable().optional(),
  loopSeconds: z.number().finite().min(1).max(86400).nullable().optional(),
  dimensionUnitConfirmed: z.boolean().optional(),
  // Railway station (v12). null = "not at a station"; omitted = leave as it is.
  station: z.string().trim().max(60).regex(/^[\p{L}\p{N} .'()-]*$/u, "Use the station's name only").nullable().optional().transform(value => value === undefined ? undefined : value || null),
  railLines: z.array(z.enum(RAIL_LINES)).max(3).optional(),
}).strict();
const metaInput = z.object({
  siteId: identifier,
  photos: z.array(photoInput).max(24).refine(list => new Set(list.map(photo => photo.url)).size === list.length, "Each photograph can be listed once").optional(),
  details: detailsInput.optional(),
}).strict().refine(value => value.photos !== undefined || value.details !== undefined, "Supply photographs or details to update");

function blankMetadata(site: typeof sites.$inferSelect): InventoryMetadata {
  const hasPin = site.lat !== null && site.lng !== null;
  return {
    area: null, mediaType: null, lighting: null, traffic: null, quantity: null, totalAreaSqft: null,
    dimensionUnit: site.width !== null ? "ft" : null, dimensionUnitInferred: false, resolution: null, slotSeconds: null, loopSeconds: null,
    coordinateStatus: hasPin ? "provided" : "missing", coordinateNotes: null, sourceLat: null, sourceLng: null, mapUrl: null, mapMode: "pin",
    photos: [], sourceIssues: [], sourceReference: null,
  };
}

export async function PUT(request: Request) { return route(async () => {
  sameOrigin(request); await authenticated(true);
  const input = await body(request, metaInput, 131072);
  const db = getDb();
  const site = await db.select().from(sites).where(eq(sites.id, input.siteId)).then(first);
  if (!site) throw new HttpError(404, "Location not found");
  const metadata: InventoryMetadata = { ...(site.sourceMetadata ?? blankMetadata(site)) };
  let imageUrl = site.imageUrl;

  if (input.photos) {
    const previous = new Map(metadata.photos.map(photo => [photo.url, photo]));
    metadata.photos = input.photos.map(photo => {
      const known = previous.get(photo.url);
      const next: InventoryPhoto = {
        url: photo.url, caption: photo.caption || known?.caption || site.name,
        // Provenance belongs to the photograph, so it survives reordering and corner edits.
        sourceFile: known?.sourceFile ?? "Administrator upload", sourceSlide: known?.sourceSlide ?? null,
      };
      const thumb = photo.thumb === undefined ? known?.thumb : photo.thumb || undefined;
      if (thumb) next.thumb = thumb;
      // Omitted fields keep what is saved; quad: null clears the administrator's marks (bundled draft marks then apply again).
      const status = photo.quadStatus ?? (photo.quad === undefined ? known?.quadStatus : undefined);
      const quad = photo.quad === undefined ? known?.quad : photo.quad;
      if (status === "off") next.quadStatus = "off";
      else if (quad) { next.quad = quad as PhotoQuad; next.quadStatus = status ?? (photo.quad ? "confirmed" : "draft"); }
      return next;
    });
    imageUrl = metadata.photos[0]?.url ?? null;
  }
  if (input.details) {
    const { dimensionUnitConfirmed, station, railLines, ...details } = input.details;
    for (const [key, value] of Object.entries(details)) if (value !== undefined) (metadata as Record<string, unknown>)[key] = value;
    if (station !== undefined) {
      // Saving a station (or an explicit "none") makes the administrator's entry the record for this site.
      metadata.station = station ? cleanStationName(station) : null;
      metadata.railLines = station ? cleanLines(railLines) : [];
    } else if (railLines !== undefined && metadata.station) metadata.railLines = cleanLines(railLines);
    if (dimensionUnitConfirmed) { metadata.dimensionUnit = "ft"; metadata.dimensionUnitInferred = false; }
  }
  const updated = await db.update(sites).set({ sourceMetadata: metadata, imageUrl, updatedAt: new Date().toISOString() }).where(eq(sites.id, site.id)).returning().then(first);
  if (!updated) throw new HttpError(404, "Location not found");
  return json({ site: presentSite(updated) });
}); }
