'use client';
// v30: the one header, menu, media-plan panel and footer every public page shares.
// v34: the site is "Instant by AD Media": the Instant panel (the booking assistant) is part of every public page.
// v35 (owner, 1 Dec 2026): AD Media OOH's own logo top left; Instant stays as the assistant ("Ask Instant", with the
// Instant mark); a Marketplace button in the bar on every screen size, phones included; campaigns first in the menu
// and the footer. The bar: logo, Marketplace, Ask Instant, My media plan, Menu.
// A full-height menu that slides in from the right, a media-plan panel that lists what the visitor has added on this
// device, and a short footer. Both panels are native dialogs: the browser keeps focus inside them and Escape closes them.
// v36: the reference's bracket corners open round the Marketplace button on hover and focus; the menu's items are
// numbered in the kicker's monospace; the footer keeps the essential links only.
// v37 (owner: "remove 3d city"): "Explore 3D world" left the menu (its address lands on the marketplace map).
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowUpRight, ClipboardList, Menu as MenuIcon, Plus, Store, Trash2, X } from 'lucide-react';
import { HOME_SECTIONS, ROUTES } from '../../lib/routes';
import { formatLabel, money, regionLabel, sitePath, titleOf, type PublicSite } from '../market/model';
import { planActions, useCatalogue, usePlan } from '../market/store';
import { WhatsAppButton } from './WhatsApp';
import InstantPanel, { InstantMark, openInstant } from '../instant/InstantPanel';

export type SiteSection = 'home' | 'moment' | 'requests' | 'explore' | 'plan' | 'site' | 'world' | 'work' | 'about' | 'contact' | 'stations' | 'studio' | 'legal';

// Campaigns are the main business: planning one comes first, then the marketplace.
const PRIMARY: Array<{ key?: SiteSection; label: string; href: string }> = [
  { label: 'Plan a campaign', href: HOME_SECTIONS.campaign },
  { key: 'explore', label: 'Marketplace', href: ROUTES.explore },
  { key: 'moment', label: 'Book a moment', href: ROUTES.moment },
  { key: 'plan', label: 'My media plan', href: ROUTES.plan },
  { key: 'work', label: 'Our work', href: ROUTES.work },
  { key: 'about', label: 'About us', href: ROUTES.about },
  { key: 'contact', label: 'Get in touch', href: ROUTES.contact },
];
const SECONDARY: Array<{ key?: SiteSection; label: string; href: string }> = [
  { key: 'home', label: 'Home', href: ROUTES.home },
  { key: 'stations', label: 'Stations and trains', href: ROUTES.stations },
  { key: 'studio', label: 'Try your ad', href: ROUTES.studio },
  { key: 'requests', label: 'My requests', href: ROUTES.requests },
  { label: 'Metaverse Studio', href: ROUTES.metaverse },
  { label: 'Client login', href: ROUTES.login },
];
export const CONTACT = { email: 'info@admediaooh.com', phone: '+919920374688', phoneLabel: '+91 99203 74688', place: 'Mumbai, Maharashtra', linkedin: 'https://www.linkedin.com/showcase/ad-media-ooh-strategic-advertising-partner/' } as const;

/** Closes a dialog when the click lands on its backdrop (outside the panel itself). */
const backdropClose = (event: React.MouseEvent<HTMLDialogElement>) => { if (event.target === event.currentTarget) event.currentTarget.close(); };

/** What can be tapped. The WhatsApp button never sits on top of one of these. */
const TAPPABLE = 'a[href],button,input,select,textarea,label,summary,[role=button],[tabindex]:not([tabindex="-1"])';
/** v35 (owner, 1 Dec 2026: "the WhatsApp button covers content"): the floating WhatsApp button steps aside while the
 *  visitor scrolls down to read, comes back when they scroll up or reach the end, and is never left on top of a button,
 *  a link, a chip or a field. It sets html[data-wa-away]; instant.css hides the button. The marketplace's list and map
 *  are links and pins from edge to edge, so there only the reading rule applies. v36: only there; a listing and the
 *  media plan follow the full rule like every other page (it sat on "Check dates & get a quote"). */
function useCornerGuard() {
  useEffect(() => {
    const root = document.documentElement, market = Boolean(document.querySelector('.mk-page .mk-explore'));
    let last = scrollY, travel = 0, reading = false, away = false, coveredNow = false, looked = 0, frame = 0, idle = 0;
    /** The button's place on screen without the slide it makes as it hides or shows (else hiding would uncover). */
    const place = (button: HTMLElement) => {
      const box = button.getBoundingClientRect(), transform = getComputedStyle(button).transform;
      const shift = transform && transform !== 'none' ? new DOMMatrixReadOnly(transform) : null, dx = shift?.m41 ?? 0, dy = shift?.m42 ?? 0;
      return { left: box.left - dx, right: box.right - dx, top: box.top - dy, bottom: box.bottom - dy };
    };
    /** Is a button, a link, a chip or a field under the button, or within 6 px of it? A 5 by 5 grid of points, so a
     *  single line of text cannot slip between them. */
    const covered = () => {
      const button = document.querySelector<HTMLElement>('.nx-wa');
      if (!button || !button.offsetWidth) return false;
      const box = place(button), xs = [box.left - 6, box.left + 12, (box.left + box.right) / 2, box.right - 12, box.right + 6], ys = [box.top - 6, box.top + 12, (box.top + box.bottom) / 2, box.bottom - 12, box.bottom + 6];
      for (const x of xs) for (const y of ys) {
        if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) continue;
        // The topmost thing under the button (the button itself aside) decides.
        const under = document.elementsFromPoint(x, y).find(element => !button.contains(element));
        if (under?.closest(TAPPABLE)) return true;
      }
      return false;
    };
    const look = () => { coveredNow = !market && covered(); looked = performance.now(); };
    const check = () => {
      frame = 0;
      const y = scrollY, delta = y - last; last = y;
      travel = delta === 0 ? travel : Math.sign(delta) === Math.sign(travel) ? travel + delta : delta;
      if (travel > 24) reading = true; else if (travel < -24) reading = false;
      // While the page moves, what is under the button is looked at a few times a second, not on every frame.
      if (performance.now() - looked > 160) look();
      const end = innerHeight + y >= root.scrollHeight - 48;
      // A keyboard user who has reached the button keeps it.
      const focused = Boolean(document.activeElement?.closest('.nx-wa'));
      const next = !focused && ((reading && !end && y > 120) || coveredNow);
      if (next !== away) { away = next; root.toggleAttribute('data-wa-away', next); }
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(check); };
    /** Once the page has stopped moving, look again. Content also moves without a scroll (pictures arriving, a
     *  shortlist opening), so it looks once a second too. */
    const settle = () => { look(); schedule(); };
    const moved = () => { schedule(); clearTimeout(idle); idle = window.setTimeout(settle, 140); };
    addEventListener('scroll', moved, { passive: true }); addEventListener('resize', moved); addEventListener('focusin', schedule);
    const timer = setInterval(settle, 1000);
    settle();
    return () => { removeEventListener('scroll', moved); removeEventListener('resize', moved); removeEventListener('focusin', schedule); cancelAnimationFrame(frame); clearTimeout(idle); clearInterval(timer); root.removeAttribute('data-wa-away'); };
  }, []);
}

function PlanList() {
  const plan = usePlan(), { sites, error, retry } = useCatalogue();
  if (plan.ids.length === 0) return <div className="nx-plan-empty">
    <span className="nx-plan-empty-mark" aria-hidden="true"><Plus size={22}/></span>
    <h3>Your media plan is empty</h3>
    <p>Add hoardings, screens, station or train media as you explore. The plan stays on this device until you send it.</p>
    <a className="nx-button" href={ROUTES.explore}>Explore media<ArrowUpRight size={17}/></a>
  </div>;
  if (error) return <div className="nx-plan-empty" role="alert"><h3>Your plan could not be loaded</h3><p>Check your connection, then try again.</p><button type="button" className="nx-button" onClick={retry}>Try again</button></div>;
  if (!sites) return <p className="nx-plan-loading" role="status">Loading your plan…</p>;
  const chosen = plan.ids.map(id => sites.find(site => site.id === id)).filter((site): site is PublicSite => Boolean(site));
  const rated = chosen.filter(site => site.rate != null), total = rated.reduce((sum, site) => sum + (site.rate ?? 0), 0);
  return <>
    <ul className="nx-plan-list">{chosen.map(site => <li key={site.id}>
      <a className="nx-plan-thumb" href={sitePath(site)} tabIndex={-1} aria-hidden="true">{site.photos[0] ? <img src={site.photos[0].thumb || site.photos[0].url} alt="" loading="lazy" decoding="async"/> : <span>Photo awaited</span>}</a>
      <div className="nx-plan-item">
        <a href={sitePath(site)}>{titleOf(site)}</a>
        <span>{formatLabel(site.format)}, {regionLabel(site.city)}</span>
        <span>{site.rate != null ? `${money(site.rate)} a month` : 'Price on request'}</span>
      </div>
      <button type="button" className="nx-plan-remove" aria-label={`Remove ${titleOf(site)} from your plan`} onClick={() => planActions.remove(site.id)}><Trash2 size={17}/></button>
    </li>)}</ul>
    <div className="nx-plan-foot">
      <p className="nx-plan-total"><strong>{chosen.length} {chosen.length === 1 ? 'site' : 'sites'}</strong>{rated.length > 0 && <span>{money(total)} a month for the {rated.length === chosen.length ? (rated.length === 1 ? 'one' : `${rated.length}`) : `${rated.length} of ${chosen.length}`} with a published rate</span>}</p>
      <p className="nx-fine">Rates come from AD Media’s sheet. The team confirms the rate and the dates in your proposal; nothing is booked online.</p>
      <a className="nx-button" href={ROUTES.plan}>Check dates and get a quote<ArrowUpRight size={17}/></a>
      <a className="nx-button nx-button-ghost" href={ROUTES.explore}>Add more media</a>
    </div>
  </>;
}

export function SiteHeader({ active, overlay = false }: { active: SiteSection; overlay?: boolean }) {
  const plan = usePlan(), count = plan.ids.length;
  const menu = useRef<HTMLDialogElement>(null), panel = useRef<HTMLDialogElement>(null);
  const [scrolled, setScrolled] = useState(false), [panelOpen, setPanelOpen] = useState(false);
  useEffect(() => {
    const read = () => setScrolled(window.scrollY > 24);
    read(); addEventListener('scroll', read, { passive: true });
    return () => removeEventListener('scroll', read);
  }, []);
  useCornerGuard();
  const openPanel = () => { menu.current?.close(); setPanelOpen(true); panel.current?.showModal(); };
  // A link to a section of the page that is already open (e.g. "Plan a campaign" on the home page) closes the menu.
  const closeOnLink = (event: React.MouseEvent) => { if ((event.target as HTMLElement).closest('a[href]')) menu.current?.close(); };
  const planLabel = `My media plan, ${count} ${count === 1 ? 'site' : 'sites'}`;
  return <>
    <a href="#main" className="nx-skip">Skip to content</a>
    <header className="nx-header" data-overlay={overlay ? '' : undefined} data-scrolled={scrolled ? '' : undefined}>
      <a className="nx-logo in-logo" href={ROUTES.home} aria-label="AD Media OOH, home">
        <img src="/brand/admedia-logo-96.webp" alt="AD Media OOH" width="237" height="96" decoding="async"/>
      </a>
      <div className="nx-header-actions">
        <a className="in-market-button in-corners" href={ROUTES.explore} aria-current={active === 'explore' || active === 'site' ? 'page' : undefined}><Store size={17} aria-hidden="true"/><span>Marketplace</span></a>
        <button type="button" className="in-ask-button" aria-haspopup="dialog" aria-label="Ask Instant" onClick={() => { menu.current?.close(); openInstant(); }}><InstantMark size={17}/><span>Ask Instant</span></button>
        <button type="button" className="nx-plan-button" aria-haspopup="dialog" aria-label={planLabel} onClick={openPanel}><ClipboardList className="nx-plan-icon" size={21} aria-hidden="true"/><span className="nx-plan-word">My media plan</span><span className="nx-plan-short" aria-hidden="true">Plan</span><span className="nx-count" data-empty={count === 0 ? '' : undefined} aria-hidden="true">{count}</span></button>
        <button type="button" className="nx-menu-button" aria-haspopup="dialog" aria-controls="nx-menu" aria-label="Menu" onClick={() => menu.current?.showModal()}><span>Menu</span><MenuIcon size={21} aria-hidden="true"/></button>
      </div>
    </header>

    <dialog ref={menu} id="nx-menu" className="nx-drawer nx-menu" aria-label="Menu" onClick={backdropClose}>
      <div className="nx-drawer-panel" onClick={closeOnLink}>
        <div className="nx-drawer-top"><span className="nx-drawer-title">Menu</span><button type="button" className="nx-close" onClick={() => menu.current?.close()}><span>Close</span><X size={20} aria-hidden="true"/></button></div>
        <nav className="nx-menu-main" aria-label="Main navigation">{PRIMARY.map(item => <a key={item.label} href={item.href} aria-current={item.key && (active === item.key || (item.key === 'explore' && active === 'site')) ? 'page' : undefined}>{item.label}{item.key === 'plan' && count > 0 && <span className="nx-count" aria-label={`${count} ${count === 1 ? 'site' : 'sites'}`}>{count}</span>}</a>)}</nav>
        <nav className="nx-menu-more" aria-label="More">{SECONDARY.map(item => <a key={item.label} href={item.href} aria-current={item.key && active === item.key ? 'page' : undefined}>{item.label}</a>)}</nav>
        <div className="nx-menu-contact"><a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a><a href={`tel:${CONTACT.phone}`}>{CONTACT.phoneLabel}</a><span>{CONTACT.place}</span></div>
      </div>
    </dialog>

    <InstantPanel/>

    <dialog ref={panel} className="nx-drawer nx-plan" aria-labelledby="nx-plan-title" onClick={backdropClose} onClose={() => setPanelOpen(false)}>
      <div className="nx-drawer-panel">
        <div className="nx-drawer-top"><h2 id="nx-plan-title" className="nx-drawer-title">My media plan</h2><button type="button" className="nx-close" onClick={() => panel.current?.close()}><span>Close</span><X size={20} aria-hidden="true"/></button></div>
        {panelOpen && <PlanList/>}
      </div>
    </dialog>
  </>;
}

// v36 (owner: "minimalist, to the point"): the footer keeps the essential links only. Everything else (stations and
// trains, Try your ad, Metaverse Studio, Client login) is in the menu; LinkedIn is on the Contact page.
export function SiteFooter({ note }: { note?: ReactNode }) {
  return <footer className="nx-footer">
    {note && <p className="nx-footer-note">{note}</p>}
    <div className="nx-footer-main">
      <div className="in-footer-brand">
        <a className="nx-footer-logo in-footer-logo" href={ROUTES.home} aria-label="AD Media OOH, home"><img src="/brand/admedia-logo.png" alt="AD Media OOH" width="768" height="311" loading="lazy" decoding="async"/></a>
        <p className="in-footer-instant"><img src="/brand/instant-lockup.svg" alt="Instant by AD Media" width="1061" height="256" loading="lazy" decoding="async"/><span>Instant is AD Media’s booking assistant.</span></p>
      </div>
      <nav className="nx-footer-links" aria-label="Site">
        <a href={HOME_SECTIONS.campaign}>Plan a campaign</a><a href={ROUTES.explore}>Marketplace</a><a href={ROUTES.moment}>Book a moment</a><a href={ROUTES.requests}>My requests</a><a href={ROUTES.work}>Our work</a><a href={ROUTES.about}>About us</a><a href={ROUTES.contact}>Get in touch</a>
      </nav>
    </div>
    <div className="nx-footer-legal"><small>© {new Date().getFullYear()} AD Media OOH. All rights reserved.</small><nav aria-label="Legal"><a href={ROUTES.privacy}>Privacy</a><a href={ROUTES.terms}>Terms</a><a href={ROUTES.credits}>Credits and map data</a></nav></div>
    <WhatsAppButton/>
  </footer>;
}

/** A public page in the dark shell: header, the page's own content in <main id="main">, footer. */
export function SitePage({ active, overlay = false, className = '', children, footerNote }: { active: SiteSection; overlay?: boolean; className?: string; children: ReactNode; footerNote?: ReactNode }) {
  return <div className={`nx ${className}`.trim()}>
    <SiteHeader active={active} overlay={overlay}/>
    <main id="main" className="nx-main">{children}</main>
    <SiteFooter note={footerNote}/>
  </div>;
}
