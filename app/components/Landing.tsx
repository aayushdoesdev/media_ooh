'use client';
// v35: the home page of "Instant by AD Media", campaign first (owner's feedback, 1 Dec 2026: "Main business campaign
// hi hai"; "Book my location open marketplace").
// v37 (owner, 1 Dec 2026: "More better minimalist content remove 3d city"; docs/v37-minimal.md): less on the page.
// v38 (owner: "Add this animation which u have removed... Fully animated"; docs/v38-animated.md): the opening film is
// back in front of the clean hero, and the page moves: each section comes in once as it reaches the screen (its kicker
// line draws, its heading rises out of a mask, its content follows), figures decode like the boot's, the moment design
// types its message, the bento's photographs and the station boards arrive one after another, and v36's amber glyphs
// drift again. v39 (calmer; docs/v39-calmer.md): the same highlights, quieter: a short soft rise per section, a
// faster decode and typing, and no drifting glyphs in the sections. Transforms and opacity only; nothing moves with
// reduced motion. Five sections after the opening, each
// with the same header (a numbered kicker, a heading of six words or fewer, at most one short sentence:
// site/SectionHead.tsx). In order:
//   1. The opening (InstantHero): the Instant OS boot, the film, then the Instant bar beside a flat preview screen.
//   2. #campaign  Plan a campaign: three live counts, then Instant's campaign planner; the plan shows its total, its
//      listings and the two actions, and keeps the rest (map, places, how it picks) one tap away.
//   3. #location  Book by location: the marketplace's map, "near me", and four stations with a public figure (each with
//      its publisher and date, in small type).
//   4. #moment    Book a moment: the sample design and one button.
//   5. #work      Past work: six of AD Media's own site photographs, and the client logos in one row.
//   6. #callback  The call-back form, with the phone, WhatsApp and email on one line.
// v39 (owner, 3 Dec 2026: "add some section so that the changes are visible and also shuffle the sections"): two new
// sections and a new order. Now: the opening, 01 #formats (new: the six media families, each with its live count and
// one of its own photographs), 02 #campaign, 03 #how (new: the three steps from a brief to a campaign; nothing is
// booked online), 04 #location, 05 #work, 06 #moment, 07 #callback.
// v35's real screens (#screens) and the six steps after a request (#after) left the home page: old links land on the
// marketplace's digital screens and on the moment page (MOVED_HOME_SECTIONS in lib/routes.ts).
// Nothing is booked on this website: a request goes to AD Media, who confirm the sites, the dates and the price. Every
// count is read live from the marketplace, and every public figure carries its publisher and date (instant/facts.ts).
import { useEffect, useLayoutEffect, useMemo, useState, type CSSProperties, type MouseEvent } from 'react';
import { ArrowUpRight, LocateFixed, Mail, Map as MapIcon, MessageCircle, Phone } from 'lucide-react';
import { clientLogos } from './client-data';
import { useStationOverview } from './StationNetwork';
import CallbackForm from './site/CallbackForm';
import ClientMarquee from './site/ClientMarquee';
import Decode from './site/Decode';
import SectionHead from './site/SectionHead';
import { CONTACT, SitePage } from './site/SiteChrome';
import { useWhatsapp } from './site/WhatsApp';
import { whatsappHref, WHATSAPP_GREETING } from '../lib/whatsapp';
import { MOVED_HOME_SECTIONS, ROUTES, SPOT_FAILURE, exploreMap, exploreNear, exploreType, locate, type SpotFailure } from '../lib/routes';
import { FORMAT_FILTERS, formatLabel, regionLabel, sitePath, titleOf, type PublicSite } from './market/model';
import { useCatalogue } from './market/store';
import CampaignPlanner from './instant/CampaignPlanner';
import CreativeCanvas from './instant/CreativeCanvas';
import HomeMap from './instant/HomeMap';
import InstantHero from './instant/InstantHero';
import type { HeroOpening } from '../lib/hero';
import { MOMENT_LABEL, MOMENT_SAMPLE, MOMENT_TEMPLATES, MESSAGE_MAX, momentHref, type MomentTemplate } from './instant/moments';

/** One listing per place first, so a short row shows several places rather than one station's boards. */
function spread(sites: PublicSite[], count: number) {
  const seen = new Set<string>(), first: PublicSite[] = [], rest: PublicSite[] = [];
  for (const site of sites) { const place = titleOf(site); if (seen.has(place)) rest.push(site); else { seen.add(place); first.push(site); } }
  return first.concat(rest).slice(0, count);
}
const count = (value?: number | null) => typeof value === 'number' ? value.toLocaleString('en-IN') : null;
/** Sections below the planner: a link to one (/#work) is kept on target while the content above it fills in. */
const LATE_SECTIONS = ['campaign', 'how', 'location', 'work', 'moment', 'callback'];

export default function Landing({ opening }: { opening?: HeroOpening }) {
  const { data: overview } = useStationOverview(), totals = overview?.totals ?? null;
  const { sites } = useCatalogue(), whatsapp = useWhatsapp();
  const [near, setNear] = useState<'idle' | 'asking' | SpotFailure>('idle');
  // Links and bookmarks to sections that used to be on this page land on the page (or section) that holds them now,
  // whether the page opens with one or a link on the page changes to one.
  useEffect(() => {
    const land = () => { const moved = MOVED_HOME_SECTIONS[location.hash]; if (moved) location.replace(moved); };
    land(); addEventListener('hashchange', land);
    return () => removeEventListener('hashchange', land);
  }, []);
  // A link to a section further down lands even though the planner and the photographs above it arrive after the page
  // opens: while the page still grows in its first seconds, it keeps the section at the top, until the visitor
  // scrolls, taps or presses a key themselves.
  useEffect(() => {
    const id = location.hash.slice(1), main = document.getElementById('main');
    if (!LATE_SECTIONS.includes(id) || !main || typeof ResizeObserver === 'undefined') return;
    let done = false;
    const stop = () => { done = true; observer.disconnect(); };
    const align = () => { if (!done) document.getElementById(id)?.scrollIntoView({ block: 'start', behavior: 'instant' }); };
    const observer = new ResizeObserver(align);
    observer.observe(main);
    const events = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const;
    events.forEach(name => addEventListener(name, stop, { passive: true, once: true }));
    const timer = setTimeout(stop, 8000);
    return () => { stop(); clearTimeout(timer); events.forEach(name => removeEventListener(name, stop)); };
  }, []);

  // Six photographed sites, taking turns between the media types.
  const work = useMemo(() => {
    const photographed = (sites ?? []).filter(site => site.photos.length > 0), order = ['static', 'station', 'digital', 'transit', 'street', 'activation'];
    const groups = order.map(format => spread(photographed.filter(site => site.format === format), 2)), out: PublicSite[] = [];
    for (let i = 0; i < 2; i++) for (const group of groups) if (group[i]) out.push(group[i]);
    return out.slice(0, 6);
  }, [sites]);
  // v39: the media families, each with its live count and the first of its own photographs.
  const formats = useMemo(() => FORMAT_FILTERS.map(([format, label]) => {
    const own = (sites ?? []).filter(site => site.format === format), shot = own.find(site => site.photos.length > 0);
    return { format, label, listed: sites ? own.length : null, photo: shot?.photos[0] ?? null, place: shot ? titleOf(shot) : '' };
  }), [sites]);
  // v40: the moment band shows each occasion in turn (typing its message) until the visitor picks one.
  const [momentTemplate, setMomentTemplate] = useState<MomentTemplate>('birthday'), [momentPicked, setMomentPicked] = useState(false);
  const sample = MOMENT_SAMPLE[momentTemplate];
  // v38: the moment design types its message once, as its band comes on screen (null: the whole message).
  const [momentTyped, setMomentTyped] = useState<number | null>(null);

  // v38: the sections' entrances. Each section comes in once, as it reaches the screen; one already on screen when the
  // page opens (a link to it) is simply there. html[data-motion] switches the entrance styles on (instant.css).
  useLayoutEffect(() => {
    if (typeof IntersectionObserver === 'undefined' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const sections = [...document.querySelectorAll<HTMLElement>('.in-home .in-sec')], seen = (element: Element) => { const box = element.getBoundingClientRect(); return box.top < innerHeight * .92 && box.bottom > 0; };
    for (const section of sections) if (seen(section)) section.setAttribute('data-in', '');
    document.documentElement.setAttribute('data-motion', '');
    // The moment band starts typing as it comes in (its words are hidden by the entrance until then).
    const moment = document.getElementById('moment'), typeIt = moment && !seen(moment);
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) {
        entry.target.setAttribute('data-in', ''); observer.unobserve(entry.target);
        if (entry.target === moment && typeIt) setMomentTyped(1);
      }
    }, { rootMargin: '0px 0px -10% 0px', threshold: .06 });
    for (const section of sections) if (!section.hasAttribute('data-in')) observer.observe(section);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (momentTyped === null) return;
    if (momentTyped > sample.message.length) { const done = window.setTimeout(() => setMomentTyped(null), 120); return () => clearTimeout(done); }
    const next = window.setTimeout(() => setMomentTyped(momentTyped + 1), momentTyped === 1 ? 250 : 38);
    return () => clearTimeout(next);
  }, [momentTyped, sample.message.length]);
  useEffect(() => {
    if (momentPicked || !document.documentElement.hasAttribute('data-motion')) return;
    const timer = window.setInterval(() => {
      const band = document.getElementById('moment')?.getBoundingClientRect();
      if (document.hidden || !band || band.bottom < 0 || band.top > innerHeight) return;
      setMomentTemplate(current => MOMENT_TEMPLATES[(MOMENT_TEMPLATES.indexOf(current) + 1) % MOMENT_TEMPLATES.length]);
      setMomentTyped(1);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [momentPicked]);
  const pickMoment = (template: MomentTemplate) => {
    setMomentPicked(true); setMomentTemplate(template);
    setMomentTyped(document.documentElement.hasAttribute('data-motion') ? 1 : null);
  };

  // "Near me": the browser asks for the position on this tap only; it is kept in this tab and the marketplace sorts by it.
  const nearMe = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return; // a new tab asks there
    event.preventDefault();
    setNear('asking');
    locate().then(() => location.assign(exploreNear()), (reason: SpotFailure) => setNear(reason));
  };

  return <SitePage active="home" overlay className="nx-home in-home">
    <InstantHero totals={totals} opening={opening}/>

    {/* v39: the six media families, each counted live, with one of its own photographs. */}
    <section id="formats" className="nx-section in-sec in-formats" aria-labelledby="in-formats-title">
      <SectionHead id="in-formats-title" index="01" kicker="Media we run" title={<>Six ways<br/>to be seen.</>}
        intro="Every kind of media in AD Media’s catalogue, counted live."/>
      <ul className="in-formats-grid">{formats.map((item, index) => <li key={item.format} style={{ '--i': index } as CSSProperties}>
        <a className="in-format in-corners" href={exploreType(item.format)}>
          {item.photo ? <img src={item.photo.thumb || item.photo.url} alt={item.photo.caption || `${formatLabel(item.format)} at ${item.place}`} loading="lazy" decoding="async" width="600" height="450"/> : <span className="in-format-blank" aria-hidden="true"/>}
          <span className="in-format-cap">
            <strong className="in-format-count"><Decode text={item.listed === null ? '—' : count(item.listed) ?? '0'}/></strong>
            <span className="in-format-label">{item.label}<ArrowUpRight size={16} aria-hidden="true"/></span>
          </span>
        </a>
      </li>)}</ul>
    </section>

    <section id="campaign" className="nx-section in-sec in-campaign" aria-labelledby="in-campaign-title">
      <SectionHead id="in-campaign-title" index="02" kicker="Plan a campaign" title={<>Put your brand<br/>across Mumbai.</>}
        intro="Tell Instant what, where and your budget; it plans from real, photographed sites."/>
      <div className="in-campaign-planner in-reveal">
        <CampaignPlanner/>
      </div>
    </section>

    {/* v39: from a brief to a campaign. Nothing is booked or charged on the website. */}
    <section id="how" className="nx-section in-sec in-how" aria-labelledby="in-how-title">
      <SectionHead id="in-how-title" index="03" kicker="How it works" title={<>Three steps.<br/>No checkout.</>}
        intro="Nothing is booked or charged online; AD Media confirms everything with you."/>
      <ol className="in-how-steps">
        <li style={{ '--i': 0 } as CSSProperties}><span className="in-how-n">01</span><strong>Send a brief</strong><span>Plan with Instant, pick sites on the map, or book a moment on a screen.</span><a className="nx-link" href="#campaign">Plan a campaign<ArrowUpRight size={16} aria-hidden="true"/></a></li>
        <li style={{ '--i': 1 } as CSSProperties}><span className="in-how-n">02</span><strong>AD Media confirms</strong><span>The team checks the sites, the dates and the price, and gets back to you.</span><a className="nx-link" href="#callback">Talk to the team<ArrowUpRight size={16} aria-hidden="true"/></a></li>
        <li style={{ '--i': 2 } as CSSProperties}><span className="in-how-n">03</span><strong>Your ad goes up</strong><span>On the sites you agreed with the team, for the dates you agreed.</span><a className="nx-link" href={ROUTES.work}>See sites we run<ArrowUpRight size={16} aria-hidden="true"/></a></li>
      </ol>
    </section>

    <section id="location" className="nx-section in-sec in-location" aria-labelledby="in-location-title">
      <SectionHead id="in-location-title" index="04" kicker="Book by location" title={<>Start from<br/>the map.</>}
        intro="Every listing with a map pin, live; open the map for photos and monthly rates."/>
      <div className="in-location-body in-reveal">
        <div className="in-location-actions">
          <a className="nx-button in-corners" href={exploreMap()}><MapIcon size={18} aria-hidden="true"/>Open the marketplace map</a>
          <a className="nx-button nx-button-ghost" href={exploreNear()} onClick={nearMe} aria-describedby="in-near-status"><LocateFixed size={18} aria-hidden="true"/>{near === 'asking' ? 'Finding you…' : 'Media near me'}</a>
          <p id="in-near-status" className="in-near-status" aria-live="polite">{near === 'asking' ? 'Your browser asks first; your location stays on this device.' : near !== 'idle' ? SPOT_FAILURE[near] : ''}</p>
        </div>
        {/* v40: a live map of the listings in place of the station footfall cards. */}
        <HomeMap sites={sites}/>
      </div>
    </section>

    <section id="work" className="nx-section in-sec in-work" aria-labelledby="in-work-title">
      <SectionHead id="in-work-title" index="05" kicker="Past work" title={<>Out on<br/>the street.</>}
        intro="AD Media’s own sites, photographed; not case studies."/>
      {work.length > 0 && <ul className="in-bento" data-full={work.length === 6 ? '' : undefined}>{work.map((site, index) => <li key={site.id} style={{ '--i': index } as CSSProperties}><a href={sitePath(site)}>
        <img src={site.photos[0].thumb || site.photos[0].url} alt={site.photos[0].caption || `${formatLabel(site.format)} at ${titleOf(site)}`} loading="lazy" decoding="async" width="600" height="450"/>
        <span className="in-bento-cap"><strong>{titleOf(site)}</strong><span>{formatLabel(site.format)}, {regionLabel(site.city)}</span></span>
      </a></li>)}</ul>}
      <div className="in-reveal"><ClientMarquee logos={clientLogos} label="In good company"/></div>
      <div className="in-sec-foot">
        <a className="nx-link" href={ROUTES.work}>{count(totals?.photographed) ? `See all ${count(totals?.photographed)} photographed sites` : 'See our work'}<ArrowUpRight size={17} aria-hidden="true"/></a>
      </div>
    </section>

    <section id="moment" className="nx-section in-sec in-moment-home" aria-labelledby="in-moment-title">
      <SectionHead id="in-moment-title" index="06" kicker="Book a moment" title={<>One message,<br/>on a screen.</>}
        intro="A birthday, a launch or a thank-you, on a digital screen."/>
      <div className="in-moment-body in-reveal">
        <div className="in-moment-stage">
          <div className="in-moment-screen">
            <span className="in-moment-onair" aria-hidden="true"><i/>On screen</span>
            <a className="in-moment-art" href={momentHref(ROUTES.moment, { template: momentTemplate })} tabIndex={-1} aria-hidden="true"><CreativeCanvas template={momentTemplate} message={momentTyped === null ? sample.message : sample.message.slice(0, Math.max(0, momentTyped - 1))} from={momentTyped === null ? sample.from : ''}/></a>
          </div>
          <div className="in-moment-tabs" role="group" aria-label="Choose an occasion">{MOMENT_TEMPLATES.map(template => <button key={template} type="button" aria-pressed={momentTemplate === template} onClick={() => pickMoment(template)}>{MOMENT_LABEL[template]}</button>)}</div>
        </div>
        <div className="in-moment-go">
          <ol className="in-moment-steps">
            <li><span className="in-how-n">01</span><div><strong>Pick an occasion</strong><span>A birthday, an anniversary, a shop launch or a shout-out.</span></div></li>
            <li><span className="in-how-n">02</span><div><strong>Write your message</strong><span>Up to {MESSAGE_MAX} characters, with who it is from.</span></div></li>
            <li><span className="in-how-n">03</span><div><strong>Nothing runs unconfirmed</strong><span>AD Media confirms the screen, the slot and the price.</span></div></li>
          </ol>
          <a className="nx-button in-corners" href={momentHref(ROUTES.moment, { template: momentTemplate })}>Book {momentTemplate === 'anniversary' ? 'an' : 'a'} {MOMENT_LABEL[momentTemplate].toLowerCase()} moment<ArrowUpRight size={18} aria-hidden="true"/></a>
          <a className="nx-link" href={exploreType('digital')}>{count(totals?.digital) ? `All ${count(totals?.digital)} digital screens` : 'All digital screens'}<ArrowUpRight size={17} aria-hidden="true"/></a>
        </div>
      </div>
    </section>

    <section id="callback" className="nx-section in-sec in-callback" aria-labelledby="nx-talk-title">
      <SectionHead id="nx-talk-title" index="07" kicker="Talk to the team" title={<>Rather talk<br/>it through?</>}
        intro="Leave your number; the team calls back with sites and rates.">
        <ul className="in-contact" aria-label="Phone, WhatsApp and email">
          <li><a href={`tel:${CONTACT.phone}`} aria-label={`Call ${CONTACT.phoneLabel}`}><Phone size={17} aria-hidden="true"/><span className="in-contact-long">{CONTACT.phoneLabel}</span><span className="in-contact-short">Call</span></a></li>
          {whatsapp && <li><a href={whatsappHref(whatsapp, WHATSAPP_GREETING)} target="_blank" rel="noopener noreferrer"><MessageCircle size={17} aria-hidden="true"/>WhatsApp</a></li>}
          <li><a href={`mailto:${CONTACT.email}`} aria-label={`Email ${CONTACT.email}`}><Mail size={17} aria-hidden="true"/><span className="in-contact-long">{CONTACT.email}</span><span className="in-contact-short">Email</span></a></li>
        </ul>
      </SectionHead>
      <div className="nx-callback-panel in-corners in-reveal">
        <CallbackForm about={null} onClearAbout={() => {}}/>
      </div>
    </section>
  </SitePage>;
}
