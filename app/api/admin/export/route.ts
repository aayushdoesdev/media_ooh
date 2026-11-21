import { getDb } from "../../../../db";
import { sites } from "../../../../db/schema";
import { presentSite } from "../../../lib/catalogue";
import { authenticated, route } from "../../../lib/http";
export const dynamic = "force-dynamic";

// Spreadsheet programs run cells that begin with = + - or @ as formulas. Site text is
// administrator- and source-supplied, so neutralise it before it reaches a spreadsheet.
function cell(value: unknown): string {
  if (value === null || value === undefined) return "";
  let text = String(value);
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export async function GET() { return route(async () => {
  await authenticated(true);
  const rows = (await getDb().select().from(sites).all()).map(presentSite)
    .sort((a, b) => (a.mediaCode ?? a.name).localeCompare(b.mediaCode ?? b.name));
  const columns: Array<[string, (site: ReturnType<typeof presentSite>) => unknown]> = [
    ["media_code", site => site.mediaCode], ["name", site => site.name], ["city", site => site.city], ["area", site => site.area],
    ["address", site => site.address], ["format", site => site.format], ["media_type", site => site.mediaType], ["lighting", site => site.lighting],
    ["width", site => site.width], ["height", site => site.height], ["dimension_unit", site => site.dimensionUnit],
    ["dimension_unit_inferred", site => site.dimensionUnitInferred ? "yes" : "no"], ["quantity", site => site.quantity], ["total_area_sqft", site => site.totalAreaSqft],
    ["resolution", site => site.resolution], ["slot_seconds", site => site.slotSeconds], ["loop_seconds", site => site.loopSeconds],
    ["lat", site => site.lat], ["lng", site => site.lng], ["coordinate_status", site => site.coordinateStatus], ["coordinates_verified_on", site => site.coordinatesVerifiedAt],
    ["heading_deg", site => site.headingDeg], ["facing", site => site.facing], ["elevation_ft", site => site.elevation],
    ["status", site => site.status], ["availability_verified_on", site => site.availabilityVerifiedAt],
    ["rate_inr_month", site => site.rate], ["rate_verified_on", site => site.rateVerifiedAt],
    ["photos", site => site.photos.length], ["updated_at", site => site.updatedAt],
    // Added in v12, at the end so that existing spreadsheets keep their column positions.
    ["railway_station", site => site.station], ["rail_lines", site => site.railLines.join(" / ")],
  ];
  const csv = [columns.map(([name]) => name).join(","), ...rows.map(site => columns.map(([, read]) => cell(read(site))).join(","))].join("\r\n") + "\r\n";
  return new Response("﻿" + csv, { headers: {
    "Content-Type": "text/csv; charset=utf-8", "Cache-Control": "private, no-store", "Vary": "Cookie", "X-Content-Type-Options": "nosniff",
    "Content-Disposition": `attachment; filename="ad-media-inventory-${new Date().toISOString().slice(0, 10)}.csv"`,
  } });
}); }
