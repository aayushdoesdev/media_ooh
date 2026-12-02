'use client';
// Compare the sites in the visitor's plan, choose dates and send a booking enquiry.
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2, Mail, MessageCircle, Trash2 } from 'lucide-react';
import { availabilityFor, daysInclusive, faceArea, formatLabel, lightingLabel, money, pinNote, regionLabel, shortDate, sitePath, sizeLabel, titleOf, todayInIndia, type MarketConfig, type PublicSite } from './model';
import { PLAN_LIMIT, planActions, useCatalogue, usePlan } from './store';
import { AvailabilityChip, CatalogueState, DateRange, MarketFooter, MarketHeader, PriceLine } from './ui';
import './marketplace.css';

type Sent = { reference: string; startDate: string; endDate: string; siteCodes: string[]; conflicts: Array<{ siteId: string; start: string; end: string; kind: string }> };
type Feedback = { kind: 'error'; message: string } | null;

function whatsappLink(config: MarketConfig | null, sent: Sent, sites: PublicSite[]): string | null {
  if (!config?.whatsapp) return null;
  const names = sites.map(site => `${site.mediaCode ?? site.name} (${titleOf(site)})`).join(', ');
  const text = `Hello AD Media, I have sent booking enquiry ${sent.reference}.\nSites: ${names}\nDates: ${shortDate(sent.startDate)} to ${shortDate(sent.endDate)}`;
  return `https://wa.me/${config.whatsapp}?text=${encodeURIComponent(text)}`;
}

export default function PlanPage() {
  const { sites, config, error, retry } = useCatalogue();
  const plan = usePlan();
  const [busy, setBusy] = useState(false), [feedback, setFeedback] = useState<Feedback>(null), [sent, setSent] = useState<{ result: Sent; sites: PublicSite[] } | null>(null);
  const submitting = useRef(false), status = useRef<HTMLDivElement>(null);
  const chosen = useMemo(() => plan.ids.map(id => sites?.find(site => site.id === id)).filter((site): site is PublicSite => Boolean(site)), [plan.ids, sites]);
  // Drop sites that are no longer listed, so an enquiry can never name one.
  useEffect(() => { if (sites) planActions.keepOnly(sites.map(site => site.id)); }, [sites]);
  useEffect(() => { if (feedback || sent) status.current?.focus(); }, [feedback, sent]);

  const totalArea = chosen.reduce((sum, site) => sum + (faceArea(site) ?? 0), 0);
  const priced = chosen.filter(site => site.rate != null);
  const days = plan.start && plan.end ? daysInclusive(plan.start, plan.end) : null;
  const flagged = plan.start && plan.end ? chosen.filter(site => ['booked', 'maintenance', 'hold'].includes(availabilityFor(site, plan.start, plan.end).state)) : [];

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const form = event.currentTarget;
    if (!chosen.length) { setFeedback({ kind: 'error', message: 'Add at least one site to your plan first.' }); return; }
    if (!plan.start || !plan.end) { setFeedback({ kind: 'error', message: 'Choose the start and end dates of your campaign.' }); return; }
    if (!form.reportValidity()) return;
    const values = new FormData(form);
    submitting.current = true; setBusy(true); setFeedback(null);
    try {
      const response = await fetch('/api/bookings', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
        name: String(values.get('name') || '').trim(), company: String(values.get('company') || '').trim(), email: String(values.get('email') || '').trim(), phone: String(values.get('phone') || '').trim(),
        startDate: plan.start, endDate: plan.end, siteIds: chosen.map(site => site.id), message: String(values.get('message') || '').trim(),
        privacyConsent: values.get('privacyConsent') === 'on', website: String(values.get('website') || ''),
      }) });
      const data = await response.json().catch(() => null) as { error?: string; booking?: Sent; conflicts?: Sent['conflicts']; fields?: { fieldErrors?: Record<string, string[] | undefined>; formErrors?: string[] } } | null;
      if (!response.ok || !data?.booking?.reference) {
        const field = data?.fields?.fieldErrors ? Object.values(data.fields.fieldErrors).find(list => list?.length)?.[0] : data?.fields?.formErrors?.[0];
        throw new Error(field || data?.error || 'Your enquiry could not be saved. Please try again.');
      }
      setSent({ result: { ...data.booking, conflicts: data.conflicts ?? [] }, sites: chosen });
      planActions.clear(); form.reset();
    } catch (reason) {
      setFeedback({ kind: 'error', message: reason instanceof TypeError ? 'We could not connect. Your plan and details are still here — check your connection and try again.' : reason instanceof Error ? reason.message : 'Your enquiry could not be saved. Please try again.' });
    } finally { submitting.current = false; setBusy(false); }
  }

  if (sent) {
    const whatsapp = whatsappLink(config, sent.result, sent.sites), contact = config?.contact;
    return <div className="mk-page nx"><MarketHeader active="plan"/><main id="main" className="mk-plan">
      <div className="mk-sent" ref={status} tabIndex={-1} role="status">
        <CheckCircle2 size={38}/>
        <span className="mk-eyebrow">Enquiry saved</span>
        <h1>Thank you. We have your plan.</h1>
        <p>Your reference is <strong className="mk-reference">{sent.result.reference}</strong>. Keep it for your records.</p>
        <ul className="mk-sent-list"><li><span>Sites</span>{sent.sites.map(site => site.mediaCode ?? site.name).join(', ')}</li><li><span>Dates</span>{shortDate(sent.result.startDate)} – {shortDate(sent.result.endDate)}</li></ul>
        {sent.result.conflicts.length > 0 && <p className="mk-sent-note">Some of these dates are already marked on {sent.result.conflicts.length === 1 ? 'one site' : `${new Set(sent.result.conflicts.map(item => item.siteId)).size} sites`}. The team will suggest alternatives.</p>}
        <p className="mk-fineprint">The enquiry is saved in the AD Media team’s inbox. It does not reserve a site, and no confirmation email is sent automatically — the team replies with confirmed dates and a rate.</p>
        <div className="mk-sent-actions">
          {whatsapp && <a className="mk-button" href={whatsapp} target="_blank" rel="noopener noreferrer"><MessageCircle size={17}/>Continue on WhatsApp</a>}
          {contact && <a className={`mk-button${whatsapp ? ' mk-button-outline' : ''}`} href={`mailto:${contact.email}?subject=${encodeURIComponent(`Booking enquiry ${sent.result.reference}`)}`}><Mail size={17}/>Email the team</a>}
          <a className="mk-button mk-button-outline" href="/explore">Explore more media</a>
        </div>
      </div></main><MarketFooter/></div>;
  }

  const row = (label: string, render: (site: PublicSite) => React.ReactNode) => <tr><th scope="row">{label}</th>{chosen.map(site => <td key={site.id}>{render(site)}</td>)}</tr>;
  return <div className="mk-page nx">
    <MarketHeader active="plan"/>
    <main id="main" className="mk-plan">
      <header className="mk-plan-head"><span className="mk-eyebrow">My media plan</span><h1>Compare, choose dates, ask for a quote.</h1>
        <p>{chosen.length ? `${chosen.length} ${chosen.length === 1 ? 'site' : 'sites'} · ${totalArea.toLocaleString('en-IN')} sq ft of display${days ? ` · ${days} days` : ''}. Your plan is kept on this device until you send it.` : 'Add sites as you explore. Your plan is kept on this device until you send it.'}</p></header>

      {!sites ? <CatalogueState error={error} retry={retry} loading={!error}/> : !chosen.length ? <div className="mk-empty"><h2>Your plan is empty.</h2><p>Browse the map, open a site, and choose “Add to plan”. You can compare up to {PLAN_LIMIT} sites side by side.</p><a className="mk-button" href="/explore">Explore media<ArrowRight size={16}/></a></div> : <>
        <section className="mk-section" aria-labelledby="mk-compare"><div className="mk-section-row"><h2 id="mk-compare">Side by side</h2><button type="button" className="mk-link-button" onClick={() => planActions.clear()}>Clear plan</button></div>
          <div className="mk-compare-wrap" tabIndex={0} role="region" aria-label="Comparison of the sites in your plan. Scroll sideways to see every site.">
            <table className="mk-compare"><thead><tr><td/>{chosen.map(site => <th scope="col" key={site.id}>
              <a href={sitePath(site)} className="mk-compare-photo">{site.photos[0] ? <img src={site.photos[0].thumb || site.photos[0].url} alt="" loading="lazy"/> : <span>No photograph</span>}</a>
              <a href={sitePath(site)} className="mk-compare-title">{titleOf(site)}</a><small>{site.mediaCode}</small>
              <button type="button" className="mk-link-button" onClick={() => planActions.remove(site.id)} aria-label={`Remove ${titleOf(site)} from your plan`}><Trash2 size={14}/>Remove</button></th>)}</tr></thead>
              <tbody>
                {row('Region', site => regionLabel(site.city))}
                {row('Format', site => formatLabel(site.format))}
                {row('Size', site => <>{sizeLabel(site)}{site.dimensionUnitInferred && <small>unit inferred</small>}</>)}
                {row('Face area', site => faceArea(site) != null ? `${faceArea(site)!.toLocaleString('en-IN')} sq ft` : '—')}
                {row('Lighting', site => lightingLabel(site.lighting))}
                {row('Screen loop', site => site.slotSeconds != null ? `${site.slotSeconds} s in ${site.loopSeconds ?? '—'} s` : '—')}
                {row('Traffic code', site => site.traffic ?? '—')}
                {row('Map pin', site => pinNote(site).text)}
                {row(plan.start && plan.end ? 'Your dates' : 'Availability', site => <AvailabilityChip availability={availabilityFor(site, plan.start, plan.end)}/>)}
                {row('Monthly rate', site => <PriceLine site={site}/>)}
                {row('Preview', site => <a className="mk-link-button" href={`${sitePath(site)}?view=${site.lat != null ? 'tour' : 'photos'}`}>{site.lat != null ? '3D tour' : 'Photos'}<ArrowRight size={14}/></a>)}
              </tbody></table></div>
          <p className="mk-fineprint">Values come from the supplied catalogue unless marked otherwise. “Traffic code” is the source’s own abbreviation; no legend was supplied with it.</p>
        </section>

        <div className="mk-plan-layout">
          <section className="mk-section" aria-labelledby="mk-dates"><h2 id="mk-dates">Campaign dates</h2>
            <DateRange/>
            {days != null && <p className="mk-availability-line"><span>{shortDate(plan.start)} – {shortDate(plan.end)} · {days} {days === 1 ? 'day' : 'days'}</span></p>}
            {flagged.length > 0 && <p className="mk-sent-note">{flagged.length === 1 ? `${titleOf(flagged[0])} has` : `${flagged.length} sites have`} dates already marked in this period. You can still enquire — the team will suggest alternatives.</p>}
            <ul className="mk-summary">
              <li><span>Sites</span><strong>{chosen.length}</strong></li>
              <li><span>Display area</span><strong>{totalArea.toLocaleString('en-IN')} sq ft</strong></li>
              <li><span>Digital / hoardings</span><strong>{chosen.filter(site => site.format === 'digital').length} / {chosen.filter(site => site.format !== 'digital').length}</strong></li>
              <li><span>Published monthly rates</span><strong>{priced.length === chosen.length ? money(priced.reduce((sum, site) => sum + site.rate!, 0)) : priced.length ? `${priced.length} of ${chosen.length} sites` : 'On request'}</strong></li>
            </ul>
            <p className="mk-fineprint">{priced.length === chosen.length ? 'The total adds the published monthly rates. Printing, mounting, taxes and the final terms are set out in your proposal.' : 'Rates that are not published are quoted for your dates. Nothing here is a final price.'}</p>
          </section>

          <section className="mk-section" id="enquiry" aria-labelledby="mk-enquiry"><h2 id="mk-enquiry">Check dates &amp; get a quote</h2>
            <form className="mk-form" onSubmit={submit} aria-busy={busy} noValidate={false}>
              <div className="mk-form-row"><label>Your name<input name="name" type="text" autoComplete="name" required minLength={2} maxLength={100} disabled={busy}/></label><label>Company or brand <span>(optional)</span><input name="company" type="text" autoComplete="organization" maxLength={200} disabled={busy}/></label></div>
              <div className="mk-form-row"><label>Email<input name="email" type="email" autoComplete="email" required maxLength={254} disabled={busy}/></label><label>Phone <span>(optional)</span><input name="phone" type="tel" autoComplete="tel" maxLength={30} placeholder="+91" disabled={busy}/></label></div>
              <label>Anything we should know <span>(optional)</span><textarea name="message" rows={4} maxLength={3000} placeholder="Campaign objective, artwork status, flexibility on dates…" disabled={busy}/></label>
              <div className="mk-honey" aria-hidden="true"><label>Leave this field empty<input name="website" type="text" tabIndex={-1} autoComplete="off" disabled={busy}/></label></div>
              <label className="mk-check"><input name="privacyConsent" type="checkbox" required disabled={busy}/><span>I have read the <a href="/privacy" target="_blank" rel="noreferrer">privacy notice</a> and agree that my details may be stored and used to respond to this enquiry.</span></label>
              {feedback && <div ref={status} className="mk-feedback" role="alert" tabIndex={-1}>{feedback.message}</div>}
              <button className="mk-button mk-button-wide" type="submit" disabled={busy}>{busy ? 'Sending your enquiry…' : `Send enquiry for ${chosen.length} ${chosen.length === 1 ? 'site' : 'sites'}`}<ArrowRight size={17}/></button>
              <p className="mk-fineprint">Your artwork previews are not sent — they stay on this device. An enquiry does not reserve a site or confirm a booking. Earliest start date: {shortDate(todayInIndia())}.</p>
            </form>
          </section>
        </div>
      </>}
    </main>
    <MarketFooter/>
  </div>;
}
