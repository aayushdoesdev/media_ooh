// v30: every public page's address in one place. New components build their links from here, so a page can move
// (and the static copy of the site can swap its own addresses in) without hunting through the markup.
export const ROUTES = {
  home: '/',
  explore: '/explore',
  plan: '/plan',
  moment: '/moment',
  requests: '/requests',
  /** v37: no page of its own any more (the 3D city was removed); the address lands on the marketplace map. */
  world: '/world',
  work: '/work',
  about: '/about',
  contact: '/contact',
  stations: '/stations',
  studio: '/try',
  metaverse: '/metaverse/index.html',
  login: '/workspace',
  privacy: '/privacy',
  terms: '/terms',
  credits: '/credits',
} as const;

export type RouteName = keyof typeof ROUTES;

/** The marketplace, filtered to one media type (the values the marketplace already reads from `?type=`). */
export const exploreType = (type: string) => `${ROUTES.explore}?type=${encodeURIComponent(type)}`;
/** v32: the marketplace, filtered to regions (the catalogue's own region names, e.g. "THANE - KALYAN"). */
export const exploreRegion = (regions: string[]) => `${ROUTES.explore}?region=${encodeURIComponent(regions.join(','))}`;
/** The marketplace, filtered to one station. */
export const exploreStation = (station: string) => `${ROUTES.explore}?station=${encodeURIComponent(station)}`;
/** v35: the marketplace opened on its map ("Book by Location"). The marketplace reads `?view=map`. */
export const exploreMap = () => `${ROUTES.explore}?view=map`;
/** v35: the marketplace, nearest first from the visitor's position ("Near me"). The marketplace reads `?near=1`. */
export const exploreNear = () => `${ROUTES.explore}?near=1`;
/** v35: the home page's own sections that other pages link to (ids on the home page). */
export const HOME_SECTIONS = { campaign: '/#campaign', location: '/#location', moment: '/#moment' } as const;

/** v35: "Near me". The browser is asked for the visitor's position only when they tap a "near me" button; the position
 *  is kept in this tab (sessionStorage), rounded to about 100 m, and never put in an address or sent anywhere. */
export const NEAR_KEY = 'admedia.near';
export type Spot = { lat: number; lng: number };
/** The position "near me" was last asked for in this tab, or null. */
export function readSpot(): Spot | null {
  try {
    const value = JSON.parse(sessionStorage.getItem(NEAR_KEY) || 'null') as Partial<Spot> | null;
    return value && Number.isFinite(value.lat) && Number.isFinite(value.lng) ? { lat: value.lat!, lng: value.lng! } : null;
  } catch { return null; }
}
/** Why a position could not be had: the visitor said no, the browser cannot tell, or it took too long. */
export type SpotFailure = 'denied' | 'unsupported' | 'unavailable';
/** Asks the browser for the visitor's position (call it from a tap) and keeps it in this tab. */
export function locate(): Promise<Spot> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) { reject('unsupported' satisfies SpotFailure); return; }
    navigator.geolocation.getCurrentPosition(position => {
      const spot = { lat: Math.round(position.coords.latitude * 1000) / 1000, lng: Math.round(position.coords.longitude * 1000) / 1000 };
      try { sessionStorage.setItem(NEAR_KEY, JSON.stringify(spot)); } catch { /* private mode: used for this page only */ }
      resolve(spot);
    }, error => reject((error.code === error.PERMISSION_DENIED ? 'denied' : 'unavailable') satisfies SpotFailure), { enableHighAccuracy: false, timeout: 12000, maximumAge: 600000 });
  });
}
/** What to tell a visitor whose position could not be had. */
export const SPOT_FAILURE: Record<SpotFailure, string> = {
  denied: 'Location was not shared, so nothing is sorted by distance. Pick a station or an area on the map instead.',
  unsupported: 'This browser cannot share a location here. Pick a station or an area on the map instead.',
  unavailable: 'Your location could not be found just now. Try again, or pick a station or an area on the map.',
};
/** One listing. */
export const siteHref = (code: string) => `${ROUTES.explore}/${encodeURIComponent(code)}`;

/** What a visitor has just chosen, carried to the brief form so they need not pick it again. */
export type BriefPrefill = { format?: string; areas?: string };
/** The brief form on the Contact page, optionally with a format and a place already filled in. */
export function briefHref(prefill: BriefPrefill = {}) {
  const query = new URLSearchParams();
  if (prefill.format) query.set('format', prefill.format);
  if (prefill.areas) query.set('areas', prefill.areas.slice(0, 60));
  const text = query.toString();
  return `${ROUTES.contact}${text ? `?${text}` : ''}#brief`;
}
/** Reads a prefill back out of the Contact page's address. */
export function briefFromSearch(search: string): BriefPrefill {
  const query = new URLSearchParams(search), format = query.get('format') ?? undefined, areas = query.get('areas') ?? undefined;
  return { ...(format ? { format } : {}), ...(areas ? { areas } : {}) };
}

/** Sections that lived on the home page until v29, and where each lives now. Old links and bookmarks still land. */
export const MOVED_HOME_SECTIONS: Record<string, string> = {
  '#contact': `${ROUTES.contact}#brief`,
  '#stations': ROUTES.stations,
  '#services': `${ROUTES.about}#formats`,
  '#how': `${ROUTES.about}#how`,
  '#faq': `${ROUTES.about}#faq`,
  '#about': ROUTES.about,
  '#experience': ROUTES.studio,
  '#inventory': ROUTES.work,
  '#metaverse': ROUTES.metaverse,
  // v34's "ways to book" (#book) became v35's "Plan a campaign" section.
  '#book': HOME_SECTIONS.campaign,
  // v36 (owner: "minimalist, to the point"): v35's real screens and the six steps after a request left the home page.
  '#screens': exploreType('digital'),
  '#after': ROUTES.moment,
};
