// The offering: the five media categories of AD Media's concept note, plus bus shelters and street media, which
// AD Media confirmed on 18 November 2026. A format says "listed" only for media that are in the marketplace;
// everything else is by enquiry and says so. (v30: moved out of the home page so the home page and the About page
// read the same list. The words are the ones the site has carried since v26.)
import { ROUTES, briefHref, exploreType } from '../../lib/routes';
import type { StationOverview } from '../StationNetwork';

export type Totals = StationOverview['totals'] | null;
/** The enquiry topics the server accepts (app/lib/enquiries.ts), as the home page's quote buttons use them. */
export type QuoteService = 'hoardings' | 'digital' | 'station' | 'train' | 'street' | 'atl-btl' | 'several' | 'other';
/** v32: the big number on the home page. `value` is null until the marketplace answers; 0 means "by enquiry". */
export type OfferCount = { value: number | null; unit: string };
export type Offer = {
  /** The marketplace's own name for this media family. */
  type: string;
  /** The line the site has used for it. */
  name: string;
  photo: string;
  /** Where the photograph comes from, in the words shown beside it. */
  provenance: 'Real site photograph' | 'Portfolio photograph';
  body: string;
  detail: string[];
  /** What is listed today, from the marketplace's live counts. */
  status: (totals: Totals) => string;
  /** v32: how many are listed, for the home page's format grid. */
  count: (totals: Totals) => OfferCount;
  /** v32: the enquiry topic a quote for this format is filed under. */
  service: QuoteService;
  cta: { label: string; href: string };
  /** v32: where the home page's format grid sends a visitor to see what is listed, when that is not `cta`. */
  view?: { label: string; href: string };
};
const listed = (value: number | undefined, unit = 'listed'): OfferCount => ({ value: typeof value === 'number' ? value : null, unit });

export const OFFERS: Offer[] = [
  { type: 'Outdoor hoardings', name: 'Own the skyline.', photo: '/inventory/photos/hoarding-s11.webp', provenance: 'Real site photograph',
    body: 'Big ideas deserve a canvas with presence. Bring your brand to the roads, junctions and neighbourhoods that matter.',
    detail: ['Roadside hoardings and prominent outdoor formats', 'Location and approach-angle planning', 'Artwork guidance for scale and viewing distance'],
    status: totals => totals && totals.static > 0 ? `${totals.static} listed` : 'In the marketplace', cta: { label: 'Explore hoardings', href: exploreType('static') },
    count: totals => listed(totals?.static, 'hoardings listed'), service: 'hoardings' },
  { type: 'Digital outdoor', name: 'Bring your story to life.', photo: '/inventory/photos/digital-s17.webp', provenance: 'Real site photograph',
    body: 'A moving canvas for product launches, brand films and changing creative. See your campaign in motion.',
    detail: ['Digital and LED display planning', 'Video and motion creative previews', 'Screen specifications and schedules confirmed per site'],
    status: totals => totals && totals.digital > 0 ? `${totals.digital} listed` : 'In the marketplace', cta: { label: 'Explore digital screens', href: exploreType('digital') },
    count: totals => listed(totals?.digital, 'screens listed'), service: 'digital' },
  { type: 'Railway station media', name: 'Make the wait count.', photo: '/brand/station.webp', provenance: 'Portfolio photograph',
    body: 'Platforms, concourses and station entrances. Meet people in the spaces between where they are and where they’re going.',
    detail: ['Platform, pillar, subway and FOB boards, listed station by station', 'Station hoardings and screens at and outside stations', 'Formats selected for the surrounding space'],
    status: totals => totals && totals.stationMedia > 0 ? `${totals.stationMedia} listed at ${totals.stationsWithMedia} stations` : 'By enquiry', cta: { label: 'See stations', href: ROUTES.stations },
    count: totals => listed(totals?.stationMedia, totals ? `listed at ${totals.stationsWithMedia} ${totals.stationsWithMedia === 1 ? 'station' : 'stations'}` : 'listed'), service: 'station' },
  { type: 'Train media', name: 'Move with Mumbai.', photo: '/brand/train.webp', provenance: 'Portfolio photograph',
    body: 'From the first local to the last connection. Make your story part of the city’s everyday movement.',
    detail: ['Route maps, inside panels and exterior wraps on Central, Western and Harbour trains', 'LED screens inside Western line trains', 'A 3D coach preview is planned'],
    status: totals => totals && totals.transit > 0 ? `${totals.transit} listed` : 'By enquiry', cta: { label: 'Explore train media', href: exploreType('transit') },
    count: totals => listed(totals?.transit, 'train media listed'), service: 'train' },
  { type: 'Bus shelters & street media', name: 'Meet Mumbai at eye level.', photo: '/inventory/photos/bqs-s03.webp', provenance: 'Real site photograph',
    body: 'A familiar street. An unexpected idea. Create a considered brand presence at human scale.',
    detail: ['Bus shelters, sky-walk lit boxes and gantries at Thane station west', 'Neighbourhood-led location selection', 'More street formats by enquiry'],
    status: totals => totals && totals.street > 0 ? `${totals.street} listed` : 'By enquiry', cta: { label: 'Explore street media', href: exploreType('street') },
    count: totals => listed(totals?.street, 'street media listed'), service: 'street' },
  { type: 'ATL & BTL support', name: 'Beyond the hoarding.', photo: '/inventory/photos/station-s120.webp', provenance: 'Real site photograph',
    body: 'Media planning, brand activations and promotional campaigns, built around your brief.',
    detail: ['Media planning across formats', 'Promotion spaces at stations for sampling and activations', 'Scoped with the team from your brief'],
    status: totals => totals && totals.activation > 0 ? `${totals.activation} promotion spaces listed` : 'By brief', cta: { label: 'Share your brief', href: briefHref({ format: 'atl-btl' }) },
    count: totals => listed(totals?.activation, 'promotion spaces listed'), service: 'atl-btl', view: { label: 'Explore promotion spaces', href: exploreType('activation') } },
];

// v33: the home page's format grid, in the marketplace's own family names. Each family's count is its own listings only
// (the six add up to the total listed), and each tile opens the marketplace on that family.
export type Family = { type: 'static' | 'digital' | 'station' | 'transit' | 'street' | 'activation'; name: string; photo: string; provenance: Offer['provenance'] };
export const FAMILIES: Family[] = [
  { type: 'static', name: 'Hoardings', photo: '/inventory/photos/hoarding-s11.webp', provenance: 'Real site photograph' },
  { type: 'digital', name: 'Digital screens', photo: '/inventory/photos/digital-s17.webp', provenance: 'Real site photograph' },
  { type: 'station', name: 'Station media', photo: '/inventory/photos/fob-s16.webp', provenance: 'Real site photograph' },
  { type: 'transit', name: 'Train media', photo: '/brand/train.webp', provenance: 'Portfolio photograph' },
  { type: 'street', name: 'Bus shelters & street', photo: '/inventory/photos/bqs-s03.webp', provenance: 'Real site photograph' },
  { type: 'activation', name: 'Promotion spaces', photo: '/inventory/photos/station-s120.webp', provenance: 'Real site photograph' },
];
