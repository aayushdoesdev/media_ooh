// v35: the campaign planner's logic. Campaigns are AD Media's main business (owner, 1 Dec 2026), so the home page
// plans one from what the visitor says: what is promoted, the goal, the areas, a monthly budget, how long, the media.
// The plan is a plain greedy pick from the real catalogue, and the page explains it in these words:
//   1. Only listings that are not booked or under maintenance, in the chosen areas and media.
//   2. A listing's monthly cost is its rate on AD Media's sheet. A rate "per board" counts every board the listing
//      has (rate × boards, both from the sheet). A listing without a rate, or priced per board with no board count,
//      is never counted as free: it is listed apart under "Ask about".
//   3. Photographed listings, those marked available, those at the places asked for and those at places with a
//      published daily figure (app/data/area-knowledge.json) come first; when Instant chooses the media, the goal sets
//      their order.
//   4. One at a time, the best listing that still fits what is left of the monthly budget joins the plan, preferring a
//      kind of media and a place the plan does not have yet, up to MAX_PICKS listings. A listing that uses a fair share
//      of the budget (a twelfth or more) ranks higher, and one that would take more than half of it lower, so the plan
//      spreads instead of spending everything on one site.
// Nothing is invented: every value is the catalogue's, or a sum or product of its values, and the totals are sheet
// rates, not a quote. No reach, impressions or audience figure is made or added up. Pure functions, tested in
// tests/instant-ai.test.mjs.
import { areaKeyFor, codeOf, distanceKm, formatLabel, money, regionLabel, titleOf, type AreaKnowledge, type PublicSite } from '../market/model';
import { mapAddress } from './plan-link';
import { placeFigure } from './places';
import { FORMAT_PLURAL, distanceLabel, placeName, placeText, plain, understand, usablePin, type Spot } from './search';

export type Goal = 'launch' | 'awareness' | 'footfall' | 'offer' | 'event';
/** The goals, and the order of media Instant tries for each when the visitor leaves the choice to it. */
export const GOALS: ReadonlyArray<{ id: Goal; label: string; phrase: string; plan: string; order: readonly string[] }> = [
  { id: 'launch', label: 'Launch', phrase: 'a launch', plan: 'a launch plan', order: ['static', 'digital', 'station', 'transit', 'street', 'activation'] },
  { id: 'awareness', label: 'Awareness', phrase: 'awareness', plan: 'an awareness plan', order: ['static', 'transit', 'station', 'digital', 'street', 'activation'] },
  { id: 'footfall', label: 'Footfall', phrase: 'footfall', plan: 'a footfall plan', order: ['activation', 'street', 'station', 'digital', 'static', 'transit'] },
  { id: 'offer', label: 'An offer', phrase: 'an offer', plan: 'an offer plan', order: ['digital', 'street', 'station', 'static', 'activation', 'transit'] },
  { id: 'event', label: 'An event', phrase: 'an event', plan: 'an event plan', order: ['digital', 'static', 'street', 'activation', 'station', 'transit'] },
];
export const goalOf = (id: Goal) => GOALS.find(goal => goal.id === id) ?? GOALS[0];
/** The media a visitor can choose, in the marketplace's order. */
export const PLAN_FORMATS: readonly string[] = ['static', 'digital', 'station', 'transit', 'street', 'activation'];

/** Monthly budget stops for the slider, in rupees. */
export const BUDGET_STOPS: readonly number[] = [25000, 50000, 75000, 100000, 150000, 200000, 300000, 500000, 750000, 1000000, 1500000, 2500000, 5000000];
export const DEFAULT_BUDGET = 300000;
/** The budget slider's stops, with an amount from the visitor's own words added where it falls. */
export function budgetStops(extra?: number | null): number[] {
  const stops = [...BUDGET_STOPS];
  if (extra && extra >= 5000 && extra <= 1e8 && !stops.includes(Math.round(extra))) stops.push(Math.round(extra));
  return stops.sort((a, b) => a - b);
}
/** "₹3 lakh", "₹75,000", "₹1.5 lakh": a budget stop, short. */
export function budgetShort(value: number): string {
  if (value >= 1e7) return `₹${+(value / 1e7).toFixed(2)} crore`;
  if (value >= 1e5) return `₹${+(value / 1e5).toFixed(2)} lakh`;
  return money(value);
}

export type Duration = { count: number; unit: 'week' | 'month' };
export const DURATION_STOPS: readonly Duration[] = [
  { count: 1, unit: 'week' }, { count: 2, unit: 'week' }, { count: 3, unit: 'week' }, { count: 1, unit: 'month' }, { count: 2, unit: 'month' },
  { count: 3, unit: 'month' }, { count: 4, unit: 'month' }, { count: 6, unit: 'month' }, { count: 9, unit: 'month' }, { count: 12, unit: 'month' },
];
export const DEFAULT_DURATION: Duration = { count: 1, unit: 'month' };
const durationDays = (duration: Duration) => duration.count * (duration.unit === 'week' ? 7 : 30);
export const sameDuration = (a: Duration, b: Duration) => a.count === b.count && a.unit === b.unit;
/** The duration slider's stops, with a duration from the visitor's own words added where it falls. */
export function durationStops(extra?: Duration | null): Duration[] {
  const stops = [...DURATION_STOPS];
  if (extra && !stops.some(stop => sameDuration(stop, extra))) stops.push(extra);
  return stops.sort((a, b) => durationDays(a) - durationDays(b));
}
const NUMBER_WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
/** "for 3 months", "6 weeks", "a two-month campaign", "for a month": how long, or null. "1.5 lakh a month" is a rate,
 *  not a duration, so a number must stand right before the unit (or "for a" before it). Up to 12 weeks or 24 months. */
export function durationIn(text: string): Duration | null {
  const t = plain(text);
  const match = t.match(/\b(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve) (weeks?|months?)\b/) ?? t.match(/\bfor (a|an|one) (week|month)\b/);
  if (!match) return null;
  const count = /^\d+$/.test(match[1]) ? Number(match[1]) : NUMBER_WORDS[match[1]] ?? 1, unit = match[2].startsWith('week') ? 'week' : 'month';
  if (!(count >= 1)) return null;
  if (unit === 'week') return count <= 12 ? { count, unit } : { count: Math.min(24, Math.ceil(count * 7 / 30)), unit: 'month' };
  return { count: Math.min(24, count), unit };
}
export const durationLabel = (duration: Duration) => `${duration.count} ${duration.unit}${duration.count === 1 ? '' : 's'}`;
/** Rates are monthly, so a campaign is counted in whole months: 2 weeks is 1 month, 6 weeks is 2. Never less. */
export function monthsFor(duration: Duration): number {
  return duration.unit === 'month' ? Math.max(1, Math.round(duration.count)) : Math.max(1, Math.ceil(duration.count * 7 / 30));
}

export const MAX_PICKS = 12, MAX_ASK = 3;
/** "Near me" covers listings with a usable map pin within this many kilometres, in a straight line. */
export const NEAR_KM = 10;

export type Area = { kind: 'region' | 'station'; value: string };
export const areaLabel = (area: Area) => area.kind === 'station' ? `${area.value} station` : regionLabel(area.value);
/** Where a plan looks, in a sentence: "at Thane station, in Navi Mumbai or within 10 km of you"; '' for everywhere. */
export function wherePhrase(input: Pick<PlannerInput, 'areas' | 'near'>): string {
  const parts = [...input.areas.map(area => area.kind === 'station' ? `at ${area.value} station` : `in ${regionLabel(area.value)}`), ...(input.near ? [`within ${NEAR_KM} km of you`] : [])];
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} or ${parts[parts.length - 1]}` : parts[0] ?? '';
}
export const sameArea = (a: Area, b: Area) => a.kind === b.kind && a.value === b.value;
export type PlannerInput = {
  /** What is being promoted, in the visitor's words (also where, often). */
  brief: string; goal: Goal; areas: Area[];
  /** The visitor's position, asked for on a tap. Kept in the page: never stored or sent. */
  near: Spot | null;
  /** Monthly, in rupees. */
  budget: number; duration: Duration;
  /** Empty: Instant chooses the media for the goal. */
  formats: string[];
};

// ---------------------------------------------------------------------------
// What a listing costs a month
// ---------------------------------------------------------------------------
export type Cost = { monthly: number; kind: 'month' | 'package' | 'boards'; boards: number; perBoard: number | null };
export type AskReason = 'on-request' | 'boards-unlisted' | 'boards-over';
const PER_BOARD = 'per board, per month';
/** The listing's monthly cost from the sheet, or null when it cannot be counted (no rate, or per board with no count). */
export function costOf(site: PublicSite): Cost | null {
  if (site.rate == null || !(site.rate > 0)) return null;
  const basis = site.sheet?.rateBasis ?? null;
  if (basis === PER_BOARD) {
    const boards = site.quantity;
    if (!boards || boards < 1 || !Number.isInteger(boards)) return null;
    return { monthly: site.rate * boards, kind: 'boards', boards, perBoard: site.rate };
  }
  return { monthly: site.rate, kind: basis && /package/.test(basis) ? 'package' : 'month', boards: 1, perBoard: null };
}
/** "₹48,000 a month: 8 boards × ₹6,000", "₹3,50,000 a month for the package", "₹80,000 a month". */
export function costWords(cost: Cost): string {
  if (cost.kind === 'boards' && cost.boards > 1) return `${money(cost.monthly)} a month: ${cost.boards} boards × ${money(cost.perBoard!)}`;
  if (cost.kind === 'package') return `${money(cost.monthly)} a month for the package`;
  return `${money(cost.monthly)} a month`;
}

// ---------------------------------------------------------------------------
// The plan
// ---------------------------------------------------------------------------
export type PlanPick = { site: PublicSite; cost: Cost; why: string[]; distance: number | null; place: string; score: number };
export type AskPick = { site: PublicSite; reason: AskReason; note: string; why: string[]; distance: number | null; place: string; score: number };
export type CampaignPlan = {
  picks: PlanPick[]; ask: AskPick[];
  /** Monthly, in rupees: the budget, what the picks cost a month (never more than the budget) and what is left. */
  budget: number; monthly: number; left: number;
  /** Whole months counted, and the picks' cost for them. */
  months: number; total: number;
  /** Listings in the chosen areas and media that are not booked; of them, those with a cost that can be counted. */
  considered: number; priced: number;
  /** The lowest monthly cost among those, for "nothing fits", and among those not in the plan or taken out, for
   *  "fill the budget" (null when there is none). */
  cheapest: number | null; cheapestLeft: number | null;
  /** The media order used, and the listings the visitor removed or swapped out. */
  order: string[]; excluded: string[];
  /** What the last change did, in words, and the listing it brought in. */
  notice: string | null; changed: string | null;
};
export type PlanOptions = { keep?: readonly string[]; exclude?: readonly string[]; fill?: boolean };

type Scored = { site: PublicSite; score: number; why: string[]; distance: number | null; place: string };
type Priced = Scored & { cost: Cost };
/** The place a listing is at, for variety and for the list of places: its station, else its area without the media
 *  type ("Central Line · Train Route Map" is on the Central Line). */
const placeTitle = (site: PublicSite) => site.station ?? titleOf(site).split(' · ')[0];
const placeOf = (site: PublicSite) => placeTitle(site).toLowerCase();
const orderFor = (input: PlannerInput): string[] => input.formats.length ? [...input.formats] : [...goalOf(input.goal).order];

/** Place words in the brief ("a café in Vashi") that the chosen areas do not already say. */
function briefWords(input: PlannerInput, sites: readonly PublicSite[]): string[] {
  if (!input.brief.trim()) return [];
  const chosen = input.areas.map(area => plain(area.value)).join(' ');
  return understand(input.brief, sites).places.filter(word => !chosen.includes(word));
}

function scoreAll(input: PlannerInput, sites: readonly PublicSite[], knowledge: AreaKnowledge | null): Scored[] {
  const order = orderFor(input), words = briefWords(input, sites);
  const stations = new Set(input.areas.filter(area => area.kind === 'station').map(area => area.value));
  const regions = new Set(input.areas.filter(area => area.kind === 'region').map(area => area.value));
  const anyArea = stations.size > 0 || regions.size > 0 || input.near != null;
  const scored: Scored[] = [];
  for (const site of sites) {
    if (site.status === 'booked' || site.status === 'maintenance') continue;
    if (input.formats.length && !input.formats.includes(site.format)) continue;
    let matched = !anyArea, score = 0, distance: number | null = null;
    const why: string[] = [], atStation = Boolean(site.station && stations.has(site.station));
    if (atStation) { matched = true; score += 3; why.push(`At ${site.station} station`); }
    else if (regions.has(site.city)) { matched = true; score += 1; why.push(`In ${regionLabel(site.city)}`); }
    if (input.near && usablePin(site)) {
      const km = distanceKm(input.near, site);
      if (km <= NEAR_KM) { matched = true; distance = km; score += Math.max(0, 4 - km / 2.5); why.unshift(`${distanceLabel(km)} from you`); }
    }
    if (!matched) continue;
    if (!atStation && words.length) {
      const text = placeText({ ...site, city: '' }), word = words.find(item => text.includes(item));
      if (word) { score += 2; why.push(`Matches “${placeName(word)}” in your brief`); }
    }
    const rank = order.indexOf(site.format);
    score += input.formats.length ? 2 : rank < 0 ? 0 : (order.length - rank) * .8;
    if (!input.formats.length && rank === 0) why.push(`${FORMAT_PLURAL[site.format] ?? 'This media'} lead ${goalOf(input.goal).plan}`);
    if (site.photos.length) score += 3;
    if (site.status === 'available') { score += 1; why.push('Marked available'); }
    if (knowledge) { const key = areaKeyFor(site, knowledge), figure = key ? placeFigure(key, knowledge) : null; if (figure) score += figure.corridor ? .5 : 1; }
    scored.push({ site, score, why, distance, place: placeOf(site) });
  }
  return scored;
}

/** v36: the scores do not depend on the budget or the duration, so the last ones are reused while only those change
 *  (a budget slider, a swap, the stretch suggestion): planning stays well under 10 ms. */
let scoreCache: { sites: readonly PublicSite[]; knowledge: AreaKnowledge | null; key: string; scored: Scored[] } | null = null;
function scoredFor(input: PlannerInput, sites: readonly PublicSite[], knowledge: AreaKnowledge | null): Scored[] {
  const key = JSON.stringify([input.brief, input.goal, input.areas, input.near, input.formats]);
  if (scoreCache && scoreCache.sites === sites && scoreCache.knowledge === knowledge && scoreCache.key === key) return scoreCache.scored;
  const scored = scoreAll(input, sites, knowledge);
  scoreCache = { sites, knowledge, key, scored };
  return scored;
}

/** The best candidate that fits `room`, preferring a kind of media and a place the plan does not have yet, and a cost
 *  that is a fair share of the monthly `budget` (not most of it). */
function nextBest<T extends Scored>(candidates: readonly T[], taken: ReadonlyArray<{ site: PublicSite; place: string }>, exclude: ReadonlySet<string>, room: number, budget: number, costOfItem: (item: T) => number): T | null {
  let best: T | null = null, bestScore = -Infinity;
  for (const item of candidates) {
    if (exclude.has(item.site.id) || costOfItem(item) > room || taken.some(pick => pick.site.id === item.site.id)) continue;
    const sameKind = taken.filter(pick => pick.site.format === item.site.format).length, samePlace = taken.filter(pick => pick.place === item.place).length;
    const share = budget > 0 && Number.isFinite(budget) ? costOfItem(item) / budget : 0;
    const fair = Math.min(1, share * MAX_PICKS) * 1.5, most = share > .5 ? 8 * (share - .5) : 0;
    const adjusted = item.score + fair - most - 2.5 * sameKind - 2 * samePlace;
    const better = adjusted > bestScore + 1e-9 || (best != null && Math.abs(adjusted - bestScore) <= 1e-9 && (costOfItem(item) < costOfItem(best) || (costOfItem(item) === costOfItem(best) && codeOf(item.site) < codeOf(best.site))));
    if (better) { best = item; bestScore = adjusted; }
  }
  return best;
}
/** A pick's reasons: where it is and what is known, then what it adds to the plan so far. */
function asPick(item: Priced, before: readonly PlanPick[]): PlanPick {
  const variety: string[] = [];
  if (before.length) {
    if (!before.some(pick => pick.site.format === item.site.format)) variety.push(`Adds ${(FORMAT_PLURAL[item.site.format] ?? 'another kind of media').toLowerCase()}`);
    else if (!before.some(pick => pick.place === item.place)) variety.push(`Adds ${placeTitle(item.site)}`);
  }
  // Where it is first, then what it adds, then the rest ("Marked available" last).
  const why = [...item.why.filter(reason => reason !== 'Marked available'), ...variety, ...item.why.filter(reason => reason === 'Marked available')];
  // Every pick says why it is there; when nothing above applies, what is known about it.
  if (!why.length) why.push(item.site.photos.length ? 'Photographed' : 'Fits what is left of the budget');
  return { site: item.site, cost: item.cost, why: why.slice(0, 4), distance: item.distance, place: item.place, score: item.score };
}
/** Why a listing is under "Ask about" (whose heading says these are not in the totals). v36: shorter. */
function askNote(site: PublicSite, reason: AskReason): string {
  if (reason === 'on-request') return 'Rate on request: AD Media quotes it.';
  if (reason === 'boards-unlisted') return `${money(site.rate!)} a month per board; the sheet does not say how many boards.`;
  const cost = costOf(site)!;
  return `${money(cost.perBoard!)} a month per board × ${cost.boards} boards = ${money(cost.monthly)} a month, over your budget. Ask about fewer boards.`;
}

/** The plan for this input: `keep` holds listings the visitor already has (in order), `exclude` those they took out. */
export function buildPlan(input: PlannerInput, sites: readonly PublicSite[], options: PlanOptions = {}, knowledge: AreaKnowledge | null = null): CampaignPlan {
  const budget = Math.max(0, Math.round(input.budget)), months = monthsFor(input.duration);
  const scored = scoredFor(input, sites, knowledge), exclude = new Set(options.exclude ?? []);
  const priced: Priced[] = [], unpriced: Scored[] = [];
  for (const item of scored) { const cost = costOf(item.site); if (cost) priced.push({ ...item, cost }); else unpriced.push(item); }
  const picks: PlanPick[] = [];
  let spent = 0;
  for (const id of options.keep ?? []) {
    const item = priced.find(candidate => candidate.site.id === id);
    if (!item || exclude.has(id) || picks.some(pick => pick.site.id === id) || spent + item.cost.monthly > budget) continue;
    picks.push(asPick(item, picks)); spent += item.cost.monthly;
  }
  if (options.fill !== false) while (picks.length < MAX_PICKS) {
    const next = nextBest(priced, picks, exclude, budget - spent, budget, item => item.cost.monthly);
    if (!next) break;
    picks.push(asPick(next, picks)); spent += next.cost.monthly;
  }
  // Listings worth asking about: no countable rate, or a set of boards that is over the budget as a whole.
  const askable: Array<Scored & { reason: AskReason }> = [
    ...unpriced.map(item => ({ ...item, reason: (item.site.rate == null ? 'on-request' : 'boards-unlisted') as AskReason })),
    ...priced.filter(item => item.cost.kind === 'boards' && item.cost.monthly > budget && (item.cost.perBoard ?? Infinity) <= budget).map(item => ({ ...item, reason: 'boards-over' as AskReason })),
  ];
  const ask: AskPick[] = [];
  while (ask.length < MAX_ASK) {
    const next = nextBest(askable, [...picks, ...ask], exclude, Infinity, Infinity, () => 0);
    if (!next) break;
    ask.push({ site: next.site, reason: next.reason, note: askNote(next.site, next.reason), why: next.why.filter(reason => reason !== 'Marked available').slice(0, 2), distance: next.distance, place: next.place, score: next.score });
  }
  const open = priced.filter(item => !exclude.has(item.site.id)), costs = open.map(item => item.cost.monthly);
  const rest = open.filter(item => !picks.some(pick => pick.site.id === item.site.id)).map(item => item.cost.monthly);
  return {
    picks, ask, budget, monthly: spent, left: budget - spent, months, total: spent * months,
    considered: scored.length, priced: priced.length, cheapest: costs.length ? Math.min(...costs) : null, cheapestLeft: rest.length ? Math.min(...rest) : null,
    order: orderFor(input), excluded: [...exclude], notice: null, changed: null,
  };
}

/** Swaps one listing for the next best that fits in its place; the other picks stay as they are. */
export function swapPick(plan: CampaignPlan, id: string, input: PlannerInput, sites: readonly PublicSite[], knowledge: AreaKnowledge | null = null): CampaignPlan {
  const old = plan.picks.find(pick => pick.site.id === id);
  if (!old) return plan;
  const rest = plan.picks.filter(pick => pick.site.id !== id), exclude = new Set([...plan.excluded, id]), budget = Math.round(input.budget);
  const priced = scoredFor(input, sites, knowledge).flatMap(item => { const cost = costOf(item.site); return cost ? [{ ...item, cost }] : []; });
  const room = budget - rest.reduce((sum, pick) => sum + pick.cost.monthly, 0);
  const next = nextBest(priced, rest, exclude, room, budget, item => item.cost.monthly);
  if (!next) return { ...buildPlan(input, sites, { keep: plan.picks.map(pick => pick.site.id), exclude: plan.excluded, fill: false }, knowledge), notice: `Nothing else fits in place of ${titleOf(old.site)} within your budget, so it stays.` };
  const keep = plan.picks.map(pick => pick.site.id === id ? next.site.id : pick.site.id);
  return { ...buildPlan(input, sites, { keep, exclude: [...exclude], fill: false }, knowledge), notice: titleOf(old.site) === titleOf(next.site) ? `Swapped ${codeOf(old.site)} for ${codeOf(next.site)}, both ${titleOf(next.site)}.` : `Swapped ${titleOf(old.site)} for ${titleOf(next.site)}.`, changed: next.site.id };
}
/** Takes a listing out of the plan. It is not brought back by "Fill the budget". */
export function removePick(plan: CampaignPlan, id: string, input: PlannerInput, sites: readonly PublicSite[], knowledge: AreaKnowledge | null = null): CampaignPlan {
  const old = plan.picks.find(pick => pick.site.id === id) ?? plan.ask.find(pick => pick.site.id === id);
  if (!old) return plan;
  const next = buildPlan(input, sites, { keep: plan.picks.map(pick => pick.site.id).filter(item => item !== id), exclude: [...plan.excluded, id], fill: false }, knowledge);
  return { ...next, notice: `Removed ${titleOf(old.site)}. ${money(next.left)} of your monthly budget is free.` };
}
/** Adds the next best listings until the budget or the limit is reached. */
export function fillPlan(plan: CampaignPlan, input: PlannerInput, sites: readonly PublicSite[], knowledge: AreaKnowledge | null = null): CampaignPlan {
  const next = buildPlan(input, sites, { keep: plan.picks.map(pick => pick.site.id), exclude: plan.excluded }, knowledge);
  const added = next.picks.length - plan.picks.length;
  return { ...next, notice: added > 0 ? `Added ${added === 1 ? 'one listing' : `${added} listings`}.` : `Nothing else fits the ${money(next.left)} left.` };
}

/** How the plan was picked, in the page's own words (the collapsed "How it picks"). v36: shorter. */
export function planSteps(plan: CampaignPlan, input: PlannerInput): string[] {
  const where = wherePhrase(input) || 'across all areas';
  const media = input.formats.length ? `, ${input.formats.map(format => (FORMAT_PLURAL[format] ?? format).toLowerCase()).join(', ')} only,` : '';
  const goal = goalOf(input.goal), lead = goal.order.slice(0, 3).map(format => (FORMAT_PLURAL[format] ?? format).toLowerCase());
  return [
    `Reads the ${plan.considered} ${plan.considered === 1 ? 'listing' : 'listings'} ${where}${media} that ${plan.considered === 1 ? 'is' : 'are'} not booked.`,
    `Puts photographed listings first, then those marked available, at your places or with a published daily figure.${input.formats.length ? '' : ` For ${goal.phrase}, ${lead[0]}, ${lead[1]} and ${lead[2]} lead.`}`,
    `Adds the best listing that still fits ${money(plan.budget)} a month, a new kind of media or place each time, up to ${MAX_PICKS}. One that would take over half the budget ranks lower, so the plan spreads.`,
    'Lists a rate it cannot count apart, under “Ask about”: never counted as free.',
  ];
}

/** The places the plan covers, by name, for the request and the text. */
export const planPlaces = (plan: CampaignPlan) => [...new Set(plan.picks.map(pick => placeTitle(pick.site)))];

/** The plan as text: for WhatsApp, the quote request and the printout. */
export function planAsText(plan: CampaignPlan, input: PlannerInput, contact?: Partial<QuoteContact>): string {
  const goal = goalOf(input.goal), places = planPlaces(plan);
  const lines = [
    'Campaign plan from Instant, on AD Media OOH’s website',
    ...(input.brief.trim() ? [`Promoting: ${input.brief.trim()}`] : []),
    `Goal: ${goal.label}`,
    ...(places.length ? [`Places: ${places.join(', ')}`] : []),
    `Budget: ${money(plan.budget)} a month for ${durationLabel(input.duration)}${input.duration.unit === 'week' ? ` (counted as ${plan.months} ${plan.months === 1 ? 'month' : 'months'})` : ''}`,
    ...(plan.picks.length ? ['Listings, at the monthly rates on AD Media’s sheet:'] : ['No listing fitted the budget.']),
    ...plan.picks.map((pick, index) => `${index + 1}. ${codeOf(pick.site)}, ${titleOf(pick.site)}: ${costWords(pick.cost)}`),
    ...(plan.picks.length ? [`Monthly subtotal: ${money(plan.monthly)}. For ${plan.months} ${plan.months === 1 ? 'month' : 'months'}: ${money(plan.total)}.`] : []),
    ...(plan.ask.length ? [`Also ask about: ${plan.ask.map(pick => `${codeOf(pick.site)}, ${titleOf(pick.site)} (${pick.reason === 'on-request' ? 'rate on request' : 'priced per board'})`).join('; ')}`] : []),
    ...(contact?.name ? [`Name: ${contact.name}`] : []), ...(contact?.phone ? [`Phone: ${contact.phone}`] : []),
    ...(contact?.company ? [`Company: ${contact.company}`] : []), ...(contact?.email ? [`Email: ${contact.email}`] : []),
    'Please confirm availability and the price.',
  ];
  return lines.join('\n').slice(0, 3000);
}

// ---------------------------------------------------------------------------
// The quote request (POST /api/enquiries; app/lib/enquiries.ts checks every field)
// ---------------------------------------------------------------------------
/** The enquiry's service and the brief's media for each catalogue format. */
export const SERVICE_OF: Readonly<Record<string, string>> = { static: 'hoardings', unipole: 'hoardings', digital: 'digital', station: 'station', transit: 'train', street: 'street', activation: 'atl-btl' };
/** The brief's budget band (a total, as the brief form asks) for the visitor's own budget over the months counted. */
export function budgetBand(total: number): 'under-1l' | '1l-5l' | '5l-20l' | 'over-20l' {
  return total < 1e5 ? 'under-1l' : total < 5e5 ? '1l-5l' : total < 20e5 ? '5l-20l' : 'over-20l';
}
export type QuoteContact = { name: string; phone: string; email: string; company: string };
export function quoteRequest(plan: CampaignPlan, input: PlannerInput, contact: QuoteContact, form: { privacyConsent: boolean; website: string }) {
  const media = [...new Set(plan.picks.map(pick => SERVICE_OF[pick.site.format]).filter((value): value is string => Boolean(value)))];
  const areas = (planPlaces(plan).join(', ') || input.areas.map(areaLabel).join(', ')).slice(0, 200);
  return {
    name: contact.name, email: contact.email, phone: contact.phone,
    service: media.length === 1 ? media[0] : media.length > 1 ? 'several' : 'other',
    message: planAsText(plan, input),
    brief: { ...(contact.company ? { company: contact.company.slice(0, 150) } : {}), objective: input.goal, ...(areas ? { areas } : {}), ...(media.length ? { formats: media } : {}), budget: budgetBand(Math.round(input.budget) * plan.months) },
    privacyConsent: form.privacyConsent, website: form.website,
  };
}

// ---------------------------------------------------------------------------
// Filling the planner in from words (the hero's "What are you promoting, and where?", or ?plan=)
// ---------------------------------------------------------------------------
export type Choice = { value: string; label: string; count: number };
/** The catalogue's regions, most listings first. */
export function regionChoices(sites: readonly PublicSite[]): Choice[] {
  const counts = new Map<string, number>();
  for (const site of sites) counts.set(site.city, (counts.get(site.city) ?? 0) + 1);
  return [...counts].map(([value, count]) => ({ value, label: regionLabel(value), count })).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}
/** Stations with listings, A to Z. */
export function stationChoices(sites: readonly PublicSite[]): Choice[] {
  const counts = new Map<string, number>();
  for (const site of sites) if (site.station) counts.set(site.station, (counts.get(site.station) ?? 0) + 1);
  return [...counts].map(([value, count]) => ({ value, label: value, count })).sort((a, b) => a.label.localeCompare(b.label));
}

/** The areas a place word names: a station of that name, else regions of that name, else a station containing it. */
function areasFor(word: string, sites: readonly PublicSite[]): Area[] {
  const stations = stationChoices(sites), regions = regionChoices(sites);
  const exact = stations.find(station => plain(station.value) === word);
  if (exact) return [{ kind: 'station', value: exact.value }];
  const named = regions.filter(region => { const name = plain(region.value); return name === word || name.startsWith(`${word} `); });
  if (named.length) return named.map(region => ({ kind: 'region', value: region.value }));
  const partial = stations.filter(station => plain(station.value).split(' ').includes(word)).sort((a, b) => b.count - a.count)[0];
  if (partial) return [{ kind: 'station', value: partial.value }];
  // An area that is neither (a road, a locality): the region most of its listings are in.
  const counts = new Map<string, number>();
  for (const site of sites) if (placeText({ ...site, city: '' }).includes(word)) counts.set(site.city, (counts.get(site.city) ?? 0) + 1);
  const region = [...counts].sort((a, b) => b[1] - a[1])[0];
  return region ? [{ kind: 'region', value: region[0] }] : [];
}
/** Areas named in the words that are not chosen yet. */
export function suggestAreas(text: string, sites: readonly PublicSite[], chosen: readonly Area[] = []): Area[] {
  const out: Area[] = [];
  for (const word of understand(text, sites).places) for (const area of areasFor(word, sites)) if (!chosen.some(item => sameArea(item, area)) && !out.some(item => sameArea(item, area))) out.push(area);
  return out.slice(0, 4);
}
const GOAL_WORDS: Array<[Goal, RegExp]> = [
  ['event', /\b(events?|concerts?|exhibitions?|expos?|festivals?|fests?|matches|screenings?|workshops?|marathons?|fairs?|mela|garba)\b/],
  ['offer', /\b(offers?|sales?|discounts?|deals?|cashback|\d+\s?% off)\b/],
  ['launch', /\b(launch\w*|opening|opens?|inaugurat\w*|new\s+(shop|store|cafe|caf[eé]|restaurant|salon|showroom|outlet|branch|clinic|project|product|flavour|menu|range|collection)|now open|coming soon)\b/],
  ['footfall', /\b(footfall|walk\s?-?ins?|visits?|visitors|store visits)\b/],
  ['awareness', /\b(awareness|branding|visibility)\b/],
];
/** The goal the words suggest, if any. */
export const goalIn = (text: string): Goal | null => { const t = plain(text); return GOAL_WORDS.find(([, pattern]) => pattern.test(t))?.[0] ?? null; };
export type Prefill = { brief: string; areas: Area[]; budget: number | null; formats: string[]; goal: Goal | null; duration: Duration | null };
/** What a brief typed elsewhere fills in: the brief itself, and any places, budget, media, goal and duration it names. */
export function prefillFrom(text: string, sites: readonly PublicSite[]): Prefill {
  const brief = text.trim().slice(0, 160), query = understand(brief, sites);
  return { brief, areas: suggestAreas(brief, sites), budget: query.budget, formats: query.formats.filter(format => PLAN_FORMATS.includes(format)), goal: goalIn(brief), duration: durationIn(brief) };
}

/** The marketplace map with the plan's regions (and its one media type, when it has one). */
export const exploreSelection = (sites: readonly PublicSite[]) => mapAddress(sites);

// ---------------------------------------------------------------------------
// v36: presets, a stretch suggestion, the budget split, the map, and the answers in one line
// ---------------------------------------------------------------------------
export type Preset = { id: string; label: string; brief: string; goal: Goal; areas: Area[]; budget: number; duration: Duration; formats: string[] };
/** Example briefs that fill the form and plan at once. The places are the catalogue's own regions and stations. */
export const PRESETS: readonly Preset[] = [
  { id: 'cafe', label: 'Café opening in Panvel', brief: 'Café opening in Panvel', goal: 'launch', areas: [{ kind: 'region', value: 'NAVI MUMBAI' }], budget: 150000, duration: { count: 1, unit: 'month' }, formats: [] },
  { id: 'sale', label: 'Year-end sale, Thane – Kalyan', brief: 'Year-end sale across Thane – Kalyan', goal: 'offer', areas: [{ kind: 'region', value: 'THANE - KALYAN' }], budget: 300000, duration: { count: 1, unit: 'month' }, formats: [] },
  { id: 'launch', label: 'Project launch at Thane station', brief: 'Real-estate project launch near Thane station', goal: 'launch', areas: [{ kind: 'station', value: 'Thane' }], budget: 500000, duration: { count: 3, unit: 'month' }, formats: [] },
  { id: 'trains', label: 'Awareness on local trains', brief: 'Brand awareness on Mumbai’s local trains', goal: 'awareness', areas: [], budget: 200000, duration: { count: 2, unit: 'month' }, formats: ['transit'] },
];
/** The answers in one line, for the phone: "₹3 lakh a month · 1 month · All areas · Instant chooses". */
export function answersLine(input: Pick<PlannerInput, 'budget' | 'duration' | 'areas' | 'near' | 'formats'>): string {
  const where = input.near ? (input.areas.length ? `Near me + ${input.areas.length}` : 'Near me')
    : input.areas.length === 0 ? 'All areas' : input.areas.length === 1 ? areaLabel(input.areas[0]) : `${areaLabel(input.areas[0])} + ${input.areas.length - 1}`;
  const media = input.formats.length === 0 ? 'Instant chooses' : input.formats.length === 1 ? FORMAT_PLURAL[input.formats[0]] ?? input.formats[0] : `${input.formats.length} media types`;
  return [`${budgetShort(input.budget)} a month`, durationLabel(input.duration), where, media].join(' · ');
}

/** A plan for another duration: rates are monthly, so the picks stay and only the months and the total change. */
export function withDuration(plan: CampaignPlan, duration: Duration): CampaignPlan {
  const months = monthsFor(duration);
  return months === plan.months ? plan : { ...plan, months, total: plan.monthly * months };
}

export type Stretch = { site: PublicSite; cost: Cost; extra: number; why: string[] };
/** How far above the budget a stretch may reach: a third of it, and at least ₹25,000. */
export const stretchCap = (budget: number) => Math.max(25000, Math.round(budget * .35));
/** One honest stretch: the best listing that does not fit what is left this month, and exactly how much more a month
 *  it needs (its sheet cost minus what is left). Null when nothing is within reach or the plan is full. */
export function stretchFor(plan: CampaignPlan, input: PlannerInput, sites: readonly PublicSite[], knowledge: AreaKnowledge | null = null): Stretch | null {
  if (!plan.picks.length || plan.picks.length >= MAX_PICKS) return null;
  const cap = stretchCap(plan.budget), taken = plan.picks, exclude = new Set(plan.excluded);
  const candidates = scoredFor(input, sites, knowledge).flatMap(item => {
    const cost = costOf(item.site);
    return cost && cost.monthly > plan.left && cost.monthly - plan.left <= cap && !taken.some(pick => pick.site.id === item.site.id) ? [{ ...item, cost }] : [];
  });
  const best = nextBest(candidates, taken, exclude, plan.left + cap, plan.budget + cap, item => item.cost.monthly);
  return best ? { site: best.site, cost: best.cost, extra: best.cost.monthly - plan.left, why: asPick(best, taken).why } : null;
}
/** Takes the stretch: the budget rises by exactly the extra, and the plan is the same picks plus that listing. */
export function acceptStretch(plan: CampaignPlan, stretch: Stretch, input: PlannerInput, sites: readonly PublicSite[], knowledge: AreaKnowledge | null = null): { input: PlannerInput; plan: CampaignPlan } {
  const next = { ...input, budget: Math.round(input.budget) + stretch.extra };
  const built = buildPlan(next, sites, { keep: [...plan.picks.map(pick => pick.site.id), stretch.site.id], exclude: plan.excluded, fill: false }, knowledge);
  return { input: next, plan: { ...built, notice: `Added ${titleOf(stretch.site)}. Your budget is now ${money(next.budget)} a month.`, changed: stretch.site.id } };
}

/** One hue per media type, fixed (it follows the type, never its rank): the dataviz reference palette's dark steps 1 to 6,
 *  validated on the planner's surface #0c0a08 (lightness band, chroma, contrast, adjacent separation). */
export const MEDIA_HUES: Readonly<Record<string, string>> = { station: '#338ced', static: '#e76624', digital: '#00a888', street: '#d28e05', activation: '#e24d8b', transit: '#0aac23' };
/** Media types whose hues are too close to touch in the bar (normal-vision ΔE under 15 or colour-blind ΔE under 6,
 *  measured with the same validator). Blue, for station media, sits well beside every other hue. */
const CLOSE_HUES = new Set(['static|street', 'static|activation', 'static|transit', 'digital|activation', 'digital|transit', 'street|transit']);
const close = (a: string, b: string) => CLOSE_HUES.has(`${a}|${b}`) || CLOSE_HUES.has(`${b}|${a}`);
export type SplitPart = { format: string; label: string; monthly: number; share: number; count: number };
/** How the monthly budget splits by media type, in the bar's order: largest first, re-ordered where needed so no two
 *  close hues touch (when the plan's types allow an order like that). `left` is what is not spent. */
export function budgetSplit(plan: CampaignPlan): { parts: SplitPart[]; left: number; leftShare: number; separated: boolean } {
  const sums = new Map<string, { monthly: number; count: number }>();
  for (const pick of plan.picks) { const sum = sums.get(pick.site.format) ?? { monthly: 0, count: 0 }; sum.monthly += pick.cost.monthly; sum.count++; sums.set(pick.site.format, sum); }
  const whole = Math.max(plan.budget, plan.monthly, 1);
  const base = [...sums].map(([format, sum]) => ({ format, label: FORMAT_PLURAL[format] ?? formatLabel(format), monthly: sum.monthly, share: sum.monthly / whole, count: sum.count }))
    .sort((a, b) => b.monthly - a.monthly || PLAN_FORMATS.indexOf(a.format) - PLAN_FORMATS.indexOf(b.format));
  const valid = (order: SplitPart[]) => order.every((part, index) => index === 0 || !close(order[index - 1].format, part.format));
  let best: SplitPart[] | null = valid(base) ? base : null, bestCost = 0;
  if (!best) {
    // At most six parts: every order is tried, and the one closest to largest-first wins.
    const permute = (rest: SplitPart[], order: SplitPart[]) => {
      if (!rest.length) { if (valid(order)) { const cost = order.reduce((sum, part, index) => sum + Math.abs(index - base.indexOf(part)), 0); if (!best || cost < bestCost) { best = [...order]; bestCost = cost; } } return; }
      for (let i = 0; i < rest.length; i++) { const last = order[order.length - 1]; if (last && close(last.format, rest[i].format)) continue; order.push(rest[i]); permute([...rest.slice(0, i), ...rest.slice(i + 1)], order); order.pop(); }
    };
    permute(base, []);
  }
  const left = Math.max(0, plan.budget - plan.monthly);
  return { parts: best ?? base, left, leftShare: left / whole, separated: Boolean(best) };
}

export type MapPoint = { lat: number; lng: number; number: number; title: string; label: string; station: boolean; verified: boolean };
/** The picks that have a usable map pin (supplied or at their station, not under review), numbered as in the list. */
export function mapPoints(plan: CampaignPlan): { points: MapPoint[]; missing: number } {
  const points: MapPoint[] = [];
  plan.picks.forEach((pick, index) => {
    const site = pick.site;
    if (usablePin(site)) points.push({ lat: site.lat, lng: site.lng, number: index + 1, title: `${index + 1}. ${titleOf(site)} (${codeOf(site)})`, label: placeTitle(site), station: site.coordinateStatus === 'station', verified: site.coordinateStatus === 'verified' });
  });
  return { points, missing: plan.picks.length - points.length };
}
/** "Map pins as supplied by AD Media; …": what can honestly be said about the pins shown. */
export function pinsNote(points: readonly MapPoint[]): string {
  const verified = points.filter(point => point.verified).length;
  return verified === points.length && points.length ? 'Map pins verified by AD Media.' : verified === 0 ? 'Map pins as supplied by AD Media; not verified.' : 'Map pins as supplied by AD Media; some are not verified.';
}
/** A flat (equirectangular) view that frames the points in a width × height box: east-west distances are scaled by the
 *  cosine of the latitude so the map is not stretched. `kmPerUnit` sizes the scale bar. */
export function fitView(points: ReadonlyArray<{ lat: number; lng: number }>, width: number, height: number, pad: number, minSpanKm = 5) {
  const lats = points.map(point => point.lat), lngs = points.map(point => point.lng);
  const midLat = (Math.min(...lats) + Math.max(...lats)) / 2, midLng = (Math.min(...lngs) + Math.max(...lngs)) / 2, cos = Math.cos(midLat * Math.PI / 180);
  const minSpan = minSpanKm / 111.32;
  const spanLat = Math.max(Math.max(...lats) - Math.min(...lats), minSpan), spanLng = Math.max((Math.max(...lngs) - Math.min(...lngs)) * cos, minSpan);
  const scale = Math.min((width - 2 * pad) / spanLng, (height - 2 * pad) / spanLat);
  const project = (lat: number, lng: number): [number, number] => [width / 2 + (lng - midLng) * cos * scale, height / 2 - (lat - midLat) * scale];
  return { project, kmPerUnit: 111.32 / scale };
}
/** A round scale-bar length (1, 2, 5, 10, 20 or 50 km) about a quarter of the map's width. */
export function scaleBarKm(kmPerUnit: number, width: number): number {
  const target = kmPerUnit * width * .25;
  return [1, 2, 5, 10, 20, 50].reduce((best, km) => Math.abs(km - target) < Math.abs(best - target) ? km : best, 1);
}
