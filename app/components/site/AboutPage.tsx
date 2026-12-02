'use client';
// v30: one of the public site's inner pages, in the dark shell (see SiteChrome.tsx). Nothing here is invented: no case
// studies, team or company facts are shown until AD Media supplies them.
import { ArrowUpRight } from 'lucide-react';
import { STEPS, WHO } from './steps';
import { useStationOverview } from '../StationNetwork';
import { clientLogos } from '../client-data';
import { ROUTES, briefHref } from '../../lib/routes';
import Next from './Next';
import { SitePage } from './SiteChrome';
import { FAQS } from './faqs';
import { OFFERS } from './offers';

// ---------------------------------------------------------------------------------------------------------------
// About us: only what AD Media has confirmed
// ---------------------------------------------------------------------------------------------------------------
export default function AboutPage() {
  const { data: overview } = useStationOverview(), totals = overview?.totals ?? null;
  return <SitePage active="about" className="nx-inner">
    <header className="nx-page-head"><p className="in-kicker">About AD Media OOH</p><h1>Physical media.<br/>Digital planning.</h1><p>A phygital outdoor media studio and immersive marketplace.</p></header>

    <section className="nx-section nx-about-intro">
      <p className="nx-lead">AD Media sells hoardings, digital screens, station, train and street media across Mumbai, Navi Mumbai, Vasai–Virar and Kalyan–Dombivli, and puts each site’s photographs, rate and dates online before you call. Explore a site in 3D and go from brief to booking enquiry in one place.</p>
      <ul className="nx-promises">
        <li><h3>Experience the location.</h3><p>Site photographs, a map and an illustrative 3D tour, wherever the catalogue supplies them. Put your own creative on the site.</p></li>
        <li><h3>Know the rate and the dates.</h3><p>Monthly rates and availability from AD Media’s sheet, with the date they were given. Area figures come with their public source.</p></li>
        <li><h3>Book with confidence.</h3><p>Every rate, date and map pin says whether AD Media has confirmed it. Compare sites, pick dates and request a quote.</p></li>
      </ul>
      <p className="nx-ground"><span>Our home ground</span>Mumbai, Navi Mumbai, Vasai–Virar, Kalyan–Dombivli</p>
    </section>

    <section className="nx-section nx-about-film" aria-labelledby="about-film">
      <div className="nx-section-head"><h2 id="about-film">The film.</h2><p>Thirty-eight seconds on what outdoor media does to a city. Its scenes are illustrative, not AD Media sites.</p></div>
      <video className="nx-film-inline" controls playsInline preload="none" poster="/film/poster-1024.webp?v=30" src="/film/ad-media-ooh-film.mp4?v=30"/>
    </section>

    <section id="how" className="nx-section" aria-labelledby="about-how">
      <div className="nx-section-head"><h2 id="about-how">From brief<br/>to the street.</h2><p>Four steps. You take the first two here, today; the team takes the last two with you.</p></div>
      <ol className="nx-steps">{STEPS.map((step, index) => <li key={step.title}>
        <span className="nx-step-number" aria-hidden="true">{index + 1}</span>
        <h3>{step.title}</h3><p>{step.text}</p>
        <span className="nx-step-who" data-who={step.who}>{WHO[step.who]}</span>
        {step.link && <a className="nx-link" href={step.link.href}>{step.link.label}<ArrowUpRight size={16} aria-hidden="true"/></a>}
      </li>)}</ol>
    </section>

    <section id="formats" className="nx-section" aria-labelledby="about-formats">
      <div className="nx-section-head"><h2 id="about-formats">Six formats.<br/>One plan.</h2><p>Six formats, all in the marketplace, with photographs and rates wherever AD Media has supplied them. Mix them in one plan.</p></div>
      <ul className="nx-offer-list">{OFFERS.map(offer => <li key={offer.type}>
        <div><h3>{offer.type}</h3><p className="nx-offer-status">{offer.status(totals)}</p></div>
        <p>{offer.body}</p>
        <ul>{offer.detail.map(item => <li key={item}>{item}</li>)}</ul>
        <a className="nx-link" href={offer.cta.href}>{offer.cta.label}<ArrowUpRight size={16} aria-hidden="true"/></a>
      </li>)}</ul>
    </section>

    <section className="nx-section nx-about-clients" aria-labelledby="about-clients">
      <div className="nx-section-head"><h2 id="about-clients">In good company.</h2><p>Brands AD Media lists as clients on its own website. A logo here is a listing, not a testimonial or an endorsement.</p></div>
      <div className="nx-clients"><ul>{clientLogos.map(logo => <li key={logo.name}><img src={logo.src} alt={logo.name} width="120" height="120" loading="lazy" decoding="async"/></li>)}</ul></div>
    </section>

    <section id="faq" className="nx-section nx-faq" aria-labelledby="about-faq">
      <h2 id="about-faq">Before we go big.</h2>
      <div className="nx-faq-list">{FAQS.map(([question, answer], index) => <details key={question} open={index === 0}><summary>{question}</summary><p>{answer}</p></details>)}</div>
    </section>

    <Next title={<>Tell us who you want to reach.<br/>We’ll find where.</>} text="Share the audience, the areas and your dates. The team replies with sites, availability and rates.">
      <a className="nx-button" href={briefHref()}>Share your brief<ArrowUpRight size={18} aria-hidden="true"/></a><a className="nx-button nx-button-ghost" href={ROUTES.explore}>Explore media</a>
    </Next>
  </SitePage>;
}
