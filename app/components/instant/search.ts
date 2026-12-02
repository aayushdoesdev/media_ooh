// v34: Instant in search mode. No AI model runs here: the visitor's words are matched against AD Media's own catalogue
// (place, media type, a monthly budget, an occasion) and the best-fitting listings come back with the reason for each.
// The AI agent (agent.ts, v35) is asked first; when it does not answer, this file answers, and the panel that shows a
// shortlist does not change. Nothing is invented: every pick is a catalogue listing, and a rate or a photograph is
// mentioned only when the catalogue has one.
// v35: a conversation. A follow-up ("only digital", "in Thane", "under 1 lakh") keeps what the request before it said;
// the refinement chips (Cheaper, Bigger, Only digital, Add stations, Near me) change the last request in a stated way;
// "near me" sorts listings that have a usable map pin by their distance from the visitor, whose position stays in the
// page (never stored or sent); and a media code ("ADM-TH-001") asks about that one listing.
import { codeOf, distanceKm, faceArea, formatLabel, money, regionLabel, titleOf, type PublicSite } from '../market/model';
import { isTemplate, type MomentTemplate } from './moments';

export type InstantIntent = 'moment' | 'campaign' | 'browse';
/** A position on the map. The visitor's own is kept in the page only. */
export type Spot = { lat: number; lng: number };
export type InstantSort = 'best' | 'cheap' | 'big' | 'near';
export type InstantQuery = {
  text: string; intent: InstantIntent; template: MomentTemplate | null;
  formats: string[]; places: string[]; budget: number | null;
  /** v35: the budget is a cap set by the "Cheaper" chip, not a figure the visitor gave. */
  capped?: boolean;
  /** v35: only faces larger than this many square feet ("Bigger"). */
  minArea?: number | null;
  /** v35: the visitor's position, for "Near me". */
  near?: Spot | null;
  /** v35: the words asked for listings near the visitor, and no position is known yet. */
  wantsNear?: boolean;
  sort?: InstantSort;
  /** v35: listings named by their media code. */
  codes?: string[];
  /** v35: what a follow-up kept from the request before it, in words. */
  kept?: string[];
};
export type InstantPick = { site: PublicSite; score: number; why: string[]; distance?: number | null };
export type InstantAnswer = { query: InstantQuery; picks: InstantPick[]; said: string; understood: string[]; considered: number };

const TEMPLATE_WORDS: Array<[MomentTemplate, RegExp]> = [
  ['birthday', /\b(birth\s?day|b['’]?day|bday|janamdin|janmadin|turns?\s+\d{1,2})\b/],
  ['anniversary', /\b(anniversar\w*|wedding|shaadi|saalgirah|engagement|proposal|propose)\b/],
  ['launch', /\b(opening|open(s|ed)?\s+(now|today|soon)|now\s+open|launch\w*|inaugurat\w*|new\s+(shop|store|cafe|caf[eé]|salon|showroom|outlet|branch|clinic|restaurant))\b/],
  ['shoutout', /\b(thank(s| you)?|congrat\w*|welcome|well\s+done|proud|best\s+wishes|good\s+luck|shout\s?-?out|farewell|retire\w*)\b/],
];
const FORMAT_WORDS: Array<[string, RegExp]> = [
  ['digital', /\b(digital|screens?|led|dooh|video\s?wall)\b/],
  ['static', /\b(hoardings?|billboards?|banners?|unipoles?|gantr(y|ies))\b/],
  ['station', /\b(stations?|platforms?|fob|foot\s?over\s?bridge|railway)\b/],
  ['transit', /\b(trains?|locals?|coach(es)?|wraps?)\b/],
  ['street', /\b(bus(es)?|shelters?|bqs|kiosks?|street|poles?)\b/],
  ['activation', /\b(activations?|stalls?|sampling|promotions?|canop(y|ies))\b/],
];
const CAMPAIGN_WORDS = /\b(campaign|brand|awareness|month|months|weeks?|product|offer|sale|footfall|reach|audience|plan|budget)\b/;
const NEAR_WORDS = /\b(near\s?me|nearby|near\s?by|close\s+to\s+me|around\s+me|closest|nearest)\b/;
/** How each media type is named in a sentence, plural. The words read back to the same type. */
export const FORMAT_PLURAL: Record<string, string> = { digital: 'Digital screens', static: 'Hoardings', station: 'Station media', transit: 'Train media', street: 'Bus shelters', activation: 'Promotion spaces' };
// Words of a place name that say nothing about which place it is.
const PLACE_NOISE = new Set(['road', 'station', 'east', 'west', 'north', 'south', 'near', 'opposite', 'junction', 'naka', 'nagar', 'city', 'main', 'side', 'gate', 'bridge', 'highway', 'express', 'media', 'screens', 'screen', 'platform', 'foot', 'over', 'entry', 'exit', 'towards', 'facing', 'from', 'with', 'this', 'that', 'shilroad']);
export const plain = (text: string) => text.toLowerCase().normalize('NFKD').replace(/[^a-z0-9₹.\s]+/g, ' ').replace(/\s+/g, ' ').trim();

/** A word that names a kind of media ("hoardings", "screen"), which some listings carry in their area's name. */
const mediaWord = (word: string) => FORMAT_WORDS.some(([, pattern]) => pattern.test(word));
/** Every word (four letters or more) that names a place in the catalogue: areas, stations, regions. v36: kept per
 *  catalogue, since a plan reads it each time it is made. */
const placeWordsMade = new WeakMap<readonly PublicSite[], Set<string>>();
export function placeWords(sites: readonly PublicSite[]): ReadonlySet<string> {
  const made = placeWordsMade.get(sites);
  if (made) return made;
  const words = new Set<string>();
  placeWordsMade.set(sites, words);
  for (const site of sites) for (const text of [site.area, site.station, site.city])
    for (const word of plain(text ?? '').split(' ')) if (word.length >= 4 && !PLACE_NOISE.has(word) && !mediaWord(word) && !/^\d+$/.test(word)) words.add(word);
  return words;
}
/** How a place word reads in a sentence: "navi" is Navi Mumbai. */
export const placeName = (word: string) => word === 'navi' ? 'Navi Mumbai' : word[0].toUpperCase() + word.slice(1);

/** "₹2 lakh", "50k", "1.5 lakhs", "budget 80000", "50,000 a month": a monthly amount in rupees, or null. A bare number
 *  is not a budget; an amount of four digits or more said to be a month's ("50,000 a month", "75000 pm") is. */
export function budgetIn(text: string): number | null {
  const t = text.toLowerCase().replace(/,/g, '');
  const unit = t.match(/(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?)\s*(k|thousand|lakhs?|lacs?|l|crores?|cr)\b/);
  if (unit) { const n = Number(unit[1]), u = unit[2]; return Math.round(n * (u === 'k' || u === 'thousand' ? 1e3 : u.startsWith('c') ? 1e7 : 1e5)); }
  const marked = t.match(/(?:₹|rs\.?|inr)\s*(\d{4,9})\b/) ?? t.match(/\b(?:budget|under|within|upto|up to|below|max(?:imum)?)\s*(?:of|is|:)?\s*(\d{4,9})\b/)
    // v35 (review): "50,000 a month", "75000 per month", "60000/month", "80000 pm", "monthly 90000"
    ?? t.match(/\b(\d{4,9})\s*(?:(?:a|per|each|every|\/)\s*(?:month|mo|mth)\b|pm\b|p\.m\.|monthly\b)/) ?? t.match(/\b(?:a month|per month|monthly)\s*(?:of|is|:)?\s*(\d{4,9})\b/);
  return marked ? Number(marked[1]) : null;
}

/** v35: media codes in the words ("ADM-TH-001") that name a listing in the catalogue, as the catalogue writes them. */
export function codesIn(text: string, sites: readonly PublicSite[]): string[] {
  const found = text.match(/\b[a-z]{2,5}-[a-z]{2,6}-\d{1,4}\b/gi) ?? [];
  if (!found.length) return [];
  const known = new Map(sites.map(site => [codeOf(site).toLowerCase(), codeOf(site)]));
  return [...new Set(found.map(code => known.get(code.toLowerCase())).filter((code): code is string => Boolean(code)))];
}

export function understand(text: string, sites: readonly PublicSite[]): InstantQuery {
  const known = placeWords(sites);
  // v35: "near Thane station" names a place, not station media: "<place> station" keeps only the place, unless a media
  // word follows ("Thane station media", "Kalyan station boards").
  const t = plain(text).replace(/\b([a-z]{4,}) (stations?|stn)\b(?! (media|boards?|branding|ads?|advertising|hoardings?|screens?))/g, (all, word: string) => known.has(word) ? word : all);
  const template = TEMPLATE_WORDS.find(([, pattern]) => pattern.test(t))?.[0] ?? null;
  const formats = FORMAT_WORDS.filter(([, pattern]) => pattern.test(t)).map(([format]) => format);
  // "Navi Mumbai" is one place: without this, its second word would also match every listing in Mumbai.
  const places = [...new Set(t.split(' ').filter(word => known.has(word)))].filter(word => word !== 'mumbai' || !/\bnavi mumbai\b/.test(t));
  const budget = budgetIn(text);
  const intent: InstantIntent = template && !CAMPAIGN_WORDS.test(t) ? 'moment' : formats.length || places.length || budget != null || CAMPAIGN_WORDS.test(t) ? 'campaign' : template ? 'moment' : 'browse';
  const codes = codesIn(text, sites);
  return { text: text.trim(), intent, template: isTemplate(template) ? template : null, formats, places, budget, ...(NEAR_WORDS.test(t) ? { wantsNear: true } : {}), ...(codes.length ? { codes } : {}) };
}

/** True when the text names the place. "Mumbai" inside "Navi Mumbai" does not count: they are two regions. */
export const mentions = (text: string, place: string) => (place === 'mumbai' ? text.replace(/\bnavi mumbai\b/g, ' ') : text).includes(place);
/** Text a place word is looked for in. */
export const placeText = (site: PublicSite) => plain(`${site.area ?? ''} ${site.station ?? ''} ${site.city} ${site.name} ${site.address}`);
/** v35: a pin good enough to measure a distance from: supplied by AD Media or at its station, and not under review. */
export function usablePin(site: PublicSite): site is PublicSite & { lat: number; lng: number } {
  return site.lat != null && site.lng != null && site.mapMode === 'pin' && (site.coordinateStatus === 'provided' || site.coordinateStatus === 'verified' || site.coordinateStatus === 'station');
}
/** v35: a listing's rate in words, with the sheet's basis when it is not simply a month: "₹6,000 a month per board
 *  (25 listed)", "₹3,50,000 a month for the package", "₹90,000 a month". */
export function rateWords(site: PublicSite): string {
  if (site.rate == null) return 'Rate on request';
  const basis = site.sheet?.rateBasis ?? null;
  if (basis === 'per board, per month') return `${money(site.rate)} a month per board${site.quantity && site.quantity > 1 ? ` (${site.quantity} listed)` : ''}`;
  if (basis && /package/.test(basis)) return `${money(site.rate)} a month for the package`;
  return `${money(site.rate)} a month`;
}
/** "850 m", "2.4 km", "14 km": a straight-line distance. */
export function distanceLabel(km: number): string {
  if (km < 1) return `${Math.max(50, Math.round(km * 20) * 50)} m`;
  return `${km < 10 ? km.toFixed(1) : Math.round(km)} km`;
}

/** The parts of a request in words, for "I looked for …" and "kept from before". */
export function describeQuery(query: InstantQuery): string[] {
  const wanted = query.intent === 'moment' ? ['digital'] : query.formats, out: string[] = [];
  if (query.intent === 'moment') out.push(query.template ? `a ${query.template === 'launch' ? 'shop opening' : query.template === 'shoutout' ? 'shout-out' : query.template} message` : 'a one-time message');
  if (query.near) out.push('near you');
  else if (query.places.length) out.push(query.places.map(placeName).join(', '));
  if (wanted.length) out.push(wanted.map(format => formatLabel(format).toLowerCase()).join(', '));
  if (query.budget != null) out.push(`up to ${money(query.budget)} a month`);
  if (query.minArea) out.push(`faces over ${Math.round(query.minArea).toLocaleString('en-IN')} sq ft`);
  return out;
}

/** The shortlist for one request. `limit` picks at most; fewer when fewer fit. */
export function answer(text: string, sites: readonly PublicSite[], limit = 6): InstantAnswer {
  return answerFor(understand(text, sites), sites, limit);
}

/** v35: the shortlist for a request already understood (a follow-up or a refinement keeps its earlier parts). */
export function answerFor(query: InstantQuery, sites: readonly PublicSite[], limit = 6): InstantAnswer {
  // Listings named by their code are explained as they are, whatever their status.
  if (query.codes?.length) {
    const named = query.codes.map(code => sites.find(site => codeOf(site) === code)).filter((site): site is PublicSite => Boolean(site));
    const picks = named.map(site => ({ site, score: 0, why: listingWhy(site) }));
    const said = named.length === 1
      ? `${titleOf(named[0])} (${codeOf(named[0])}): ${formatLabel(named[0].format).toLowerCase()} in ${regionLabel(named[0].city)}. Open “Details” for its size, rate, availability and the published figures for the place.`
      : `The ${named.length} listings you named, with their details.`;
    return { query, picks, said, understood: named.map(codeOf), considered: sites.length };
  }
  // A moment plays on a digital screen, so only those are considered for one.
  const wanted = query.intent === 'moment' ? ['digital'] : query.formats;
  // With nothing to go on, the starting shortlist is roadside media (screens and hoardings).
  const allowed = wanted.length ? wanted : query.intent === 'browse' && !query.near ? ['digital', 'static'] : null;
  const near = query.near ?? null;
  // Booked listings and those under maintenance cannot run anything now, so they are never offered.
  let pool = sites.filter(site => site.status !== 'booked' && site.status !== 'maintenance' && (!allowed || allowed.includes(site.format)));
  if (near) pool = pool.filter(usablePin);
  if (query.minArea) pool = pool.filter(site => (faceArea(site) ?? 0) > query.minArea!);
  const picks: InstantPick[] = [];
  for (const site of pool) {
    let score = 0, distance: number | null = null; const why: string[] = [];
    if (near && usablePin(site)) {
      distance = distanceKm(near, site);
      score += Math.max(0, 6 - distance / 2); why.push(`${distanceLabel(distance)} from you`);
    } else if (query.places.length) {
      const here = plain(`${site.area ?? ''} ${site.station ?? ''}`), region = plain(site.city), far = placeText(site);
      const hit = query.places.find(place => mentions(here, place)), wide = hit ? null : query.places.find(place => mentions(region, place)), loose = hit || wide ? null : query.places.find(place => mentions(far, place));
      if (hit) { score += 5; why.push(site.station && plain(site.station).includes(hit) ? `At ${site.station} station` : `In ${titleOf(site)}`); }
      else if (wide) { score += 3; why.push(`In the ${regionLabel(site.city)} region`); }
      else if (loose) { score += 2; why.push(`Near ${placeName(loose)}`); }
      else continue; // a place was named and this listing is not there
    }
    if (wanted.includes(site.format)) score += 2; // the panel shows each pick's media type itself
    if (query.budget != null) {
      if (site.rate == null) { score -= 1; why.push('Rate on request'); }
      else if (site.rate <= query.budget) { score += 3; why.push(query.capped ? rateWords(site) : `${rateWords(site)}, within your budget`); }
      else continue; // over the stated budget
    } else if (site.rate != null) why.push(rateWords(site));
    if (query.minArea) { const area = faceArea(site); if (area) why.push(`${area.toLocaleString('en-IN')} sq ft face`); }
    if (site.photos.length) { score += 1.5; }
    if (site.rate != null) score += 1;
    if (site.status === 'available') score += .5;
    if (query.intent === 'moment' && site.slotSeconds && site.loopSeconds) { score += 1; why.push(`${site.slotSeconds} s slot every ${site.loopSeconds} s`); }
    picks.push({ site, score, why, distance });
  }
  const byRate = (a: InstantPick, b: InstantPick) => (a.site.rate ?? Infinity) - (b.site.rate ?? Infinity);
  const byScore = (a: InstantPick, b: InstantPick) => b.score - a.score || byRate(a, b) || a.site.id.localeCompare(b.site.id);
  const sort = query.sort ?? 'best';
  picks.sort(sort === 'cheap' ? (a, b) => byRate(a, b) || byScore(a, b)
    : sort === 'big' ? (a, b) => (faceArea(b.site) ?? 0) - (faceArea(a.site) ?? 0) || byScore(a, b)
    : sort === 'near' ? (a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity) || byScore(a, b)
    : byScore);
  // One pick per place while other places are waiting, so a shortlist is not one station's six boards.
  const seen = new Set<string>(), spread: InstantPick[] = [], held: InstantPick[] = [];
  for (const pick of picks) { const place = titleOf(pick.site); (seen.has(place) ? held : spread).push(pick); seen.add(place); }
  const shortlist = spread.concat(held).slice(0, limit);
  if (sort === 'near') shortlist.sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity));

  const understood = describeQuery(query), order = sort === 'cheap' ? ', cheapest first' : '';
  const kept = query.kept?.length ? ` Kept from your last request: ${query.kept.join(', ')}.` : '';
  const said = shortlist.length === 0
    ? `Nothing in the catalogue fits ${understood.length ? understood.join(', ') : 'that'} yet. Try a nearby station, another media type or a higher budget, or send it to the team as it is.${kept}`
    : near
      ? `Nearest first: ${shortlist.length === 1 ? 'one listing' : `${shortlist.length} listings`} with a map pin${understood.length > 1 ? ` (${understood.filter(part => part !== 'near you').join(', ')})` : ''}. Distances are in a straight line; your position stays in this page.${kept}`
      : understood.length === 0
        ? 'Tell me a place, a media type or a budget and I will narrow it down. To start, these are digital screens and hoardings with a photograph and a published rate.'
        : `I looked for ${understood.join(', ')} in ${sites.length} listings${order}. ${shortlist.length === 1 ? 'One fits' : `These ${shortlist.length} fit best`}${picks.length > shortlist.length ? `, of ${picks.length} that match` : ''}.${kept}`;
  return { query, picks: shortlist, said, understood, considered: sites.length };
}

/** v35: short reasons for a listing asked about by its code: what is known about it, not why it fits. */
function listingWhy(site: PublicSite): string[] {
  const why: string[] = [];
  if (site.station) why.push(`At ${site.station} station`);
  why.push(rateWords(site));
  why.push(site.status === 'booked' ? 'Marked booked' : site.status === 'available' ? 'Marked available' : site.status === 'maintenance' ? 'Under maintenance' : 'Availability unconfirmed');
  return why;
}

// ---------------------------------------------------------------------------
// v35: follow-ups and refinements
// ---------------------------------------------------------------------------
export type Refinement = 'cheaper' | 'bigger' | 'digital' | 'stations' | 'near';
/** The chips under an answer, in the order they are shown, and the words each one says as the visitor's turn. */
export const REFINEMENTS: Record<Refinement, string> = { cheaper: 'Cheaper', bigger: 'Bigger', digital: 'Only digital', stations: 'Add stations', near: 'Near me' };

/** v35: the words ask for listings near the visitor ("near me", "nearby", "closest"). */
export const asksNear = (text: string) => NEAR_WORDS.test(plain(text));
/** "Cheaper", "show me bigger ones", "near me": a short message that only changes the last request. */
export function refinementIn(text: string): Refinement | null {
  const t = plain(text);
  if (t.split(' ').length > 5) return null;
  if (/\b(cheaper|less\s+expensive|lower\s+(price|budget|cost|rates?)|cheapest)\b/.test(t)) return 'cheaper';
  if (/\b(bigger|larger|biggest|largest)\b/.test(t)) return 'bigger';
  if (/^(only|just)\s+(digital|screens?)\b/.test(t)) return 'digital';
  if (/^(add|also|and|with)\s+(the\s+)?stations?\b/.test(t)) return 'stations';
  if (NEAR_WORDS.test(t) && !/\b[a-z]{4,}\s+(station|road)\b/.test(t)) return 'near';
  return null;
}

/** The largest round figure below `value` (1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 7.5, 8 or 9 times a power of ten). */
export function roundBelow(value: number): number {
  if (!(value > 1)) return 0;
  const power = 10 ** Math.floor(Math.log10(value)), steps = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 7.5, 8, 9, 10];
  let best = 0;
  for (const step of steps) { const candidate = Math.round(step * power); if (candidate < value) best = candidate; }
  return best || Math.round(power * .9);
}
const median = (values: number[]) => { const sorted = [...values].sort((a, b) => a - b); return sorted.length ? sorted[Math.floor((sorted.length - 1) / 2)] : null; };

/** The last request, changed by one chip. Each change is stated in the answer, so nothing happens silently. */
export function refine(previous: InstantAnswer, how: Refinement, near?: Spot | null): InstantQuery {
  const query = previous.query;
  // What this chip leaves as it was, said in the answer ("Kept from your last request: Thane, hoardings").
  const unchanged = describeQuery({ ...query, ...(how === 'cheaper' ? { budget: null } : how === 'bigger' ? { minArea: null } : how === 'near' ? { places: [], near: null } : { formats: [], intent: query.intent === 'moment' ? 'campaign' as const : query.intent }) });
  const base: InstantQuery = { ...query, text: REFINEMENTS[how], codes: undefined, kept: unchanged.length ? unchanged : undefined };
  switch (how) {
    case 'cheaper': {
      // Below the middle rate of what was shown (and below the budget, when there was one), as a round figure.
      const middle = median(previous.picks.map(pick => pick.site.rate).filter((rate): rate is number => rate != null));
      const reference = middle != null && query.budget != null ? Math.min(middle, query.budget) : middle ?? query.budget;
      const cap = reference != null ? roundBelow(reference) : null;
      return { ...base, budget: cap ?? query.budget, capped: cap != null ? true : query.capped, sort: 'cheap' };
    }
    case 'bigger': {
      const middle = median(previous.picks.map(pick => faceArea(pick.site)).filter((area): area is number => area != null && area > 0));
      return { ...base, minArea: middle ?? query.minArea ?? null, sort: 'big' };
    }
    case 'digital': return { ...base, formats: ['digital'], sort: query.sort === 'near' ? 'near' : 'best' };
    case 'stations': {
      const formats = query.formats.length ? query.formats : query.intent === 'moment' ? ['digital'] : [...new Set(previous.picks.map(pick => pick.site.format))];
      return { ...base, formats: [...new Set([...formats, 'station'])], intent: query.intent === 'moment' || query.intent === 'browse' ? 'campaign' : query.intent };
    }
    case 'near': return { ...base, near: near ?? null, wantsNear: !near, sort: near ? 'near' : query.sort };
  }
}

/** A message after an answer: a short one that names only a place, a media type or a budget changes the last request;
 *  anything longer, or a new occasion, starts a new one. */
export function followUp(previous: InstantQuery | null, text: string, sites: readonly PublicSite[]): InstantQuery {
  const fresh = understand(text, sites);
  if (!previous || fresh.codes?.length) return fresh;
  const t = plain(text);
  if (fresh.template || t.split(' ').length > 8) return fresh;
  const named = fresh.places.length > 0, typed = fresh.formats.length > 0, priced = fresh.budget != null;
  if (!named && !typed && !priced) return fresh;
  const adding = /\b(add|also|plus|include|and)\b/.test(t);
  const merged: InstantQuery = {
    ...previous, text: text.trim(), codes: undefined, capped: priced ? false : previous.capped,
    places: named ? (adding ? [...new Set([...previous.places, ...fresh.places])] : fresh.places) : previous.places,
    formats: typed ? (adding ? [...new Set([...previous.formats, ...fresh.formats])] : fresh.formats) : previous.formats,
    budget: priced ? fresh.budget : previous.budget,
    // A place named now replaces "near me".
    near: named ? null : previous.near, sort: named && previous.sort === 'near' ? 'best' : previous.sort,
    intent: previous.intent === 'browse' ? 'campaign' : previous.intent === 'moment' && typed && !fresh.formats.includes('digital') ? 'campaign' : previous.intent,
  };
  const keptParts = describeQuery({ ...merged, places: named ? [] : merged.places, near: named ? null : merged.near, formats: typed ? [] : merged.formats, budget: priced ? null : merged.budget, minArea: merged.minArea, intent: merged.intent === 'moment' ? 'moment' : 'campaign' });
  return { ...merged, kept: keptParts.length ? keptParts : undefined };
}

/** v35: a request in words that reads back to the same request ("Hoardings in Navi Mumbai under ₹60,000"), for a link. */
export function queryAsText(query: InstantQuery): string {
  if (query.codes?.length) return query.codes.join(' ');
  const formats = query.intent === 'moment' ? ['digital'] : query.formats;
  const kinds = formats.map(format => FORMAT_PLURAL[format] ?? formatLabel(format)).join(' and ');
  const occasion = query.intent === 'moment' ? ({ birthday: 'A birthday wish', anniversary: 'An anniversary wish', launch: 'A shop opening', shoutout: 'A thank-you' } as Record<string, string>)[query.template ?? ''] ?? 'A message' : '';
  const what = occasion ? `${occasion} on ${kinds.toLowerCase()}` : kinds || 'Outdoor media';
  const where = query.near || query.wantsNear ? ' near me' : query.places.length ? ` in ${query.places.map(placeName).join(' and ')}` : '';
  const cost = query.budget != null ? ` under ${money(query.budget)}` : '';
  return `${what}${where}${cost}`.slice(0, 300);
}

/** The shortlist as text, for WhatsApp or the brief form. */
export function answerAsText(result: InstantAnswer): string {
  return picksAsText(result.query.text, result.picks);
}
/** v35: any shortlist (search mode or the agent's) as text. */
export function picksAsText(request: string, picks: readonly InstantPick[]): string {
  return [
    `Instant shortlist for: “${request}”`,
    ...picks.map(pick => `- ${titleOf(pick.site)} (${pick.site.mediaCode ?? pick.site.id}), ${formatLabel(pick.site.format)}, ${regionLabel(pick.site.city)}, ${pick.site.rate != null ? rateWords(pick.site) : 'rate on request'}`),
    'Please confirm availability and rates.',
  ].join('\n');
}
