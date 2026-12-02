'use client';
// v34: "Book a Moment": one message on one digital screen, sent to AD Media for approval.
// The visitor picks a design, types the message, chooses a real screen from the catalogue (or lets the team suggest
// one), a day and a part of the day, and sends it. Nothing is booked or charged here: AD Media confirms the slot and
// the price, then sends a payment link. On the deployed site the request is saved in the team's enquiry inbox; the
// static copy of the site has no server (its build sets SENDS to false), so it hands the same request to WhatsApp for
// the visitor to send. Either way the request is also kept on this device, for the "My requests" page.
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { ArrowUpRight, Mail, MessageCircle } from 'lucide-react';
import { ROUTES } from '../../lib/routes';
import { whatsappHref } from '../../lib/whatsapp';
import { addDays, money, regionLabel, shortDate, sitePath, sizeLabel, titleOf, todayInIndia, type PublicSite } from '../market/model';
import { useCatalogue } from '../market/store';
import { CONTACT, SitePage } from '../site/SiteChrome';
import { useWhatsapp } from '../site/WhatsApp';
import CreativeCanvas from './CreativeCanvas';
import Steps from './Steps';
import { FROM_MAX, MESSAGE_MAX, MOMENT_LABEL, MOMENT_SAMPLE, MOMENT_TEMPLATES, MOMENT_WINDOWS, NOT_RUN, momentFromSearch, momentText, newReference, saveRequest, windowLabel, type MomentRequest, type MomentTemplate, type MomentWindow } from './moments';

/** True where a server saves the request (the deployed site); the static copy's build sets this to false. */
const SENDS = true;

const codeOf = (site: PublicSite) => site.mediaCode ?? site.id;
/** A screen's width divided by its height: from its pixel size when the catalogue has one, else its size in feet. */
export function screenAspect(site: PublicSite | null | undefined): number {
  const pixels = site?.resolution?.match(/(\d{3,5})\s*[x×]\s*(\d{3,5})/i);
  if (pixels) return Number(pixels[1]) / Number(pixels[2]);
  return site?.width && site?.height ? site.width / site.height : 2;
}
const validPhone = (value: string) => /^[+\d\s().-]+$/.test(value) && value.replace(/\D/g, '').length >= 7 && value.replace(/\D/g, '').length <= 15;
type Done = { request: MomentRequest; text: string; opened?: boolean; stored: boolean };

export default function MomentPage() {
  const { sites, error, retry } = useCatalogue(), whatsapp = useWhatsapp();
  const [template, setTemplate] = useState<MomentTemplate>('birthday'), [message, setMessage] = useState(''), [from, setFrom] = useState('');
  const [screen, setScreen] = useState(''), [region, setRegion] = useState('all');
  const today = todayInIndia(), [date, setDate] = useState(''), [slot, setSlot] = useState<MomentWindow>('evening');
  const [busy, setBusy] = useState(false), [problem, setProblem] = useState(''), [done, setDone] = useState<Done | null>(null);
  const problemRef = useRef<HTMLParagraphElement>(null), doneRef = useRef<HTMLDivElement>(null), submitting = useRef(false);

  // A design, wording or screen chosen on the page the visitor came from (read after the first render: the server has no address bar).
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is known only in the browser
  useEffect(() => { const given = momentFromSearch(location.search); if (given.template) setTemplate(given.template); if (given.message) setMessage(given.message); if (given.from) setFrom(given.from); if (given.screen) setScreen(given.screen); }, []);
  // A screen chosen before the page opened is brought into view in the list, once the list is there.
  const shownChoice = useRef(false);
  useEffect(() => { if (!sites || !screen || shownChoice.current) return; shownChoice.current = true; document.querySelector('.in-screen-option input:checked')?.closest('label')?.scrollIntoView({ block: 'nearest' }); }, [sites, screen]);
  useEffect(() => { if (problem) problemRef.current?.focus(); }, [problem]);
  // The confirmation replaces the form: the page goes back to its top, and the confirmation takes the focus there.
  useEffect(() => { if (done) { window.scrollTo({ top: 0, behavior: 'instant' }); doneRef.current?.focus({ preventScroll: true }); } }, [done]);

  const screens = useMemo(() => (sites ?? []).filter(site => site.format === 'digital' && site.status !== 'booked')
    .sort((a, b) => Number(b.photos.length > 0) - Number(a.photos.length > 0) || (a.rate ?? Infinity) - (b.rate ?? Infinity) || titleOf(a).localeCompare(titleOf(b))), [sites]);
  const regions = useMemo(() => [...new Set(screens.map(site => site.city))], [screens]);
  const listed = region === 'all' ? screens : screens.filter(site => site.city === region);
  const chosen = screens.find(site => codeOf(site) === screen) ?? null;
  const sample = MOMENT_SAMPLE[template], shownMessage = message.trim() || sample.message, shownFrom = message.trim() ? from.trim() : (from.trim() || sample.from);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const form = event.currentTarget, values = new FormData(form), value = (name: string) => String(values.get(name) || '').trim();
    if (!form.reportValidity()) return;
    const contact = { name: value('name'), phone: value('phone'), email: value('email') };
    if (!validPhone(contact.phone)) { setProblem('Please enter a phone number the team can call, with 7 to 15 digits.'); return; }
    const request: MomentRequest = {
      ref: newReference(), createdAt: new Date().toISOString(), via: SENDS ? 'inbox' : 'whatsapp', template, message: message.trim(), from: from.trim(),
      screen: chosen ? codeOf(chosen) : null, screenTitle: chosen ? titleOf(chosen) : null, date, window: slot,
    };
    const text = momentText(request, contact);
    setProblem('');

    if (!SENDS) {
      // No server here: WhatsApp opens with the request filled in, and nothing leaves the page until the visitor sends it.
      const opened = whatsapp ? window.open(whatsappHref(whatsapp, text), '_blank') : null;
      if (opened) opened.opener = null;
      setDone({ request, text, opened: Boolean(opened), stored: saveRequest(request) });
      return;
    }

    submitting.current = true; setBusy(true);
    try {
      const response = await fetch('/api/enquiries', {
        method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: contact.name, email: contact.email, phone: contact.phone, service: 'moment', message: text,
          brief: { moment: { ref: request.ref, template, message: request.message, ...(request.from ? { from: request.from } : {}), ...(request.screen ? { screen: request.screen, screenTitle: request.screenTitle } : {}), date, window: slot } },
          privacyConsent: values.get('privacyConsent') === 'on', website: String(values.get('website') || ''),
        }),
      });
      const data = await response.json().catch(() => null) as { error?: string; enquiry?: { id?: string }; fields?: { fieldErrors?: Record<string, string[] | undefined> } } | null;
      if (!response.ok) {
        const fieldMessage = data?.fields?.fieldErrors ? Object.values(data.fields.fieldErrors).find(errors => errors?.length)?.[0] : null;
        throw new Error(fieldMessage || data?.error || 'Your request could not be saved. Please try again.');
      }
      if (!data?.enquiry?.id) throw new Error('We could not confirm that your request was saved. Please try again.');
      setDone({ request, text, stored: saveRequest(request) });
    } catch (cause) {
      setProblem(cause instanceof TypeError ? 'We could not connect. Your request is still here; please check your connection and try again.' : cause instanceof Error ? cause.message : 'Your request could not be saved. Please try again.');
    } finally { submitting.current = false; setBusy(false); }
  }

  const preview = <div className="in-preview">
    <CreativeCanvas template={template} message={shownMessage} from={shownFrom} aspect={screenAspect(chosen)}/>
    <p className="in-preview-cap">{message.trim() ? 'Your design' : 'A sample'}{chosen ? `, shaped for ${titleOf(chosen)}${chosen.resolution ? ` (${chosen.resolution.replace(/\s*[x×]\s*/i, ' × ')} pixels)` : ''}` : ', on a 2 : 1 screen'}. A preview, not the final artwork: AD Media fits it to the screen.</p>
  </div>;

  if (done) {
    const { request, text, opened } = done;
    return <SitePage active="moment" className="nx-inner in-moment-page">
      <div ref={doneRef} tabIndex={-1} className="in-sent" role="status">
        <h1>{SENDS ? 'Request sent.' : opened ? 'One step left: send it on WhatsApp.' : 'Send your request on WhatsApp.'}</h1>
        <p className="in-sent-lead">{SENDS
          ? 'It is in the AD Media team’s inbox. Nothing is booked or charged yet: the team replies with the exact time and the price.'
          : 'This copy of the website does not send forms itself. WhatsApp has your request filled in; it reaches AD Media when you press send there. Nothing is booked or charged yet.'}</p>
        <p className="in-ref">Reference <strong>{request.ref}</strong></p>
        <div className="in-sent-grid">
          <div>
            <CreativeCanvas template={request.template} message={request.message} from={request.from} aspect={screenAspect(chosen)}/>
            <dl className="in-facts-list">
              <div><dt>Screen</dt><dd>{request.screenTitle ?? 'AD Media suggests one'}</dd></div>
              <div><dt>Day</dt><dd>{shortDate(request.date)}, {windowLabel(request.window)}</dd></div>
            </dl>
          </div>
          <Steps reached={SENDS ? 1 : 0}/>
        </div>
        <div className="in-sent-actions">
          {whatsapp && <a className="nx-button" href={whatsappHref(whatsapp, text)} target="_blank" rel="noopener noreferrer"><MessageCircle size={17} aria-hidden="true"/>{SENDS ? 'Also send on WhatsApp' : opened ? 'Open WhatsApp again' : 'Send on WhatsApp'}</a>}
          {!SENDS && <a className="nx-link" href={`mailto:${CONTACT.email}?subject=${encodeURIComponent(`Instant request ${request.ref}`)}&body=${encodeURIComponent(text)}`}><Mail size={16} aria-hidden="true"/>Email it instead</a>}
          <a className="nx-button nx-button-ghost" href={ROUTES.requests}>My requests</a>
        </div>
        {!done.stored && <p className="nx-fine">This browser would not keep the request for the “My requests” page. Note the reference.</p>}
      </div>
    </SitePage>;
  }

  return <SitePage active="moment" className="nx-inner in-moment-page">
    <header className="nx-page-head"><p className="in-kicker">Digital screens</p><h1>Book a moment.</h1><p>One message on a digital screen: a birthday, an anniversary, a shop opening or a thank-you.</p></header>
    <div className="in-moment">
      <form className="in-form p-form" onSubmit={submit} aria-busy={busy}>
        <fieldset className="in-step" disabled={busy}>
          <legend><span aria-hidden="true">1</span>Your message</legend>
          <div className="in-chips" role="group" aria-label="Design">{MOMENT_TEMPLATES.map(item => <label key={item}><input type="radio" name="design" value={item} checked={item === template} onChange={() => setTemplate(item)}/><span>{MOMENT_LABEL[item]}</span></label>)}</div>
          <label htmlFor="moment-message"><span className="nx-label">On the screen <span aria-hidden="true">*</span></span><input id="moment-message" type="text" required minLength={2} maxLength={MESSAGE_MAX} value={message} onChange={event => setMessage(event.target.value)} placeholder={sample.message} autoComplete="off"/><span className="in-count" aria-hidden="true">{message.length} / {MESSAGE_MAX}</span></label>
          <label htmlFor="moment-from"><span className="nx-label">A second line <span className="nx-optional">(optional)</span></span><input id="moment-from" type="text" maxLength={FROM_MAX} value={from} onChange={event => setFrom(event.target.value)} placeholder={sample.from} autoComplete="off"/></label>
          <div className="in-preview-inline">{preview}</div>
        </fieldset>

        <fieldset className="in-step" disabled={busy}>
          <legend><span aria-hidden="true">2</span>The screen</legend>
          {error ? <div className="p-feedback error" role="alert"><p>The screens could not be loaded. You can still send the request and let AD Media suggest one.</p><button type="button" className="nx-button nx-button-ghost" onClick={retry}>Try again</button></div>
            : !sites ? <p role="status" className="in-loading">Loading AD Media’s digital screens…</p>
            : <>
              {regions.length > 1 && <div className="in-chips in-chips-small" role="group" aria-label="Region">
                <label><input type="radio" name="region" checked={region === 'all'} onChange={() => setRegion('all')}/><span>All {screens.length}</span></label>
                {regions.map(item => <label key={item}><input type="radio" name="region" checked={region === item} onChange={() => setRegion(item)}/><span>{regionLabel(item)}</span></label>)}
              </div>}
              <div className="in-screens-pick" role="radiogroup" aria-label="Digital screen">
                <label className="in-screen-option"><input type="radio" name="screen" value="" checked={!chosen} onChange={() => setScreen('')}/><span className="in-screen-body"><strong>Let AD Media suggest a screen</strong><span>Tell the team the area on the call; they propose one with the price.</span></span></label>
                {listed.map(site => <label className="in-screen-option" key={site.id}>
                  <input type="radio" name="screen" value={codeOf(site)} checked={chosen?.id === site.id} onChange={() => setScreen(codeOf(site))}/>
                  <span className="in-screen-photo">{site.photos[0] ? <img src={site.photos[0].thumb || site.photos[0].url} alt="" loading="lazy" decoding="async"/> : <span>Photo awaited</span>}</span>
                  <span className="in-screen-body"><strong>{titleOf(site)}</strong><span>{regionLabel(site.city)}{site.station ? `, at ${site.station} station` : ''}</span><span>{sizeLabel(site)}{site.resolution ? `, ${site.resolution.replace(/\s*[x×]\s*/i, ' × ')} px` : ''}{site.slotSeconds && site.loopSeconds ? `, ${site.slotSeconds} s every ${site.loopSeconds} s` : ''}</span></span>
                </label>)}
              </div>
              {chosen && <p className="in-rate">{chosen.rate != null
                ? <>Listed rate: <strong>{money(chosen.rate)} {chosen.sheet?.rateBasis ?? 'per month'}</strong>{chosen.sheet?.asOf ? ` (AD Media’s sheet, ${shortDate(chosen.sheet.asOf)})` : ''}. A price for one day is not published yet; AD Media quotes it with the approval.</>
                : <>No rate is published for this screen. AD Media quotes the price with the approval.</>} <a href={sitePath(chosen)} target="_blank" rel="noreferrer">See this screen’s listing</a></p>}
            </>}
        </fieldset>

        <fieldset className="in-step" disabled={busy}>
          <legend><span aria-hidden="true">3</span>The day</legend>
          <div className="in-day">
            <label htmlFor="moment-date"><span className="nx-label">Date <span aria-hidden="true">*</span></span><input id="moment-date" type="date" required min={addDays(today, 1)} max={addDays(today, 90)} value={date} onChange={event => setDate(event.target.value)}/></label>
            <div className="in-chips" role="group" aria-label="Part of the day">{MOMENT_WINDOWS.map(item => <label key={item.id}><input type="radio" name="window" value={item.id} checked={slot === item.id} onChange={() => setSlot(item.id)}/><span>{item.label}<small>{item.hours}</small></span></label>)}</div>
          </div>
          <p className="nx-fine">Slots end by 11 pm, when digital screens are switched off for the night. For today, call or WhatsApp the team.</p>
        </fieldset>

        <fieldset className="in-step" disabled={busy}>
          <legend><span aria-hidden="true">4</span>You</legend>
          <div className="in-you">
            <label htmlFor="moment-name"><span className="nx-label">Your name <span aria-hidden="true">*</span></span><input id="moment-name" name="name" type="text" autoComplete="name" required minLength={2} maxLength={100}/></label>
            <label htmlFor="moment-phone"><span className="nx-label">Phone <span aria-hidden="true">*</span></span><input id="moment-phone" name="phone" type="tel" autoComplete="tel" inputMode="tel" required maxLength={30} placeholder="+91"/></label>
            <label htmlFor="moment-email"><span className="nx-label">Email {SENDS ? <span aria-hidden="true">*</span> : <span className="nx-optional">(optional)</span>}</span><input id="moment-email" name="email" type="email" autoComplete="email" required={SENDS} maxLength={254} placeholder="you@example.com"/></label>
          </div>
          <div className="p-honey" aria-hidden="true"><label htmlFor="moment-website">Leave this field empty<input id="moment-website" name="website" type="text" tabIndex={-1} autoComplete="off" defaultValue=""/></label></div>
          <label className="p-consent" htmlFor="moment-adult"><input id="moment-adult" name="adult" type="checkbox" required/><span>I am 18 or older.</span></label>
          <label className="p-consent" htmlFor="moment-permission"><input id="moment-permission" name="permission" type="checkbox" required/><span>Anyone named in the message is happy to be named on a public screen.</span></label>
          {SENDS && <label className="p-consent" htmlFor="moment-consent"><input id="moment-consent" name="privacyConsent" type="checkbox" required/><span>I have read the <a href={ROUTES.privacy} target="_blank" rel="noreferrer">privacy notice</a> and agree that my details may be stored and used to arrange this booking.</span></label>}
        </fieldset>

        {problem && <p ref={problemRef} className="p-feedback error" role="alert" tabIndex={-1}>{problem}</p>}
        <button className="nx-button in-send" type="submit" disabled={busy}>{busy ? 'Sending your request…' : SENDS ? 'Send for approval' : 'Send on WhatsApp for approval'}{SENDS ? <ArrowUpRight size={18} aria-hidden="true"/> : <MessageCircle size={18} aria-hidden="true"/>}</button>
        <p className="p-form-note">{SENDS ? 'Saved in the team’s inbox. Nothing is booked or charged until AD Media confirms.' : 'Opens WhatsApp with your request for you to send; nothing is sent from this page. Nothing is booked or charged until AD Media confirms.'}</p>
      </form>

      <aside className="in-side" aria-label="Preview and what happens next">
        <div className="in-preview-side">{preview}</div>
        <h2>After you send it</h2>
        <Steps compact/>
        <details className="in-rules"><summary>What AD Media does not run</summary><ul>{NOT_RUN.map(rule => <li key={rule}>{rule}</li>)}</ul><p>The team checks every design. Screens at railway stations also follow the railway’s advertising rules.</p></details>
      </aside>
    </div>
  </SitePage>;
}
