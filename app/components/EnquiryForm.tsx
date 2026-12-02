'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { BRIEF_BUDGETS, BRIEF_BUDGET_LABEL, BRIEF_FORMATS, BRIEF_FORMAT_LABEL, BRIEF_OBJECTIVES, BRIEF_OBJECTIVE_LABEL, compactBrief, serviceFor, type BriefFormat } from '../lib/brief';

// The enquiry form, grown into a short campaign brief (v12). v30: it lives on the Contact page.
// Contact details, at least one format and a message are needed. Every other brief
// field is optional, and nothing is filled in on the visitor's behalf.
type Feedback = { kind: 'success' | 'error'; message: string; reference?: string };
type Prefill = { areas?: string; format?: string };

export default function EnquiryForm() {
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [formats, setFormats] = useState<BriefFormat[]>([]);
  const [areas, setAreas] = useState('');
  const [today, setToday] = useState('');
  const feedbackRef = useRef<HTMLDivElement>(null);
  const formatsRef = useRef<HTMLFieldSetElement>(null);
  const submitting = useRef(false);
  const activeRequest = useRef<AbortController | null>(null);

  useEffect(() => { if (feedback) feedbackRef.current?.focus(); }, [feedback]);
  useEffect(() => () => activeRequest.current?.abort(), []);
  // Campaign dates are Indian calendar dates; the earliest choice is today in India.
  useEffect(() => { setToday(new Date(Date.now() + 5.5 * 3600000).toISOString().slice(0, 10)); }, []);
  // A station badge or a format card can pass what the visitor just chose, so they need not type it again.
  useEffect(() => {
    const listen = (event: Event) => {
      const detail = (event as CustomEvent<Prefill>).detail ?? {};
      const format = BRIEF_FORMATS.find(item => item === detail.format);
      if (format) setFormats(current => current.includes(format) ? current : BRIEF_FORMATS.filter(item => item === format || (item !== 'unsure' && current.includes(item))));
      const place = typeof detail.areas === 'string' ? detail.areas.trim().slice(0, 60) : '';
      if (place) setAreas(current => current.toLowerCase().includes(place.toLowerCase()) ? current : (current.trim() ? `${current.trim()}, ${place}` : place).slice(0, 200));
    };
    addEventListener('ad-brief-prefill', listen);
    return () => removeEventListener('ad-brief-prefill', listen);
  }, []);

  // "Help me choose" stands alone: choosing it clears the formats, and choosing a format clears it.
  // The chosen formats are kept in the order the form lists them, whatever order they were ticked in.
  const ordered = (list: BriefFormat[]) => BRIEF_FORMATS.filter(item => list.includes(item));
  const toggleFormat = (format: BriefFormat) => setFormats(current => current.includes(format) ? current.filter(item => item !== format)
    : format === 'unsure' ? ['unsure'] : ordered([...current.filter(item => item !== 'unsure'), format]));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const values = new FormData(form), value = (name: string) => String(values.get(name) || '').trim();
    if (!formats.length) {
      setFeedback({ kind: 'error', message: 'Please choose at least one format, or “Help me choose”.' });
      formatsRef.current?.querySelector('input')?.focus();
      return;
    }
    const message = value('message');
    if (message.length < 20) {
      setFeedback({ kind: 'error', message: 'Please tell us a little more about your campaign—at least 20 characters.' });
      return;
    }
    const startDate = value('startDate'), endDate = value('endDate');
    if (startDate && endDate && endDate < startDate) {
      setFeedback({ kind: 'error', message: 'The end date is before the start date. Please check your campaign dates.' });
      return;
    }
    const brief = compactBrief({
      company: value('company'), objective: value('objective'), audience: value('audience'), areas: areas.trim(),
      formats, budget: value('budget'), startDate, endDate,
    });
    submitting.current = true; setBusy(true); setFeedback(null);
    const controller = new AbortController(); activeRequest.current = controller;
    try {
      const response = await fetch('/api/enquiries', {
        method: 'POST', credentials: 'same-origin', signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: value('name'), email: value('email'), phone: value('phone'),
          service: serviceFor(formats), message, ...(brief ? { brief } : {}),
          privacyConsent: values.get('privacyConsent') === 'on',
          website: String(values.get('website') || ''),
        }),
      });
      const data = await response.json().catch(() => null) as { error?: string; enquiry?: { id?: string }; fields?: { fieldErrors?: Record<string, string[] | undefined> } } | null;
      if (!response.ok) {
        const fieldMessage = data?.fields?.fieldErrors ? Object.values(data.fields.fieldErrors).find(errors => errors?.length)?.[0] : null;
        throw new Error(fieldMessage || data?.error || 'Your brief could not be saved. Please try again.');
      }
      if (!data?.enquiry?.id) throw new Error('We could not confirm that your brief was saved. Please try again.');
      setFeedback({ kind: 'success', message: 'Your brief has been saved for the AD Media team. Keep this reference for your records.', reference: data.enquiry.id });
      form.reset(); setFormats([]); setAreas('');
    } catch (error) {
      if (controller.signal.aborted) return;
      setFeedback({ kind: 'error', message: error instanceof TypeError ? 'We could not connect. Your details are still here—please check your connection and try again.' : error instanceof Error ? error.message : 'Your brief could not be saved. Please try again.' });
    } finally {
      submitting.current = false;
      if (!controller.signal.aborted) { setBusy(false); activeRequest.current = null; }
    }
  }

  return <form className="p-form ph-brief" onSubmit={submit} aria-busy={busy}>
    <div className="p-form-row">
      <label htmlFor="enquiry-name">Your name <span aria-hidden="true">*</span><input id="enquiry-name" name="name" type="text" autoComplete="name" required minLength={2} maxLength={100} placeholder="Your full name" disabled={busy}/></label>
      <label htmlFor="enquiry-email">Email address <span aria-hidden="true">*</span><input id="enquiry-email" name="email" type="email" autoComplete="email" required maxLength={254} placeholder="you@company.com" disabled={busy}/></label>
    </div>
    <div className="p-form-row">
      <label htmlFor="enquiry-phone">Phone number <span>(optional)</span><input id="enquiry-phone" name="phone" type="tel" autoComplete="tel" maxLength={30} placeholder="+91" disabled={busy}/></label>
      <label htmlFor="enquiry-company">Company or brand <span>(optional)</span><input id="enquiry-company" name="company" type="text" autoComplete="organization" maxLength={150} placeholder="Who the campaign is for" disabled={busy}/></label>
    </div>
    <fieldset className="ph-brief-formats" ref={formatsRef} disabled={busy}>
      <legend>What are you considering? <span aria-hidden="true">*</span></legend>
      <div>{BRIEF_FORMATS.map(format => <label key={format} className="ph-chip"><input type="checkbox" name="formats" value={format} checked={formats.includes(format)} onChange={() => toggleFormat(format)}/><span>{BRIEF_FORMAT_LABEL[format]}</span></label>)}</div>
    </fieldset>
    <fieldset className="ph-brief-more" disabled={busy}>
      <legend>Your brief <span>(optional)</span></legend>
      <p className="ph-brief-hint">Fill in what you know. It helps us recommend the right media.</p>
      <div className="p-form-row ph-row-2">
        <label htmlFor="enquiry-objective">Objective<select id="enquiry-objective" name="objective" defaultValue=""><option value="">Select…</option>{BRIEF_OBJECTIVES.map(objective => <option key={objective} value={objective}>{BRIEF_OBJECTIVE_LABEL[objective]}</option>)}</select></label>
        <label htmlFor="enquiry-budget">Approximate budget<select id="enquiry-budget" name="budget" defaultValue=""><option value="">Select…</option>{BRIEF_BUDGETS.map(budget => <option key={budget} value={budget}>{BRIEF_BUDGET_LABEL[budget]}</option>)}</select></label>
      </div>
      <div className="p-form-row">
        <label htmlFor="enquiry-audience">Who you want to reach<input id="enquiry-audience" name="audience" type="text" maxLength={200} placeholder="e.g. office commuters, 25 to 40"/></label>
        <label htmlFor="enquiry-areas">Areas or stations<input id="enquiry-areas" name="areas" type="text" maxLength={200} placeholder="e.g. Thane, Dadar station" value={areas} onChange={event => setAreas(event.target.value)}/></label>
      </div>
      <div className="p-form-row ph-row-2">
        <label htmlFor="enquiry-start">Campaign start<input id="enquiry-start" name="startDate" type="date" min={today || undefined}/></label>
        <label htmlFor="enquiry-end">Campaign end<input id="enquiry-end" name="endDate" type="date" min={today || undefined}/></label>
      </div>
    </fieldset>
    <label htmlFor="enquiry-message">Tell us about your campaign <span aria-hidden="true">*</span><textarea id="enquiry-message" name="message" rows={4} required minLength={20} maxLength={3000} placeholder="What you are promoting, and anything the team should know." aria-describedby="enquiry-message-note" disabled={busy}/></label>
    <p className="p-form-note" id="enquiry-message-note">20–3,000 characters. Please leave out passwords, payment details and sensitive personal information.</p>
    <div className="p-honey" aria-hidden="true"><label htmlFor="enquiry-website">Leave this field empty<input id="enquiry-website" name="website" type="text" tabIndex={-1} autoComplete="off" defaultValue="" disabled={busy}/></label></div>
    <label className="p-consent" htmlFor="enquiry-consent"><input id="enquiry-consent" name="privacyConsent" type="checkbox" required disabled={busy}/><span>I have read the <a href="/privacy" target="_blank" rel="noreferrer">privacy notice</a> and agree that my details may be stored and used to respond to this enquiry.</span></label>
    {feedback && <div ref={feedbackRef} className={`p-feedback ${feedback.kind}`} role={feedback.kind === 'error' ? 'alert' : 'status'} aria-live={feedback.kind === 'error' ? 'assertive' : 'polite'} tabIndex={-1}><p>{feedback.message}</p>{feedback.reference && <p>Reference: <strong>{feedback.reference}</strong></p>}</div>}
    <button className="p-button p-orange" type="submit" disabled={busy}>{busy ? 'Saving your brief…' : feedback?.kind === 'error' ? 'Try sending again' : 'Send your brief'}<span aria-hidden="true">↗</span></button>
    <p className="p-form-note">Your brief is saved in our team’s inbox. Sending it does not reserve a location or confirm a booking.</p>
  </form>;
}
