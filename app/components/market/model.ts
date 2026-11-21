// Shared types and pure helpers for the public marketplace.
// Everything here describes what the server sent. Nothing fills in a missing value.

export type Quad = [[number, number], [number, number], [number, number], [number, number]];
export type PublicPhoto = { url: string; thumb?: string; caption: string; quad?: Quad; quadStatus?: 'draft' | 'confirmed' };
export type Block = { start: string; end: string; kind: 'booked' | 'hold' | 'maintenance' };
export type PublicSite = {
  id: string; mediaCode: string | null; name: string; area: string | null; city: string; address: string;
  format: string; mediaType: string | null; lighting: string | null; traffic: string | null;
  width: number | null; height: number | null; dimensionUnit: 'ft' | null; dimensionUnitInferred: boolean;
  totalAreaSqft: number | null; quantity: number | null; resolution: string | null; slotSeconds: number | null; loopSeconds: number | null;
  lat: number | null; lng: number | null; coordinateStatus: 'provided' | 'needs_review' | 'verified' | 'missing' | 'station'; coordinatesVerifiedAt: string | null; mapMode: 'pin' | 'address_search' | 'none'; mapUrl: string | null;
  elevation: number | null; facing: string | null; headingDeg: number | null;
  status: 'available' | 'booked' | 'maintenance' | 'unconfirmed'; availabilityVerifiedAt: string | null;
  rate: number | null; rateVerifiedAt: string | null;
  /** Railway station the medium stands at, when there is one. "address": read from the catalogue address; "admin": entered by AD Media. */
  station: string | null; railLines: string[]; stationSource: 'admin' | 'address' | null;
  photos: PublicPhoto[]; blocks: Block[]; hasSourceRecord: boolean; updatedAt: string;
  /** v20: "awaited" until AD Media supplies a photograph. */
  photoStatus?: 'supplied' | 'awaited';
  /** v20: AD Media's all-media sheet, in its own words (rate basis, availability cell, board sizes), and the day it was supplied. */
  sheet?: SheetFacts | null;
};
export type SheetFacts = {
  asOf: string; rateBasis: string | null; availabilityRaw: string; availableFrom: string | null; availabilityNote: string | null;
  components: Array<{ width: number | null; height: number | null; units: number | null; resolution?: string | null }>; note: string | null; trains: number | null; sheetCode: string | null;
};
export type MarketConfig = {
  map: { googleMapsKey: string | null; googleMapId: string | null; styleUrl: string };
  whatsapp: string | null; context: { endpoint: string; visitorFetch: boolean }; contact: { email: string; phone: string };
};

export const codeOf = (site: PublicSite) => site.mediaCode || site.id;
export const sitePath = (site: PublicSite) => `/explore/${encodeURIComponent(codeOf(site))}`;
export const titleOf = (site: PublicSite) => site.area || site.name;

/** "NAVI MUMBAI" -> "Navi Mumbai". Only the letter case changes; the source wording stays. */
export function regionLabel(value: string): string {
  return value.toLowerCase().replace(/(^|[\s-])([a-z])/g, (_, gap: string, letter: string) => gap + letter.toUpperCase()).replace(/\s-\s/g, ' – ');
}
export function formatLabel(format: string): string {
  return ({ digital: 'Digital screen', static: 'Hoarding', unipole: 'Unipole', transit: 'Train media', station: 'Station media', activation: 'Promotion space', street: 'Bus shelter & street' } as Record<string, string>)[format] ?? 'Outdoor media';
}
/** v20: the media families a visitor can filter by, in the order the home page presents them. */
export const FORMAT_FILTERS: Array<[string, string]> = [['static', 'Hoardings'], ['digital', 'Digital'], ['station', 'Station'], ['transit', 'Train'], ['street', 'Bus shelter'], ['activation', 'Promotion']];
/** Roadside formats have a 3D road tour and a photo mockup; the others are shown by photograph and map. */
export const isRoadside = (site: PublicSite) => site.format === 'static' || site.format === 'digital';
/** "₹6,500 per board, per month": the sheet's rate with its basis. */
export function rateLabel(site: PublicSite): string {
  if (site.rate == null) return 'On request';
  return `${money(site.rate)} ${site.sheet?.rateBasis ?? 'per month'}`;
}
/** "14 × 6.5×3 + 20 × 3×2": the boards of a package, as the sheet lists them. */
export function componentsLabel(site: PublicSite): string | null {
  const parts = site.sheet?.components ?? [];
  if (parts.length < 2) return null;
  return parts.map(part => `${part.units ?? '?'} × ${part.width ?? '?'}×${part.height ?? '?'}${part.resolution ? ` (${part.resolution})` : ''}`).join(' + ');
}
export function lightingLabel(lighting: string | null): string {
  if (!lighting) return 'Not supplied';
  return ({ led: 'LED', front_lit: 'Front-lit', non_lit: 'Non-lit', back_lit: 'Back-lit' } as Record<string, string>)[lighting] ?? lighting.replaceAll('_', ' ');
}
export function sizeLabel(site: PublicSite): string {
  if (site.width == null || site.height == null) return 'Size not supplied';
  return `${site.width} × ${site.height}${site.dimensionUnit ? ` ${site.dimensionUnit}` : ''}`;
}
/** One face, width × height. A calculation from the catalogue dimensions, not a separate source figure. */
export function faceArea(site: PublicSite): number | null {
  return site.width != null && site.height != null ? Math.round(site.width * site.height) : null;
}
export const SIZE_BANDS = [
  { id: 'compact', label: 'Up to 150 sq ft', min: 0, max: 150 },
  { id: 'medium', label: '150 – 600 sq ft', min: 150, max: 600 },
  { id: 'large', label: '600 – 1,600 sq ft', min: 600, max: 1600 },
  { id: 'landmark', label: 'Over 1,600 sq ft', min: 1600, max: Infinity },
] as const;
export function sizeBand(site: PublicSite): string | null {
  const area = faceArea(site);
  if (area == null) return null;
  return SIZE_BANDS.find(band => area > band.min && area <= band.max)?.id ?? SIZE_BANDS[0].id;
}
export function money(value: number): string { return `₹${Math.round(value).toLocaleString('en-IN')}`; }
export function shortDate(value: string | null | undefined): string {
  if (!value) return '';
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00Z` : value);
  return Number.isNaN(+date) ? '' : date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}
export function todayInIndia(): string { return new Date(Date.now() + 5.5 * 3600000).toISOString().slice(0, 10); }
export function addDays(day: string, count: number): string { return new Date(Date.parse(`${day}T00:00:00Z`) + count * 86400000).toISOString().slice(0, 10); }
export function daysInclusive(start: string, end: string): number { return Math.round((Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / 86400000) + 1; }

export type Availability = {
  state: 'available' | 'booked' | 'hold' | 'maintenance' | 'unconfirmed';
  label: string; detail: string; blocks: Block[];
};
/**
 * What can honestly be said about a site for a date range (or in general when no dates are chosen).
 * "Available" appears only when the team has marked it so; absence of a booking is not availability.
 */
export function availabilityFor(site: PublicSite, start?: string | null, end?: string | null): Availability {
  const ranged = Boolean(start && end);
  const blocks = ranged ? site.blocks.filter(block => block.start <= end! && start! <= block.end) : [];
  const digital = site.format === 'digital';
  const find = (kind: Block['kind']) => blocks.find(block => block.kind === kind);
  const span = (block: Block) => `${shortDate(block.start)} – ${shortDate(block.end)}`;
  let hit = find('booked');
  if (hit) return { state: 'booked', label: digital ? 'Booked slots on these dates' : 'Booked on these dates', blocks, detail: `Marked booked ${span(hit)}.${digital ? ' Screens carry several advertisers per loop — ask about remaining slots.' : ' Ask the team about other dates.'}` };
  hit = find('maintenance');
  if (hit) return { state: 'maintenance', label: 'Maintenance on these dates', blocks, detail: `Marked for maintenance ${span(hit)}.` };
  hit = find('hold');
  if (hit) return { state: 'hold', label: 'On hold on these dates', blocks, detail: `Another enquiry holds ${span(hit)}. A hold is not a booking.` };
  const fromSheet = Boolean(site.sheet && site.availabilityVerifiedAt && site.availabilityVerifiedAt === site.sheet.asOf);
  const checked = fromSheet ? ` From AD Media's inventory sheet of ${shortDate(site.sheet!.asOf)}${site.sheet!.availabilityRaw ? ` ("${site.sheet!.availabilityRaw}")` : ''}.` : site.availabilityVerifiedAt ? ` Checked by AD Media on ${shortDate(site.availabilityVerifiedAt)}.` : '';
  const from = fromSheet ? site.sheet!.availableFrom : null;
  if (site.status === 'available') return { state: 'available', label: ranged ? 'No booking marked for these dates' : 'Marked available', blocks, detail: `The team lists this site as available.${checked} Your enquiry confirms the dates.` };
  if (site.status === 'booked' && from) {
    if (ranged && start! >= from) return { state: 'available', label: 'Free from ' + shortDate(from), blocks, detail: `The sheet lists it as booked until ${shortDate(from)}.${checked} Your enquiry confirms the dates.` };
    return { state: 'booked', label: `Booked · free from ${shortDate(from)}`, blocks, detail: `The team lists this site as booked until ${shortDate(from)}.${checked} Ask about those dates.` };
  }
  if (site.status === 'booked') return { state: 'booked', label: site.sheet?.availabilityNote === 'Blocked' ? 'Blocked' : 'Currently booked', blocks, detail: `The team lists this site as ${site.sheet?.availabilityNote === 'Blocked' ? 'blocked' : 'booked'}.${checked} Ask about the next free dates.` };
  if (site.status === 'maintenance') return { state: 'maintenance', label: 'Under maintenance', blocks, detail: `The team lists this site as under maintenance.${checked}` };
  return { state: 'unconfirmed', label: 'Availability unconfirmed', blocks, detail: 'Availability is not published for this site yet. The team confirms it when you enquire.' };
}

/** Free-text match across the fields a planner would type. */
export function matchesQuery(site: PublicSite, query: string): boolean {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return true;
  const text = `${site.name} ${site.area ?? ''} ${site.city} ${site.address} ${site.mediaCode ?? ''} ${site.mediaType ?? ''} ${formatLabel(site.format)} ${site.station ? `${site.station} station` : ''}`.toLowerCase();
  return terms.every(term => text.includes(term));
}

/** Stations that have listed media, with their counts, in the order the catalogue returns them. */
export function stationOptions(sites: PublicSite[]): Array<{ id: string; label: string; count: number }> {
  const counts = new Map<string, number>();
  for (const site of sites) if (site.station) counts.set(site.station, (counts.get(site.station) ?? 0) + 1);
  return [...counts].map(([id, count]) => ({ id, label: id, count })).sort((a, b) => a.label.localeCompare(b.label));
}

export type PinGroup = { key: string; lat: number; lng: number; sites: PublicSite[]; review: boolean };
/** Sites that share one source pin are shown as a single marker; the catalogue has 18 such groups. */
export function groupByPin(sites: PublicSite[]): PinGroup[] {
  const groups = new Map<string, PinGroup>();
  for (const site of sites) {
    if (site.lat == null || site.lng == null) continue;
    const key = `${site.lat.toFixed(5)},${site.lng.toFixed(5)}`;
    const group = groups.get(key) ?? { key, lat: site.lat, lng: site.lng, sites: [], review: false };
    group.sites.push(site); group.review ||= site.mapMode === 'address_search';
    groups.set(key, group);
  }
  return [...groups.values()];
}
export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const rad = Math.PI / 180, dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}
export function pinNote(site: PublicSite): { kind: 'verified' | 'catalogue' | 'review' | 'missing'; text: string } {
  if (site.mapMode === 'none') return { kind: 'missing', text: 'Runs on the line, no fixed place' };
  if (site.lat == null || site.lng == null) return { kind: 'missing', text: site.coordinateStatus === 'needs_review' ? 'Map pin under review' : 'No map pin supplied' };
  if (site.coordinateStatus === 'verified') return { kind: 'verified', text: 'Map pin verified' };
  if (site.coordinateStatus === 'station') return { kind: 'catalogue', text: 'Station location, from the sheet' };
  if (site.mapMode === 'address_search') return { kind: 'review', text: 'Map pin under review' };
  return { kind: 'catalogue', text: 'Source map pin, unverified' };
}

/**
 * "16 : 9" for a shape. Whole numbers are used only when they describe it almost exactly
 * (within 0.4%), so 1.91 stays "1.91 : 1" instead of becoming a misleading "2 : 1".
 */
export function ratioLabel(aspect: number): string {
  if (!Number.isFinite(aspect) || aspect <= 0) return '';
  const portrait = aspect < 1, value = portrait ? 1 / aspect : aspect;
  for (let denominator = 1; denominator <= 10; denominator++) {
    const numerator = Math.round(value * denominator);
    if (numerator <= 30 && Math.abs(numerator / denominator - value) / value < 0.004) return portrait ? `${denominator} : ${numerator}` : `${numerator} : ${denominator}`;
  }
  return portrait ? `1 : ${value.toFixed(2)}` : `${value.toFixed(2)} : 1`;
}
/** How a piece of artwork relates to a display face. Null when either size is unknown. */
export function artworkFit(faceWidth: number | null, faceHeight: number | null, artWidth: number, artHeight: number): { matches: boolean; face: string; artwork: string; croppedPercent: number } | null {
  if (!faceWidth || !faceHeight || !artWidth || !artHeight) return null;
  const face = faceWidth / faceHeight, artwork = artWidth / artHeight;
  const cropped = 1 - Math.min(face / artwork, artwork / face);
  return { matches: cropped < 0.04, face: ratioLabel(face), artwork: ratioLabel(artwork), croppedPercent: Math.round(cropped * 100) };
}

// ---------------------------------------------------------------------------
// Perspective mapping for the real-photo mockup
// ---------------------------------------------------------------------------
/** 3×3 homography (row-major, h33 = 1) taking the unit-free source corners to the destination corners. */
export function homography(source: [number, number][], destination: [number, number][]): number[] | null {
  const rows: number[][] = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = source[i], [u, v] = destination[i];
    rows.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]);
  }
  for (let column = 0; column < 8; column++) {
    let pivot = column;
    for (let row = column + 1; row < 8; row++) if (Math.abs(rows[row][column]) > Math.abs(rows[pivot][column])) pivot = row;
    if (Math.abs(rows[pivot][column]) < 1e-10) return null;
    [rows[column], rows[pivot]] = [rows[pivot], rows[column]];
    for (let row = 0; row < 8; row++) {
      if (row === column) continue;
      const factor = rows[row][column] / rows[column][column];
      for (let k = column; k < 9; k++) rows[row][k] -= factor * rows[column][k];
    }
  }
  return [...rows.map((row, index) => row[8] / row[index]), 1];
}
export function applyHomography(h: number[], x: number, y: number): [number, number] {
  const w = h[6] * x + h[7] * y + h[8];
  return [(h[0] * x + h[1] * y + h[2]) / w, (h[3] * x + h[4] * y + h[5]) / w];
}
/** CSS matrix3d() for an element of size w × h (transform-origin 0 0) so its corners land on `quad` (pixels). */
export function cssMatrix(width: number, height: number, quad: [number, number][]): string | null {
  const h = homography([[0, 0], [width, 0], [width, height], [0, height]], quad);
  if (!h) return null;
  return `matrix3d(${[h[0], h[3], 0, h[6], h[1], h[4], 0, h[7], 0, 0, 1, 0, h[2], h[5], 0, h[8]].map(value => Number(value.toFixed(10))).join(',')})`;
}
/** A marked face should be a sensible convex quadrilateral; anything else is not offered for mockups. */
export function quadIsUsable(quad: Quad | undefined | null): quad is Quad {
  if (!quad || quad.length !== 4) return false;
  let sign = 0;
  for (let i = 0; i < 4; i++) {
    const [ax, ay] = quad[i], [bx, by] = quad[(i + 1) % 4], [cx, cy] = quad[(i + 2) % 4];
    const cross = (bx - ax) * (cy - by) - (by - ay) * (cx - bx);
    if (Math.abs(cross) < 1e-6) return false;
    if (sign && Math.sign(cross) !== sign) return false;
    sign = Math.sign(cross);
  }
  return true;
}

/** v25: the "Area knowledge" researched for each place: audience, published daily figures with their source, and crowd pullers.
 * Figures are public estimates with their own definitions and dates, never AD Media measurements. */
export type AreaFigure = { value: string; what: string; source: string; scope: 'site' | 'corridor' };
export type AreaPlace = { name: string; profile: string; audience: string; traffic: AreaFigure[]; crowd: string[] };
export type AreaKnowledge = {
  researchedOn: string; note: string;
  sources: Record<string, { publisher: string; date: string | null; url: string | null }>;
  aliases: Record<string, string>; places: Record<string, AreaPlace>;
};
export const placeSlug = (text: string) => text.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
/** Which researched place a listing belongs to: trains by their line, station media by their station, roadside media by their area. */
export function areaKeyFor(site: Pick<PublicSite, 'format' | 'station' | 'area' | 'name'>, knowledge: Pick<AreaKnowledge, 'aliases' | 'places'>): string | null {
  const resolve = (text: string | null | undefined): string | null => {
    if (!text) return null;
    const slug = placeSlug(text.split(/\s[—–-]\s|[·,(]/)[0]);
    const key = knowledge.aliases[slug] ?? slug;
    if (knowledge.places[key]) return key;
    // "Vasai West Manikpur": the place is Vasai Road; "Western line" style names drop their last word to reach the alias.
    if (key.startsWith('vasai') && knowledge.places['vasai-road']) return 'vasai-road';
    const head = knowledge.aliases[key.split('-')[0]];
    return site.format === 'transit' && head && knowledge.places[head] ? head : null;
  };
  return site.format === 'transit' ? resolve(site.area) ?? resolve(site.name) : resolve(site.station) ?? resolve(site.area);
}
