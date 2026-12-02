// v35: how anything on the site opens the campaign planner (contract in docs/v35-brief.md). On the home page the
// planner listens for the 'ad-plan-campaign' event, fills itself in from the text and scrolls into view. On a page
// without it, the visitor is taken to the home page's planner with the text in the address (?plan=), which the
// planner reads once and then removes. This module is tiny on purpose: the Instant panel, on every page, imports it
// without loading the planner itself.
import { ROUTES } from '../../lib/routes';

export const PLAN_EVENT = 'ad-plan-campaign';
export type PlanEventDetail = { text?: string };
/** The longest brief carried from elsewhere. */
export const PLAN_TEXT_MAX = 160;

let mounted = 0;
/** Called by the planner while it is on the page; returns the function that says it has gone. */
export function plannerMounted(): () => void { mounted++; return () => { mounted = Math.max(0, mounted - 1); }; }

/** The home page's planner with a brief filled in. */
export const plannerAddress = (text?: string) => `${ROUTES.home}${text ? `?plan=${encodeURIComponent(text)}` : ''}#campaign`;

/** The marketplace map showing these listings' regions (and their one media type, when they share one). */
export function mapAddress(sites: ReadonlyArray<{ city: string; format: string }>): string {
  const params = new URLSearchParams(), regions = [...new Set(sites.map(site => site.city))], types = [...new Set(sites.map(site => site.format))];
  if (regions.length) params.set('region', regions.join(','));
  if (types.length === 1 && MAP_TYPES.includes(types[0])) params.set('type', types[0]);
  params.set('view', 'map');
  return `${ROUTES.explore}?${params}`;
}
/** Media types the marketplace can filter by. */
const MAP_TYPES = ['static', 'digital', 'station', 'transit', 'street', 'activation'];

/** Opens the campaign planner, optionally with what is being promoted (and where) already typed. */
export function openPlanner(text?: string) {
  const clean = text?.trim().slice(0, PLAN_TEXT_MAX) || undefined;
  if (mounted > 0) { window.dispatchEvent(new CustomEvent<PlanEventDetail>(PLAN_EVENT, { detail: { text: clean } })); return; }
  location.assign(plannerAddress(clean));
}
