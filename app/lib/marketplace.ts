import { asc, eq, gte, ne } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "../../db";
import { appSettings, availabilityBlocks, sites, type PhotoQuad } from "../../db/schema";
import { presentSite } from "./catalogue";
import { runtime } from "./runtime";
import { RAIL_LINES, summariseStations, type RailLine } from "./stations";
import quadSource from "../data/photo-quads.json";
import { DEFAULT_WHATSAPP } from "./whatsapp";

// ---------------------------------------------------------------------------
// Public marketplace projection.
//
// Everything a visitor sees is derived here. The rules are deliberate:
//  * nothing is invented – a missing rate stays null ("On request"), a missing
//    heading stays null (the 3D tour then labels its own estimate);
//  * source pins that are under review are never sent to the browser;
//  * workbook cells, extraction notes and import digests stay private.
// ---------------------------------------------------------------------------

// v30: the site is dark, so the open map uses OpenFreeMap's dark style (same tiles and data as "liberty").
// An administrator can still set any other style in the settings.
export const DEFAULT_MAP_STYLE = "https://tiles.openfreemap.org/styles/dark";
export const DEFAULT_OVERPASS_ENDPOINT = "https://overpass-api.de/api/interpreter";
export const CONTACT = { email: "info@admediaooh.com", phone: "+91 99203 74688" } as const;

type QuadDefault = { quad: PhotoQuad; status: "draft" | "confirmed" };
const quadDefaults = (quadSource as unknown as { photos: Record<string, QuadDefault> }).photos ?? {};

const httpsUrl = z.string().trim().max(500).refine(value => {
  try { return new URL(value).protocol === "https:"; } catch { return false; }
}, "Use an https:// address");

/** Administrator-managed, browser-visible configuration. No server secret belongs here. */
export const settingsInput = z.object({
  googleMapsKey: z.string().trim().regex(/^[A-Za-z0-9_-]{20,120}$/, "Paste the browser API key exactly as shown in Google Cloud").nullable(),
  googleMapId: z.string().trim().regex(/^[A-Za-z0-9_-]{1,100}$/, "Map IDs contain letters, numbers, dashes and underscores").nullable(),
  mapStyleUrl: httpsUrl.nullable(),
  whatsappNumber: z.string().trim().regex(/^\d{8,15}$/, "Digits only, with country code — for example 919820000000").nullable(),
  overpassEndpoint: httpsUrl.nullable(),
  visitorContextFetch: z.boolean(),
  // Stations shown on the Stations and trains page for enquiries only: AD Media offers media there, but no listing is online yet.
  enquiryStations: z.array(z.object({
    name: z.string().trim().min(2).max(60).regex(/^[\p{L}\p{N} .'()-]+$/u, "Use the station's name only"),
    lines: z.array(z.enum(RAIL_LINES)).min(1, "Choose the line this station is on").max(3),
  }).strict()).max(40),
}).partial().strict();

export type MarketplaceSettings = {
  googleMapsKey: string | null; googleMapId: string | null; mapStyleUrl: string | null;
  whatsappNumber: string | null; overpassEndpoint: string | null; visitorContextFetch: boolean;
  enquiryStations: Array<{ name: string; lines: RailLine[] }>;
};
// The four stations named in AD Media's own station-rights creative that have no listing in the
// supplied inventory. The administrator can change or empty this list in Marketplace settings.
export const DEFAULT_ENQUIRY_STATIONS: MarketplaceSettings["enquiryStations"] = [
  { name: "Prabhadevi", lines: ["western"] }, { name: "Dahanu Road", lines: ["western"] },
  { name: "Wadala Road", lines: ["harbour"] }, { name: "Dronagiri", lines: ["port"] },
];
const DEFAULT_SETTINGS: MarketplaceSettings = {
  googleMapsKey: null, googleMapId: null, mapStyleUrl: null, whatsappNumber: null, overpassEndpoint: null, visitorContextFetch: true,
  enquiryStations: DEFAULT_ENQUIRY_STATIONS,
};
const SETTINGS_KEY = "marketplace";

export async function getSettings(): Promise<MarketplaceSettings> {
  const row = await getDb().select({ value: appSettings.value }).from(appSettings).where(eq(appSettings.key, SETTINGS_KEY)).get();
  const stored = settingsInput.safeParse(row?.value ?? {});
  return { ...DEFAULT_SETTINGS, ...(stored.success ? stored.data : {}) };
}

export async function saveSettings(patch: z.infer<typeof settingsInput>, userId: string): Promise<MarketplaceSettings> {
  const next = { ...(await getSettings()), ...patch };
  const now = new Date().toISOString();
  await getDb().insert(appSettings).values({ key: SETTINGS_KEY, value: next, updatedBy: userId, updatedAt: now })
    .onConflictDoUpdate({ target: appSettings.key, set: { value: next, updatedBy: userId, updatedAt: now } }).run();
  return next;
}

/** What an anonymous browser may know. A Google browser key is public by design; restrict it by referrer. */
export async function publicConfig() {
  const settings = await getSettings();
  const googleMapsKey = settings.googleMapsKey || runtime.GOOGLE_MAPS_BROWSER_KEY || null;
  return {
    map: {
      googleMapsKey, googleMapId: googleMapsKey ? settings.googleMapId : null,
      styleUrl: settings.mapStyleUrl || DEFAULT_MAP_STYLE,
    },
    // v32: AD Media's contact number is on WhatsApp (confirmed 30 Nov 2026); a number saved in settings replaces it.
    whatsapp: settings.whatsappNumber || DEFAULT_WHATSAPP,
    context: { endpoint: settings.overpassEndpoint || DEFAULT_OVERPASS_ENDPOINT, visitorFetch: settings.visitorContextFetch },
    contact: CONTACT,
  };
}

/** Uploaded images are private by default; the public route only serves ones attached to a live site. */
export function publicAssetUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const match = /^\/api\/files\/([a-zA-Z0-9-]{1,100})$/.exec(url);
  return match ? `/api/media/${match[1]}` : url;
}

export type PublicBlock = { start: string; end: string; kind: "booked" | "hold" | "maintenance" };
type SiteRow = typeof sites.$inferSelect;

export function presentPublicSite(row: SiteRow, blocks: PublicBlock[] = []) {
  const site = presentSite(row);
  const photos = site.photos.map(photo => {
    const fallback = quadDefaults[photo.url];
    // The administrator can switch the mockup off for a photograph; otherwise their marks win over the bundled drafts.
    const quad = photo.quadStatus === "off" ? undefined : photo.quad ?? fallback?.quad;
    const thumb = publicAssetUrl(photo.thumb);
    return {
      url: publicAssetUrl(photo.url)!, ...(thumb ? { thumb } : {}), caption: site.name,
      ...(quad ? { quad, quadStatus: photo.quad ? photo.quadStatus ?? "confirmed" : fallback?.status ?? "draft" } : {}),
    };
  });
  if (!photos.length && site.imageUrl) photos.push({ url: publicAssetUrl(site.imageUrl)!, caption: site.name });
  const status = ["available", "booked", "maintenance"].includes(site.status) ? site.status : "unconfirmed";
  return {
    id: site.id, mediaCode: site.mediaCode ?? null, name: site.name, area: site.area, city: site.city, address: site.address,
    format: site.format, mediaType: site.mediaType, lighting: site.lighting, traffic: site.traffic,
    width: site.width, height: site.height, dimensionUnit: site.dimensionUnit ?? (site.width != null && !site.sourceReference ? "ft" : null),
    dimensionUnitInferred: site.dimensionUnitInferred, totalAreaSqft: site.totalAreaSqft, quantity: site.quantity,
    resolution: site.resolution, slotSeconds: site.slotSeconds, loopSeconds: site.loopSeconds,
    lat: site.lat, lng: site.lng, coordinateStatus: site.coordinateStatus, mapMode: site.mapMode, mapUrl: site.mapUrl,
    coordinatesVerifiedAt: site.coordinateStatus === "verified" ? site.coordinatesVerifiedAt : null,
    elevation: site.elevation, facing: site.facing, headingDeg: site.headingDeg,
    status, availabilityVerifiedAt: site.availabilityVerifiedAt,
    rate: site.rate, rateVerifiedAt: site.rate == null ? null : site.rateVerifiedAt,
    station: site.station, railLines: site.railLines, stationSource: site.stationSource,
    photos, blocks, hasSourceRecord: Boolean(site.sourceReference), updatedAt: site.updatedAt,
    // v20: "awaited" until AD Media supplies a photograph; the sheet's own words for rate and availability.
    photoStatus: photos.length ? "supplied" as const : "awaited" as const,
    sheet: site.sheet ? {
      asOf: site.sheet.asOf, rateBasis: site.sheet.rateBasis, availabilityRaw: site.sheet.availabilityRaw, availableFrom: site.sheet.availableFrom,
      availabilityNote: site.sheet.availabilityNote, components: site.sheet.components ?? [], note: site.sheet.note ?? null, trains: site.sheet.trains ?? null,
      sheetCode: site.sheet.code !== site.mediaCode ? site.sheet.code : null,
    } : null,
  };
}
export type PublicSite = ReturnType<typeof presentPublicSite>;

/** Today in India, because every campaign date in this product is an Indian calendar date. */
export function todayInIndia(now = Date.now()): string {
  return new Date(now + 5.5 * 3600000).toISOString().slice(0, 10);
}

export async function upcomingBlocks(): Promise<Map<string, PublicBlock[]>> {
  const rows = await getDb().select({
    siteId: availabilityBlocks.siteId, start: availabilityBlocks.startDate, end: availabilityBlocks.endDate, kind: availabilityBlocks.kind,
  }).from(availabilityBlocks).where(gte(availabilityBlocks.endDate, todayInIndia())).orderBy(asc(availabilityBlocks.startDate)).all();
  const bySite = new Map<string, PublicBlock[]>();
  for (const row of rows) {
    const list = bySite.get(row.siteId) ?? [];
    // The public never sees the administrator's note, only the dates and the kind of block.
    if (list.length < 120) list.push({ start: row.start, end: row.end, kind: row.kind as PublicBlock["kind"] });
    bySite.set(row.siteId, list);
  }
  return bySite;
}

export async function listPublicSites(): Promise<PublicSite[]> {
  const [rows, blocks] = await Promise.all([
    getDb().select().from(sites).where(ne(sites.status, "inactive")).all(),
    upcomingBlocks(),
  ]);
  return rows.map(row => presentPublicSite(row, blocks.get(row.id) ?? []))
    .sort((a, b) => (a.mediaCode ?? a.name).localeCompare(b.mediaCode ?? b.name));
}

/**
 * Station badges (Stations and trains page) and catalogue totals (home page). Counts are counts of listed media;
 * "enquiry only" stations carry no count because nothing is listed for them.
 */
export async function stationOverview() {
  const [catalogue, settings] = await Promise.all([listPublicSites(), getSettings()]);
  const stations = summariseStations(catalogue, settings.enquiryStations);
  const count = (format: string) => catalogue.filter(site => site.format === format).length;
  return {
    stations,
    totals: {
      media: catalogue.length, static: count("static"), digital: count("digital"),
      station: count("station"), transit: count("transit"), activation: count("activation"), street: count("street"),
      photosAwaited: catalogue.filter(site => site.photoStatus === "awaited").length,
      stationMedia: stations.reduce((sum, station) => sum + station.media, 0),
      stationsWithMedia: stations.filter(station => station.media > 0).length,
      // v26: for the counts on the home page: listings that carry a rate from AD Media's sheet and
      // listings with a site photograph. Counts of AD Media's own data, not audience figures.
      rated: catalogue.filter(site => site.rate != null).length,
      photographed: catalogue.filter(site => site.photoStatus !== "awaited").length,
    },
  };
}

/** Inclusive date-range overlap on ISO calendar dates. */
export function overlaps(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  return aStart <= bEnd && bStart <= aEnd;
}
