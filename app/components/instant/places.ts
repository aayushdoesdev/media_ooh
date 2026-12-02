// v35: what the area research (app/data/area-knowledge.json, researched 20 Nov 2026) says about the places in a
// shortlist or a campaign plan, and a listing's facts in plain rows for "Details" and "Compare".
// Every figure shown carries its publisher and date. They are public estimates with their own definitions
// (passengers, footfall, vehicles), never AD Media's measurements, and they are never added together: no reach,
// impressions or audience number is made from them.
import { areaKeyFor, availabilityFor, codeOf, formatLabel, lightingLabel, pinNote, shortDate, sizeLabel, titleOf, type AreaKnowledge, type PublicSite } from '../market/model';
import { rateWords } from './search';

export type PlaceFigure = { value: string; what: string; publisher: string; date: string | null; url: string | null; corridor: boolean };
export type PlaceFact = { key: string | null; name: string; figure: PlaceFigure | null; codes: string[] };

let loading: Promise<AreaKnowledge> | null = null;
/** The area research. It is loaded the first time a shortlist or a plan needs it, not with every page. */
export function loadKnowledge(): Promise<AreaKnowledge> {
  loading ??= import('../../data/area-knowledge.json')
    .then(module => ((module as { default?: unknown }).default ?? module) as AreaKnowledge)
    .catch(error => { loading = null; throw error; });
  return loading;
}

/** The figure to show for a place: one published for the place itself first, then one for the wider road or line. */
export function placeFigure(key: string, knowledge: AreaKnowledge): PlaceFigure | null {
  const place = knowledge.places[key];
  if (!place?.traffic.length) return null;
  const figure = place.traffic.find(item => item.scope === 'site') ?? place.traffic[0], source = knowledge.sources[figure.source];
  if (!source) return null;
  return { value: figure.value, what: figure.what, publisher: source.publisher, date: source.date, url: source.url, corridor: figure.scope === 'corridor' };
}
/** "Swarajya, May 2026". */
export const figureSource = (figure: PlaceFigure) => `${figure.publisher}${figure.date ? `, ${figure.date}` : ''}`;
/** "6 lakh+ passengers a day (Swarajya, May 2026)"; a corridor figure says it is for the wider road or line. */
export const figureText = (figure: PlaceFigure) => `${figure.value} ${figure.what}${figure.corridor ? ' (the wider road or line, not this exact spot)' : ''} (${figureSource(figure)})`;

/** The places of these listings, in order of first appearance, each with its published figure when there is one. */
export function placesOf(sites: readonly PublicSite[], knowledge: AreaKnowledge | null): PlaceFact[] {
  const places = new Map<string, PlaceFact>();
  for (const site of sites) {
    const key = knowledge ? areaKeyFor(site, knowledge) : null;
    const name = key && knowledge ? knowledge.places[key].name : site.station ?? titleOf(site);
    const id = key ?? `name:${name.toLowerCase()}`;
    const place = places.get(id) ?? { key, name, figure: key && knowledge ? placeFigure(key, knowledge) : null, codes: [] };
    place.codes.push(codeOf(site));
    places.set(id, place);
  }
  return [...places.values()];
}

/** Where the rate comes from: AD Media's sheet (with its date), a later confirmation, or nobody yet. */
export function rateSource(site: PublicSite): string {
  if (site.rate == null) return 'AD Media quotes it';
  if (site.sheet && site.rateVerifiedAt === site.sheet.asOf) return `AD Media’s sheet, ${shortDate(site.sheet.asOf)}`;
  return site.rateVerifiedAt ? `Confirmed by AD Media, ${shortDate(site.rateVerifiedAt)}` : 'Rate not verified';
}

/** A listing's facts as label and value rows, in the same order everywhere (Details, Compare). Nothing is filled in. */
export function listingFacts(site: PublicSite, knowledge: AreaKnowledge | null): Array<[string, string]> {
  const boards = site.quantity && site.quantity > 1 ? `, ${site.quantity} ${site.format === 'station' ? 'boards' : 'units'}` : '';
  const key = knowledge ? areaKeyFor(site, knowledge) : null, figure = key && knowledge ? placeFigure(key, knowledge) : null;
  return [
    ['Media', `${formatLabel(site.format)}${site.mediaType && site.mediaType.toLowerCase() !== formatLabel(site.format).toLowerCase() ? `, ${site.mediaType}` : ''}`],
    ['Size', `${sizeLabel(site)}${boards}`],
    ['Lighting', lightingLabel(site.lighting)],
    ['Rate', `${rateWords(site)}. ${rateSource(site)}`],
    ['Plays', site.slotSeconds && site.loopSeconds ? `${site.slotSeconds} s slot every ${site.loopSeconds} s` : site.format === 'digital' ? 'Slot not supplied' : 'Not a screen, so no slot'],
    ['Availability', availabilityFor(site).label],
    ['Map pin', pinNote(site).text],
    // Named "daily figure", not footfall: some places have a passenger or vehicle count instead, and the value says which.
    ['Daily figure', figure ? figureText(figure) : knowledge ? 'No published daily figure for this place' : 'Loading the area research…'],
  ];
}
