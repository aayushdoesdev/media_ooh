import { inArray } from "drizzle-orm";
import { getDb } from "../../db";
import { inventoryImports, sites, type InventoryMetadata, type InventoryPhoto, type InventorySheetFacts } from "../../db/schema";
import catalogueSource from "../data/inventory-source.json";

// This source is server-only: browsers receive the deliberate API projections,
// never the workbook's raw cells or its extraction notes.
// v20: AD Media's all-media sheet (hoardings and LED, station media, FOB, trains, promotion spaces, Thane station west).
export const INVENTORY_DATASET_ID = "ad-media-all-media-2026-11-20";
/** Media-code families in the sheet: hoardings and LED, stations, foot-over-bridges, trains, promotion spaces, Thane.
 * NEW- marks a place AD Media's decks list that the sheet does not (v24): a provisional reference until AD Media codes it. */
const CODE = /^(?:ADM|STN|FOB|TRA|PA|TH|NEW)-[A-Z0-9-]+$/;
export const INVENTORY_FORMATS = ["digital", "static", "station", "transit", "activation", "street"] as const;

type SourcePhoto = {
  src: string; thumb?: string; caption?: string; sourceFile: string; slide: number;
};
type SourceSite = {
  mediaCode: string; name: string; region: string; area: string; address: string;
  format: string; mediaTypeRaw?: string; lighting?: string | null; trafficRaw?: string;
  width: number | null; height: number | null; dimensionUnit?: string;
  quantity: number | null; totalSqft: number | null; resolutionRaw?: string | null;
  slotSeconds?: number | null; loopSeconds?: number | null; lat: number | null; lng: number | null;
  sourceCoordinates?: { lat: number | null; lng: number | null }; coordinateStatus: string;
  defaultMapsMode?: string; addressSearchUrl?: string;
  photos: SourcePhoto[]; primaryPhoto?: SourcePhoto | null; sources: Array<{ file: string; sheet?: string; row?: number; slide?: number; cells?: Record<string, string> }>;
  issues: string[];
  // v20: the all-media sheet's own values.
  sheetCode?: string; rate?: number | null; rateBasis?: string | null; sourceAsOf?: string | null;
  availability?: { status: "available" | "booked" | "unconfirmed"; from: string | null; note: string | null; raw: string; asOf: string } | null;
  station?: string | null; railLines?: string[] | null; components?: InventorySheetFacts["components"]; coordinateNote?: string;
  photoStatus?: "supplied" | "awaited"; sheetNote?: string; trainCount?: number | null;
};
type SourceCatalogue = {
  sites: SourceSite[]; featuredMediaCodes?: string[]; issues?: Array<{ id: string; note: string; kind?: string }>;
};
const source = catalogueSource as unknown as SourceCatalogue;

export const featuredMediaCodes = source.featuredMediaCodes ?? [];

function nullableNumber(value: unknown, min: number, max: number): number | null {
  return typeof value === "number" && Number.isFinite(value) && value >= min && value <= max ? value : null;
}
function localPhoto(value: string | undefined): string | undefined {
  return value && /^\/inventory\/photos\/(?:thumb\/)?[a-zA-Z0-9._-]+$/.test(value) ? value : undefined;
}
export function normalizedInventory(now: string, digest: string): Array<typeof sites.$inferInsert> {
  const codes = new Set<string>();
  return source.sites.map(row => {
    if (!CODE.test(row.mediaCode) || codes.has(row.mediaCode)) throw new Error("Invalid or duplicate source media code");
    codes.add(row.mediaCode);
    if (!row.name || !row.address || !row.region || !(INVENTORY_FORMATS as readonly string[]).includes(row.format)) throw new Error("Incomplete source location");
    const workbook = row.sources.find(item => typeof item.row === "number" && item.sheet);
    // v24: a place only AD Media's decks list (provisional NEW- code) carries its deck and slide instead of a sheet row.
    const deck = row.sources.find(item => typeof item.slide === "number");
    const deckOnly = !workbook?.sheet && row.mediaCode.startsWith("NEW-") && Boolean(deck);
    if ((!workbook?.sheet || !workbook.row) && !deckOnly) throw new Error("Inventory row requires workbook provenance");
    const sourceLat = nullableNumber(row.sourceCoordinates?.lat, -90, 90);
    const sourceLng = nullableNumber(row.sourceCoordinates?.lng, -180, 180);
    const needsReview = /conflict|withheld/.test(row.coordinateStatus);
    const candidateLat = nullableNumber(row.lat, -90, 90), candidateLng = nullableNumber(row.lng, -180, 180);
    const hasCoordinates = candidateLat !== null && candidateLng !== null;
    const lat = !needsReview && hasCoordinates ? candidateLat : null;
    const lng = !needsReview && hasCoordinates ? candidateLng : null;
    const photos: InventoryPhoto[] = row.photos.map(photo => {
      const url = localPhoto(photo.src);
      if (!url) throw new Error("Inventory photo must reference a published local asset");
      return { url, ...(localPhoto(photo.thumb) ? { thumb: localPhoto(photo.thumb) } : {}), caption: photo.caption || row.name, sourceFile: photo.sourceFile, sourceSlide: photo.slide ?? null };
    });
    if (row.primaryPhoto) photos.sort((a, b) => Number(b.url === row.primaryPhoto?.src) - Number(a.url === row.primaryPhoto?.src));
    const brochures = row.sources.filter(item => typeof item.slide === "number").map(item => ({ file: item.file, slide: item.slide! }));
    const sourceIssues = row.issues.map(id => ({ id, note: source.issues?.find(issue => issue.id === id)?.note ?? id }));
    // Train media run on a line, not at a place: no pin and no address search.
    const mapMode = row.coordinateStatus === "not_applicable" ? "none" : needsReview || !hasCoordinates || row.defaultMapsMode === "address_search" ? "address_search" : "pin";
    let addressQuery = `${row.address}, ${row.region}`;
    if (row.addressSearchUrl) {
      try {
        const url = new URL(row.addressSearchUrl);
        if (url.hostname === "www.google.com" && url.protocol === "https:") addressQuery = url.searchParams.get("query") || addressQuery;
      } catch { /* Use the literal source address if a source link is invalid. */ }
    }
    const metadata: InventoryMetadata = {
      area: row.area || null, mediaType: row.mediaTypeRaw || null, lighting: row.lighting || null, traffic: row.trafficRaw || null,
      quantity: nullableNumber(row.quantity, 1, 10000), totalAreaSqft: nullableNumber(row.totalSqft, 0, 1e8),
      dimensionUnit: row.dimensionUnit === "inferred_ft" || row.dimensionUnit === "ft" ? "ft" : null,
      dimensionUnitInferred: row.dimensionUnit === "inferred_ft",
      resolution: row.resolutionRaw || null, slotSeconds: nullableNumber(row.slotSeconds, 1, 86400), loopSeconds: nullableNumber(row.loopSeconds, 1, 86400),
      coordinateStatus: needsReview ? "needs_review" : hasCoordinates ? (row.coordinateStatus === "station_reference" ? "station" : "provided") : "missing",
      coordinateNotes: [row.coordinateNote, ...sourceIssues.filter(issue => /coordinate|geograph|pin|location|landmark/.test(issue.id)).map(issue => issue.note)].filter(Boolean).join(" ") || null,
      sourceLat, sourceLng, mapMode, mapUrl: mapMode === "address_search" ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addressQuery)}` : null, photos, sourceIssues,
      photoStatus: photos.length ? "supplied" : "awaited", sheet: deckOnly ? null : sheetFacts(row, workbook!.file),
      // Station media name their station and line in the sheet; hoardings keep the bundled reading of their address.
      ...(row.station !== undefined && row.station !== null ? { station: row.station, railLines: row.railLines ?? [] } : {}),
      sourceReference: deckOnly ? { workbook: deck!.file, sheet: null, row: null, brochures, deckOnly: true } : { workbook: workbook!.file, sheet: workbook!.sheet!, row: workbook!.row!, cells: workbook!.cells, brochures },
    };
    return {
      id: `inv-${row.mediaCode}`, mediaCode: row.mediaCode,
      name: row.name, city: row.region, address: row.address, lat, lng,
      width: nullableNumber(row.width, 0.01, 10000), height: nullableNumber(row.height, 0.01, 10000),
      elevation: null, facing: null, format: row.format, ...sheetStatus(row),
      imageUrl: photos[0]?.url ?? null, modelUrl: null,
      sourceDataset: INVENTORY_DATASET_ID, sourceDigest: digest, sourceImportedAt: now,
      sourceMetadata: metadata, createdAt: now, updatedAt: now,
    };
  });
}

/** The sheet's rate and availability, dated the day AD Media supplied it. Nothing here is a live booking state. */
function sheetStatus(row: SourceSite) {
  const asOf = row.availability?.asOf ?? row.sourceAsOf ?? null;
  const rate = nullableNumber(row.rate, 1, 1e9);
  const status = row.availability?.status ?? "unconfirmed";
  return {
    rate, rateVerifiedAt: rate !== null && asOf ? asOf : null,
    status, availabilityVerifiedAt: status !== "unconfirmed" && asOf ? asOf : null,
  };
}
function sheetFacts(row: SourceSite, file: string): InventorySheetFacts | null {
  if (!row.availability && row.rate === undefined) return null;
  return {
    file, asOf: row.availability?.asOf ?? row.sourceAsOf ?? "", code: row.sheetCode ?? row.mediaCode, rateBasis: row.rateBasis ?? null,
    availabilityRaw: row.availability?.raw ?? "", availableFrom: row.availability?.from ?? null, availabilityNote: row.availability?.note ?? null,
    ...(row.components?.length ? { components: row.components } : {}), note: row.sheetNote ?? null, trains: row.trainCount ?? null,
  };
}

/** Rows for these media codes, read in slices: D1 binds at most 100 values per statement. */
async function rowsForCodes(codes: string[]) {
  const db = getDb(), found: Array<typeof sites.$inferSelect> = [];
  for (let start = 0; start < codes.length; start += 80) found.push(...await db.select().from(sites).where(inArray(sites.mediaCode, codes.slice(start, start + 80))).all());
  return found;
}

let digestPromise: Promise<string> | undefined;
export function inventoryDigest() {
  return digestPromise ??= crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(catalogueSource))).then(buffer => Array.from(new Uint8Array(buffer), byte => byte.toString(16).padStart(2, "0")).join(""));
}

export async function inventoryPreview() {
  const digest = await inventoryDigest();
  const rows = normalizedInventory(new Date().toISOString(), digest);
  const existing = await rowsForCodes(rows.map(row => row.mediaCode!));
  return {
    dataset: {
      id: INVENTORY_DATASET_ID, digest, total: rows.length,
      photoCount: new Set(rows.flatMap(row => row.sourceMetadata?.photos.map(photo => photo.url) ?? [])).size,
      flaggedCoordinates: rows.filter(row => row.sourceMetadata?.coordinateStatus === "needs_review").length,
    },
    pendingCount: rows.length - existing.length, existingCount: existing.length,
    issues: source.issues ?? [], documents: [],
  };
}

export async function importInventory(userId: string) {
  const now = new Date().toISOString(), digest = await inventoryDigest();
  const rows = normalizedInventory(now, digest), db = getDb();
  // Each statement stays below D1's binding limit. Unique media codes and stable
  // IDs make retries and concurrent requests safe, without overwriting edits.
  const inserts = rows.map(row => db.insert(sites).values(row).onConflictDoNothing().returning({ id: sites.id }));
  let inserted = 0;
  for (let start = 0; start < inserts.length; start += 20) {
    const batch = inserts.slice(start, start + 20);
    const results = await db.batch(batch as [typeof inserts[number], ...typeof inserts[number][]]);
    inserted += results.reduce((count, result) => count + result.length, 0);
  }
  // Rows already in the database from an earlier import: when nobody has edited their rate or availability
  // (still "On request" and unconfirmed), they take the sheet's rate, availability and notes. Edited rows are left alone.
  const fresh = new Map(rows.map(row => [row.mediaCode!, row]));
  const existing = await rowsForCodes([...fresh.keys()]);
  let refreshed = 0, photosAdded = 0;
  // v24: photographs AD Media sends later reach rows imported earlier, edited or not: source photos a row does not
  // have yet are added after its own (none is removed or reordered), and a row without a picture takes the first.
  const withPhotos = (old: typeof existing[number]) => {
    const have = old.sourceMetadata?.photos ?? [], known = new Set(have.map(photo => photo.url));
    const added = (fresh.get(old.mediaCode!)!.sourceMetadata?.photos ?? []).filter(photo => !known.has(photo.url));
    return { photos: [...have, ...added], added: added.length };
  };
  const refreshable = (old: typeof existing[number]) => old.sourceDigest !== digest && old.rate === null && old.status === "unconfirmed";
  const updates = existing.filter(refreshable).map(old => {
    const row = fresh.get(old.mediaCode!)!, meta = old.sourceMetadata ?? row.sourceMetadata!, { photos, added } = withPhotos(old);
    photosAdded += added;
    return db.update(sites).set({
      rate: row.rate, rateVerifiedAt: row.rateVerifiedAt, status: row.status, availabilityVerifiedAt: row.availabilityVerifiedAt,
      address: row.address, sourceDigest: digest, sourceImportedAt: now, updatedAt: now, imageUrl: old.imageUrl ?? photos[0]?.url ?? null,
      sourceMetadata: { ...meta, photos, sheet: row.sourceMetadata!.sheet, photoStatus: photos.length ? "supplied" : "awaited", sourceReference: row.sourceMetadata!.sourceReference },
    }).where(inArray(sites.id, [old.id]));
  });
  const photoOnly = existing.filter(old => !refreshable(old) && old.sourceDigest !== digest).flatMap(old => {
    const { photos, added } = withPhotos(old);
    if (!added) return [];
    photosAdded += added;
    const meta = old.sourceMetadata ?? fresh.get(old.mediaCode!)!.sourceMetadata!;
    return [db.update(sites).set({ imageUrl: old.imageUrl ?? photos[0].url, updatedAt: now, sourceMetadata: { ...meta, photos, photoStatus: "supplied" } }).where(inArray(sites.id, [old.id]))];
  });
  for (let start = 0; start < photoOnly.length; start += 20) {
    const batch = photoOnly.slice(start, start + 20);
    await db.batch(batch as [typeof photoOnly[number], ...typeof photoOnly[number][]]);
  }
  for (let start = 0; start < updates.length; start += 20) {
    const batch = updates.slice(start, start + 20);
    await db.batch(batch as [typeof updates[number], ...typeof updates[number][]]);
    refreshed += batch.length;
  }
  const skipped = rows.length - inserted - refreshed;
  await db.insert(inventoryImports).values({ id: crypto.randomUUID(), datasetId: INVENTORY_DATASET_ID, digest, importedBy: userId, inserted, skipped, createdAt: now }).run();
  return { inserted, refreshed, photosAdded, skipped, total: rows.length, datasetId: INVENTORY_DATASET_ID };
}
