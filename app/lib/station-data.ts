import stationSource from "../data/station-defaults.json";
import { cleanLines, cleanStationName, defaultLines, type RailLine } from "./stations";

// Which railway station a listing stands at.
//
// The supplied inventory has no "station" column. For the digital screens whose address is at or
// outside a station, the station was read from that address and bundled in station-defaults.json.
// An administrator's entry on the site always wins, including an explicit "not at a station".
const defaults = (stationSource as { sites: Record<string, string> }).sites ?? {};

export type StationInfo = { station: string | null; railLines: RailLine[]; stationSource: "admin" | "address" | null };

export function resolveStation(mediaCode: string | null | undefined, metadata: { station?: string | null; railLines?: string[] } | null | undefined): StationInfo {
  if (metadata && metadata.station !== undefined) {
    const station = metadata.station ? cleanStationName(metadata.station) : null;
    if (!station) return { station: null, railLines: [], stationSource: null };
    const chosen = cleanLines(metadata.railLines);
    return { station, railLines: chosen.length ? chosen : defaultLines(station), stationSource: "admin" };
  }
  const fallback = mediaCode ? defaults[mediaCode] : undefined;
  return fallback ? { station: fallback, railLines: defaultLines(fallback), stationSource: "address" } : { station: null, railLines: [], stationSource: null };
}

export const bundledStationCodes = Object.keys(defaults);
