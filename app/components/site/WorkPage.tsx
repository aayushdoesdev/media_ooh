'use client';
// v30: one of the public site's inner pages, in the dark shell (see SiteChrome.tsx). Nothing here is invented: no case
// studies, team or company facts are shown until AD Media supplies them.
import { useMemo, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { FORMAT_FILTERS, formatLabel, regionLabel, sitePath, titleOf, type PublicSite } from '../market/model';
import { useCatalogue } from '../market/store';
import { ROUTES, briefHref, exploreType } from '../../lib/routes';
import Next from './Next';
import { SitePage } from './SiteChrome';

// ---------------------------------------------------------------------------------------------------------------
// Our work: AD Media's sites as photographed, straight from the catalogue
// ---------------------------------------------------------------------------------------------------------------
const WORK_PAGE = 24;
// A place's first listing comes before its further listings, so the page opens on many places, not one station's ten boards.
const placesFirst = (group: PublicSite[]) => {
  const seen = new Set<string>(), first: PublicSite[] = [], rest: PublicSite[] = [];
  for (const site of group) { const place = titleOf(site); if (seen.has(place)) rest.push(site); else { seen.add(place); first.push(site); } }
  return first.concat(rest);
};
export default function WorkPage() {
  const { sites, error, retry } = useCatalogue();
  const [format, setFormat] = useState('all'), [shown, setShown] = useState(WORK_PAGE);
  // Only listings that have a photograph.
  const photographed = useMemo(() => (sites ?? []).filter(site => site.photos.length > 0), [sites]);
  const formats = useMemo(() => FORMAT_FILTERS.map(([value, label]) => ({ value, label, count: photographed.filter(site => site.format === value).length })).filter(item => item.count > 0), [photographed]);
  // "All" takes turns between the formats, so the first screen shows every kind of media rather than 24 of one.
  const mixed = useMemo(() => {
    const groups = formats.map(item => placesFirst(photographed.filter(site => site.format === item.value))), out: PublicSite[] = [];
    for (let i = 0; groups.some(group => i < group.length); i++) for (const group of groups) if (i < group.length) out.push(group[i]);
    return out.concat(photographed.filter(site => !formats.some(item => item.value === site.format)));
  }, [photographed, formats]);
  const list = format === 'all' ? mixed : placesFirst(photographed.filter(site => site.format === format));
  const choose = (value: string) => { setFormat(value); setShown(WORK_PAGE); };
  return <SitePage active="work" className="nx-inner">
    <header className="nx-page-head"><p className="in-kicker">Past work</p><h1>Our work,<br/>out on the street.</h1><p>AD Media’s own sites, as photographed; each picture opens its listing.</p></header>
    <section className="nx-work" aria-label="Site photographs">
      {error ? <div className="nx-empty" role="alert"><h2>The photographs could not be loaded.</h2><p>Check your connection and try again.</p><button type="button" className="nx-button" onClick={retry}>Try again</button></div>
        : !sites ? <p className="nx-empty" role="status">Loading the photographs…</p>
        : photographed.length === 0 ? <div className="nx-empty"><h2>No site photographs are published yet.</h2><p>They will appear here as AD Media adds them to the marketplace.</p><a className="nx-button" href={ROUTES.explore}>Open the marketplace</a></div>
        : <>
          <div className="nx-work-filter" role="group" aria-label="Media type">
            <button type="button" aria-pressed={format === 'all'} onClick={() => choose('all')}>All<span>{photographed.length}</span></button>
            {formats.map(item => <button type="button" key={item.value} aria-pressed={format === item.value} onClick={() => choose(item.value)}>{item.label}<span>{item.count}</span></button>)}
          </div>
          <ul className="nx-work-grid">{list.slice(0, shown).map(site => <li key={site.id}>
            <a href={sitePath(site)}>
              <span className="nx-work-photo"><img src={site.photos[0].thumb || site.photos[0].url} alt={site.photos[0].caption || `${formatLabel(site.format)} at ${titleOf(site)}`} loading="lazy" decoding="async" width="600" height="450"/></span>
              <span className="nx-work-title">{titleOf(site)}</span>
              <span className="nx-work-meta">{formatLabel(site.format)}, {regionLabel(site.city)}</span>
            </a>
          </li>)}</ul>
          <div className="nx-work-more">
            <p role="status">Showing {Math.min(shown, list.length)} of {list.length} photographed sites{format === 'all' ? '' : ` in ${formats.find(item => item.value === format)?.label.toLowerCase()}`}.</p>
            {shown < list.length && <button type="button" className="nx-button nx-button-ghost" onClick={() => setShown(value => value + WORK_PAGE)}>Show more</button>}
            <a className="nx-link" href={format === 'all' ? ROUTES.explore : exploreType(format)}>Open {format === 'all' ? 'all of them' : 'these'} in the marketplace<ArrowUpRight size={17} aria-hidden="true"/></a>
          </div>
          <p className="nx-fine nx-work-note">Photographs from AD Media’s supplied catalogues and decks. A campaign seen in a photograph was on that site when the picture was taken; it is not a case study or an endorsement. Availability and current creative are confirmed separately.</p>
        </>}
    </section>
    <Next title={<>Seen a site<br/>that fits?</>} text="Add it to your media plan, choose your dates and send one enquiry. The team confirms availability and the rate.">
      <a className="nx-button" href={ROUTES.explore}>Explore media<ArrowUpRight size={18} aria-hidden="true"/></a><a className="nx-button nx-button-ghost" href={briefHref()}>Share a brief</a>
    </Next>
  </SitePage>;
}
