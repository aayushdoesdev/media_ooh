'use client';
// v40: "Start from the map" on the home page. A live map of AD Media's catalogue, drawn from the listings themselves:
// every dot is a listed site with a usable map pin, coloured by its media type, on the Mumbai coast (Natural Earth,
// public domain; the same file the planner's map uses). As the section comes in the dots appear, a scan line sweeps
// across, and the highlight moves from one photographed place to the next with its name and type. Clicking anywhere
// opens the marketplace map. With reduced motion (html without data-motion) it is still: no entrance, no sweep, and the
// highlight stays on the first place.
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { exploreMap } from '../../lib/routes';
import { FORMAT_FILTERS, formatLabel, regionLabel, titleOf, type PublicSite } from '../market/model';
import { MEDIA_HUES, fitView } from './planner';
import { usablePin } from './search';

const W = 760, H = 520, PAD = 34, COAST = '/journey/data/coast.json', STEP_MS = 2800;
type Ring = [number, number][];
let coastOnce: Promise<Ring> | null = null;
const loadCoast = () => coastOnce ??= fetch(COAST).then(response => response.ok ? response.json() as Promise<{ ring?: unknown }> : Promise.reject(new Error('coast')))
  .then(data => Array.isArray(data.ring) ? data.ring as Ring : []).catch(() => []);

export default function HomeMap({ sites }: { sites: PublicSite[] | null }) {
  const box = useRef<HTMLAnchorElement>(null);
  const [near, setNear] = useState(false), [visible, setVisible] = useState(false), [coast, setCoast] = useState<Ring>([]);
  const [step, setStep] = useState(0);

  // The coast is fetched as the map comes near the screen; the highlight only moves while the map is on screen.
  useEffect(() => {
    const element = box.current;
    if (!element || typeof IntersectionObserver === 'undefined') { setNear(true); setVisible(true); return; }
    const nearby = new IntersectionObserver(entries => { if (entries.some(entry => entry.isIntersecting)) { setNear(true); nearby.disconnect(); } }, { rootMargin: '600px 0px' });
    const onScreen = new IntersectionObserver(entries => setVisible(entries.some(entry => entry.isIntersecting)), { threshold: .25 });
    nearby.observe(element); onScreen.observe(element);
    return () => { nearby.disconnect(); onScreen.disconnect(); };
  }, []);
  useEffect(() => { if (near) { let live = true; void loadCoast().then(ring => { if (live) setCoast(ring); }); return () => { live = false; }; } }, [near]);

  const pinned = useMemo(() => (sites ?? []).filter(usablePin), [sites]);
  const view = useMemo(() => pinned.length ? fitView(pinned, W, H, PAD, 8) : null, [pinned]);
  const dots = useMemo(() => view ? pinned.map(site => { const [x, y] = view.project(site.lat, site.lng); return { site, x, y }; }) : [], [pinned, view]);
  const land = useMemo(() => view && coast.length ? `M${coast.map(([lng, lat]) => view.project(lat, lng).map(value => value.toFixed(1)).join(' ')).join('L')}Z` : '', [view, coast]);
  // The places the highlight visits: one photographed listing per place, spread over the map.
  const tour = useMemo(() => {
    const seen = new Set<string>(), picks: typeof dots = [];
    for (const dot of dots) { const place = titleOf(dot.site); if (dot.site.photos.length && !seen.has(place)) { seen.add(place); picks.push(dot); } }
    return picks.sort((a, b) => (a.x * 7 + a.y * 13) % 97 - (b.x * 7 + b.y * 13) % 97).slice(0, 12);
  }, [dots]);
  const counts = useMemo(() => FORMAT_FILTERS.map(([format, label]) => ({ format, label, count: pinned.filter(site => site.format === format).length })).filter(item => item.count > 0), [pinned]);

  useEffect(() => {
    // html[data-motion] is set by the home page when motion is allowed (not reduced motion).
    if (!visible || tour.length < 2 || !document.documentElement.hasAttribute('data-motion')) return;
    const timer = window.setInterval(() => { if (!document.hidden) setStep(value => (value + 1) % tour.length); }, STEP_MS);
    return () => window.clearInterval(timer);
  }, [visible, tour.length]);

  const focus = tour.length ? tour[step % tour.length] : null;
  const label = focus ? { title: titleOf(focus.site), kind: `${formatLabel(focus.site.format)} · ${regionLabel(focus.site.city)}` } : null;
  const labelWidth = label ? Math.max(label.title.length * 8.6, label.kind.length * 6.6) + 28 : 0;
  const left = focus ? focus.x > W * .58 : false, below = focus ? focus.y < 70 : false;

  return <div className="in-homemap">
    <a ref={box} className="in-homemap-frame in-corners" href={exploreMap()} aria-label={`Open the marketplace map${pinned.length ? `: ${pinned.length} listings with a map pin` : ''}`}>
      <svg viewBox={`0 0 ${W} ${H}`} role="presentation" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
        <defs>
          <pattern id="in-homemap-grid" width="38" height="38" patternUnits="userSpaceOnUse"><path d="M38 0H0V38" fill="none" stroke="rgba(255,181,71,.07)" strokeWidth="1"/></pattern>
          <linearGradient id="in-homemap-sweep" x1="0" x2="1"><stop offset="0" stopColor="rgba(255,181,71,0)"/><stop offset=".85" stopColor="rgba(255,181,71,.12)"/><stop offset="1" stopColor="rgba(255,181,71,.5)"/></linearGradient>
          <radialGradient id="in-homemap-glow"><stop offset="0" stopColor="rgba(255,181,71,.35)"/><stop offset="1" stopColor="rgba(255,181,71,0)"/></radialGradient>
        </defs>
        <rect width={W} height={H} fill="url(#in-homemap-grid)"/>
        {land && <path className="in-homemap-land" d={land}/>}
        <g className="in-homemap-dots">{dots.map((dot, index) => <circle key={dot.site.id} cx={dot.x.toFixed(1)} cy={dot.y.toFixed(1)} r="3.4" fill={MEDIA_HUES[dot.site.format] ?? '#ffb547'} style={{ '--d': `${(index % 48) * 22}ms` } as CSSProperties}/>)}</g>
        <rect className="in-homemap-sweep" x="-140" y="0" width="140" height={H} fill="url(#in-homemap-sweep)"/>
        {focus && label && <g key={focus.site.id} className="in-homemap-focus" transform={`translate(${focus.x.toFixed(1)} ${focus.y.toFixed(1)})`}>
          <circle r="34" fill="url(#in-homemap-glow)"/>
          <circle className="in-homemap-ring" r="9"/>
          <circle className="in-homemap-ring in-homemap-ring-late" r="9"/>
          <circle r="5" fill="#ffb547" stroke="#100c07" strokeWidth="2"/>
          <g transform={`translate(${left ? -(labelWidth + 16) : 16} ${below ? 12 : -44})`}><g className="in-homemap-label">
            <rect width={labelWidth.toFixed(0)} height="50" rx="9"/>
            <text x="14" y="21" className="in-homemap-label-title">{label.title}</text>
            <text x="14" y="38" className="in-homemap-label-kind">{label.kind}</text>
          </g></g>
        </g>}
      </svg>
      <span className="in-homemap-hud" aria-hidden="true"><i/>LIVE · {pinned.length ? `${pinned.length} PINNED` : 'LOADING'}</span>
      <span className="in-homemap-open">Open the map<span aria-hidden="true">↗</span></span>
    </a>
    {counts.length > 0 && <ul className="in-homemap-legend" aria-label="Listings on the map, by media type">{counts.map(item => <li key={item.format}><i style={{ background: MEDIA_HUES[item.format] }} aria-hidden="true"/>{item.label}<span>{item.count}</span></li>)}</ul>}
  </div>;
}
