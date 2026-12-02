'use client';
// One site: photographs, the 3D tour, the real-photo mockup, the map, facts with their provenance,
// availability for the visitor's dates, and the way into a booking enquiry.
import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Box, Camera, ChevronLeft, ChevronRight, ExternalLink, ImageIcon, MapPin, Navigation } from 'lucide-react';
import MapView from './MapView';
import { availabilityFor, distanceKm, faceArea, formatLabel, lightingLabel, money, pinNote, quadIsUsable, regionLabel, shortDate, sitePath, sizeLabel, titleOf, todayInIndia, type Block, type PublicSite, isRoadside, componentsLabel, rateLabel } from './model';
import AreaKnowledgeCard from './AreaKnowledge';
import { CreativeBar, PhotoMockup, StreetView, TourFrame, type TourFacts } from './SiteViews';
import { planActions, useCatalogue, usePlan } from './store';
import { AvailabilityChip, CatalogueState, DateRange, MarketFooter, MarketHeader, PlanToggle, PriceLine, SiteCard, Trust } from './ui';
import './marketplace.css';

type View = 'photos' | 'tour' | 'mockup' | 'map' | 'street';
// v25: shorter tab names so all five views fit across a phone.
const TAB_SHORT: Record<View, string> = { photos: 'Photos', tour: '3D', mockup: 'Mockup', map: 'Map', street: 'Street' };
const COMPASS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];

function Calendar({ site, start, end }: { site: PublicSite; start: string | null; end: string | null }) {
  const today = todayInIndia();
  const months = useMemo(() => {
    const first = (start && start > today ? start : today).slice(0, 7);
    return Array.from({ length: 4 }, (_, index) => { const [year, month] = first.split('-').map(Number), date = new Date(Date.UTC(year, month - 1 + index, 1)); return { year: date.getUTCFullYear(), month: date.getUTCMonth() }; });
  }, [start, today]);
  const blockOn = (day: string): Block | undefined => site.blocks.find(block => block.kind === 'booked' && block.start <= day && day <= block.end) ?? site.blocks.find(block => block.start <= day && day <= block.end);
  return <div className="mk-calendar" aria-label="Availability calendar">
    {months.map(({ year, month }) => {
      const firstDay = new Date(Date.UTC(year, month, 1)), offset = (firstDay.getUTCDay() + 6) % 7, days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
      return <div className="mk-month" key={`${year}-${month}`}>
        <h4>{firstDay.toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' })}</h4>
        <div className="mk-month-grid" role="img" aria-label={`${firstDay.toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' })}: ${site.blocks.some(block => block.start.slice(0, 7) <= `${year}-${String(month + 1).padStart(2, '0')}` && `${year}-${String(month + 1).padStart(2, '0')}` <= block.end.slice(0, 7)) ? 'has marked dates' : 'no dates marked'}`}>
          {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((label, index) => <span className="mk-day-name" key={index}>{label}</span>)}
          {Array.from({ length: offset }, (_, index) => <span key={`gap-${index}`}/>)}
          {Array.from({ length: days }, (_, index) => {
            const day = `${year}-${String(month + 1).padStart(2, '0')}-${String(index + 1).padStart(2, '0')}`, block = blockOn(day);
            return <span key={day} className="mk-day" data-kind={block?.kind} data-past={day < today || undefined} data-picked={start && end && start <= day && day <= end ? true : undefined}>{index + 1}</span>;
          })}
        </div>
      </div>;
    })}
    <p className="mk-calendar-legend"><span><i data-kind="booked"/>Booked</span><span><i data-kind="hold"/>On hold</span><span><i data-kind="maintenance"/>Maintenance</span><span><i data-picked="true"/>Your dates</span></p>
  </div>;
}

export default function SitePage({ code }: { code: string }) {
  const { sites, config, error, retry } = useCatalogue();
  const plan = usePlan();
  const wanted = decodeURIComponent(code).toLowerCase();
  const site = useMemo(() => sites?.find(item => (item.mediaCode ?? '').toLowerCase() === wanted || item.id.toLowerCase() === wanted) ?? null, [sites, wanted]);
  const [view, setView] = useState<View>('photos'), [photo, setPhoto] = useState(0);
  const [facts, setFacts] = useState<TourFacts | null>(null);
  useEffect(() => { if (site) document.title = `${titleOf(site)}${site.mediaCode ? ` · ${site.mediaCode}` : ''} — AD Media OOH`; }, [site]);
  // A link such as /explore/ADM-SW-001?view=tour opens straight into that view.
  useEffect(() => { const wantedView = new URLSearchParams(location.search).get('view'); if (wantedView && ['photos', 'tour', 'mockup', 'map', 'street'].includes(wantedView)) setView(wantedView as View); }, []);

  // v25: a view chosen from further down the page (or by keys) stays visible in the tab bar, which scrolls on narrow screens.
  useEffect(() => {
    const tab = document.getElementById(`mk-tab-${view}`), bar = tab?.parentElement; if (!tab || !bar) return;
    const left = tab.offsetLeft, right = left + tab.offsetWidth;
    if (left < bar.scrollLeft) bar.scrollTo({ left: left - 4, behavior: 'smooth' }); else if (right > bar.scrollLeft + bar.clientWidth) bar.scrollTo({ left: right - bar.clientWidth + 4, behavior: 'smooth' });
  }, [view, site]);
  const siblings = useMemo(() => site && site.lat != null ? (sites ?? []).filter(item => item.id !== site.id && item.lat === site.lat && item.lng === site.lng) : [], [site, sites]);
  const nearby = useMemo(() => {
    if (!site || site.lat == null || site.lng == null) return [];
    const here = { lat: site.lat, lng: site.lng };
    return (sites ?? []).filter(item => item.id !== site.id && item.lat != null && item.lng != null && !(item.lat === site.lat && item.lng === site.lng))
      .map(item => ({ item, km: distanceKm(here, { lat: item.lat!, lng: item.lng! }) })).sort((a, b) => a.km - b.km).slice(0, 3);
  }, [site, sites]);

  if (!sites || !site) return <div className="mk-page nx"><MarketHeader active="site"/><main id="main" className="mk-site">
    {!sites ? <CatalogueState error={error} retry={retry} loading={!error}/> : <div className="mk-empty"><h2>This site is not listed.</h2><p>It may have been withdrawn, or the link may be incomplete.</p><a className="mk-button" href="/explore">Explore all media<ArrowRight size={16}/></a></div>}
  </main><MarketFooter/></div>;

  const availability = availabilityFor(site, plan.start, plan.end), area = faceArea(site), pin = pinNote(site), inPlan = plan.ids.includes(site.id);
  const hasMockup = site.photos.some(item => quadIsUsable(item.quad)), hasPin = site.lat != null && site.lng != null;
  const current = site.photos[Math.min(photo, Math.max(0, site.photos.length - 1))];
  const requestQuote = () => { if (!inPlan) planActions.toggle(site.id); location.href = '/plan#enquiry'; };
  // v20: the 3D road tour and the photo mockup are for roadside hoardings and screens; station, train, street and
  // promotion media are shown by photograph and map.
  const roadside = isRoadside(site), fromSheet = (date: string | null) => Boolean(site.sheet && date && date === site.sheet.asOf), boards = componentsLabel(site);
  const tabs: Array<[View, string, React.ReactNode, boolean]> = [['photos', 'Photos', <Camera size={16} key="i"/>, true], ['tour', '3D tour', <Box size={16} key="i"/>, roadside], ['mockup', 'Photo mockup', <ImageIcon size={16} key="i"/>, roadside], ['map', 'Map', <MapPin size={16} key="i"/>, true], ['street', 'Street View', <Navigation size={16} key="i"/>, hasPin]];

  type Row = { label: string; value: React.ReactNode; trust?: React.ReactNode };
  const rows: Row[] = [
    { label: 'Media code', value: site.mediaCode ?? '—', trust: site.sheet?.sheetCode ? <Trust kind="review">Written “{site.sheet.sheetCode}” in the sheet</Trust> : site.hasSourceRecord ? <Trust kind="catalogue">Catalogue</Trust> : undefined },
    { label: 'Format', value: `${formatLabel(site.format)}${site.mediaType ? ` · ${site.mediaType}` : ''}`, trust: <Trust kind="catalogue">Catalogue</Trust> },
    ...(site.station ? [{ label: 'Railway station', value: <a href={`/explore?station=${encodeURIComponent(site.station)}`}>{site.station}</a>, trust: site.stationSource === 'admin' ? <Trust kind="verified">Entered by AD Media</Trust> : <Trust kind="catalogue">From the catalogue address</Trust> }] : []),
    { label: 'Size of the face', value: sizeLabel(site), trust: site.width == null ? <Trust kind="missing">Not supplied</Trust> : site.dimensionUnitInferred ? <Trust kind="estimated">Unit inferred as feet</Trust> : <Trust kind="catalogue">Catalogue</Trust> },
    ...(area != null ? [{ label: 'Face area', value: `${area.toLocaleString('en-IN')} sq ft`, trust: <Trust kind="estimated">Calculated from size</Trust> }] : []),
    ...(boards ? [{ label: 'Boards in the package', value: boards, trust: <Trust kind="catalogue">AD Media sheet</Trust> }] : []),
    ...(site.sheet?.trains ? [{ label: 'Trains', value: `${site.sheet.trains}`, trust: <Trust kind="catalogue">AD Media sheet</Trust> }] : []),
    ...(site.sheet?.note ? [{ label: 'Note', value: site.sheet.note, trust: <Trust kind="catalogue">AD Media sheet</Trust> }] : []),
    ...(site.quantity != null && site.quantity > 1 ? [{ label: 'Quantity', value: `${site.quantity} units${site.totalAreaSqft != null ? ` · ${site.totalAreaSqft.toLocaleString('en-IN')} sq ft in total` : ''}`, trust: <Trust kind="catalogue">Catalogue</Trust> }] : []),
    { label: 'Lighting', value: lightingLabel(site.lighting), trust: site.lighting ? <Trust kind="catalogue">Catalogue</Trust> : <Trust kind="missing">Not supplied</Trust> },
    // v26: the sheet's traffic code is left out until AD Media supplies its legend (a code without a key told buyers nothing).
    ...(site.resolution ? [{ label: 'Screen resolution', value: `${site.resolution} px`, trust: <Trust kind="catalogue">Catalogue</Trust> }] : []),
    ...(site.slotSeconds != null ? [{ label: 'Screen loop', value: `${site.slotSeconds} s slot${site.loopSeconds != null ? ` in a ${site.loopSeconds} s loop` : ''}`, trust: <Trust kind="catalogue">Catalogue</Trust> }] : []),
    { label: 'Facing', value: site.headingDeg != null ? `${COMPASS[Math.round(site.headingDeg / 45) % 8]} (${Math.round(site.headingDeg)}°)${site.facing ? ` · ${site.facing}` : ''}` : site.facing || 'Not supplied', trust: site.headingDeg != null || site.facing ? <Trust kind="verified">Entered by AD Media</Trust> : <Trust kind="missing">Estimated only in the 3D tour</Trust> },
    { label: 'Height above ground', value: site.elevation != null ? `${site.elevation} ft to the base` : 'Not supplied', trust: site.elevation != null ? <Trust kind="verified">Entered by AD Media</Trust> : <Trust kind="missing">Assumed only in the 3D tour</Trust> },
    { label: 'Map pin', value: hasPin ? `${site.lat!.toFixed(5)}, ${site.lng!.toFixed(5)}` : site.mapMode === 'none' ? 'Not applicable' : 'Not available', trust: <Trust kind={pin.kind === 'verified' ? 'verified' : pin.kind === 'catalogue' ? 'catalogue' : pin.kind}>{pin.text}</Trust> },
    { label: 'Monthly rate', value: rateLabel(site), trust: site.rate == null ? <Trust kind="missing">Not published</Trust> : fromSheet(site.rateVerifiedAt) ? <Trust kind="catalogue">AD Media sheet, {shortDate(site.rateVerifiedAt)}</Trust> : site.rateVerifiedAt ? <Trust kind="verified">Confirmed {shortDate(site.rateVerifiedAt)}</Trust> : <Trust kind="review">Unverified</Trust> },
    { label: 'Availability', value: availability.label, trust: fromSheet(site.availabilityVerifiedAt) ? <Trust kind="catalogue">AD Media sheet, {shortDate(site.availabilityVerifiedAt)}{site.sheet?.availabilityRaw ? ` · “${site.sheet.availabilityRaw}”` : ''}</Trust> : site.availabilityVerifiedAt ? <Trust kind="verified">Checked {shortDate(site.availabilityVerifiedAt)}</Trust> : <Trust kind="missing">Confirmed on enquiry{site.sheet?.availabilityNote ? ` · ${site.sheet.availabilityNote}` : ''}</Trust> },
  ];

  return <div className="mk-page nx">
    <MarketHeader active="site"/>
    <main id="main" className="mk-site">
      <a className="mk-back" href="/explore"><ArrowLeft size={16}/>All media</a>
      <header className="mk-site-head">
        <p className="mk-card-kicker"><span><MapPin size={13}/>{regionLabel(site.city)}</span>{site.mediaCode && <span>{site.mediaCode}</span>}<span>{formatLabel(site.format)}</span></p>
        <h1>{titleOf(site)}</h1>
        <p className="mk-site-address">{site.address}</p>
      </header>

      <div className="mk-site-layout">
        <div className="mk-site-main">
          <div className="mk-tabs" role="tablist" aria-label="Ways to view this site" onKeyDown={event => {
            // v25: the tab pattern's keys: arrows move between views, Home and End jump to the first and last.
            const ids = tabs.filter(tab => tab[3]).map(tab => tab[0]), at = ids.indexOf(view);
            const next = event.key === 'ArrowRight' ? ids[(at + 1) % ids.length] : event.key === 'ArrowLeft' ? ids[(at - 1 + ids.length) % ids.length] : event.key === 'Home' ? ids[0] : event.key === 'End' ? ids[ids.length - 1] : null;
            if (!next) return; event.preventDefault(); setView(next); document.getElementById(`mk-tab-${next}`)?.focus();
          }}>{tabs.filter(tab => tab[3]).map(([id, label, icon]) => <button type="button" role="tab" key={id} id={`mk-tab-${id}`} aria-selected={view === id} aria-controls="mk-viewer" aria-label={label} tabIndex={view === id ? 0 : -1} onClick={() => setView(id)}>{icon}<span className="mk-tab-long">{label}</span><span className="mk-tab-short" aria-hidden="true">{TAB_SHORT[id]}</span></button>)}</div>
          <div className="mk-viewer" id="mk-viewer" role="tabpanel" aria-labelledby={`mk-tab-${view}`} data-view={view}>
            {view === 'photos' && (current ? <div className="mk-gallery">
              <div className="mk-gallery-stage"><img src={current.url} alt={`Site photograph of ${titleOf(site)}`}/>
                {site.photos.length > 1 && <div className="mk-gallery-nav"><button type="button" aria-label="Previous photograph" disabled={photo === 0} onClick={() => setPhoto(photo - 1)}><ChevronLeft size={20}/></button><span>{photo + 1} / {site.photos.length}</span><button type="button" aria-label="Next photograph" disabled={photo >= site.photos.length - 1} onClick={() => setPhoto(photo + 1)}><ChevronRight size={20}/></button></div>}
                <span className="mk-mockup-badge">Site photograph</span></div>
              {site.photos.length > 1 && <div className="mk-mockup-thumbs" role="group" aria-label="Photographs">{site.photos.map((item, index) => <button type="button" key={item.url} aria-pressed={index === photo} aria-label={`Photograph ${index + 1}`} onClick={() => setPhoto(index)}><img src={item.thumb || item.url} alt="" loading="lazy"/></button>)}</div>}
              <p className="mk-fineprint">From AD Media’s supplied catalogue. The capture date and the campaign shown are not verified, and the display may look different today.</p>
            </div> : <div className="mk-mockup-empty is-awaited"><ImageIcon size={26}/><h3>Photo awaited</h3><p>AD Media has not supplied a photograph of this {formatLabel(site.format).toLowerCase()} yet; it will be added here. {roadside ? 'The 3D tour and the map show its size and location.' : site.mapMode === 'none' ? 'The details below give its sizes and rate.' : 'The map shows where it is.'}</p></div>)}
            {/* The tour stays mounted once opened so returning to it does not rebuild the scene. */}
            <div hidden={view !== 'tour'}>{(view === 'tour' || facts) && <TourFrame site={site} onFacts={setFacts} onFallback={() => undefined}/>}</div>
            {view === 'mockup' && <PhotoMockup site={site}/>}
            {view === 'map' && <div className="mk-site-map">
              {hasPin ? <MapView sites={[site, ...siblings]} config={config} selectedKey={null} onSelect={() => undefined} cooperative focus={{ lat: site.lat!, lng: site.lng! }}/> : site.mapMode === 'none' ? <div className="mk-mockup-empty"><MapPin size={26}/><h3>Runs on the line</h3><p>Train media travel with the trains{site.railLines.length ? ` of the ${site.railLines.join(' and ')} line` : ''}, so there is no single place to pin.</p></div> : <div className="mk-mockup-empty"><MapPin size={26}/><h3>{pin.text}</h3><p>{site.coordinateStatus === 'needs_review' ? 'The supplied coordinates for this site conflict with its address, so no pin is shown.' : 'The sheet gives no coordinates for this site.'} The link below searches the address instead.</p></div>}
              <p className="mk-fineprint"><Trust kind={pin.kind === 'verified' ? 'verified' : pin.kind === 'catalogue' ? 'catalogue' : pin.kind}>{pin.text}</Trust> {!hasPin ? '' : pin.kind === 'verified' ? `AD Media confirmed this pin${site.coordinatesVerifiedAt ? ` on ${shortDate(site.coordinatesVerifiedAt)}` : ''}.` : site.coordinateStatus === 'station' ? 'The pin is the station, as the sheet gives it; the exact place inside the station is not in the sheet.' : 'The pin is the coordinate supplied in the inventory. It may mark the area rather than the exact structure.'} {site.mapUrl && <a href={site.mapUrl} target="_blank" rel="noopener noreferrer">{site.mapMode === 'pin' ? 'Open the pin in Google Maps' : 'Search this address in Google Maps'}<ExternalLink size={13}/></a>}</p>
            </div>}
            {view === 'street' && <StreetView site={site} config={config}/>}
          </div>
          {/* v26: on phones the rate, size and the quote button come straight after the photographs; the side card
              (with the dates and the plan) still follows further down. Hidden on larger screens, where the side card is beside. */}
          <div className="mk-phone-summary" aria-label="Rate and size">
            <AvailabilityChip availability={availability}/>
            <p className="mk-side-price"><PriceLine site={site}/></p>
            <ul className="mk-side-list"><li><span>Size</span>{sizeLabel(site)}</li>{area != null && <li><span>Face area</span>{area.toLocaleString('en-IN')} sq ft</li>}<li><span>Lighting</span>{lightingLabel(site.lighting)}</li></ul>
            <button type="button" className="mk-button mk-button-wide" onClick={requestQuote}>Check dates &amp; get a quote<ArrowRight size={17}/></button>
          </div>
          <CreativeBar site={site}/>
          {view !== 'tour' && view !== 'mockup' && <p className="mk-jump">{hasPin && roadside && <button type="button" className="mk-link-button" onClick={() => setView('tour')}><Box size={15}/>See it in the 3D tour</button>}{hasMockup && <button type="button" className="mk-link-button" onClick={() => setView('mockup')}><ImageIcon size={15}/>Put your artwork on the photograph</button>}</p>}

          <section className="mk-section" aria-labelledby="mk-details"><h2 id="mk-details">The details</h2>
            <dl className="mk-specs">{rows.map(row => <div key={row.label}><dt>{row.label}</dt><dd>{row.value}{row.trust}</dd></div>)}</dl>
            <p className="mk-fineprint">Each label says where a value comes from. “Catalogue” is AD Media’s supplied inventory record; “Entered by AD Media” and dated labels are the team’s own updates. Final dimensions and terms are confirmed in your proposal. Record last updated {shortDate(site.updatedAt)}.</p>
          </section>

          <AreaKnowledgeCard site={site}/>

          <section className="mk-section" aria-labelledby="mk-availability"><h2 id="mk-availability">Availability</h2>
            <DateRange/>
            <p className="mk-availability-line"><AvailabilityChip availability={availability}/><span>{availability.detail}</span></p>
            {site.blocks.length > 0 || site.status !== 'unconfirmed' ? <Calendar site={site} start={plan.start} end={plan.end}/> : <p className="mk-fineprint">No dates have been published for this site, so the calendar is empty. Choose your dates and send an enquiry for a confirmed answer.</p>}
          </section>

          <section className="mk-section" aria-labelledby="mk-visibility"><h2 id="mk-visibility">Visibility estimates</h2>
            {facts ? <><dl className="mk-facts">{facts.map(([term, value, note]) => <div key={term}><dt>{term}</dt><dd>{value}{note && <small>{note}</small>}</dd></div>)}</dl>
              <p className="mk-fineprint"><Trust kind="estimated">Estimate</Trust> Worked out in the 3D tour from the catalogue size, the source pin and open map data. These are planning aids, not measured visibility, traffic, reach or impressions.</p></>
              : <p className="mk-fineprint">Open the <button type="button" className="mk-link-button" onClick={() => setView('tour')}>3D tour</button> to estimate the clear approach distance, time in view and readable text size for this site.</p>}
          </section>

          {siblings.length > 0 && <section className="mk-section" aria-labelledby="mk-siblings"><h2 id="mk-siblings">Also at this map pin</h2><p className="mk-fineprint">{siblings.length === 1 ? 'One other media entry shares' : `${siblings.length} other media entries share`} this source coordinate.</p><div className="mk-grid">{siblings.map(item => <SiteCard key={item.id} site={item} start={plan.start} end={plan.end}/>)}</div></section>}
          {nearby.length > 0 && <section className="mk-section" aria-labelledby="mk-nearby"><h2 id="mk-nearby">Nearby</h2><div className="mk-grid">{nearby.map(({ item, km }) => <div key={item.id} className="mk-nearby"><SiteCard site={item} start={plan.start} end={plan.end}/><span>{km < 1 ? `${Math.round(km * 100) * 10} m` : `${km.toFixed(1)} km`} away, pin to pin</span></div>)}</div></section>}
        </div>

        <aside className="mk-site-side" aria-label="Plan and enquire">
          <div className="mk-side-card">
            <AvailabilityChip availability={availability}/>
            <p className="mk-side-price"><PriceLine site={site}/></p>
            <ul className="mk-side-list"><li><span>Size</span>{sizeLabel(site)}</li>{area != null && <li><span>Face area</span>{area.toLocaleString('en-IN')} sq ft</li>}<li><span>Lighting</span>{lightingLabel(site.lighting)}</li></ul>
            <DateRange/>
            <button type="button" className="mk-button mk-button-wide" onClick={requestQuote}>Check dates &amp; get a quote<ArrowRight size={17}/></button>
            <PlanToggle site={site}/>
            <p className="mk-fineprint">An enquiry asks the team for confirmed dates and a rate. It does not reserve the site.</p>
          </div>
        </aside>
      </div>
    </main>
    <MarketFooter/>
    <div className="mk-sticky-cta"><PlanToggle site={site} compact/><button type="button" className="mk-button" onClick={requestQuote}>Get a quote<ArrowRight size={16}/></button></div>
  </div>;
}
export { sitePath };
