import { sql } from "drizzle-orm";
// v40 (Vercel + Neon port): Postgres. The tables, columns and rules are the ones the SQLite (Cloudflare D1) schema had;
// true/false columns are booleans, JSON columns are jsonb, and decimals are double precision. Dates stay ISO text, as before.
import { boolean, check, doublePrecision, index, integer, jsonb, pgTable, primaryKey, text, uniqueIndex } from "drizzle-orm/pg-core";

export const adminOwner = pgTable("admin_owner", {
  id: integer("id").primaryKey(),
  userId: text("user_id").notNull().unique(),
  createdAt: text("created_at").notNull(),
}, (t) => [check("admin_singleton", sql`${t.id} = 1`)]);

export const enquiries = pgTable("enquiries", {
  id: text("id").primaryKey(), name: text("name").notNull(), email: text("email").notNull(),
  phone: text("phone"), service: text("service").notNull(), message: text("message").notNull(),
  // Optional campaign brief from the home page form (v12). Null for plain contact enquiries.
  brief: jsonb("brief").$type<EnquiryBrief>(),
  privacyConsent: boolean("privacy_consent").notNull(),
  privacyVersion: text("privacy_version").notNull(), createdAt: text("created_at").notNull(),
}, (t) => [
  index("enquiries_created_idx").on(t.createdAt, t.id),
  index("enquiries_email_created_idx").on(t.email, t.createdAt),
  check("enquiries_consent_required", sql`${t.privacyConsent} = true`),
]);

/** What a visitor may add to an enquiry so the team can recommend media. Every field is optional. */
export type EnquiryBrief = {
  company?: string; objective?: string; audience?: string; areas?: string;
  formats?: string[]; budget?: string; startDate?: string; endDate?: string;
  /** v34: a one-time message on a digital screen ("Book a Moment"). */
  moment?: { ref: string; template: string; message: string; from?: string; screen?: string; screenTitle?: string; date: string; window: string };
};

export const files = pgTable("files", {
  id: text("id").primaryKey(), objectKey: text("object_key").notNull().unique(),
  name: text("name").notNull(), mimeType: text("mime_type").notNull(), size: integer("size").notNull(),
  uploadedBy: text("uploaded_by").notNull(), createdAt: text("created_at").notNull(),
});

export const sites = pgTable("sites", {
  id: text("id").primaryKey(), name: text("name").notNull(), city: text("city").notNull(),
  address: text("address").notNull(), lat: doublePrecision("lat"), lng: doublePrecision("lng"),
  width: doublePrecision("width"), height: doublePrecision("height"), elevation: doublePrecision("elevation"),
  facing: text("facing"), format: text("format").notNull(), status: text("status").notNull(),
  imageUrl: text("image_url"), modelUrl: text("model_url"), rate: doublePrecision("rate"),
  mediaCode: text("media_code").unique(), sourceDataset: text("source_dataset"), sourceDigest: text("source_digest"),
  sourceImportedAt: text("source_imported_at"), sourceMetadata: jsonb("source_metadata").$type<InventoryMetadata>(),
  // Marketplace additions (v11). All nullable: nothing is assumed until an administrator supplies it.
  // headingDeg is the compass bearing the display face points towards (0 = north, 90 = east).
  headingDeg: doublePrecision("heading_deg"), rateVerifiedAt: text("rate_verified_at"),
  availabilityVerifiedAt: text("availability_verified_at"), coordinatesVerifiedAt: text("coordinates_verified_at"),
  createdAt: text("created_at").notNull(), updatedAt: text("updated_at").notNull(),
}, (t) => [index("sites_status_idx").on(t.status)]);

/** Display-face corners in the photograph, normalised 0..1: top-left, top-right, bottom-right, bottom-left. */
export type PhotoQuad = [[number, number], [number, number], [number, number], [number, number]];
export type InventoryPhoto = {
  url: string; thumb?: string; caption: string; sourceFile: string; sourceSlide: number | null;
  quad?: PhotoQuad; quadStatus?: "draft" | "confirmed" | "off";
};
export type InventoryMetadata = {
  area: string | null; mediaType: string | null; lighting: string | null; traffic: string | null;
  quantity: number | null; totalAreaSqft: number | null; dimensionUnit: "ft" | null; dimensionUnitInferred: boolean;
  resolution: string | null; slotSeconds: number | null; loopSeconds: number | null;
  coordinateStatus: "provided" | "needs_review" | "verified" | "missing" | "station"; coordinateNotes: string | null;
  sourceLat: number | null; sourceLng: number | null; mapUrl: string | null; mapMode: "pin" | "address_search" | "none"; photos: InventoryPhoto[];
  /** v20: whether AD Media has supplied a photograph yet ("awaited" listings are flagged for them). */
  photoStatus?: "supplied" | "awaited";
  /**
   * v20: what AD Media's all-media sheet says, kept in its own words: the rate's basis, the availability cell and the
   * day the sheet was supplied, plus the board sizes of multi-board packages (FOB, train panels).
   */
  sheet?: InventorySheetFacts | null;
  /**
   * Railway station this medium stands at (v12). Absent: the administrator has not decided, so the
   * bundled reading of the catalogue address applies. Null: the administrator says "not at a station".
   */
  station?: string | null; railLines?: string[];
  sourceIssues: Array<{ id: string; note: string }>;
  /** Null for locations an administrator added by hand; imported rows always keep their workbook reference. */
  // v24: a place only AD Media's decks list has a deck slide instead of a sheet row (deckOnly, sheet and row null).
  sourceReference: { workbook: string; sheet: string | null; row: number | null; cells?: Record<string, string>; brochures: Array<{ file: string; slide: number }>; deckOnly?: boolean } | null;
};

export type InventorySheetFacts = {
  file: string; asOf: string; code: string; rateBasis: string | null;
  availabilityRaw: string; availableFrom: string | null; availabilityNote: string | null;
  components?: Array<{ width: number | null; height: number | null; units: number | null; resolution?: string | null }>;
  note?: string | null; trains?: number | null;
};

export const inventoryImports = pgTable("inventory_imports", {
  id: text("id").primaryKey(), datasetId: text("dataset_id").notNull(), digest: text("digest").notNull(),
  importedBy: text("imported_by").notNull(), inserted: integer("inserted").notNull(), skipped: integer("skipped").notNull(),
  createdAt: text("created_at").notNull(),
}, (t) => [index("inventory_imports_dataset_idx").on(t.datasetId, t.createdAt)]);

export const shortlist = pgTable("shortlist", {
  userId: text("user_id").notNull(), siteId: text("site_id").notNull(), createdAt: text("created_at").notNull(),
}, (t) => [primaryKey({ columns: [t.userId, t.siteId] })]);

export const proposals = pgTable("proposals", {
  id: text("id").primaryKey(), userId: text("user_id").notNull(), title: text("title").notNull(),
  company: text("company").notNull(), startDate: text("start_date").notNull(), endDate: text("end_date").notNull(),
  budget: doublePrecision("budget"), message: text("message").notNull(), siteIds: jsonb("site_ids").$type<string[]>().notNull(),
  status: text("status").notNull().default("submitted"), createdAt: text("created_at").notNull(),
}, (t) => [index("proposals_user_idx").on(t.userId)]);

export const cameras = pgTable("cameras", {
  id: text("id").primaryKey(), siteId: text("site_id").notNull().references(() => sites.id),
  name: text("name").notNull(), externalId: text("external_id").notNull().unique(),
  createdAt: text("created_at").notNull(), lastSeenAt: text("last_seen_at"), lastCapturedAt: text("last_captured_at"),
}, (t) => [index("cameras_site_idx").on(t.siteId)]);

export const trafficEvents = pgTable("traffic_events", {
  id: text("id").primaryKey(), eventId: text("event_id").notNull(), cameraId: text("camera_id").notNull().references(() => cameras.id),
  direction: text("direction").notNull(), intervalStart: text("interval_start").notNull(), intervalEnd: text("interval_end").notNull(),
  minute: text("minute").notNull(), receivedAt: text("received_at").notNull(), payloadHash: text("payload_hash").notNull(),
  car: integer("car").notNull(), motorcycle: integer("motorcycle").notNull(), bus: integer("bus").notNull(),
  truck: integer("truck").notNull(), autoRickshaw: integer("auto_rickshaw").notNull(), bicycle: integer("bicycle").notNull(), other: integer("other").notNull(),
}, (t) => [
  uniqueIndex("traffic_event_dedupe").on(t.cameraId, t.eventId),
  uniqueIndex("traffic_interval_dedupe").on(t.cameraId, t.direction, t.intervalStart, t.intervalEnd),
  index("traffic_interval_idx").on(t.intervalStart),
  check("traffic_nonnegative_counts", sql`${t.car} >= 0 AND ${t.motorcycle} >= 0 AND ${t.bus} >= 0 AND ${t.truck} >= 0 AND ${t.autoRickshaw} >= 0 AND ${t.bicycle} >= 0 AND ${t.other} >= 0`),
]);

// ---------------------------------------------------------------------------
// Marketplace (v11)
// ---------------------------------------------------------------------------

/** Administrator-entered date ranges in which a site cannot be offered. Inclusive calendar dates. */
export const availabilityBlocks = pgTable("availability_blocks", {
  id: text("id").primaryKey(), siteId: text("site_id").notNull().references(() => sites.id),
  startDate: text("start_date").notNull(), endDate: text("end_date").notNull(),
  kind: text("kind").notNull(), note: text("note"),
  createdBy: text("created_by").notNull(), createdAt: text("created_at").notNull(),
}, (t) => [
  index("availability_site_idx").on(t.siteId, t.startDate),
  check("availability_range", sql`${t.endDate} >= ${t.startDate}`),
  check("availability_kind", sql`${t.kind} IN ('booked', 'hold', 'maintenance')`),
]);

/** Public booking enquiries. An enquiry never reserves inventory. */
export const bookingRequests = pgTable("booking_requests", {
  id: text("id").primaryKey(), reference: text("reference").notNull().unique(),
  name: text("name").notNull(), company: text("company"), email: text("email").notNull(), phone: text("phone"),
  startDate: text("start_date").notNull(), endDate: text("end_date").notNull(),
  siteIds: jsonb("site_ids").$type<string[]>().notNull(),
  siteCodes: jsonb("site_codes").$type<string[]>().notNull(),
  message: text("message").notNull().default(""), status: text("status").notNull().default("new"),
  adminNote: text("admin_note"), userId: text("user_id"),
  privacyConsent: boolean("privacy_consent").notNull(), privacyVersion: text("privacy_version").notNull(),
  createdAt: text("created_at").notNull(), updatedAt: text("updated_at").notNull(),
}, (t) => [
  index("booking_created_idx").on(t.createdAt, t.id),
  index("booking_email_created_idx").on(t.email, t.createdAt),
  check("booking_consent_required", sql`${t.privacyConsent} = true`),
  check("booking_range", sql`${t.endDate} >= ${t.startDate}`),
]);

/** Small administrator-managed configuration (map key, WhatsApp number). Never holds server secrets. */
export const appSettings = pgTable("app_settings", {
  key: text("key").primaryKey(), value: jsonb("value").$type<unknown>().notNull(),
  updatedBy: text("updated_by").notNull(), updatedAt: text("updated_at").notNull(),
});

/** Cached road/building context around a coordinate, saved by the administrator from OpenStreetMap. */
export const siteContexts = pgTable("site_contexts", {
  key: text("key").primaryKey(), lat: doublePrecision("lat").notNull(), lng: doublePrecision("lng").notNull(),
  radius: integer("radius").notNull(), payload: text("payload").notNull(), bytes: integer("bytes").notNull(),
  source: text("source").notNull(), fetchedAt: text("fetched_at").notNull(),
  savedBy: text("saved_by").notNull(), savedAt: text("saved_at").notNull(),
});
