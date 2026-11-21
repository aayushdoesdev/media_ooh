'use client';
// Small shared pieces of the marketplace interface.
import { useEffect, useState, type ReactNode } from 'react';
import { ArrowUpRight, BadgeCheck, Box, CalendarDays, Check, CircleDashed, FileText, HelpCircle, ImageIcon, MapPin, Menu, Plus, RefreshCw, X } from 'lucide-react';
import { availabilityFor, codeOf, faceArea, formatLabel, lightingLabel, money, pinNote, quadIsUsable, regionLabel, shortDate, sitePath, sizeLabel, titleOf, todayInIndia, type Availability, type PublicSite, isRoadside } from './model';
import { planActions, usePlan } from './store';

export function MarketHeader({ active }: { active: 'explore' | 'plan' | 'site' }) {
  const plan = usePlan();
  const [open, setOpen] = useState(false);
  useEffect(() => { if (!open) return; const close = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); }; addEventListener('keydown', close); return () => removeEventListener('keydown', close); }, [open]);
  return <header className="mk-header">
    <a className="mk-logo" href="/" aria-label="AD Media OOH home"><img src="/brand/admedia-logo.png" alt="AD Media OOH" width="139" height="57"/></a>
    <nav className={`mk-nav${open ? ' is-open' : ''}`} id="mk-menu" aria-label="Marketplace">
      <a href="/explore" aria-current={active === 'explore' ? 'page' : undefined}>Explore media</a>
      <a href="/plan" aria-current={active === 'plan' ? 'page' : undefined}>Your plan{plan.ids.length > 0 && <span className="mk-count">{plan.ids.length}</span>}</a>
      <a href="/#services">What we offer</a>
      <a href="/#stations">Stations</a>
      <a href="/workspace">Client login</a>
      <a className="mk-nav-cta" href="/#contact">Let’s talk</a>
    </nav>
    <div className="mk-header-actions">
      <a className="mk-plan-link" href="/plan" aria-label={`Your plan, ${plan.ids.length} ${plan.ids.length === 1 ? 'site' : 'sites'}`}><FileText size={17}/><span>Plan</span>{plan.ids.length > 0 && <span className="mk-count">{plan.ids.length}</span>}</a>
      <button type="button" className="mk-menu-toggle" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="mk-menu" onClick={() => setOpen(!open)}>{open ? <X size={22}/> : <Menu size={22}/>}</button>
    </div>
  </header>;
}

export function MarketFooter() {
  return <footer className="mk-footer">
    <p>Photographs and specifications come from AD Media’s supplied catalogue. Availability, final dimensions and rates are confirmed by the team in your proposal.</p>
    <nav aria-label="Legal"><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/credits">Credits and map data</a><a href="/">AD Media home</a></nav>
  </footer>;
}

type TrustKind = 'verified' | 'catalogue' | 'estimated' | 'review' | 'missing';
const TRUST_ICON: Record<TrustKind, ReactNode> = { verified: <BadgeCheck size={13}/>, catalogue: <FileText size={13}/>, estimated: <CircleDashed size={13}/>, review: <HelpCircle size={13}/>, missing: <CircleDashed size={13}/> };
/** A short provenance label: where a value came from and how far to trust it. */
export function Trust({ kind, children }: { kind: TrustKind; children: ReactNode }) {
  return <span className="mk-trust" data-kind={kind}>{TRUST_ICON[kind]}{children}</span>;
}

export function AvailabilityChip({ availability }: { availability: Availability }) {
  return <span className="mk-status" data-state={availability.state} title={availability.detail}><i aria-hidden="true"/>{availability.label}</span>;
}

export function PriceLine({ site }: { site: PublicSite }) {
  if (site.rate == null) return <span className="mk-price is-request">Price on request</span>;
  // v20: rates from AD Media's sheet carry its basis (per board, per FOB package…) and the sheet's date.
  const fromSheet = Boolean(site.sheet && site.rateVerifiedAt === site.sheet.asOf);
  const basis = site.sheet?.rateBasis?.replace(/^per month$/, '') ?? '';
  return <span className="mk-price"><strong>{money(site.rate)}</strong> / month{basis ? <small> · {basis.replace(/, per month$/, '').replace(/^per month, /, '')}</small> : null}{fromSheet ? <small> · AD Media sheet, {shortDate(site.rateVerifiedAt)}</small> : site.rateVerifiedAt ? <small> · confirmed {shortDate(site.rateVerifiedAt)}</small> : <small> · unverified</small>}</span>;
}

export function PlanToggle({ site, compact = false }: { site: PublicSite; compact?: boolean }) {
  const plan = usePlan(), added = plan.ids.includes(site.id);
  return <button type="button" className={`mk-plan-toggle${added ? ' is-added' : ''}${compact ? ' is-compact' : ''}`} aria-pressed={added} onClick={event => { event.preventDefault(); event.stopPropagation(); planActions.toggle(site.id); }} aria-label={added ? `Remove ${titleOf(site)} from your plan` : `Add ${titleOf(site)} to your plan`}>
    {added ? <Check size={16}/> : <Plus size={16}/>}<span>{added ? 'In your plan' : 'Add to plan'}</span>
  </button>;
}

export function SiteCard({ site, start, end, onHover, selected = false }: { site: PublicSite; start?: string | null; end?: string | null; onHover?: (id: string | null) => void; selected?: boolean }) {
  const photo = site.photos[0], availability = availabilityFor(site, start, end), area = faceArea(site), pin = pinNote(site);
  const mockup = site.photos.some(item => quadIsUsable(item.quad));
  return <article className={`mk-card${selected ? ' is-selected' : ''}`} onMouseEnter={() => onHover?.(site.id)} onMouseLeave={() => onHover?.(null)} data-site={site.id}>
    <a className="mk-card-media" href={sitePath(site)} tabIndex={-1} aria-hidden="true">
      {photo ? <img src={photo.thumb || photo.url} alt="" loading="lazy" decoding="async" width="640" height="480"/> : <span className="mk-card-nophoto"><ImageIcon size={22}/><strong>Photo awaited</strong><small>AD Media will add it</small></span>}
      <span className="mk-card-format" data-format={site.format}>{formatLabel(site.format)}</span>
    </a>
    <div className="mk-card-body">
      <p className="mk-card-kicker"><span><MapPin size={12}/>{regionLabel(site.city)}</span>{site.mediaCode && <span>{site.mediaCode}</span>}{site.station && <span className="mk-card-station">{site.station} station</span>}</p>
      <h3><a href={sitePath(site)}>{titleOf(site)}</a></h3>
      <p className="mk-card-address">{site.address}</p>
      <ul className="mk-card-specs" aria-label="Specifications">
        <li>{sizeLabel(site)}</li>
        {area != null && <li>{area.toLocaleString('en-IN')} sq ft</li>}
        <li>{lightingLabel(site.lighting)}</li>
      </ul>
      <div className="mk-card-flags"><AvailabilityChip availability={availability}/><PriceLine site={site}/></div>
      <div className="mk-card-tools">
        <span className="mk-card-caps">
          {site.lat != null && isRoadside(site) && <span title="3D tour available"><Box size={14}/>3D tour</span>}
          {mockup && <span title="Preview artwork on the site photograph"><ImageIcon size={14}/>Photo mockup</span>}
          {pin.kind !== 'catalogue' && pin.kind !== 'verified' && <span className="is-note" title={pin.text}><HelpCircle size={14}/>{pin.kind === 'missing' ? 'No pin' : 'Pin review'}</span>}
        </span>
        <PlanToggle site={site} compact/>
      </div>
    </div>
  </article>;
}

export function DateRange({ compact = false }: { compact?: boolean }) {
  const plan = usePlan(), today = todayInIndia();
  return <div className={`mk-dates${compact ? ' is-compact' : ''}`} role="group" aria-label="Campaign dates">
    <label><span><CalendarDays size={14}/>Start</span><input type="date" min={today} value={plan.start ?? ''} onChange={event => planActions.setDates(event.target.value || null, plan.end && event.target.value && plan.end < event.target.value ? event.target.value : plan.end)}/></label>
    <label><span>End</span><input type="date" min={plan.start ?? today} value={plan.end ?? ''} onChange={event => planActions.setDates(plan.start, event.target.value || null)}/></label>
    {(plan.start || plan.end) && <button type="button" className="mk-link-button" onClick={() => planActions.setDates(null, null)}>Clear dates</button>}
  </div>;
}

export function CatalogueState({ error, retry, loading }: { error: boolean; retry: () => void; loading: boolean }) {
  if (error) return <div className="mk-empty" role="alert"><h2>The inventory could not be loaded.</h2><p>Check your connection and try again.</p><button type="button" className="mk-button" onClick={retry}><RefreshCw size={16}/>Try again</button></div>;
  if (loading) return <div className="mk-empty" role="status"><span className="mk-spinner" aria-hidden="true"/><p>Loading the inventory…</p></div>;
  return <div className="mk-empty"><h2>The inventory is being prepared.</h2><p>Listed sites will appear here once the team publishes them. In the meantime, tell us what you have in mind.</p><a className="mk-button" href="/#contact">Start a conversation<ArrowUpRight size={16}/></a></div>;
}

export { codeOf };
