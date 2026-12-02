'use client';
// v32: WhatsApp on every public page. The button opens WhatsApp with a short message the visitor can read and edit
// before sending; the website itself sends nothing. The number is the one saved in Marketplace settings, or AD Media's
// contact number, which AD Media confirmed is on WhatsApp (30 Nov 2026). The icon is a plain chat bubble with the word
// "WhatsApp" beside it, not WhatsApp's own logo.
import { useEffect, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { DEFAULT_WHATSAPP, WHATSAPP_GREETING, whatsappHref } from '../../lib/whatsapp';

let lookup: Promise<string> | null = null;
/** One request per page view, shared by every caller. A failed request falls back to the contact number. */
function whatsappNumber(): Promise<string> {
  lookup ??= fetch('/api/marketplace/config')
    .then(response => response.ok ? response.json() as Promise<{ whatsapp?: string | null }> : null)
    .then(config => config?.whatsapp && /^\d{8,15}$/.test(config.whatsapp) ? config.whatsapp : DEFAULT_WHATSAPP)
    .catch(() => DEFAULT_WHATSAPP);
  return lookup;
}

/** The WhatsApp number to link to: null until the site's settings have answered. */
export function useWhatsapp() {
  const [number, setNumber] = useState<string | null>(null);
  useEffect(() => { let live = true; whatsappNumber().then(value => { if (live) setNumber(value); }); return () => { live = false; }; }, []);
  return number;
}

/** Parts of a page whose own controls sit in the bottom-right corner: the film, the story scenes, the 3D city journey
 *  and, from v34, the home page's opening (its "Skip intro" button). */
const OWN_CORNER = '.nx-hero, .nx-story-list, .city-journey, .in-hero';
/** The floating button. It steps aside while a film with its own corner controls fills the bottom of the screen. */
export function WhatsAppButton() {
  const number = useWhatsapp(), [shown, setShown] = useState(false);
  useEffect(() => {
    const films = [...document.querySelectorAll(OWN_CORNER)];
    if (!films.length || typeof IntersectionObserver === 'undefined') { setShown(true); return; }
    // Only the bottom fifth of the screen counts: the button shows when no film reaches into it.
    const inCorner = new Set<Element>();
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) { if (entry.isIntersecting) inCorner.add(entry.target); else inCorner.delete(entry.target); }
      setShown(inCorner.size === 0);
    }, { rootMargin: '-80% 0px 0px 0px' });
    films.forEach(film => observer.observe(film));
    return () => observer.disconnect();
  }, []);
  if (!number) return null;
  return <a className="nx-wa" data-shown={shown ? '' : undefined} href={whatsappHref(number, WHATSAPP_GREETING)} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp AD Media OOH (opens WhatsApp)">
    <MessageCircle size={22} strokeWidth={2.2} aria-hidden="true"/><span>WhatsApp</span>
  </a>;
}
