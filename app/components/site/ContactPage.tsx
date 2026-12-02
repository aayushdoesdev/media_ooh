'use client';
// v30: one of the public site's inner pages, in the dark shell (see SiteChrome.tsx). Nothing here is invented: no case
// studies, team or company facts are shown until AD Media supplies them.
import { useEffect } from 'react';
import { ArrowUpRight, MapPin } from 'lucide-react';
import EnquiryForm from '../EnquiryForm';
import { useWhatsapp } from './WhatsApp';
import { ROUTES, briefFromSearch } from '../../lib/routes';
import { CONTACT, SitePage } from './SiteChrome';

// ---------------------------------------------------------------------------------------------------------------
// Get in touch: contact details and the brief form
// ---------------------------------------------------------------------------------------------------------------
export default function ContactPage() {
  const whatsapp = useWhatsapp();
  // A station badge or a format card elsewhere on the site can pass what the visitor chose in the link.
  useEffect(() => {
    const prefill = briefFromSearch(location.search);
    if (prefill.format || prefill.areas) window.dispatchEvent(new CustomEvent('ad-brief-prefill', { detail: prefill }));
  }, []);
  return <SitePage active="contact" className="nx-inner">
    <header className="nx-page-head"><p className="in-kicker">Get in touch</p><h1>Tell us who you want to reach.<br/>We’ll find where.</h1><p>Share the audience, the areas and your dates; the team replies with sites, availability and rates.</p></header>
    <div className="nx-contact">
      <div className="nx-contact-lines">
        <dl>
          <div><dt>Email</dt><dd><a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a></dd></div>
          <div><dt>Phone</dt><dd><a href={`tel:${CONTACT.phone}`}>{CONTACT.phoneLabel}</a></dd></div>
          {whatsapp && <div><dt>WhatsApp</dt><dd><a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer">Message the team<ArrowUpRight size={18} aria-hidden="true"/></a></dd></div>}
          <div><dt>Where</dt><dd><MapPin size={18} aria-hidden="true"/>{CONTACT.place}</dd></div>
          <div><dt>LinkedIn</dt><dd><a href={CONTACT.linkedin} target="_blank" rel="noopener noreferrer">AD Media OOH<ArrowUpRight size={18} aria-hidden="true"/></a></dd></div>
        </dl>
        <p className="nx-fine">Already have sites in mind? Add them to your media plan and send the plan instead: the team sees exactly which sites and dates you mean. <a className="nx-inline" href={ROUTES.plan}>Open your plan</a></p>
      </div>
      <div id="brief" className="p-site nx-legacy nx-brief"><h2>Share your brief</h2><EnquiryForm/></div>
    </div>
  </SitePage>;
}
