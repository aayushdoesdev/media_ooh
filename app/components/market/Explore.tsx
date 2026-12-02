'use client';
// Discover: search, filter and map every listed site.
// v35: the address can open the map view (`?view=map`, the home page's "Book by Location") and sort nearest first
// (`?near=1`, "Near me"). The position for "near me" is asked for only when the visitor taps a button, and stays in
// this tab (routes.ts: readSpot, locate).
import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, List, LocateFixed, Map as MapIcon, Search, SlidersHorizontal, X } from 'lucide-react';
import MapView from './MapView';
import { availabilityFor, distanceKm, faceArea, formatLabel, lightingLabel, matchesQuery, money, regionLabel, SIZE_BANDS, sitePath, sizeBand, sizeLabel, stationOptions, titleOf, type PinGroup, type PublicSite, FORMAT_FILTERS } from './model';
import { usePlan, useCatalogue } from './store';
import { AvailabilityChip, CatalogueState, DateRange, MarketFooter, MarketHeader, PlanToggle, PriceLine, SiteCard } from './ui';
import { locate, readSpot, SPOT_FAILURE, type Spot, type SpotFailure } from '../../lib/routes';
import './marketplace.css';

type Filters = { q: string; type: string; regions: string[]; stations: string[]; sizes: string[]; lighting: string[]; availability: 'any' | 'not-booked' | 'confirmed'; priced: boolean; maxRate: string; sort: 'recommended' | 'largest' | 'smallest' | 'price' | 'near' };
type View = 'list' | 'map';
const DEFAULTS: Filters = { q: '', type: 'all', regions: [], stations: [], sizes: [], lighting: [], availability: 'any', priced: false, maxRate: '', sort: 'recommended' };
const LIGHTING = ['led', 'front_lit', 'back_lit', 'non_lit', 'unknown'];

function readFilters(): Filters {
  const params = new URLSearchParams(location.search), list = (key: string) => (params.get(key) || '').split(',').filter(Boolean);
  const type = params.get('type'), availability = params.get('availability'), sort = params.get('sort');
  return {
    q: (params.get('q') || '').slice(0, 80), type: type && FORMAT_FILTERS.some(([id]) => id === type) ? type : 'all', regions: list('region'), stations: list('station').map(name => name.slice(0, 60)).slice(0, 20), sizes: list('size').filter(id => SIZE_BANDS.some(band => band.id === id)),
    lighting: list('lighting').filter(id => LIGHTING.includes(id)), availability: availability === 'not-booked' || availability === 'confirmed' ? availability : 'any',
    priced: params.get('priced') === '1', maxRate: /^\d{1,10}$/.test(params.get('max') || '') ? params.get('max')! : '',
    sort: params.get('near') === '1' ? 'near' : sort === 'largest' || sort === 'smallest' || sort === 'price' ? sort : 'recommended',
  };
}
/** v35: `?view=map` opens the map (on a phone, where the list and the map take turns). */
const readView = (): View => new URLSearchParams(location.search).get('view') === 'map' ? 'map' : 'list';
function writeFilters(filters: Filters, view: View) {
  const params = new URLSearchParams();
  if (filters.q.trim()) params.set('q', filters.q.trim());
  if (filters.type !== 'all') params.set('type', filters.type);
  for (const [key, values] of [['region', filters.regions], ['station', filters.stations], ['size', filters.sizes], ['lighting', filters.lighting]] as const) if (values.length) params.set(key, values.join(','));
  if (filters.availability !== 'any') params.set('availability', filters.availability);
  if (filters.priced) params.set('priced', '1');
  if (filters.maxRate) params.set('max', filters.maxRate);
  if (filters.sort === 'near') params.set('near', '1');
  else if (filters.sort !== 'recommended') params.set('sort', filters.sort);
  if (view === 'map') params.set('view', 'map');
  const query = params.toString();
  history.replaceState(null, '', query ? `?${query}` : location.pathname);
}
const toggle = (values: string[], value: string) => values.includes(value) ? values.filter(item => item !== value) : [...values, value];
/** "about 2.4 km away", "about 12 km away", "under 1 km away": map pins are the catalogue's, not surveyed, so distances are rounded. */
const kmLabel = (km: number) => km < 1 ? 'under 1 km away' : km < 10 ? `about ${km.toFixed(1)} km away` : `about ${Math.round(km)} km away`;

export default function Explore() {
  const { sites, config, error, retry } = useCatalogue();
  const plan = usePlan();
  const [filters, setFilters] = useState<Filters>(DEFAULTS), [ready, setReady] = useState(false);
  const [view, setView] = useState<View>('list'), [sheet, setSheet] = useState(false);
  const [selected, setSelected] = useState<PinGroup | null>(null), [hovered, setHovered] = useState<string | null>(null);
  // "Near me": the position asked for in this tab (null until the visitor shares it) and how asking went.
  const [spot, setSpot] = useState<Spot | null>(null), [locating, setLocating] = useState<'idle' | 'asking' | SpotFailure>('idle');
  const dialog = useRef<HTMLDialogElement>(null);
  const typeRow = useRef<HTMLDivElement>(null);
  // The address and the tab's stored position are read once, after the first render (the server has neither).
  // eslint-disable-next-line react-hooks/set-state-in-effect -- reading the browser's address and storage on mount
  useEffect(() => { setFilters(readFilters()); setView(readView()); setSpot(readSpot()); setReady(true); }, []);
  useEffect(() => { if (ready) writeFilters(filters, view); }, [filters, view, ready]);
  /** Asks for the visitor's position (only ever from a tap or a choice in the Sort list), then sorts nearest first. */
  const findMe = () => {
    setLocating('asking');
    locate().then(found => { setSpot(found); setLocating('idle'); setFilters(current => ({ ...current, sort: 'near' })); }, (reason: SpotFailure) => setLocating(reason));
  };
  useEffect(() => { const element = dialog.current; if (!element) return; if (sheet && !element.open) element.showModal(); if (!sheet && element.open) element.close(); }, [sheet]);
  const patch = (change: Partial<Filters>) => { setFilters(current => ({ ...current, ...change })); setSelected(null); };

  const all = sites ?? [];

  const typeOptions: Array<[string, string]> = [['all', 'All media'], ...FORMAT_FILTERS.filter(([id]) => all.some(site => site.format === id))];
  // v20: a media type chosen from a link (e.g. ?type=street) may sit off-screen in the scrolling row on a phone; bring it into view.
  useEffect(() => { const row = typeRow.current, chip = row?.querySelector<HTMLElement>('button[aria-pressed=true]'); if (!row || !chip || row.scrollWidth <= row.clientWidth) return; row.scrollLeft = Math.max(0, chip.offsetLeft - (row.clientWidth - chip.offsetWidth) / 2); }, [filters.type, ready, typeOptions.length]);
  const regions = useMemo(() => [...new Set(all.map(site => site.city))].sort(), [all]);
  const stations = useMemo(() => stationOptions(all), [all]);
  const pricedCount = useMemo(() => all.filter(site => site.rate != null).length, [all]);
  const confirmedCount = useMemo(() => all.filter(site => site.status === 'available').length, [all]);
  const results = useMemo(() => {
    const maxRate = filters.maxRate ? Number(filters.maxRate) : null;
    const matched = all.filter(site => {
      if (!matchesQuery(site, filters.q)) return false;
      if (filters.type !== 'all' && site.format !== filters.type) return false;
      if (filters.regions.length && !filters.regions.includes(site.city)) return false;
      if (filters.stations.length && !filters.stations.includes(site.station ?? '')) return false;
      if (filters.sizes.length && !filters.sizes.includes(sizeBand(site) ?? '')) return false;
      if (filters.lighting.length && !filters.lighting.includes(site.lighting ?? 'unknown')) return false;
      if ((filters.priced || maxRate != null) && site.rate == null) return false;
      if (maxRate != null && site.rate! > maxRate) return false;
      if (filters.availability !== 'any') {
        const state = availabilityFor(site, plan.start, plan.end).state;
        if (filters.availability === 'confirmed' ? state !== 'available' : state === 'booked' || state === 'maintenance') return false;
      }
      return true;
    });
    const area = (site: PublicSite) => faceArea(site) ?? -1;
    const recommended = (a: PublicSite, b: PublicSite) => Number(b.photos.length > 0) - Number(a.photos.length > 0) || (a.mediaCode ?? a.name).localeCompare(b.mediaCode ?? b.name);
    // Nearest first: sites without a map pin go last, in the usual order.
    const away = (site: PublicSite) => spot && site.lat != null && site.lng != null ? distanceKm(spot, { lat: site.lat, lng: site.lng }) : Infinity;
    if (filters.sort === 'largest') matched.sort((a, b) => area(b) - area(a));
    else if (filters.sort === 'smallest') matched.sort((a, b) => (area(a) < 0 ? Infinity : area(a)) - (area(b) < 0 ? Infinity : area(b)));
    else if (filters.sort === 'price') matched.sort((a, b) => (a.rate ?? Infinity) - (b.rate ?? Infinity));
    else if (filters.sort === 'near' && spot) matched.sort((a, b) => (away(a) - away(b)) || recommended(a, b));
    else matched.sort(recommended);
    return matched;
  }, [all, filters, plan.start, plan.end, spot]);
  const nearest = filters.sort === 'near' && spot ? results.find(site => site.lat != null && site.lng != null) ?? null : null;
  const unpinned = results.filter(site => site.lat == null).length;
  const activeCount = filters.regions.length + filters.stations.length + filters.sizes.length + filters.lighting.length + Number(filters.availability !== 'any') + Number(filters.priced) + Number(Boolean(filters.maxRate));
  const anyFilter = activeCount > 0 || filters.q.trim() !== '' || filters.type !== 'all';
  const reset = () => patch({ ...DEFAULTS, sort: filters.sort });
  const selectedSites = selected ? selected.sites.filter(site => results.some(result => result.id === site.id)) : [];

  const chips = (label: string, options: Array<{ id: string; label: string; count: number }>, values: string[], key: 'regions' | 'stations' | 'sizes' | 'lighting') => <fieldset className="mk-filter-group">
    <legend>{label}</legend>
    <div className="mk-chip-row">{options.map(option => <button type="button" key={option.id} className="mk-chip" aria-pressed={values.includes(option.id)} onClick={() => patch({ [key]: toggle(values, option.id) } as Partial<Filters>)}>{option.label}<small>{option.count}</small></button>)}</div>
  </fieldset>;

  return <div className="mk-page nx">
    <MarketHeader active="explore"/>
    <main id="main" className={`mk-explore${sites && all.length ? '' : ' is-empty'}`} data-view={view}>
      <div className="mk-left">
      <section className="mk-toolbar" aria-label="Search and filters">
        <div className="mk-toolbar-head">
          <div><span className="mk-eyebrow">Explore media</span><h1>Find your place in the city.</h1></div>
          <p>{sites ? `${all.length} media across ${regions.length} regions: hoardings, screens, station, train and street media. Rates and availability from AD Media's sheet; site photographs where supplied.` : 'Hoardings, screens, station, train and street media, with rates and availability from AD Media.'}</p>
        </div>
        <div className="mk-controls">
          <label className="mk-search"><Search size={18}/><input type="search" value={filters.q} onChange={event => patch({ q: event.target.value })} placeholder="Search an area, road, station or media code" aria-label="Search sites by area, road, station or media code" maxLength={80}/>{filters.q && <button type="button" aria-label="Clear search" onClick={() => patch({ q: '' })}><X size={16}/></button>}</label>
          <div className="mk-seg mk-seg-scroll" role="group" aria-label="Media type" ref={typeRow}>{typeOptions.map(([id, label]) => <button type="button" key={id} aria-pressed={filters.type === id} onClick={() => patch({ type: id })}>{label}</button>)}</div>
          <DateRange compact/>
          <button type="button" className="mk-button mk-button-outline mk-filter-open" onClick={() => setSheet(true)} aria-haspopup="dialog"><SlidersHorizontal size={16}/>Filters{activeCount > 0 && <span className="mk-count">{activeCount}</span>}</button>
        </div>
      </section>

      {!sites || !all.length ? <CatalogueState error={error} retry={retry} loading={!sites && !error}/> :
        <section className="mk-results" aria-label="Sites">
          <div className="mk-results-head">
            <p role="status"><strong>{results.length}</strong> {results.length === 1 ? 'site' : 'sites'}{anyFilter ? ` of ${all.length}` : ''}{plan.start && plan.end ? ' · availability for your dates' : ''}</p>
            {filters.stations.length > 0 && <p className="mk-active-stations">{filters.stations.map(name => <button type="button" key={name} className="mk-chip" aria-pressed="true" aria-label={`Remove the ${name} station filter`} onClick={() => patch({ stations: filters.stations.filter(item => item !== name) })}>{name} station<X size={13}/></button>)}</p>}
            <div>{anyFilter && <button type="button" className="mk-link-button" onClick={reset}>Reset filters</button>}
              <label className="mk-sort">Sort<select value={filters.sort} onChange={event => { const sort = event.target.value as Filters['sort']; patch({ sort }); if (sort === 'near' && !spot) findMe(); }}><option value="recommended">Recommended</option><option value="near">Nearest to me</option><option value="largest">Largest first</option><option value="smallest">Smallest first</option><option value="price" disabled={!pricedCount}>Price, low to high</option></select></label></div>
          </div>
          {filters.sort === 'near' && <div className="mk-near">
            {spot ? <p aria-live="polite"><LocateFixed size={16} aria-hidden="true"/><span>Nearest first, from your location (it stays on this device).{nearest ? ` Closest: ${titleOf(nearest)}, ${kmLabel(distanceKm(spot, { lat: nearest.lat!, lng: nearest.lng! }))}.` : ' None of these sites has a map pin yet.'} Distances use the catalogue’s map pins.</span></p>
              : locating === 'asking' ? <p aria-live="polite"><LocateFixed size={16} aria-hidden="true"/><span>Finding your location…</span></p>
              : <>
                {locating !== 'idle' && <p aria-live="polite"><span>{SPOT_FAILURE[locating]}</span></p>}
                <button type="button" className="mk-button mk-button-outline" onClick={findMe}><LocateFixed size={16} aria-hidden="true"/>{locating === 'idle' ? 'Use my location' : 'Try again'}</button>
                {locating === 'idle' && <span className="mk-near-why">See the nearest media first. Your browser asks before it shares your location, and it stays on this device.</span>}
              </>}
          </div>}
          {results.length ? <div className="mk-grid">{results.map(site => <SiteCard key={site.id} site={site} start={plan.start} end={plan.end} onHover={setHovered} selected={selectedSites.some(item => item.id === site.id)}/>)}</div>
            : <div className="mk-empty"><h2>No sites match this search.</h2><p>Try a wider area, another media type, or fewer filters.</p><button type="button" className="mk-button" onClick={reset}>Reset filters</button></div>}
          <MarketFooter/>
        </section>}
      </div>
      {sites && all.length > 0 && <aside className="mk-mapwrap" aria-label="Map">
          <MapView sites={results} config={config} selectedKey={selected?.key ?? null} highlightId={hovered} onSelect={setSelected} active={view === 'map'}/>
          <p className="mk-map-legend"><span><i className="is-static"/>Hoarding</span><span><i className="is-digital"/>Digital</span><span><i className="is-review"/>Pin under review</span><span className="mk-map-legend-note">Pins are source coordinates, not surveyed positions.{unpinned > 0 ? ` ${unpinned} listed ${unpinned === 1 ? 'site has' : 'sites have'} no confirmed pin.` : ''}</span></p>
          {selectedSites.length > 0 && <div className="mk-map-cards" role="region" aria-label={selectedSites.length > 1 ? `${selectedSites.length} media share this map pin` : 'Selected site'}>
            {selectedSites.length > 1 && <p className="mk-map-cards-note">{selectedSites.length} media share this source pin</p>}
            <div className="mk-map-cards-row">{selectedSites.map(site => <article className="mk-mini" key={site.id}>
              <a href={sitePath(site)} className="mk-mini-photo" tabIndex={-1} aria-hidden="true">{site.photos[0] ? <img src={site.photos[0].thumb || site.photos[0].url} alt="" loading="lazy"/> : <span/>}</a>
              <div><p className="mk-card-kicker"><span>{site.mediaCode}</span><span>{formatLabel(site.format)}</span></p><h3><a href={sitePath(site)}>{titleOf(site)}</a></h3><p className="mk-mini-specs">{sizeLabel(site)} · {lightingLabel(site.lighting)}</p>
                <div className="mk-mini-actions"><a className="mk-link-button" href={sitePath(site)}>View site<ArrowRight size={14}/></a><PlanToggle site={site} compact/></div></div>
            </article>)}</div>
            <button type="button" className="mk-map-cards-close" aria-label="Close" onClick={() => setSelected(null)}><X size={16}/></button>
          </div>}
        </aside>}

      {sites && all.length > 0 && <button type="button" className="mk-view-toggle" onClick={() => { setView(view === 'list' ? 'map' : 'list'); setSelected(null); }}>{view === 'list' ? <><MapIcon size={17}/>Map</> : <><List size={17}/>List</>}</button>}
    </main>

    <dialog ref={dialog} className="mk-sheet" aria-labelledby="mk-filter-title" onClose={() => setSheet(false)} onClick={event => { if (event.target === event.currentTarget) setSheet(false); }}>
      <div className="mk-sheet-body">
        <header><h2 id="mk-filter-title">Filters</h2><button type="button" className="mk-icon-button" aria-label="Close filters" onClick={() => setSheet(false)}><X size={20}/></button></header>
        {chips('Region', regions.map(region => ({ id: region, label: regionLabel(region), count: all.filter(site => site.city === region).length })), filters.regions, 'regions')}
        {stations.length > 0 && chips('Railway station', stations, filters.stations, 'stations')}
        {stations.length > 0 && <p className="mk-filter-note mk-filter-note-tight">Media at or outside a station. Stations come from each listing’s address, or from AD Media where they have set one.</p>}
        {chips('Size of the face', SIZE_BANDS.map(band => ({ id: band.id, label: band.label, count: all.filter(site => sizeBand(site) === band.id).length })), filters.sizes, 'sizes')}
        {chips('Lighting', LIGHTING.map(id => ({ id, label: id === 'unknown' ? 'Not supplied' : lightingLabel(id), count: all.filter(site => (site.lighting ?? 'unknown') === id).length })).filter(option => option.count > 0), filters.lighting, 'lighting')}
        <fieldset className="mk-filter-group"><legend>Availability</legend>
          <DateRange/>
          <div className="mk-radio-list">{([['any', 'Show everything', all.length], ['not-booked', 'Hide sites marked booked or under maintenance', null], ['confirmed', 'Only sites the team has marked available', confirmedCount]] as const).map(([id, label, count]) => <label key={id}><input type="radio" name="mk-availability" checked={filters.availability === id} onChange={() => patch({ availability: id })}/><span>{label}{count != null && <small>{count}</small>}</span></label>)}</div>
          <p className="mk-filter-note">{confirmedCount ? 'Availability is entered by the AD Media team and confirmed again when you enquire.' : 'The team has not published availability yet, so every site reads “unconfirmed”. Your enquiry gets a confirmed answer.'}</p>
        </fieldset>
        <fieldset className="mk-filter-group" disabled={!pricedCount}><legend>Monthly rate</legend>
          <label className="mk-check"><input type="checkbox" checked={filters.priced} onChange={event => patch({ priced: event.target.checked })}/><span>Only sites with a published rate<small>{pricedCount}</small></span></label>
          <label className="mk-field">Up to (₹ per month)<input type="number" inputMode="numeric" min={0} step={1000} value={filters.maxRate} onChange={event => patch({ maxRate: event.target.value.replace(/\D/g, '').slice(0, 10) })} placeholder={pricedCount ? `e.g. ${money(250000).slice(1)}` : 'No rates published'}/></label>
          <p className="mk-filter-note">{pricedCount ? `${pricedCount} of ${all.length} sites have a published rate. The rest are priced on request.` : 'No rates are published yet. Every site is priced on request, so this filter is switched off.'}</p>
        </fieldset>
        <footer><button type="button" className="mk-link-button" onClick={reset}>Reset</button><button type="button" className="mk-button" onClick={() => setSheet(false)}>Show {results.length} {results.length === 1 ? 'site' : 'sites'}</button></footer>
      </div>
    </dialog>

    {plan.ids.length > 0 && <a className="mk-tray" href="/plan"><span><strong>{plan.ids.length}</strong> {plan.ids.length === 1 ? 'site' : 'sites'} in your plan</span><span>Compare and request a quote<ArrowRight size={16}/></span></a>}
  </div>;
}
