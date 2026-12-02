'use client';
// v32: a short call-back request at the foot of the home page: name, phone, company and email, nothing more.
// On the deployed site it is saved in the team's enquiry inbox (the same inbox and rules as the brief form), and the
// visitor can then also send it on WhatsApp. The static copy of the site has no server: its build sets SENDS to false,
// and the form hands the same details to WhatsApp, or to email, for the visitor to send themselves.
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowUpRight, Mail, MessageCircle, X } from 'lucide-react';
import { whatsappHref } from '../../lib/whatsapp';
import { CONTACT } from './SiteChrome';
import { useWhatsapp } from './WhatsApp';
import type { QuoteService } from './offers';

/** True where a server saves the request (the deployed site); the static copy's build sets this to false. */
const SENDS = true;

/** What a "Get a quote" button was pressed for: a format or a region. */
export type QuoteAbout = { label: string; service: QuoteService };
type Feedback = { kind: 'success' | 'error' | 'handoff'; message: string; reference?: string; opened?: boolean };
type Details = { name: string; phone: string; company: string; email: string };

const validPhone = (value: string) => /^[+\d\s().-]+$/.test(value) && value.replace(/\D/g, '').length >= 7 && value.replace(/\D/g, '').length <= 15;
function messageText(details: Details, about: QuoteAbout | null) {
  return [
    'Hello AD Media OOH, please call me back.',
    `Name: ${details.name}`, `Phone: ${details.phone}`,
    ...(details.company ? [`Company: ${details.company}`] : []),
    ...(details.email ? [`Email: ${details.email}`] : []),
    ...(about ? [`About: ${about.label}`] : []),
  ].join('\n');
}

export default function CallbackForm({ about, onClearAbout }: { about: QuoteAbout | null; onClearAbout: () => void }) {
  const whatsapp = useWhatsapp();
  const [busy, setBusy] = useState(false), [feedback, setFeedback] = useState<Feedback | null>(null), [sent, setSent] = useState<string | null>(null);
  const feedbackRef = useRef<HTMLDivElement>(null), submitting = useRef(false), active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);
  useEffect(() => { if (feedback) feedbackRef.current?.focus(); }, [feedback]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const form = event.currentTarget, values = new FormData(form), value = (name: string) => String(values.get(name) || '').trim();
    const details: Details = { name: value('name'), phone: value('phone'), company: value('company'), email: value('email') };
    if (!form.reportValidity()) return;
    if (!validPhone(details.phone)) { setFeedback({ kind: 'error', message: 'Please enter a phone number the team can call, with 7 to 15 digits.' }); return; }
    const text = messageText(details, about);

    if (!SENDS) {
      // No server here: WhatsApp opens with the details filled in, and nothing leaves the page until the visitor sends it.
      const link = whatsapp ? whatsappHref(whatsapp, text) : null;
      // (window.open with "noopener" always returns null, so the new window is cut off from this page by hand.)
      const opened = link ? window.open(link, '_blank') : null;
      if (opened) opened.opener = null;
      setSent(text);
      setFeedback({ kind: 'handoff', opened: Boolean(opened), message: opened
        ? 'WhatsApp has opened with your details. Send the message there to reach the team. This copy of the website does not send forms itself.'
        : 'This copy of the website does not send forms itself. Send your details on WhatsApp or by email with the buttons below.' });
      return;
    }

    submitting.current = true; setBusy(true); setFeedback(null);
    const controller = new AbortController(); active.current = controller;
    try {
      const response = await fetch('/api/enquiries', {
        method: 'POST', credentials: 'same-origin', signal: controller.signal, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: details.name, email: details.email, phone: details.phone, service: about?.service ?? 'other',
          message: `Call-back request from the home page.${about ? ` About: ${about.label}.` : ''} Please call ${details.phone}.`,
          ...(details.company ? { brief: { company: details.company } } : {}),
          privacyConsent: values.get('privacyConsent') === 'on', website: String(values.get('website') || ''),
        }),
      });
      const data = await response.json().catch(() => null) as { error?: string; enquiry?: { id?: string }; fields?: { fieldErrors?: Record<string, string[] | undefined> } } | null;
      if (!response.ok) {
        const fieldMessage = data?.fields?.fieldErrors ? Object.values(data.fields.fieldErrors).find(errors => errors?.length)?.[0] : null;
        throw new Error(fieldMessage || data?.error || 'Your request could not be saved. Please try again.');
      }
      if (!data?.enquiry?.id) throw new Error('We could not confirm that your request was saved. Please try again.');
      setSent(text);
      setFeedback({ kind: 'success', message: 'Thank you. Your request is in the AD Media team’s inbox.', reference: data.enquiry.id });
      form.reset(); onClearAbout();
    } catch (error) {
      if (controller.signal.aborted) return;
      setFeedback({ kind: 'error', message: error instanceof TypeError ? 'We could not connect. Your details are still here; please check your connection and try again.' : error instanceof Error ? error.message : 'Your request could not be saved. Please try again.' });
    } finally {
      submitting.current = false;
      if (!controller.signal.aborted) { setBusy(false); active.current = null; }
    }
  }

  return <form className="p-form nx-callback-form" onSubmit={submit} aria-busy={busy}>
    {about && <p className="nx-callback-about"><span>About: <strong>{about.label}</strong></span><button type="button" onClick={onClearAbout} aria-label={`Remove: ${about.label}`}><X size={15} aria-hidden="true"/></button></p>}
    <div className="nx-callback-fields">
      <label htmlFor="callback-name"><span className="nx-label">Your name <span aria-hidden="true">*</span></span><input id="callback-name" name="name" type="text" autoComplete="name" required minLength={2} maxLength={100} disabled={busy}/></label>
      <label htmlFor="callback-phone"><span className="nx-label">Phone <span aria-hidden="true">*</span></span><input id="callback-phone" name="phone" type="tel" autoComplete="tel" inputMode="tel" required maxLength={30} placeholder="+91" disabled={busy}/></label>
      <label htmlFor="callback-company"><span className="nx-label">Company <span className="nx-optional">(optional)</span></span><input id="callback-company" name="company" type="text" autoComplete="organization" maxLength={150} disabled={busy}/></label>
      <label htmlFor="callback-email"><span className="nx-label">Email {SENDS ? <span aria-hidden="true">*</span> : <span className="nx-optional">(optional)</span>}</span><input id="callback-email" name="email" type="email" autoComplete="email" required={SENDS} maxLength={254} placeholder="you@company.com" disabled={busy}/></label>
    </div>
    <div className="p-honey" aria-hidden="true"><label htmlFor="callback-website">Leave this field empty<input id="callback-website" name="website" type="text" tabIndex={-1} autoComplete="off" defaultValue="" disabled={busy}/></label></div>
    {SENDS && <label className="p-consent" htmlFor="callback-consent"><input id="callback-consent" name="privacyConsent" type="checkbox" required disabled={busy}/><span>I have read the <a href="/privacy" target="_blank" rel="noreferrer">privacy notice</a> and agree that my details may be stored and used to call me back.</span></label>}
    {feedback && <div ref={feedbackRef} className={`p-feedback ${feedback.kind === 'error' ? 'error' : 'success'}`} role={feedback.kind === 'error' ? 'alert' : 'status'} aria-live={feedback.kind === 'error' ? 'assertive' : 'polite'} tabIndex={-1}>
      <p>{feedback.message}</p>
      {feedback.reference && <p>Reference: <strong>{feedback.reference}</strong></p>}
      {sent && feedback.kind !== 'error' && <p className="nx-callback-handoff">
        {whatsapp && <a className="nx-button" href={whatsappHref(whatsapp, sent)} target="_blank" rel="noopener noreferrer"><MessageCircle size={17} aria-hidden="true"/>{SENDS ? 'Also send on WhatsApp' : feedback.opened ? 'Open WhatsApp again' : 'Send on WhatsApp'}</a>}
        {!SENDS && <a className="nx-link" href={`mailto:${CONTACT.email}?subject=${encodeURIComponent('Call-back request')}&body=${encodeURIComponent(sent)}`}><Mail size={16} aria-hidden="true"/>Email it instead</a>}
      </p>}
    </div>}
    <button className="nx-button nx-callback-send" type="submit" disabled={busy}>{busy ? 'Saving your request…' : SENDS ? 'Request a call back' : 'Send on WhatsApp'}{SENDS ? <ArrowUpRight size={18} aria-hidden="true"/> : <MessageCircle size={18} aria-hidden="true"/>}</button>
    <p className="p-form-note">{SENDS
      ? 'Saved in the team’s inbox. A call-back request does not reserve a site.'
      : 'Opens WhatsApp with your details for you to send; nothing is sent from this page.'}</p>
  </form>;
}
