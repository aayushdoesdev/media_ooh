// Railway stations of the Mumbai suburban network that the catalogue and the Stations and trains page refer to.
//
// This module is pure (no database, no validation library) so that the server, the browser
// and the tests all read the same rules. It says which lines a station is on and how its name
// is written in Marathi. It never says that AD Media holds media at a station: that comes only
// from the listings and from the administrator's settings.
//
// Line membership and Marathi names follow the public "List of Mumbai Suburban Railway
// stations" (see /credits). Stations are listed line by line, from the city end outwards,
// which is also the order the Stations and trains page shows them in.

export const RAIL_LINES = ["western", "central", "harbour", "trans-harbour", "port"] as const;
export type RailLine = (typeof RAIL_LINES)[number];

export const RAIL_LINE_NAME: Record<RailLine, string> = {
  western: "Western line", central: "Central line", harbour: "Harbour line",
  "trans-harbour": "Trans-Harbour line", port: "Port line",
};

export type StationEntry = { name: string; local: string; lines: RailLine[]; aliases?: string[] };

export const STATION_DIRECTORY: StationEntry[] = [
  // Western line
  { name: "Churchgate", local: "चर्चगेट", lines: ["western"] },
  { name: "Marine Lines", local: "मरीन लाइन्स", lines: ["western"] },
  { name: "Charni Road", local: "चर्नी रोड", lines: ["western"] },
  { name: "Grant Road", local: "ग्रँट रोड", lines: ["western"] },
  { name: "Mumbai Central", local: "मुंबई सेंट्रल", lines: ["western"] },
  { name: "Mahalaxmi", local: "महालक्ष्मी", lines: ["western"] },
  { name: "Lower Parel", local: "लोअर परळ", lines: ["western"] },
  { name: "Prabhadevi", local: "प्रभादेवी", lines: ["western"] },
  { name: "Dadar", local: "दादर", lines: ["western", "central"] },
  { name: "Matunga Road", local: "माटुंगा रोड", lines: ["western"] },
  { name: "Mahim", local: "माहिम", lines: ["western", "harbour"], aliases: ["Mahim Junction"] },
  { name: "Bandra", local: "वांद्रे", lines: ["western", "harbour"] },
  { name: "Bandra Terminus", local: "वांद्रे टर्मिनस", lines: ["western"] },
  { name: "Khar Road", local: "खार रोड", lines: ["western", "harbour"], aliases: ["Khar"] },
  { name: "Santacruz", local: "सांताक्रुझ", lines: ["western", "harbour"] },
  { name: "Vile Parle", local: "विलेपार्ले", lines: ["western", "harbour"] },
  { name: "Andheri", local: "अंधेरी", lines: ["western", "harbour"] },
  { name: "Jogeshwari", local: "जोगेश्वरी", lines: ["western", "harbour"] },
  { name: "Ram Mandir", local: "राम मंदिर", lines: ["western", "harbour"] },
  { name: "Goregaon", local: "गोरेगाव", lines: ["western", "harbour"] },
  { name: "Malad", local: "मालाड", lines: ["western"] },
  { name: "Kandivli", local: "कांदिवली", lines: ["western"], aliases: ["Kandivali"] },
  { name: "Borivali", local: "बोरीवली", lines: ["western"] },
  { name: "Dahisar", local: "दहिसर", lines: ["western"] },
  { name: "Mira Road", local: "मीरा रोड", lines: ["western"] },
  { name: "Bhayandar", local: "भाईंदर", lines: ["western"] },
  { name: "Naigaon", local: "नायगाव", lines: ["western"] },
  { name: "Vasai Road", local: "वसई रोड", lines: ["western"], aliases: ["Vasai"] },
  { name: "Nallasopara", local: "नालासोपारा", lines: ["western"] },
  { name: "Virar", local: "विरार", lines: ["western"] },
  { name: "Dahanu Road", local: "डहाणू रोड", lines: ["western"] },
  // Central line
  { name: "CSMT", local: "छत्रपती शिवाजी महाराज टर्मिनस", lines: ["central", "harbour"], aliases: ["C.S.M.T.", "C S M T", "Chhatrapati Shivaji Maharaj Terminus", "CST"] },
  { name: "Currey Road", local: "करी रोड", lines: ["central"], aliases: ["Curry Road"] },
  { name: "Matunga", local: "माटुंगा", lines: ["central"] },
  { name: "Kurla", local: "कुर्ला", lines: ["central", "harbour"] },
  { name: "Ghatkopar", local: "घाटकोपर", lines: ["central"] },
  { name: "Vikhroli", local: "विक्रोळी", lines: ["central"], aliases: ["Vikroli"] },
  { name: "Bhandup", local: "भांडुप", lines: ["central"] },
  { name: "Nahur", local: "नाहूर", lines: ["central"] },
  { name: "Mulund", local: "मुलुंड", lines: ["central"] },
  { name: "Thane", local: "ठाणे", lines: ["central", "trans-harbour"] },
  { name: "Diva", local: "दिवा", lines: ["central"], aliases: ["Diva Junction"] },
  { name: "Dombivli", local: "डोंबिवली", lines: ["central"], aliases: ["Dombivali"] },
  { name: "Kalyan", local: "कल्याण", lines: ["central"], aliases: ["Kalyan Junction"] },
  { name: "Titwala", local: "टिटवाळा", lines: ["central"] },
  { name: "Ambernath", local: "अंबरनाथ", lines: ["central"], aliases: ["Ambarnath"] },
  { name: "Badlapur", local: "बदलापूर", lines: ["central"] },
  { name: "Neral", local: "नेरळ", lines: ["central"], aliases: ["Neral Junction"] },
  // Harbour line
  { name: "Wadala Road", local: "वडाळा रोड", lines: ["harbour"], aliases: ["Wadala"] },
  { name: "Chunabhatti", local: "चुनाभट्टी", lines: ["harbour"] },
  { name: "Chembur", local: "चेंबूर", lines: ["harbour"] },
  { name: "Govandi", local: "गोवंडी", lines: ["harbour"] },
  { name: "Kharghar", local: "खारघर", lines: ["harbour"] },
  { name: "Mansarovar", local: "मानसरोवर", lines: ["harbour"] },
  { name: "Khandeshwar", local: "खांदेश्वर", lines: ["harbour"] },
  { name: "Panvel", local: "पनवेल", lines: ["harbour"] },
  // Trans-Harbour line
  { name: "Airoli", local: "ऐरोली", lines: ["trans-harbour"] },
  { name: "Rabale", local: "रबाळे", lines: ["trans-harbour"] },
  { name: "Ghansoli", local: "घणसोली", lines: ["trans-harbour"] },
  { name: "Koparkhairane", local: "कोपरखैरणे", lines: ["trans-harbour"], aliases: ["Kopar Khairane"] },
  { name: "Turbhe", local: "तुर्भे", lines: ["trans-harbour"] },
  // Port line
  { name: "Bamandongri", local: "बामणडोंगरी", lines: ["port"] },
  { name: "Kharkopar", local: "खारकोपर", lines: ["port"] },
  { name: "Dronagiri", local: "द्रोणागिरी", lines: ["port"] },
  // Pen (in the sheet as "Pen-Raigad", Konkan Railway) is beyond the suburban lines, so it is not listed here:
  // its listing keeps its own spelling and shows under "Other stations".
];

/** "Dadar Railway Station " and "dadar" are the same station. */
export function stationKey(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim()
    .replace(/\s+(railway\s+station|station|junction|jn)$/, "");
}

const byKey = new Map<string, StationEntry>();
STATION_DIRECTORY.forEach(entry => [entry.name, ...(entry.aliases ?? [])].forEach(label => byKey.set(stationKey(label), entry)));

export function findStation(name: string | null | undefined): StationEntry | null {
  return name ? byKey.get(stationKey(name)) ?? null : null;
}

/** The directory's spelling when the station is known; otherwise the typed name, tidied. */
export function cleanStationName(name: string): string {
  const known = findStation(name);
  return known ? known.name : name.replace(/\s+/g, " ").trim();
}

export function isRailLine(value: unknown): value is RailLine {
  return typeof value === "string" && (RAIL_LINES as readonly string[]).includes(value);
}

/** Keeps known lines, once each, in network order. */
export function cleanLines(values: unknown): RailLine[] {
  const given = Array.isArray(values) ? values.filter(isRailLine) : [];
  return RAIL_LINES.filter(line => given.includes(line));
}

export function defaultLines(name: string): RailLine[] {
  return findStation(name)?.lines ?? [];
}

function stationOrder(name: string): number {
  const known = findStation(name);
  return known ? STATION_DIRECTORY.indexOf(known) : STATION_DIRECTORY.length;
}

export type StationSummary = {
  name: string;
  /** Marathi name, only for stations in the directory. */
  local: string | null;
  lines: RailLine[];
  /** Listed media at this station, and how they split by format. */
  media: number; digital: number; static: number;
  /** True when the station is shown for enquiries only: no listing is online for it. */
  enquiryOnly: boolean;
};

/**
 * Stations for the Stations and trains page: every station that a listed site is tagged with, plus the
 * administrator's "enquiry only" stations that have no listing yet. Counts are counts of
 * listings and nothing more.
 */
export function summariseStations(
  sites: Array<{ station: string | null; railLines: RailLine[]; format: string }>,
  enquiryStations: Array<{ name: string; lines: RailLine[] }> = [],
): StationSummary[] {
  const stations = new Map<string, StationSummary>();
  for (const site of sites) {
    if (!site.station) continue;
    const key = stationKey(site.station);
    const entry = stations.get(key) ?? {
      name: cleanStationName(site.station), local: findStation(site.station)?.local ?? null,
      lines: [], media: 0, digital: 0, static: 0, enquiryOnly: false,
    };
    entry.media += 1;
    if (site.format === "digital") entry.digital += 1;
    if (site.format === "static") entry.static += 1;
    entry.lines = cleanLines([...entry.lines, ...site.railLines]);
    stations.set(key, entry);
  }
  for (const extra of enquiryStations) {
    const key = stationKey(extra.name);
    if (!key || stations.has(key)) continue;
    stations.set(key, {
      name: cleanStationName(extra.name), local: findStation(extra.name)?.local ?? null,
      lines: cleanLines(extra.lines), media: 0, digital: 0, static: 0, enquiryOnly: true,
    });
  }
  return [...stations.values()].sort((a, b) => stationOrder(a.name) - stationOrder(b.name) || a.name.localeCompare(b.name));
}

/** The line a station is grouped under on the Stations and trains page: its first line in network order. */
export function primaryLine(station: { lines: RailLine[] }): RailLine | null {
  return station.lines[0] ?? null;
}
