'use client';
// One site's marketplace listing, as the administrator edits it: price and availability,
// photographs with the corners of the display in each one, where the display stands and
// faces in the 3D tour, and its catalogue details.
//
// Nothing here fills a gap by itself. An empty rate stays "Price on request", an empty
// heading stays an estimate from the road, and a "confirmed on" date is only ever a date
// the administrator chose.
import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { ArrowDown, ArrowUp, BadgeCheck, Box, CalendarDays, Check, CircleHelp, Compass, ExternalLink, EyeOff, ImageIcon, LoaderCircle, MapPin, Plus, RotateCcw, ScanLine, Trash2, Upload } from 'lucide-react';
import { cssMatrix, money, quadIsUsable, shortDate, todayInIndia, type Quad } from './model';
import { adminApi, adminError, AdminDialog, AdminField, siteCode, STATUS_LABEL, type AdminSite, type Notify } from './admin-shared';
import { defaultLines, findStation, RAIL_LINES, RAIL_LINE_NAME, STATION_DIRECTORY } from '../../lib/stations';

type Tab = 'pricing' | 'photos' | 'placement' | 'details';
type TabProps = { site: AdminSite; onSaved: (site: AdminSite) => void; notify: Notify; setDirty: (dirty: boolean) => void };
const TABS: Array<{ id: Tab; label: string; icon: typeof Box }> = [
  { id: 'pricing', label: 'Price & availability', icon: CalendarDays }, { id: 'photos', label: 'Photos & mockup', icon: ImageIcon },
  { id: 'placement', label: '3D placement', icon: Box }, { id: 'details', label: 'Details', icon: ScanLine },
];
const text = (value: number | string | null | undefined) => value == null ? '' : String(value);
const numberOrNull = (value: string) => value.trim() === '' ? null : Number(value);

export function SiteManager({ site, onClose, onSaved, notify }: { site: AdminSite; onClose: () => void; onSaved: (site: AdminSite) => void; notify: Notify }) {
  const [tab, setTab] = useState<Tab>('pricing');
  const [dirty, setDirty] = useState(false), [asking, setAsking] = useState<null | 'close' | Tab>(null);
  const leave = (target: 'close' | Tab) => { if (target === tab) return; if (dirty) setAsking(target); else if (target === 'close') onClose(); else setTab(target); };
  const proceed = () => { const target = asking; setAsking(null); setDirty(false); if (target === 'close') onClose(); else if (target) setTab(target); };
  // The workspace's own toast sits behind a modal dialog, so the result of a save is also shown inside it.
  const [notice, setNotice] = useState<{ text: string; error: boolean } | null>(null);
  useEffect(() => { if (!notice) return; const timer = setTimeout(() => setNotice(null), 4500); return () => clearTimeout(timer); }, [notice]);
  const tell: Notify = (message, isError = false) => { setNotice({ text: message, error: isError }); notify(message, isError); };
  const props: TabProps = { site, onSaved, notify: tell, setDirty };
  return <AdminDialog title={site.area || site.name} eyebrow={`${siteCode(site)} · MARKETPLACE LISTING`} onClose={() => leave('close')} className="mka-dialog">
    <div className="mka-manager">
      <div className="mka-tabs" role="tablist" aria-label="Listing sections">{TABS.map(item => <button key={item.id} type="button" role="tab" aria-selected={tab === item.id} className={tab === item.id ? 'is-active' : ''} onClick={() => leave(item.id)}><item.icon size={15}/>{item.label}</button>)}</div>
      {asking && <div className="mka-unsaved" role="alert"><span>This section has changes you have not saved.</span><button type="button" className="ws-button ws-button-outline" onClick={() => setAsking(null)}>Keep editing</button><button type="button" className="ws-button ws-button-primary" onClick={proceed}>Discard changes</button></div>}
      {tab === 'pricing' && <PricingTab key={site.id} {...props}/>}
      {tab === 'photos' && <PhotosTab key={site.id} {...props}/>}
      {tab === 'placement' && <PlacementTab key={site.id} {...props}/>}
      {tab === 'details' && <DetailsTab key={site.id} {...props}/>}
      {notice && <div className="mka-notice" role="status" data-error={notice.error}>{!notice.error && <Check size={15}/>}{notice.text}</div>}
      <p className="mka-footnote">{site.status === 'inactive' ? <><EyeOff size={13}/> This site is inactive, so it is hidden from the public marketplace.</> : <><ExternalLink size={13}/> Public page: <a href={`/explore/${encodeURIComponent(siteCode(site))}`} target="_blank" rel="noopener noreferrer">/explore/{siteCode(site)}</a> — the public list refreshes within about a minute of a change.</>}</p>
    </div>
  </AdminDialog>;
}

// ---------------------------------------------------------------------------
// Price and availability
// ---------------------------------------------------------------------------
type BlockRow = { id: string; siteId: string; startDate: string; endDate: string; kind: 'booked' | 'hold' | 'maintenance'; note: string | null; createdAt: string };
const KIND_LABEL: Record<BlockRow['kind'], string> = { booked: 'Booked', hold: 'On hold', maintenance: 'Maintenance' };

function PricingTab({ site, onSaved, notify, setDirty }: TabProps) {
  const today = todayInIndia();
  const [rate, setRate] = useState(text(site.rate)), [rateOn, setRateOn] = useState(site.rateVerifiedAt ?? '');
  const [status, setStatus] = useState(site.status ?? 'unconfirmed'), [statusOn, setStatusOn] = useState(site.availabilityVerifiedAt ?? '');
  const [saving, setSaving] = useState(false), [error, setError] = useState('');
  const [blocks, setBlocks] = useState<BlockRow[] | null>(null), [blockError, setBlockError] = useState('');
  const [draft, setDraft] = useState({ startDate: '', endDate: '', kind: 'booked' as BlockRow['kind'], note: '' }), [adding, setAdding] = useState(false);
  const changed = rate !== text(site.rate) || rateOn !== (site.rateVerifiedAt ?? '') || status !== (site.status ?? 'unconfirmed') || statusOn !== (site.availabilityVerifiedAt ?? '');
  useEffect(() => { setDirty(changed); }, [changed, setDirty]);
  useEffect(() => {
    let live = true;
    adminApi<{ blocks: BlockRow[] }>(`/api/admin/availability?siteId=${encodeURIComponent(site.id)}`).then(result => { if (live) setBlocks(result.blocks); }).catch(cause => { if (live) setBlockError(adminError(cause)); });
    return () => { live = false; };
  }, [site.id]);
  const rateValue = numberOrNull(rate);

  async function save(event: FormEvent) {
    event.preventDefault(); setError('');
    if (rateValue !== null && (!Number.isFinite(rateValue) || rateValue < 0)) { setError('Enter the monthly rate as a number, or leave it empty for “Price on request”.'); return; }
    if ((rateOn && rateOn > today) || (statusOn && statusOn > today)) { setError('A “confirmed on” date cannot be in the future.'); return; }
    setSaving(true);
    try {
      const result = await adminApi<{ site: AdminSite }>('/api/sites', { method: 'PUT', body: JSON.stringify({ id: site.id, rate: rateValue, rateVerifiedAt: rateValue === null ? null : rateOn || null, status, availabilityVerifiedAt: statusOn || null }) });
      onSaved(result.site); setRate(text(result.site.rate)); setRateOn(result.site.rateVerifiedAt ?? ''); setStatusOn(result.site.availabilityVerifiedAt ?? '');
      notify('Price and availability saved.');
    } catch (cause) { setError(adminError(cause)); } finally { setSaving(false); }
  }
  async function addBlock(event: FormEvent) {
    event.preventDefault(); setBlockError('');
    if (!draft.startDate || !draft.endDate) { setBlockError('Choose a start and an end date.'); return; }
    if (draft.endDate < draft.startDate) { setBlockError('The end date must be on or after the start date.'); return; }
    setAdding(true);
    try {
      const result = await adminApi<{ block: BlockRow }>('/api/admin/availability', { method: 'POST', body: JSON.stringify({ siteId: site.id, startDate: draft.startDate, endDate: draft.endDate, kind: draft.kind, note: draft.note.trim() || null }) });
      setBlocks(current => [...(current ?? []), result.block].sort((a, b) => a.startDate.localeCompare(b.startDate)));
      setDraft({ startDate: '', endDate: '', kind: draft.kind, note: '' }); notify('Dates added to the calendar.');
    } catch (cause) { setBlockError(adminError(cause)); } finally { setAdding(false); }
  }
  async function removeBlock(id: string) {
    setBlockError('');
    try { await adminApi(`/api/admin/availability?id=${encodeURIComponent(id)}`, { method: 'DELETE' }); setBlocks(current => (current ?? []).filter(block => block.id !== id)); }
    catch (cause) { setBlockError(adminError(cause)); }
  }

  const priceLine = rateValue === null ? 'Price on request' : Number.isFinite(rateValue) ? `${money(rateValue)} / month · ${rateOn ? `confirmed ${shortDate(rateOn)}` : 'unverified'}` : '—';
  const statusLine = status === 'inactive' ? 'Hidden from the public marketplace' : status === 'available' ? `Marked available${statusOn ? ` · checked ${shortDate(statusOn)}` : ''}` : status === 'booked' ? `Currently booked${statusOn ? ` · checked ${shortDate(statusOn)}` : ''}` : status === 'maintenance' ? `Under maintenance${statusOn ? ` · checked ${shortDate(statusOn)}` : ''}` : 'Availability unconfirmed';
  return <div className="mka-section">
    <form onSubmit={save}>
      <div className="ws-form-grid">
        <AdminField label="Monthly rate (₹)" hint="Leave empty to show “Price on request”.">
          <input type="number" min="0" step="1" inputMode="numeric" value={rate} placeholder="Not published" onChange={event => { setRate(event.target.value); if (event.target.value !== text(site.rate)) setRateOn(''); }}/>
        </AdminField>
        <AdminField label="Rate confirmed on" hint="Shown beside the price. Without a date the price is labelled “unverified”.">
          <span className="mka-inline"><input type="date" max={today} value={rateOn} disabled={rateValue === null} onChange={event => setRateOn(event.target.value)}/><button type="button" className="ws-text-button" disabled={rateValue === null} onClick={() => setRateOn(today)}>Today</button></span>
        </AdminField>
        <AdminField label="Availability" hint="“Available” is only shown to visitors when you set it here.">
          <select value={status} onChange={event => { setStatus(event.target.value); if (event.target.value !== (site.status ?? 'unconfirmed')) setStatusOn(''); }}>{Object.entries(STATUS_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
        </AdminField>
        <AdminField label="Availability checked on" hint="The date you last confirmed this with operations.">
          <span className="mka-inline"><input type="date" max={today} value={statusOn} onChange={event => setStatusOn(event.target.value)}/><button type="button" className="ws-text-button" onClick={() => setStatusOn(today)}>Today</button></span>
        </AdminField>
      </div>
      <div className="mka-preview" aria-live="polite"><span>Visitors will see</span><strong>{priceLine}</strong><strong>{statusLine}</strong></div>
      {error && <div className="ws-form-error" role="alert">{error}</div>}
      <div className="mka-actions"><button className="ws-button ws-button-primary" disabled={saving || !changed}>{saving ? <LoaderCircle size={16} className="ws-spin"/> : <Check size={16}/>}{saving ? 'Saving…' : 'Save price and availability'}</button></div>
    </form>

    <div className="mka-subhead"><h3>Booked, held and maintenance dates</h3><p>Visitors who pick overlapping dates are told before they enquire. Your notes stay private.</p></div>
    {blocks === null && !blockError ? <p className="mka-muted"><LoaderCircle size={14} className="ws-spin"/> Loading the calendar…</p> : blocks?.length ? <ul className="mka-blocks">{blocks.map(block => <li key={block.id} className={block.endDate < today ? 'is-past' : ''}>
      <span className="mka-kind" data-kind={block.kind}>{KIND_LABEL[block.kind]}</span>
      <span className="mka-block-dates">{shortDate(block.startDate)} – {shortDate(block.endDate)}{block.endDate < today && <em> · past</em>}</span>
      <span className="mka-block-note">{block.note || ''}</span>
      <button type="button" className="ws-icon-btn" aria-label={`Remove ${KIND_LABEL[block.kind].toLowerCase()} dates ${shortDate(block.startDate)} to ${shortDate(block.endDate)}`} onClick={() => void removeBlock(block.id)}><Trash2 size={15}/></button>
    </li>)}</ul> : blocks && <p className="mka-muted">No dates are marked for this site.</p>}
    <form className="mka-block-form" onSubmit={addBlock}>
      <AdminField label="From"><input type="date" value={draft.startDate} onChange={event => setDraft({ ...draft, startDate: event.target.value, endDate: draft.endDate && draft.endDate < event.target.value ? event.target.value : draft.endDate })}/></AdminField>
      <AdminField label="To"><input type="date" min={draft.startDate || undefined} value={draft.endDate} onChange={event => setDraft({ ...draft, endDate: event.target.value })}/></AdminField>
      <AdminField label="Type"><select value={draft.kind} onChange={event => setDraft({ ...draft, kind: event.target.value as BlockRow['kind'] })}>{Object.entries(KIND_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></AdminField>
      <AdminField label="Private note"><input value={draft.note} maxLength={300} placeholder="Client or reference" onChange={event => setDraft({ ...draft, note: event.target.value })}/></AdminField>
      <button className="ws-button ws-button-outline" disabled={adding}>{adding ? <LoaderCircle size={15} className="ws-spin"/> : <Plus size={15}/>}Add dates</button>
    </form>
    {blockError && <div className="ws-form-error" role="alert">{blockError}</div>}
  </div>;
}

// ---------------------------------------------------------------------------
// Photographs and the corners of the display in each one
// ---------------------------------------------------------------------------
type EditPhoto = { url: string; thumb?: string | null; caption: string; sourceFile?: string | null; sourceSlide?: number | null; quad?: Quad; quadStatus?: 'draft' | 'confirmed' | 'off'; touched?: boolean };
type Bundled = Record<string, { quad: Quad; status: 'draft' | 'confirmed' }>;
const MAX_PHOTOS = 24;

function mockupState(photo: EditPhoto, bundled: Bundled): { kind: 'confirmed' | 'draft' | 'off' | 'none'; label: string } {
  if (photo.quadStatus === 'off') return { kind: 'off', label: 'Mockup switched off' };
  if (photo.quad) return photo.quadStatus === 'draft' ? { kind: 'draft', label: 'Draft corners' } : { kind: 'confirmed', label: 'Corners confirmed' };
  if (bundled[photo.url]) return { kind: 'draft', label: 'Draft corners (supplied with the site)' };
  return { kind: 'none', label: 'No corners marked' };
}
/** Shrink a large camera image and make a card-sized thumbnail, both in the browser. */
async function prepareImage(file: File): Promise<{ full: File; thumb: File | null }> {
  try {
    const bitmap = await createImageBitmap(file);
    const base = file.name.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9 _-]/g, '_').slice(0, 80) || 'site-photo';
    const render = (longest: number, quality: number, name: string) => new Promise<File | null>(resolve => {
      const scale = Math.min(1, longest / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement('canvas'); canvas.width = Math.max(1, Math.round(bitmap.width * scale)); canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext('2d'); if (!context) { resolve(null); return; }
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(blob => resolve(blob && blob.type === 'image/jpeg' ? new File([blob], name, { type: 'image/jpeg' }) : null), 'image/jpeg', quality);
    });
    const oversized = Math.max(bitmap.width, bitmap.height) > 2000 || file.size > 1.5 * 1024 * 1024;
    const [full, thumb] = await Promise.all([oversized ? render(2000, 0.86, `${base}.jpg`) : Promise.resolve(file), render(640, 0.8, `${base}-thumb.jpg`)]);
    bitmap.close();
    return { full: full ?? file, thumb };
  } catch { return { full: file, thumb: null }; }
}

function PhotosTab({ site, onSaved, notify, setDirty }: TabProps) {
  const fromSite = (source: AdminSite): EditPhoto[] => {
    const list = (source.photos ?? []).map(photo => ({ ...photo, caption: photo.caption ?? '' }));
    return list.length || !source.imageUrl ? list : [{ url: source.imageUrl, caption: source.name }];
  };
  const [photos, setPhotos] = useState<EditPhoto[]>(() => fromSite(site));
  const [bundled, setBundled] = useState<Bundled>({});
  const [dirty, markDirty] = useState(false), [editing, setEditing] = useState<string | null>(null);
  const [uploading, setUploading] = useState(''), [saving, setSaving] = useState(false), [error, setError] = useState('');
  useEffect(() => { void import('../../data/photo-quads.json').then(module => setBundled(((module.default ?? module) as unknown as { photos?: Bundled }).photos ?? {})).catch(() => undefined); }, []);
  useEffect(() => { setDirty(dirty); }, [dirty, setDirty]);
  const update = (next: EditPhoto[]) => { setPhotos(next); markDirty(true); };
  const move = (index: number, by: number) => { const next = [...photos], [item] = next.splice(index, 1); next.splice(index + by, 0, item); update(next); };

  async function addFiles(files: File[]) {
    if (!files.length || uploading) return;
    setError(''); const added: EditPhoto[] = [], problems: string[] = [];
    for (const [index, file] of files.entries()) {
      if (photos.length + added.length >= MAX_PHOTOS) { problems.push(`A site can carry up to ${MAX_PHOTOS} photographs.`); break; }
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 25 * 1024 * 1024) { problems.push(`${file.name}: use a JPG, PNG or WebP image up to 25 MB.`); continue; }
      setUploading(`Uploading ${index + 1} of ${files.length}…`);
      try {
        const { full, thumb } = await prepareImage(file);
        const send = async (item: File) => { const data = new FormData(); data.append('file', item); return (await adminApi<{ url: string }>('/api/uploads', { method: 'POST', body: data })).url; };
        const url = await send(full);
        // A missing thumbnail only means the full image is used on cards; it is not worth failing the upload for.
        const thumbUrl = thumb ? await send(thumb).catch(() => null) : null;
        added.push({ url, thumb: thumbUrl, caption: '', sourceFile: 'Administrator upload' });
      } catch (cause) { problems.push(`${file.name}: ${adminError(cause)}`); }
    }
    setUploading('');
    if (added.length) update([...photos, ...added]);
    if (problems.length) setError(problems.join(' '));
  }
  async function save() {
    setSaving(true); setError('');
    try {
      const body = { siteId: site.id, photos: photos.map(photo => {
        const item: Record<string, unknown> = { url: photo.url };
        if (photo.thumb) item.thumb = photo.thumb;
        if (photo.touched) { if (photo.quadStatus === 'off') item.quadStatus = 'off'; else if (photo.quad) { item.quad = photo.quad; item.quadStatus = photo.quadStatus ?? 'confirmed'; } else item.quad = null; }
        return item;
      }) };
      const result = await adminApi<{ site: AdminSite }>('/api/admin/site-meta', { method: 'PUT', body: JSON.stringify(body) });
      onSaved(result.site); setPhotos(fromSite(result.site)); markDirty(false); notify('Photographs saved.');
    } catch (cause) { setError(adminError(cause)); } finally { setSaving(false); }
  }

  const current = editing ? photos.find(photo => photo.url === editing) : undefined;
  if (current) return <QuadEditor site={site} photo={current} bundled={bundled[current.url]?.quad ?? null} onCancel={() => setEditing(null)} onApply={change => {
    update(photos.map(photo => photo.url !== current.url ? photo : change.status === 'off' ? { ...photo, quad: undefined, quadStatus: 'off', touched: true } : change.status === 'bundled' ? { ...photo, quad: undefined, quadStatus: undefined, touched: true } : { ...photo, quad: change.quad, quadStatus: 'confirmed', touched: true }));
    setEditing(null);
  }}/>;

  return <div className="mka-section">
    <p className="ws-form-intro">The first photograph is the cover on cards and listings. Mark the four corners of the display in a photograph and visitors can preview their artwork on it.</p>
    {photos.length ? <ul className="mka-photos">{photos.map((photo, index) => { const state = mockupState(photo, bundled); return <li key={photo.url}>
      <img src={photo.thumb || photo.url} alt="" loading="lazy" decoding="async"/>
      <div className="mka-photo-body">
        <div className="mka-photo-top">{index === 0 && <span className="mka-cover">Cover</span>}<span className="mka-mock" data-kind={state.kind}>{state.kind === 'confirmed' && <BadgeCheck size={12}/>}{state.label}</span></div>
        {/* Captions are private notes from the source catalogue: visitors see the site name under every photograph. */}
        {photo.caption && photo.caption !== site.name && <p className="mka-photo-caption" title={photo.caption}>{photo.caption}</p>}
        <small>{photo.sourceFile ? `${photo.sourceFile}${photo.sourceSlide ? ` · slide ${photo.sourceSlide}` : ''}` : 'Added by an administrator'}</small>
      </div>
      <div className="mka-photo-tools">
        <button type="button" className="ws-button ws-button-outline" onClick={() => setEditing(photo.url)}><ScanLine size={14}/>{state.kind === 'none' || state.kind === 'off' ? 'Mark corners' : 'Adjust corners'}</button>
        <span>
          <button type="button" className="ws-icon-btn" aria-label={`Move photograph ${index + 1} earlier`} disabled={index === 0} onClick={() => move(index, -1)}><ArrowUp size={16}/></button>
          <button type="button" className="ws-icon-btn" aria-label={`Move photograph ${index + 1} later`} disabled={index === photos.length - 1} onClick={() => move(index, 1)}><ArrowDown size={16}/></button>
          <button type="button" className="ws-icon-btn" aria-label={`Remove photograph ${index + 1}`} onClick={() => update(photos.filter(item => item.url !== photo.url))}><Trash2 size={16}/></button>
        </span>
      </div>
    </li>; })}</ul> : <p className="mka-muted">No photograph is attached to this site. Visitors see “Photograph not supplied”.</p>}
    {error && <div className="ws-form-error" role="alert">{error}</div>}
    <div className="mka-actions">
      <label className={`ws-button ws-button-outline${uploading ? ' is-disabled' : ''}`}>{uploading ? <LoaderCircle size={15} className="ws-spin"/> : <Upload size={15}/>}{uploading || 'Add photographs'}<input className="ws-sr-only" type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={Boolean(uploading) || saving} onChange={event => { const files = Array.from(event.target.files ?? []); event.target.value = ''; void addFiles(files); }}/></label>
      <button type="button" className="ws-button ws-button-primary" disabled={saving || !dirty || Boolean(uploading)} onClick={() => void save()}>{saving ? <LoaderCircle size={16} className="ws-spin"/> : <Check size={16}/>}{saving ? 'Saving…' : 'Save photographs'}</button>
    </div>
    <p className="mka-muted">JPG, PNG or WebP. Large images are reduced to 2000 px and given a small card thumbnail in your browser before upload. A removed photograph stays in file storage but is no longer shown.</p>
  </div>;
}

const CORNER_NAMES = ['Top-left', 'Top-right', 'Bottom-right', 'Bottom-left'];
const START_QUAD: Quad = [[0.3, 0.3], [0.7, 0.3], [0.7, 0.7], [0.3, 0.7]];
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const copyQuad = (quad: Quad): Quad => quad.map(point => [point[0], point[1]]) as Quad;

/** Drag four handles onto the corners of the display. A loupe and arrow keys give the last few pixels. */
function QuadEditor({ site, photo, bundled, onApply, onCancel }: { site: AdminSite; photo: EditPhoto; bundled: Quad | null; onApply: (change: { quad?: Quad; status: 'confirmed' | 'off' | 'bundled' }) => void; onCancel: () => void }) {
  const [quad, setQuad] = useState<Quad>(() => copyQuad(photo.quad ?? bundled ?? START_QUAD));
  const [dragging, setDragging] = useState<number | null>(null), [preview, setPreview] = useState(true);
  const [box, setBox] = useState({ width: 0, height: 0 });
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = stage.current; if (!node) return;
    const observer = new ResizeObserver(() => setBox({ width: node.clientWidth, height: node.clientHeight }));
    observer.observe(node); return () => observer.disconnect();
  }, []);
  const place = (index: number, x: number, y: number) => setQuad(current => { const next = copyQuad(current); next[index] = [Number(clamp(x, -0.1, 1.1).toFixed(4)), Number(clamp(y, -0.1, 1.1).toFixed(4))]; return next; });
  const pointerMove = (index: number) => (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId) || !stage.current) return;
    const rect = stage.current.getBoundingClientRect();
    place(index, (event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height);
  };
  const keyMove = (index: number) => (event: KeyboardEvent<HTMLButtonElement>) => {
    const step = event.shiftKey ? 0.01 : 0.001, [x, y] = quad[index];
    const delta: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    const change = delta[event.key]; if (!change) return;
    event.preventDefault(); place(index, x + change[0], y + change[1]);
  };
  const usable = quadIsUsable(quad);
  const aspect = site.width && site.height ? site.width / site.height : 1.5, FACE = 600, faceHeight = Math.round(FACE / aspect);
  const matrix = preview && usable && box.width ? cssMatrix(FACE, faceHeight, quad.map(([x, y]) => [x * box.width, y * box.height] as [number, number])) : null;
  const loupe = useMemo(() => {
    if (dragging === null || !box.width) return null;
    const ZOOM = 3, SIZE = 132, [x, y] = quad[dragging], px = x * box.width, py = y * box.height;
    return { left: clamp(px - SIZE / 2, 4, Math.max(4, box.width - SIZE - 4)), top: py > SIZE + 34 ? py - SIZE - 30 : py + 34, width: SIZE, height: SIZE, backgroundImage: `url("${photo.url}")`, backgroundSize: `${box.width * ZOOM}px ${box.height * ZOOM}px`, backgroundPosition: `${-(px * ZOOM - SIZE / 2)}px ${-(py * ZOOM - SIZE / 2)}px` };
  }, [dragging, quad, box, photo.url]);

  return <div className="mka-section mka-quad">
    <div className="mka-subhead"><h3>Mark the display in this photograph</h3><p>Drag the numbered corners onto the corners of the printed or lit area — not the frame around it. Arrow keys nudge a selected corner; hold Shift for bigger steps.</p></div>
    <div className="mka-quad-stage" ref={stage}>
      <img src={photo.url} alt={`Site photograph for ${site.name}`} draggable={false} onLoad={() => setBox({ width: stage.current?.clientWidth ?? 0, height: stage.current?.clientHeight ?? 0 })}/>
      {matrix && <div className="mka-quad-face" style={{ width: FACE, height: faceHeight, transform: matrix }} aria-hidden="true"><span>ARTWORK</span></div>}
      <svg viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true"><polygon points={quad.map(point => point.join(',')).join(' ')} className={usable ? '' : 'is-bad'}/></svg>
      {quad.map(([x, y], index) => <button key={index} type="button" className={`mka-handle${dragging === index ? ' is-dragging' : ''}`} style={{ left: `${x * 100}%`, top: `${y * 100}%` }} aria-label={`${CORNER_NAMES[index]} corner, ${(x * 100).toFixed(1)}% across, ${(y * 100).toFixed(1)}% down`}
        onPointerDown={event => { event.currentTarget.setPointerCapture(event.pointerId); setDragging(index); }} onPointerMove={pointerMove(index)}
        onPointerUp={event => { if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId); setDragging(null); }} onPointerCancel={() => setDragging(null)} onKeyDown={keyMove(index)}>{index + 1}</button>)}
      {loupe && <div className="mka-loupe" style={loupe} aria-hidden="true"/>}
    </div>
    {!usable && <div className="ws-form-error" role="alert">The corners must form a four-sided shape that does not cross itself: 1 top-left, 2 top-right, 3 bottom-right, 4 bottom-left.</div>}
    <div className="mka-quad-tools">
      <label className="mka-check"><input type="checkbox" checked={preview} onChange={event => setPreview(event.target.checked)}/>Show a test card on the face{site.width && site.height ? ` (${site.width} × ${site.height})` : ''}</label>
      <button type="button" className="ws-text-button" onClick={() => setQuad(copyQuad(bundled ?? START_QUAD))}><RotateCcw size={13}/>{bundled ? 'Reset to the supplied draft' : 'Reset'}</button>
    </div>
    <div className="mka-actions">
      <button type="button" className="ws-button ws-button-outline" onClick={onCancel}>Cancel</button>
      <button type="button" className="ws-button ws-button-outline" onClick={() => onApply({ status: 'off' })}><EyeOff size={15}/>No mockup on this photo</button>
      {bundled && photo.quad && <button type="button" className="ws-button ws-button-outline" onClick={() => onApply({ status: 'bundled' })}>Use the supplied draft</button>}
      <button type="button" className="ws-button ws-button-primary" disabled={!usable} onClick={() => onApply({ quad, status: 'confirmed' })}><Check size={16}/>Use these corners</button>
    </div>
    <p className="mka-muted">“Use these corners” marks them as confirmed by you. Nothing is published until you press “Save photographs” on the next screen.</p>
  </div>;
}

// ---------------------------------------------------------------------------
// Where the display stands and faces in the 3D tour
// ---------------------------------------------------------------------------
const COMPASS: Array<[string, number]> = [['N', 0], ['NE', 45], ['E', 90], ['SE', 135], ['S', 180], ['SW', 225], ['W', 270], ['NW', 315]];

function PlacementTab({ site, onSaved, notify, setDirty }: TabProps) {
  const today = todayInIndia();
  const saved = useMemo(() => ({ heading: text(site.headingDeg), elevation: text(site.elevation), lat: text(site.lat), lng: text(site.lng), pinOn: site.coordinatesVerifiedAt ?? '' }), [site.headingDeg, site.elevation, site.lat, site.lng, site.coordinatesVerifiedAt]);
  const [form, setForm] = useState(saved);
  const [saving, setSaving] = useState(false), [error, setError] = useState('');
  const [preview, setPreview] = useState<{ heading: string; elevation: string; nonce: number } | null>(null);
  const changed = (Object.keys(saved) as Array<keyof typeof saved>).some(key => form[key] !== saved[key]);
  const pinChanged = form.lat !== saved.lat || form.lng !== saved.lng;
  useEffect(() => { setDirty(changed); }, [changed, setDirty]);
  const set = (patch: Partial<typeof saved>) => setForm(current => ({ ...current, ...patch }));
  const withheld = site.coordinateStatus === 'needs_review' && site.sourceLat != null && site.sourceLng != null;
  const listed = site.status !== 'inactive';

  async function save(event: FormEvent) {
    event.preventDefault(); setError('');
    const heading = numberOrNull(form.heading), elevation = numberOrNull(form.elevation), lat = numberOrNull(form.lat), lng = numberOrNull(form.lng);
    if (heading !== null && !(heading >= 0 && heading <= 360)) { setError('The direction is a compass bearing from 0 to 360.'); return; }
    if (elevation !== null && !(elevation >= 0 && elevation <= 1000)) { setError('Enter the height above the ground in feet.'); return; }
    if ((lat === null) !== (lng === null)) { setError('Enter both latitude and longitude, or leave both empty.'); return; }
    if (lat !== null && lng !== null && !(Math.abs(lat) <= 90 && Math.abs(lng) <= 180)) { setError('Those coordinates are outside the valid range.'); return; }
    if (form.pinOn && lat === null) { setError('Enter the map pin before confirming it.'); return; }
    if (form.pinOn > today) { setError('A “confirmed on” date cannot be in the future.'); return; }
    setSaving(true);
    try {
      // A pin that is withheld from the public is shown here as empty; only send coordinates the administrator actually typed.
      const body = { id: site.id, headingDeg: heading, elevation, ...(pinChanged ? { lat, lng } : {}), coordinatesVerifiedAt: form.pinOn || null };
      const result = await adminApi<{ site: AdminSite }>('/api/sites', { method: 'PUT', body: JSON.stringify(body) });
      onSaved(result.site);
      setForm({ heading: text(result.site.headingDeg), elevation: text(result.site.elevation), lat: text(result.site.lat), lng: text(result.site.lng), pinOn: result.site.coordinatesVerifiedAt ?? '' });
      notify('3D placement saved.');
    } catch (cause) { setError(adminError(cause)); } finally { setSaving(false); }
  }

  const lat = numberOrNull(form.lat), lng = numberOrNull(form.lng), hasPin = lat !== null && lng !== null && Number.isFinite(lat) && Number.isFinite(lng);
  const previewUrl = preview ? `/tour/index.html?code=${encodeURIComponent(siteCode(site))}&quality=low${preview.heading !== '' ? `&heading=${encodeURIComponent(preview.heading)}` : ''}${preview.elevation !== '' ? `&clearance=${encodeURIComponent(preview.elevation)}` : ''}&v=${preview.nonce}` : '';
  return <form className="mka-section" onSubmit={save}>
    <p className="ws-form-intro">The catalogue does not say which way a display faces or how high it stands. Until you enter them, the 3D tour estimates the direction from the nearest road and assumes a typical height — and says so to visitors.</p>
    <div className="ws-form-grid">
      <AdminField label="Direction the face points (°)" hint="Where a viewer stands to read it: 0 north, 90 east, 180 south, 270 west. Empty keeps the road estimate." wide>
        <span className="mka-compass">
          <input type="number" min="0" max="360" step="1" inputMode="numeric" value={form.heading} placeholder="Estimated" onChange={event => set({ heading: event.target.value })}/>
          {COMPASS.map(([label, degrees]) => <button key={label} type="button" className={Number(form.heading) === degrees && form.heading !== '' ? 'is-active' : ''} onClick={() => set({ heading: String(degrees) })}>{label}</button>)}
          <button type="button" className="ws-text-button" onClick={() => set({ heading: '' })}><Compass size={13}/>Use estimate</button>
        </span>
      </AdminField>
      <AdminField label="Height above the ground (ft)" hint="To the bottom edge of the face. Empty keeps the assumed height."><input type="number" min="0" max="1000" step="0.5" value={form.elevation} placeholder="Assumed" onChange={event => set({ elevation: event.target.value })}/></AdminField>
      <div className="mka-preview-button"><button type="button" className="ws-button ws-button-outline" disabled={!listed} onClick={() => setPreview({ heading: form.heading, elevation: form.elevation, nonce: Date.now() })}><Box size={15}/>{preview ? 'Update the 3D preview' : 'Preview in 3D'}</button>{!listed && <small>An inactive site has no public tour to preview.</small>}</div>
    </div>
    {preview && <div className="mka-tour"><iframe src={previewUrl} title={`3D preview of ${site.name}`} allow="fullscreen"/><p className="mka-muted">The preview uses the direction and height typed above without saving them. A new map pin must be saved before it appears here.</p></div>}

    <div className="mka-subhead"><h3>Map pin</h3><p>Every catalogue pin is shown to visitors as “unverified” until you confirm it. Several sites share one pin in the catalogue; give each its own when you can.</p></div>
    {withheld && <div className="ws-info-note"><CircleHelp size={16}/><span>The catalogue pin for this site ({site.sourceLat}, {site.sourceLng}) is withheld from the public map because it needs review{site.coordinateNotes ? `: ${site.coordinateNotes}` : '.'} <button type="button" className="mka-linkish" onClick={() => set({ lat: String(site.sourceLat), lng: String(site.sourceLng), pinOn: '' })}>Fill in the catalogue pin</button> if it is right, or type the correct one.</span></div>}
    <div className="ws-form-grid">
      <AdminField label="Latitude"><input type="number" step="any" min="-90" max="90" value={form.lat} placeholder="e.g. 19.0760" onChange={event => set({ lat: event.target.value, pinOn: '' })}/></AdminField>
      <AdminField label="Longitude"><input type="number" step="any" min="-180" max="180" value={form.lng} placeholder="e.g. 72.8777" onChange={event => set({ lng: event.target.value, pinOn: '' })}/></AdminField>
      <AdminField label="Pin confirmed on" hint="Set this after checking the pin on a map or on site. Visitors then see “Map pin verified”.">
        <span className="mka-inline"><input type="date" max={today} value={form.pinOn} onChange={event => set({ pinOn: event.target.value })}/><button type="button" className="ws-text-button" onClick={() => set({ pinOn: today })}>Today</button></span>
      </AdminField>
      <div className="mka-preview-button">{hasPin ? <a className="ws-button ws-button-outline" href={`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`} target="_blank" rel="noopener noreferrer"><MapPin size={15}/>Check this pin on Google Maps<ExternalLink size={13}/></a> : <small>Enter a pin to check it on a map.</small>}</div>
    </div>
    {error && <div className="ws-form-error" role="alert">{error}</div>}
    <div className="mka-actions"><button className="ws-button ws-button-primary" disabled={saving || !changed}>{saving ? <LoaderCircle size={16} className="ws-spin"/> : <Check size={16}/>}{saving ? 'Saving…' : 'Save placement'}</button></div>
  </form>;
}

// ---------------------------------------------------------------------------
// Catalogue details
// ---------------------------------------------------------------------------
const LIGHTING: Array<[string, string]> = [['', 'Not supplied'], ['led', 'LED'], ['front_lit', 'Front-lit'], ['back_lit', 'Back-lit'], ['non_lit', 'Non-lit']];

function DetailsTab({ site, onSaved, notify, setDirty }: TabProps) {
  const savedLines = (site.railLines ?? []).join(',');
  const saved = useMemo(() => ({ area: text(site.area), mediaType: text(site.mediaType), lighting: text(site.lighting), traffic: text(site.traffic), resolution: text(site.resolution), quantity: text(site.quantity), slotSeconds: text(site.slotSeconds), loopSeconds: text(site.loopSeconds), station: text(site.station), railLines: savedLines }), [site.area, site.mediaType, site.lighting, site.traffic, site.resolution, site.quantity, site.slotSeconds, site.loopSeconds, site.station, savedLines]);
  const [form, setForm] = useState(saved), [confirmFeet, setConfirmFeet] = useState(false);
  const [saving, setSaving] = useState(false), [error, setError] = useState('');
  const changed = confirmFeet || (Object.keys(saved) as Array<keyof typeof saved>).some(key => form[key] !== saved[key]);
  useEffect(() => { setDirty(changed); }, [changed, setDirty]);
  const set = (patch: Partial<typeof saved>) => setForm(current => ({ ...current, ...patch }));
  const lighting = LIGHTING.some(([value]) => value === form.lighting) ? LIGHTING : [...LIGHTING, [form.lighting, form.lighting] as [string, string]];
  const stationChanged = form.station !== saved.station || form.railLines !== saved.railLines;
  const chosenLines = form.railLines.split(',').filter(Boolean);
  // A station the directory knows brings its own lines; any other station needs them chosen.
  const setStation = (value: string) => set({ station: value, railLines: value.trim() ? (findStation(value) ? defaultLines(value).join(',') : form.railLines) : '' });
  const toggleLine = (line: string) => set({ railLines: RAIL_LINES.filter(item => item === line ? !chosenLines.includes(item) : chosenLines.includes(item)).join(',') });

  async function save(event: FormEvent) {
    event.preventDefault(); setError('');
    const whole = (value: string) => value.trim() === '' ? null : Number(value);
    const station = form.station.trim();
    if (stationChanged && station && !chosenLines.length) { setError('Choose the line this station is on.'); return; }
    // The station is sent only when it was edited, so a value read from the catalogue address stays labelled as such.
    const details = { area: form.area.trim() || null, mediaType: form.mediaType.trim() || null, lighting: form.lighting || null, traffic: form.traffic.trim() || null, resolution: form.resolution.trim() || null, quantity: whole(form.quantity), slotSeconds: whole(form.slotSeconds), loopSeconds: whole(form.loopSeconds), ...(confirmFeet ? { dimensionUnitConfirmed: true } : {}), ...(stationChanged ? { station: station || null, railLines: station ? chosenLines : [] } : {}) };
    if (details.quantity !== null && !Number.isInteger(details.quantity)) { setError('Quantity is a whole number of faces or screens.'); return; }
    setSaving(true);
    try {
      const result = await adminApi<{ site: AdminSite }>('/api/admin/site-meta', { method: 'PUT', body: JSON.stringify({ siteId: site.id, details }) });
      onSaved(result.site); setConfirmFeet(false);
      setForm({ area: text(result.site.area), mediaType: text(result.site.mediaType), lighting: text(result.site.lighting), traffic: text(result.site.traffic), resolution: text(result.site.resolution), quantity: text(result.site.quantity), slotSeconds: text(result.site.slotSeconds), loopSeconds: text(result.site.loopSeconds), station: text(result.site.station), railLines: (result.site.railLines ?? []).join(',') });
      notify('Details saved.');
    } catch (cause) { setError(adminError(cause)); } finally { setSaving(false); }
  }
  return <form className="mka-section" onSubmit={save}>
    <p className="ws-form-intro">Name, address, size and format are edited with “Edit” in the inventory table. These are the remaining catalogue details visitors see.</p>
    <div className="ws-form-grid">
      <AdminField label="Area / landmark"><input value={form.area} maxLength={150} onChange={event => set({ area: event.target.value })}/></AdminField>
      <AdminField label="Media type"><input value={form.mediaType} maxLength={80} placeholder="e.g. Hoarding, Digital screen" onChange={event => set({ mediaType: event.target.value })}/></AdminField>
      <AdminField label="Lighting"><select value={form.lighting} onChange={event => set({ lighting: event.target.value })}>{lighting.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></AdminField>
      <AdminField label="Traffic direction" hint="The catalogue uses codes such as MT and ET without a legend; write it in words if you can."><input value={form.traffic} maxLength={80} onChange={event => set({ traffic: event.target.value })}/></AdminField>
      <AdminField label="Quantity"><input type="number" min="1" step="1" value={form.quantity} onChange={event => set({ quantity: event.target.value })}/></AdminField>
      <AdminField label="Screen resolution" hint="Digital screens only, e.g. 1920 × 1080."><input value={form.resolution} maxLength={60} onChange={event => set({ resolution: event.target.value })}/></AdminField>
      <AdminField label="Creative slot (seconds)"><input type="number" min="1" step="1" value={form.slotSeconds} onChange={event => set({ slotSeconds: event.target.value })}/></AdminField>
      <AdminField label="Screen loop (seconds)"><input type="number" min="1" step="1" value={form.loopSeconds} onChange={event => set({ loopSeconds: event.target.value })}/></AdminField>
      <AdminField label="Railway station" wide hint={site.stationSource === 'address' && !stationChanged ? 'Read from the catalogue address. Change it if it is wrong, or clear it if this medium is not at a station.' : 'For media at or outside a station. It adds this medium to the station’s badge on the home page and to the station filter. Leave empty for road sites.'}>
        <input value={form.station} maxLength={60} list="mka-station-names" placeholder="Not at a station" autoComplete="off" onChange={event => setStation(event.target.value)}/>
        <datalist id="mka-station-names">{STATION_DIRECTORY.map(entry => <option key={entry.name} value={entry.name}/>)}</datalist>
      </AdminField>
      {form.station.trim() !== '' && <fieldset className="mka-lines ws-field-wide"><legend>Line{chosenLines.length === 1 ? '' : 's'} this station is on</legend>{RAIL_LINES.map(line => <label key={line} className="mka-check"><input type="checkbox" checked={chosenLines.includes(line)} onChange={() => toggleLine(line)}/>{RAIL_LINE_NAME[line]}</label>)}</fieldset>}
    </div>
    {site.dimensionUnitInferred && <label className="mka-check mka-check-block"><input type="checkbox" checked={confirmFeet} onChange={event => setConfirmFeet(event.target.checked)}/>The size ({site.width} × {site.height}) is in feet. The catalogue gives no unit, so visitors currently see “unit inferred”.</label>}
    {error && <div className="ws-form-error" role="alert">{error}</div>}
    <div className="mka-actions"><button className="ws-button ws-button-primary" disabled={saving || !changed}>{saving ? <LoaderCircle size={16} className="ws-spin"/> : <Check size={16}/>}{saving ? 'Saving…' : 'Save details'}</button></div>
  </form>;
}
