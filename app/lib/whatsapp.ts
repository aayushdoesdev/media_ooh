// v32: AD Media confirmed on 30 November 2026 that its contact number, +91 99203 74688, is on WhatsApp.
// The site's WhatsApp links use the number saved in Marketplace settings, and this one when none is saved.
// Nothing here sends a message: a link opens WhatsApp with text the visitor can read and edit first.
export const DEFAULT_WHATSAPP = '919920374688';

/** A wa.me link, with an optional message filled in. */
export function whatsappHref(number: string, text?: string) {
  return `https://wa.me/${number}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}

/** The message the floating button starts with. */
export const WHATSAPP_GREETING = 'Hello AD Media OOH, I found you on your website and would like to know about outdoor media.';
