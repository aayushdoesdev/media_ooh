'use client';
// Marketplace administration panels shown in the workspace's "Network admin" view:
// the booking-enquiry inbox, and the marketplace settings with the 3D context tool.
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { CalendarDays, Check, ChevronDown, Download, ExternalLink, FileText, LoaderCircle, Mail, MapPin, MessageCircle, RefreshCw, ShieldCheck, Square, Trash2 } from 'lucide-react';
import { defaultLines, findStation, RAIL_LINES, RAIL_LINE_NAME, STATION_DIRECTORY, type RailLine } from '../../lib/stations';
import { daysInclusive, shortDate } from './model';
import { adminApi, adminError, AdminField, type AdminSite, type Notify } from './admin-shared';
import './admin.css';
import { DEFAULT_WHATSAPP } from '../../lib/whatsapp';

export { SiteManager } from './SiteManager';
export type { AdminSite } from './admin-shared';

// ---------------------------------------------------------------------------
// Booking enquiries
// ---------------------------------------------------------------------------
type Booking = {
  id: string; reference: string; name: string; company: string | null; email: string; phone: string | null;
  startDate: string; endDate: string; siteIds: string[]; siteCodes: string[]; message: string;
  status: string; adminNote: string | null; createdAt: string; updatedAt: string;
};
type CalendarBlock = { id: string; siteId: string; startDate: string; endDate: string; kind: string };
const STAGES = ['new', 'contacted', 'quoted', 'confirmed', 'closed'] as const;
const STAGE_LABEL: Record<string, string> = { new: 'New', contacted: 'Contacted', quoted: 'Quoted', confirmed: 'Confirmed', closed: 'Closed' };

/** wa.me needs the full international number. A bare ten-digit number is taken to be Indian. */
function whatsappLink(phone: string | null, message: string): { href: string; assumed: boolean } | null {
  if (!phone) return null;
  let digits = phone.replace(/\D/g, ''), assumed = false;
  if (!phone.trim().startsWith('+')) {
    if (digits.length === 10) { digits = `91${digits}`; assumed = true; }
    else if (digits.length === 11 && digits.startsWith('0')) { digits = `91${digits.slice(1)}`; assumed = true; }
  }
  return digits.length >= 10 && digits.length <= 15 ? { href: `https://wa.me/${digits}?text=${encodeURIComponent(message)}`, assumed } : null;
}

export function BookingInbox({ sites, notify }: { sites: AdminSite[]; notify: Notify }) {
  const [bookings, setBookings] = useState<Booking[]>([]), [nextCursor, setNextCursor] = useState<string | null>(null);
  const [busy, setBusy] = useState(true), [error, setError] = useState(''), [stage, setStage] = useState<string>('all');
  const [notes, setNotes] = useState<Record<string, string>>({}), [working, setWorking] = useState('');
  const load = useCallback(async (cursor: string | null = null) => {
    setBusy(true); setError('');
    try {
      const data = await adminApi<{ bookings: Booking[]; nextCursor: string | null }>(`/api/bookings${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ''}`);
      setBookings(current => cursor ? [...current, ...data.bookings.filter(item => !current.some(existing => existing.id === item.id))] : data.bookings);
      setNextCursor(data.nextCursor);
    } catch (cause) { setError(adminError(cause)); }
    finally { setBusy(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  const replace = (booking: Booking) => setBookings(current => current.map(item => item.id === booking.id ? booking : item));

  async function update(booking: Booking, change: { status?: string; adminNote?: string | null }) {
    setWorking(booking.id); setError('');
    try { const result = await adminApi<{ booking: Booking }>('/api/bookings', { method: 'PUT', body: JSON.stringify({ id: booking.id, ...change }) }); replace(result.booking); if (change.adminNote !== undefined) { setNotes(current => { const next = { ...current }; delete next[booking.id]; return next; }); notify('Note saved.'); } }
    catch (cause) { setError(adminError(cause)); }
    finally { setWorking(''); }
  }
  async function markCalendar(booking: Booking, kind: 'hold' | 'booked') {
    setWorking(booking.id); setError('');
    try {
      const existing = await adminApi<{ blocks: CalendarBlock[] }>('/api/admin/availability');
      let added = 0, already = 0, failed = 0;
      for (const siteId of booking.siteIds) {
        if (existing.blocks.some(block => block.siteId === siteId && block.startDate === booking.startDate && block.endDate === booking.endDate && block.kind === kind)) { already++; continue; }
        try { await adminApi('/api/admin/availability', { method: 'POST', body: JSON.stringify({ siteId, startDate: booking.startDate, endDate: booking.endDate, kind, note: `${booking.reference} · ${booking.company || booking.name}`.slice(0, 300) }) }); added++; }
        catch { failed++; }
      }
      const label = kind === 'hold' ? 'on hold' : 'booked';
      notify(`${added} ${added === 1 ? 'site' : 'sites'} marked ${label} for these dates.${already ? ` ${already} already marked.` : ''}${failed ? ` ${failed} could not be marked — the site may have been removed.` : ''}`, failed > 0 && added === 0);
    } catch (cause) { setError(adminError(cause)); }
    finally { setWorking(''); }
  }

  const counts = bookings.reduce<Record<string, number>>((all, booking) => { all[booking.status] = (all[booking.status] ?? 0) + 1; return all; }, {});
  const shown = stage === 'all' ? bookings : bookings.filter(booking => booking.status === stage);
  const siteByCode = new Map(sites.map(site => [site.mediaCode || site.id, site]));
  return <section className="ws-panel ws-enquiry-panel mka-bookings">
    <div className="ws-panel-heading"><div><h2>Booking enquiries</h2><p>Quote requests sent from the public marketplace, with the sites and dates the visitor chose.</p></div><button className="ws-text-button" disabled={busy} onClick={() => void load()}><RefreshCw size={15} className={busy ? 'ws-spin' : ''}/> Refresh</button></div>
    <div className="mka-stages" role="group" aria-label="Filter by stage"><button type="button" aria-pressed={stage === 'all'} onClick={() => setStage('all')}>All <span>{bookings.length}</span></button>{STAGES.map(item => <button key={item} type="button" aria-pressed={stage === item} onClick={() => setStage(item)}>{STAGE_LABEL[item]} <span>{counts[item] ?? 0}</span></button>)}</div>
    {error && <div className="ws-enquiry-error" role="alert">{error}</div>}
    {busy && !bookings.length ? <div className="ws-enquiry-loading" role="status"><LoaderCircle size={23} className="ws-spin"/> Loading booking enquiries…</div> : shown.length ? <div className="ws-enquiry-list">{shown.map(booking => {
      const note = notes[booking.id] ?? booking.adminNote ?? '', whatsapp = whatsappLink(booking.phone, `Hello ${booking.name}, this is AD Media about your enquiry ${booking.reference}.`), waiting = working === booking.id;
      return <article className="ws-enquiry-card mka-booking" key={booking.id}>
        <header>
          <div><h3>{booking.name}{booking.company ? ` · ${booking.company}` : ''}</h3><a href={`mailto:${booking.email}`}>{booking.email}</a>{booking.phone && <span className="ws-enquiry-phone">{booking.phone}</span>}</div>
          <div><code className="mka-ref">{booking.reference}</code><time dateTime={booking.createdAt}>{new Date(booking.createdAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</time></div>
        </header>
        <div className="mka-booking-facts">
          <span><CalendarDays size={14}/>{shortDate(booking.startDate)} – {shortDate(booking.endDate)} · {daysInclusive(booking.startDate, booking.endDate)} days</span>
          <span><MapPin size={14}/>{booking.siteCodes.map((code, index) => { const site = siteByCode.get(code); return <a key={code} href={`/explore/${encodeURIComponent(code)}`} target="_blank" rel="noopener noreferrer" title={site ? site.area || site.name : 'No longer in the inventory'}>{code}{index < booking.siteCodes.length - 1 ? ',' : ''}</a>; })}</span>
        </div>
        {booking.message && <p className="mka-booking-message">{booking.message}</p>}
        <div className="mka-booking-controls">
          <label className="mka-stage-select">Stage<select value={booking.status} disabled={waiting} onChange={event => void update(booking, { status: event.target.value })}>{STAGES.map(item => <option key={item} value={item}>{STAGE_LABEL[item]}</option>)}</select></label>
          <a className="ws-button ws-button-outline" href={`mailto:${booking.email}?subject=${encodeURIComponent(`Your AD Media enquiry ${booking.reference}`)}`}><Mail size={14}/>Reply by email</a>
          {whatsapp && <a className="ws-button ws-button-outline" href={whatsapp.href} target="_blank" rel="noopener noreferrer" title={whatsapp.assumed ? 'The number has no country code, so +91 is assumed' : undefined}><MessageCircle size={14}/>WhatsApp{whatsapp.assumed ? ' (+91)' : ''}</a>}
          <button type="button" className="ws-button ws-button-outline" disabled={waiting} onClick={() => void markCalendar(booking, 'hold')}>{waiting ? <LoaderCircle size={14} className="ws-spin"/> : <CalendarDays size={14}/>}Hold these dates</button>
          <button type="button" className="ws-button ws-button-outline" disabled={waiting} onClick={() => void markCalendar(booking, 'booked')}><Check size={14}/>Mark booked</button>
        </div>
        <details><summary>Team note{booking.adminNote ? ' · saved' : ''} <ChevronDown size={15}/></summary>
          <textarea aria-label={`Team note for ${booking.reference}`} rows={3} maxLength={2000} value={note} placeholder="Visible only to administrators." onChange={event => setNotes(current => ({ ...current, [booking.id]: event.target.value }))}/>
          <button type="button" className="ws-button ws-button-outline" disabled={waiting || note === (booking.adminNote ?? '')} onClick={() => void update(booking, { adminNote: note.trim() || null })}>Save note</button>
          <small>Privacy acknowledgement recorded with the enquiry · last updated {new Date(booking.updatedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</small>
        </details>
      </article>;
    })}</div> : !error && <div className="ws-empty"><span className="ws-empty-icon"><FileText size={27}/></span><h3>{bookings.length ? 'Nothing at this stage.' : 'No booking enquiries yet.'}</h3><p>{bookings.length ? 'Choose another stage to see the rest.' : 'When a visitor asks for a quote from the marketplace, the request appears here with a reference number.'}</p></div>}
    {nextCursor && <div className="ws-enquiry-more"><button className="ws-button ws-button-outline" disabled={busy} onClick={() => void load(nextCursor)}>{busy ? 'Loading…' : 'Load earlier enquiries'}</button></div>}
    <div className="ws-panel-footnote"><ShieldCheck size={14}/> Enquiries are saved here only. The website does not send email or WhatsApp messages by itself, and an enquiry never reserves a site — holding or booking dates is your decision.</div>
  </section>;
}

// ---------------------------------------------------------------------------
// Marketplace settings
// ---------------------------------------------------------------------------
type EnquiryStation = { name: string; lines: RailLine[] };
type Settings = { googleMapsKey: string | null; googleMapId: string | null; mapStyleUrl: string | null; whatsappNumber: string | null; overpassEndpoint: string | null; visitorContextFetch: boolean; enquiryStations?: EnquiryStation[] };
type SettingsResponse = { settings: Settings; defaults: { mapStyleUrl: string; overpassEndpoint: string }; runtimeGoogleKey: boolean };

export function MarketplacePanel({ notify }: { notify: Notify }) {
  const [data, setData] = useState<SettingsResponse | null>(null), [error, setError] = useState('');
  useEffect(() => { let live = true; adminApi<SettingsResponse>('/api/admin/settings').then(result => { if (live) setData(result); }).catch(cause => { if (live) setError(adminError(cause)); }); return () => { live = false; }; }, []);
  if (error) return <section className="ws-panel"><div className="ws-enquiry-error" role="alert">{error}</div></section>;
  if (!data) return <section className="ws-panel"><div className="ws-enquiry-loading" role="status"><LoaderCircle size={23} className="ws-spin"/> Loading marketplace settings…</div></section>;
  return <>
    <SettingsForm data={data} onSaved={setData} notify={notify}/>
    <ContextTool endpoint={data.settings.overpassEndpoint || data.defaults.overpassEndpoint} notify={notify}/>
    <section className="ws-panel"><div className="ws-panel-heading"><div><h2>Inventory export</h2><p>Every site with its price, availability, verification dates, pin and 3D placement, as a spreadsheet file.</p></div><a className="ws-button ws-button-outline" href="/api/admin/export"><Download size={15}/>Download CSV</a></div></section>
  </>;
}

function SettingsForm({ data, onSaved, notify }: { data: SettingsResponse; onSaved: (data: SettingsResponse) => void; notify: Notify }) {
  const initial = (settings: Settings) => ({ googleMapsKey: settings.googleMapsKey ?? '', googleMapId: settings.googleMapId ?? '', mapStyleUrl: settings.mapStyleUrl ?? '', whatsappNumber: settings.whatsappNumber ?? '', overpassEndpoint: settings.overpassEndpoint ?? '', visitorContextFetch: settings.visitorContextFetch });
  const [form, setForm] = useState(() => initial(data.settings)), [saving, setSaving] = useState(false), [error, setError] = useState('');
  const [stations, setStations] = useState<EnquiryStation[]>(() => data.settings.enquiryStations ?? []);
  const stationsChanged = JSON.stringify(stations) !== JSON.stringify(data.settings.enquiryStations ?? []);
  const saved = initial(data.settings), changed = stationsChanged || (Object.keys(saved) as Array<keyof typeof saved>).some(key => form[key] !== saved[key]);
  const editStation = (index: number, patch: Partial<EnquiryStation>) => { setError(''); setStations(list => list.map((item, position) => position === index ? { ...item, ...patch } : item)); };
  const nameStation = (index: number, name: string) => editStation(index, { name, ...(findStation(name) ? { lines: defaultLines(name) } : {}) });
  const googleOn = Boolean(data.settings.googleMapsKey) || data.runtimeGoogleKey;
  async function save(event: FormEvent) {
    event.preventDefault(); setError('');
    const whatsapp = form.whatsappNumber.replace(/[\s()+-]/g, '');
    if (whatsapp && !/^\d{8,15}$/.test(whatsapp)) { setError('Enter the WhatsApp number with its country code, digits only — for example 919820000000.'); return; }
    const enquiryStations = stations.map(station => ({ name: station.name.trim(), lines: RAIL_LINES.filter(line => station.lines.includes(line)) })).filter(station => station.name !== '');
    if (enquiryStations.some(station => station.name.length < 2 || !station.lines.length)) { setError('Each enquiry-only station needs its name and at least one line.'); return; }
    setSaving(true);
    try {
      const body = { ...(stationsChanged ? { enquiryStations } : {}), googleMapsKey: form.googleMapsKey.trim() || null, googleMapId: form.googleMapId.trim() || null, mapStyleUrl: form.mapStyleUrl.trim() || null, whatsappNumber: whatsapp || null, overpassEndpoint: form.overpassEndpoint.trim() || null, visitorContextFetch: form.visitorContextFetch };
      const result = await adminApi<SettingsResponse>('/api/admin/settings', { method: 'PUT', body: JSON.stringify(body) });
      onSaved(result); setForm(initial(result.settings)); setStations(result.settings.enquiryStations ?? []); notify('Marketplace settings saved.');
    } catch (cause) { setError(adminError(cause)); } finally { setSaving(false); }
  }
  return <section className="ws-panel">
    <div className="ws-panel-heading"><div><h2>Map and contact settings</h2><p>These decide which map visitors see and how they can reach you. Nothing here is a secret key.</p></div><a className="ws-text-button" href="/explore" target="_blank" rel="noopener noreferrer">Open the public marketplace <ExternalLink size={13}/></a></div>
    <form className="mka-section" onSubmit={save}>
      <div className="mka-status-row">
        <span data-on={googleOn}><i/>Map engine: {googleOn ? `Google Maps${data.settings.googleMapsKey ? '' : ' (key from hosting variables)'}` : 'Open map (OpenStreetMap data)'}</span>
        <span data-on="true"><i/>WhatsApp hand-off: {data.settings.whatsappNumber ? `on (+${data.settings.whatsappNumber})` : `on (+${DEFAULT_WHATSAPP}, the contact number)`}</span>
      </div>
      <div className="ws-form-grid">
        <AdminField label="Google Maps browser key" wide hint={<>Optional. With a key, the map and Street View switch to Google; without one, the open map is used. Create a <em>browser</em> key with the Maps JavaScript API enabled and restrict it to this website’s address in Google Cloud — browser keys are visible to visitors by design.{data.runtimeGoogleKey ? ' A key is also set in the hosting variables; a key saved here takes priority.' : ''} If Google rejects the key, the site falls back to the open map by itself.</>}>
          <input value={form.googleMapsKey} autoComplete="off" spellCheck={false} placeholder="Not set — the open map is used" onChange={event => setForm({ ...form, googleMapsKey: event.target.value })}/>
        </AdminField>
        <AdminField label="Google Map ID" hint="Optional. A Map ID from Google Cloud applies your own map styling. Empty uses Google’s demo Map ID."><input value={form.googleMapId} autoComplete="off" spellCheck={false} onChange={event => setForm({ ...form, googleMapId: event.target.value })}/></AdminField>
        <AdminField label="WhatsApp number" hint={`With country code, digits only. Used by the WhatsApp button on every public page, the call-back form and after an enquiry. Empty uses AD Media’s contact number, ${DEFAULT_WHATSAPP}.`}><input value={form.whatsappNumber} inputMode="numeric" autoComplete="off" placeholder="e.g. 919820000000" onChange={event => setForm({ ...form, whatsappNumber: event.target.value })}/></AdminField>
        <AdminField label="Open map style URL" hint="Advanced. The style used when no Google key is set." wide><input value={form.mapStyleUrl} autoComplete="off" spellCheck={false} placeholder={data.defaults.mapStyleUrl} onChange={event => setForm({ ...form, mapStyleUrl: event.target.value })}/></AdminField>
        <AdminField label="OpenStreetMap query server" hint="Advanced. An Overpass API address used to fetch roads and buildings for the 3D tour." wide><input value={form.overpassEndpoint} autoComplete="off" spellCheck={false} placeholder={data.defaults.overpassEndpoint} onChange={event => setForm({ ...form, overpassEndpoint: event.target.value })}/></AdminField>
      </div>
      <label className="mka-check mka-check-block"><input type="checkbox" checked={form.visitorContextFetch} onChange={event => setForm({ ...form, visitorContextFetch: event.target.checked })}/>When a site has no saved 3D context, let the visitor’s browser fetch it from the query server. Switched off, those sites show a simplified scene until you prepare them below.</label>
      <fieldset className="mka-stations">
        <legend>Stations shown for enquiries only</legend>
        <p className="ws-form-intro">The Stations and trains page shows a badge for every station that has listed media, with its count. List here the stations where AD Media offers media but no listing is online yet: they appear with “Enquire” and no count. Remove a station when that no longer applies. To add listed media to a station, open the site’s Listing and set its railway station under Details.</p>
        {stations.length === 0 && <p className="mka-stations-empty">No enquiry-only stations. The Stations and trains page shows only stations with listed media.</p>}
        {stations.map((station, index) => <div className="mka-station-row" key={index}>
          <input aria-label={`Station ${index + 1} name`} value={station.name} maxLength={60} list="mka-enquiry-station-names" placeholder="Station name" autoComplete="off" onChange={event => nameStation(index, event.target.value)}/>
          <span role="group" aria-label={`Lines for ${station.name || `station ${index + 1}`}`}>{RAIL_LINES.map(line => <label key={line} className="mka-check"><input type="checkbox" checked={station.lines.includes(line)} onChange={() => editStation(index, { lines: RAIL_LINES.filter(item => item === line ? !station.lines.includes(item) : station.lines.includes(item)) })}/>{RAIL_LINE_NAME[line].replace(' line', '')}</label>)}</span>
          <button type="button" className="ws-icon-btn" aria-label={`Remove ${station.name || `station ${index + 1}`}`} onClick={() => setStations(list => list.filter((_, position) => position !== index))}><Trash2 size={15}/></button>
        </div>)}
        <datalist id="mka-enquiry-station-names">{STATION_DIRECTORY.map(entry => <option key={entry.name} value={entry.name}/>)}</datalist>
        {stations.length < 40 && <button type="button" className="ws-text-button" onClick={() => setStations(list => [...list, { name: '', lines: [] }])}>Add a station</button>}
      </fieldset>
      {error && <div className="ws-form-error" role="alert">{error}</div>}
      <div className="mka-actions"><button className="ws-button ws-button-primary" disabled={saving || !changed}>{saving ? <LoaderCircle size={16} className="ws-spin"/> : <Check size={16}/>}{saving ? 'Saving…' : 'Save settings'}</button></div>
    </form>
  </section>;
}

// ---------------------------------------------------------------------------
// 3D context: roads and buildings around each map pin, fetched once by the administrator
// ---------------------------------------------------------------------------
type Pin = { key: string; lat: number; lng: number; codes: string[]; saved: { key: string; fetchedAt: string; savedAt: string; bytes: number } | null };
type PinState = { status: 'working' | 'saved' | 'empty' | 'failed'; message: string };
type GeoModule = {
  overpassQuery: (lat: number, lng: number, radius?: number) => string;
  simplifyOverpass: (response: unknown, lat: number, lng: number, radius?: number) => { roads: unknown[]; buildings: unknown[] };
};
const RADIUS = 320, PAUSE_MS = 1600;
const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
let geoModule: Promise<GeoModule> | null = null;
// The tour's own geometry code, so a saved scene is built exactly as a visitor's browser would build it.
const loadGeo = () => geoModule ??= import(/* @vite-ignore */ /* webpackIgnore: true */ `${location.origin}/tour/geo.js`) as Promise<GeoModule>;

async function fetchOverpass(endpoint: string, query: string): Promise<unknown> {
  for (let attempt = 0; ; attempt++) {
    const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 45000);
    try {
      const response = await fetch(endpoint, { method: 'POST', body: new URLSearchParams({ data: query }), signal: controller.signal });
      if (response.ok) return await response.json();
      const retry = [429, 502, 503, 504].includes(response.status);
      if (!retry || attempt >= 2) throw new Error(response.status === 429 ? 'The map data server asked us to slow down. Try again in a few minutes.' : `The map data server answered with error ${response.status}.`);
    } catch (cause) {
      if (cause instanceof Error && /map data server/.test(cause.message)) throw cause;
      if (attempt >= 2) throw new Error('The map data server could not be reached from this browser.');
    } finally { clearTimeout(timer); }
    await wait(4000 * (attempt + 1));
  }
}

function ContextTool({ endpoint, notify }: { endpoint: string; notify: Notify }) {
  const [pins, setPins] = useState<Pin[] | null>(null), [orphaned, setOrphaned] = useState<string[]>([]);
  const [states, setStates] = useState<Record<string, PinState>>({}), [running, setRunning] = useState(false), [error, setError] = useState('');
  const stop = useRef(false);
  const load = useCallback(async () => {
    try { const result = await adminApi<{ pins: Pin[]; orphaned: string[] }>('/api/admin/context'); setPins(result.pins); setOrphaned(result.orphaned); setError(''); }
    catch (cause) { setError(adminError(cause)); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  const mark = (key: string, state: PinState) => setStates(current => ({ ...current, [key]: state }));

  async function prepare(pin: Pin): Promise<boolean> {
    mark(pin.key, { status: 'working', message: 'Fetching roads and buildings…' });
    try {
      const geo = await loadGeo();
      const payload = geo.simplifyOverpass(await fetchOverpass(endpoint, geo.overpassQuery(pin.lat, pin.lng, RADIUS)), pin.lat, pin.lng, RADIUS);
      if (!payload.roads.length) { mark(pin.key, { status: 'empty', message: 'OpenStreetMap has no mapped road within 320 m of this pin, so nothing was saved. Check the pin.' }); return false; }
      const result = await adminApi<{ saved: { bytes: number; roads: number; buildings: number } }>('/api/admin/context', { method: 'PUT', body: JSON.stringify({ lat: pin.lat, lng: pin.lng, payload }) });
      mark(pin.key, { status: 'saved', message: `Saved: ${result.saved.roads} roads, ${result.saved.buildings} buildings · ${Math.max(1, Math.round(result.saved.bytes / 1024))} KB` });
      return true;
    } catch (cause) { mark(pin.key, { status: 'failed', message: adminError(cause) }); return false; }
  }
  async function run(list: Pin[]) {
    if (running || !list.length) return;
    setRunning(true); stop.current = false; let done = 0, failedInARow = 0, gaveUp = false;
    for (const [index, pin] of list.entries()) {
      if (stop.current) break;
      if (await prepare(pin)) { done++; failedInARow = 0; } else failedInARow++;
      // Two failures in a row at the start means the server is unreachable or refusing; do not hammer it for every pin.
      if (failedInARow >= 2 && done === 0) { gaveUp = true; break; }
      if (index < list.length - 1 && !stop.current) await wait(PAUSE_MS);
    }
    setRunning(false); await load();
    notify(gaveUp ? 'Stopped: the map data server is not answering. Nothing was changed — try again later, or set another query server in the settings above.' : `3D context saved for ${done} of ${list.length} map ${list.length === 1 ? 'pin' : 'pins'}.`, gaveUp || done === 0);
  }
  async function remove(key: string) {
    try { await adminApi(`/api/admin/context?key=${encodeURIComponent(key)}`, { method: 'DELETE' }); setStates(current => { const next = { ...current }; delete next[key]; return next; }); await load(); }
    catch (cause) { setError(adminError(cause)); }
  }

  const missing = (pins ?? []).filter(pin => !pin.saved), savedCount = (pins?.length ?? 0) - missing.length;
  return <section className="ws-panel">
    <div className="ws-panel-heading"><div><h2>3D context for the site tours</h2><p>Roads and buildings around each map pin, from OpenStreetMap. Saving them here makes every tour load at once and look the same for every visitor.</p></div>{pins && <span className="ws-outline-badge">{savedCount} of {pins.length} pins saved</span>}</div>
    <div className="mka-section">
      {error && <div className="ws-form-error" role="alert">{error}</div>}
      {pins === null && !error ? <p className="mka-muted"><LoaderCircle size={14} className="ws-spin"/> Loading map pins…</p> : pins && !pins.length ? <p className="mka-muted">No listed site has a usable map pin yet.</p> : pins && <>
        <div className="mka-actions mka-actions-start">
          <button type="button" className="ws-button ws-button-primary" disabled={running || !missing.length} onClick={() => void run(missing)}>{running ? <LoaderCircle size={15} className="ws-spin"/> : <Download size={15}/>}{missing.length ? `Prepare ${missing.length} missing ${missing.length === 1 ? 'pin' : 'pins'}` : 'All pins are prepared'}</button>
          <button type="button" className="ws-button ws-button-outline" disabled={running} onClick={() => void run(pins)}><RefreshCw size={14}/>Refresh all</button>
          {running && <button type="button" className="ws-button ws-button-outline" onClick={() => { stop.current = true; }}><Square size={13}/>Stop after this pin</button>}
        </div>
        <p className="mka-muted">Your browser asks the query server for one pin at a time, with a pause between requests. Keep this page open until it finishes. Map data © OpenStreetMap contributors, used under the Open Database Licence; the scene it produces is approximate and labelled so.</p>
        <ul className="mka-pins">{pins.map(pin => { const state = states[pin.key]; return <li key={pin.key} data-state={state?.status ?? (pin.saved ? 'saved' : 'none')}>
          <div><strong>{pin.codes.slice(0, 4).join(', ')}{pin.codes.length > 4 ? ` +${pin.codes.length - 4}` : ''}</strong><small>{pin.lat.toFixed(5)}, {pin.lng.toFixed(5)}{pin.codes.length > 1 ? ` · ${pin.codes.length} sites share this pin` : ''}</small></div>
          <span className="mka-pin-status">{state ? state.message : pin.saved ? `Saved ${shortDate(pin.saved.savedAt)} · ${Math.max(1, Math.round(pin.saved.bytes / 1024))} KB` : 'Not prepared — visitors’ browsers fetch it, or see a simplified scene'}</span>
          <span className="mka-pin-tools">
            <button type="button" className="ws-text-button" disabled={running} onClick={() => void run([pin])}>{state?.status === 'working' ? <LoaderCircle size={13} className="ws-spin"/> : <RefreshCw size={13}/>}{pin.saved ? 'Refresh' : 'Prepare'}</button>
            {pin.saved && <button type="button" className="ws-icon-btn" aria-label={`Remove saved context for ${pin.codes[0]}`} disabled={running} onClick={() => void remove(pin.key)}><Trash2 size={15}/></button>}
          </span>
        </li>; })}</ul>
        {orphaned.length > 0 && <div className="ws-info-note"><Trash2 size={15}/><span>{orphaned.length} saved {orphaned.length === 1 ? 'scene belongs' : 'scenes belong'} to a pin that no listed site uses any more. <button type="button" className="mka-linkish" onClick={() => void Promise.all(orphaned.map(key => adminApi(`/api/admin/context?key=${encodeURIComponent(key)}`, { method: 'DELETE' }))).then(load).catch(cause => setError(adminError(cause)))}>Remove {orphaned.length === 1 ? 'it' : 'them'}</button></span></div>}
      </>}
    </div>
  </section>;
}
