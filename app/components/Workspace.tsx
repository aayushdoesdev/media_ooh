'use client';

import { useCallback, useEffect, useMemo, useRef, useState, useId, type ReactNode } from 'react';
import { ArrowDownLeft, ArrowRight, ArrowUpRight, Bookmark, Building2, CalendarCheck, Check, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, CircleHelp, Clock3, Download, ExternalLink, FileText, Gauge, LayoutDashboard, LoaderCircle, MapPin, Menu, MonitorPlay, ImageIcon, Plus, Radio, RefreshCw, Search, Settings2, ShieldCheck, Signal, SlidersHorizontal, Sparkles, Store, Upload, Video, Waves, X } from 'lucide-react';
import { BookingInbox, MarketplacePanel, SiteManager, type AdminSite } from './market/MarketAdmin';
import { HeroPanel } from './market/HeroAdmin';
import { uploadFailure, uploadRequest } from '../lib/upload-client';
import { describeBrief, type Brief } from '../lib/brief';
import '../workspace.css';

type User = { userId: string | number; email: string; displayName: string };
type Role = 'admin' | 'member' | 'client';
type View = 'overview' | 'locations' | 'shortlist' | 'proposals' | 'traffic' | 'admin';
type SitePhoto = { url: string; thumb?: string | null; caption?: string | null; sourceFile?: string | null; sourceSlide?: number | null };
type SourceReference = { workbook: string; sheet: string | null; row: number | null; brochures: Array<{ file: string; slide: number }>; deckOnly?: boolean };
type Site = {
  id: string; name: string; city: string; address?: string | null; lat?: number | null; lng?: number | null;
  width?: number | null; height?: number | null; elevation?: number | null; facing?: string | null;
  format?: string; status?: string; imageUrl?: string | null; modelUrl?: string | null; rate?: number | null; isDemo?: boolean; createdAt?: string;
  mediaCode?: string | null; area?: string | null; mediaType?: string | null; lighting?: string | null; traffic?: string | null;
  quantity?: number | null; totalAreaSqft?: number | null; dimensionUnit?: 'ft' | null; dimensionUnitInferred?: boolean;
  resolution?: string | null; slotSeconds?: number | null; loopSeconds?: number | null;
  coordinateStatus?: 'provided' | 'needs_review' | 'verified' | 'missing'; coordinateNotes?: string | null;
  sourceLat?: number | null; sourceLng?: number | null; mapMode?: 'pin' | 'address_search'; mapUrl?: string | null; photos?: SitePhoto[];
  sourceIssues?: Array<{ id: string; note: string }>;
  sourceReference?: SourceReference | null; sourceImportedAt?: string | null;
  headingDeg?: number | null; rateVerifiedAt?: string | null; availabilityVerifiedAt?: string | null; coordinatesVerifiedAt?: string | null;
};
type AdminTab = 'inventory' | 'bookings' | 'marketplace' | 'cameras' | 'enquiries' | 'opening'; // v39: + Home opening
const ADMIN_TABS: AdminTab[] = ['inventory', 'bookings', 'marketplace', 'cameras', 'enquiries'];
type ImportPreview = { dataset: { id: string; digest: string; total: number; photoCount: number; flaggedCoordinates: number }; pendingCount: number; existingCount: number; issues: unknown[]; documents?: Array<{ id: string; name: string; url: string; mimeType: string; size: number }> };

type Proposal = { id: string; title: string; company?: string; startDate?: string; endDate?: string; budget?: number | null; message?: string; status?: string; siteIds?: string[]; createdAt?: string };
type Camera = { id: string; name: string; siteId?: string; externalId?: string; status?: string; connected?: boolean; lastSeenAt?: string; lastEventAt?: string; lastCapturedAt?: string };
type Bucket = { label?: string; hour?: string; time?: string; timestamp?: string; count?: number; vehicles?: number; total?: number };
type Traffic = { cameras: Camera[]; totals: Record<string, number | null> | null; buckets: Bucket[]; connected: boolean; updatedAt?: string | null; interval?: { start: string; end: string; bucketSeconds: number }; bucketsTruncated?: boolean };
type SiteDraft = Record<'name' | 'city' | 'address' | 'lat' | 'lng' | 'width' | 'height' | 'elevation' | 'facing' | 'format' | 'status' | 'imageUrl' | 'modelUrl' | 'rate', string>;
const EMPTY_SITE: SiteDraft = { name: '', city: 'Navi Mumbai', address: '', lat: '', lng: '', width: '', height: '', elevation: '', facing: '', format: 'digital', status: 'unconfirmed', imageUrl: '', modelUrl: '', rate: '' };
const NAV = [{ id: 'overview', label: 'Overview', icon: LayoutDashboard }, { id: 'locations', label: 'Locations', icon: MapPin }, { id: 'shortlist', label: 'Shortlist', icon: Bookmark }, { id: 'proposals', label: 'Proposals', icon: FileText }, { id: 'traffic', label: 'Traffic insights', icon: Signal }] as const;
const TITLES: Record<View, string> = { overview: 'Your next big impression.', locations: 'Find your place in the city.', shortlist: 'The start of something visible.', proposals: 'Make your next move.', traffic: 'A clearer view of the road.', admin: 'Keep your network in view.' };
const SUBTITLES: Record<View, string> = { overview: 'Explore locations, experience the view, and build your next campaign.', locations: 'Explore the network. Compare formats. See the bigger picture.', shortlist: 'Your saved locations, ready to become a campaign.', proposals: 'Keep every campaign brief and location request in one place.', traffic: 'Traffic observations from connected cameras, when data is available.', admin: 'Manage inventory, prices, availability, media and booking enquiries.' };
const formatMoney = (n?: number | null) => typeof n === 'number' ? `₹${n.toLocaleString('en-IN')}` : 'On request';
const formatDate = (s?: string | null) => s && !Number.isNaN(Date.parse(s)) ? new Date(s).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Not specified';
const textStatus = (s?: string) => (s || 'Not specified').replaceAll('_', ' ');
const formatLabel = (format?: string | null) => (({ static: 'Static', digital: 'Digital', unipole: 'Unipole', transit: 'Train media', station: 'Station', activation: 'Promotion space', street: 'Bus shelter & street', other: 'Other' } as Record<string, string>)[format || ''] || textStatus(format || undefined));
const numberValue = (v: string) => v.trim() === '' ? null : Number(v);

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, { credentials: 'same-origin', ...init, headers: { 'Content-Type': 'application/json', ...init?.headers } });
  const body = await response.json().catch(() => ({})) as { error?: unknown; message?: unknown };
  if (!response.ok) throw new Error(typeof body.error === 'string' ? body.error : typeof body.message === 'string' ? body.message : response.status === 401 ? 'Your session has expired. Please sign in again.' : 'This request could not be completed. Please try again.');
  return body as T;
}
function errorMessage(error: unknown) { return error instanceof Error ? error.message : 'Something went wrong. Please try again.'; }
function Field({ label, children, hint, wide = false }: { label: string; children: ReactNode; hint?: string; wide?: boolean }) {
  return <label className={`ws-field${wide ? ' ws-field-wide' : ''}`}><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;
}
function Dialog({ title, eyebrow, children, onClose, wide = false }: { title: string; eyebrow?: string; children: ReactNode; onClose: () => void; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null), titleId = useId();
  useEffect(() => { const el = ref.current; el?.showModal(); return () => { el?.close(); }; }, []);
  return <dialog ref={ref} aria-labelledby={titleId} className={`ws-dialog${wide ? ' ws-dialog-wide' : ''}`} onCancel={onClose} onClick={event => { if (event.target === event.currentTarget) { const r = event.currentTarget.getBoundingClientRect(); if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) onClose(); } }}><header className="ws-dialog-heading"><div>{eyebrow && <span className="ws-eyebrow">{eyebrow}</span>}<h2 id={titleId}>{title}</h2></div><button type="button" className="ws-icon-btn" onClick={onClose} aria-label="Close dialog"><X size={21}/></button></header>{children}</dialog>;
}
function Empty({ icon, title, children, action }: { icon: ReactNode; title: string; children: ReactNode; action?: ReactNode }) {
  return <div className="ws-empty"><span className="ws-empty-icon">{icon}</span><h3>{title}</h3><p>{children}</p>{action}</div>;
}

type Enquiry = { id: string; name: string; email: string; phone: string | null; service: string; message: string; brief?: Brief | null; privacyConsent: boolean; privacyVersion: string; createdAt: string };
const ENQUIRY_SERVICES: Record<string, string> = { moment: 'Moment booking', hoardings: 'Hoardings', transit: 'Transit media', digital: 'Digital OOH', station: 'Station media', train: 'Train media', street: 'Street media', 'atl-btl': 'ATL / BTL', several: 'Several formats', '3d-experience': '3D experience', other: 'Other enquiry' };
function EnquiryInbox() {
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(async (cursor: string | null = null) => {
    setBusy(true); setError('');
    try {
      const data = await api<{ enquiries: Enquiry[]; nextCursor: string | null }>(`/api/enquiries${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ''}`);
      setEnquiries(current => cursor ? [...current, ...data.enquiries.filter(item => !current.some(existing => existing.id === item.id))] : data.enquiries);
      setNextCursor(data.nextCursor);
    } catch (cause) { setError(errorMessage(cause)); }
    finally { setBusy(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  return <section className="ws-panel ws-enquiry-panel">
    <div className="ws-panel-heading"><div><h2>Website enquiries</h2><p>Saved contact requests, visible only to the administrator.</p></div><button className="ws-text-button" disabled={busy} onClick={() => void load()}><RefreshCw size={15} className={busy ? 'ws-spin' : ''}/> Refresh inbox</button></div>
    {error && <div className="ws-enquiry-error" role="alert">{error}</div>}
    {busy && !enquiries.length ? <div className="ws-enquiry-loading" role="status"><LoaderCircle size={23} className="ws-spin"/> Loading enquiries…</div> : enquiries.length ? <div className="ws-enquiry-list">{enquiries.map(enquiry => <article className="ws-enquiry-card" key={enquiry.id}>
      <header><div><h3>{enquiry.name}</h3><a href={`mailto:${enquiry.email}`}>{enquiry.email}</a>{enquiry.phone && <span className="ws-enquiry-phone">{enquiry.phone}</span>}</div><div><span className="ws-outline-badge">{ENQUIRY_SERVICES[enquiry.service] || enquiry.service}</span><time dateTime={enquiry.createdAt}>{new Date(enquiry.createdAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</time></div></header>
      <details><summary>Read enquiry <ChevronDown size={15}/></summary>{describeBrief(enquiry.brief).length > 0 && <dl className="ws-enquiry-brief">{describeBrief(enquiry.brief).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>}<p>{enquiry.message}</p><small>Privacy acknowledgement recorded · notice {enquiry.privacyVersion}<br/>Reference: {enquiry.id}</small></details>
    </article>)}</div> : !error && <Empty icon={<FileText size={27}/>} title="Your inbox is ready.">New requests from the website contact form will appear here.</Empty>}
    {nextCursor && <div className="ws-enquiry-more"><button className="ws-button ws-button-outline" disabled={busy} onClick={() => void load(nextCursor)}>{busy ? 'Loading…' : 'Load earlier enquiries'}</button></div>}
    <div className="ws-panel-footnote"><ShieldCheck size={14}/> Submissions are saved in this inbox. The website does not automatically send or reply to email.</div>
  </section>;
}
type CatalogueDocument = { id: string; name: string; url: string; mimeType: string; size: number };
function CatalogueDocuments({ admin }: { admin: boolean }) {
  const [documents, setDocuments] = useState<CatalogueDocument[]>([]), [loading, setLoading] = useState(true);
  const [error, setError] = useState(''), [uploading, setUploading] = useState(''), [notice, setNotice] = useState('');
  const load = useCallback(async () => {
    setLoading(true);
    try { const result = await api<{ documents: CatalogueDocument[] }>('/api/documents'); setDocuments(result.documents); }
    catch (cause) { setError(errorMessage(cause)); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  async function upload(files: File[]) {
    if (!files.length || uploading) return;
    setError(''); setNotice(''); let completed = 0; const errors: string[] = [];
    for (const [index, file] of files.entries()) {
      setUploading(`Uploading ${index + 1} of ${files.length}`);
      if (!/\.(pdf|xlsx)$/i.test(file.name) || file.size > 25 * 1024 * 1024) { errors.push(`${file.name}: choose PDF or XLSX, up to 25 MB.`); continue; }
      try {
        const response = await fetch('/api/uploads', { ...(await uploadRequest(file, 'file')), credentials: 'same-origin' });
        const result = await response.json().catch(() => ({})) as { error?: string; url?: string };
        if (!response.ok || !result.url) throw new Error(uploadFailure(response.status, result.error));
        completed++;
      } catch (cause) { errors.push(`${file.name}: ${errorMessage(cause)}`); }
    }
    setUploading('');
    if (completed) { setNotice(`${completed} ${completed === 1 ? 'document' : 'documents'} uploaded.`); await load(); }
    if (errors.length) setError(errors.join(' '));
  }
  return <details className="ws-documents"><summary><span><FileText size={18}/><strong>Source catalogues</strong><small>{loading ? 'Loading…' : `${documents.length} ${documents.length === 1 ? 'document' : 'documents'}`}</small></span><ChevronDown size={17}/></summary><div className="ws-documents-body">
    <div className="ws-documents-intro"><p>Download the source brochures and inventory workbook. Access stays inside your signed-in workspace.</p>{admin && <label className={`ws-button ws-button-outline ws-document-upload${uploading ? ' is-disabled' : ''}`}>{uploading ? <LoaderCircle size={15} className="ws-spin"/> : <Upload size={15}/>} {uploading || 'Upload PDF / XLSX'}<input className="ws-sr-only" type="file" accept=".pdf,.xlsx,application/pdf,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" multiple disabled={Boolean(uploading)} onChange={event => { const files = Array.from(event.target.files || []); event.target.value = ''; void upload(files); }}/></label>}</div>
    {documents.length > 0 ? <div className="ws-document-list">{documents.map(document => <a key={document.id} href={document.url} download><span className="ws-document-type">{document.mimeType === 'application/pdf' ? 'PDF' : 'XLSX'}</span><span><strong>{document.name}</strong><small>{document.size >= 1024 * 1024 ? `${(document.size / (1024 * 1024)).toFixed(1)} MB` : `${Math.ceil(document.size / 1024)} KB`}</small></span><Download size={17}/></a>)}</div> : !loading && <p className="ws-documents-empty">No source documents have been uploaded yet.</p>}
    {notice && <p className="ws-document-notice" role="status">{notice}</p>}{error && <div className="ws-document-error" role="alert">{error}<button onClick={() => { setError(''); void load(); }} disabled={loading}>Refresh documents</button></div>}
    {admin && <small className="ws-document-help">PDF and XLSX only · 25 MB per file · selected files upload one at a time.</small>}
  </div></details>;
}

function sitePhotos(site: Site): SitePhoto[] {
  const photos = (site.photos || []).filter(photo => photo.url);
  if (!photos.length && site.imageUrl) photos.push({ url: site.imageUrl, caption: site.name });
  return photos.filter((photo, index, values) => values.findIndex(other => other.url === photo.url) === index);
}
function dimensions(site: Site) {
  if (site.width == null || site.height == null) return 'Dimensions not supplied';
  const unit = site.dimensionUnit || (!site.sourceReference ? 'ft' : '');
  return `${site.width} × ${site.height}${unit ? ` ${unit}` : ' · unit not supplied'}`;
}
function availability(site: Site) {
  if (site.isDemo) return 'Concept location';
  return !site.status || site.status === 'unconfirmed' ? 'Confirm availability' : textStatus(site.status);
}
function mapDetails(site: Site) {
  const exact = typeof site.lat === 'number' && typeof site.lng === 'number' && site.coordinateStatus !== 'needs_review' && site.coordinateStatus !== 'missing' && site.mapMode !== 'address_search';
  const query = exact ? `${site.lat},${site.lng}` : [site.address || site.name, site.area, site.city].filter(Boolean).join(', ');
  // The server supplies reviewed address searches when source landmarks or pins conflict.
  const url = site.mapUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
  return { url, exact, label: exact ? 'Open location pin' : 'Search this area on Maps' };
}
function LocationArt({ site, large = false, photo }: { site: Site; large?: boolean; photo?: SitePhoto }) {
  const selectedPhoto = photo || sitePhotos(site)[0], fullSource = selectedPhoto?.url || site.imageUrl;
  const [failedSources, setFailedSources] = useState<string[]>([]);
  const source = (large ? [fullSource] : [selectedPhoto?.thumb, fullSource]).find((url): url is string => Boolean(url) && !failedSources.includes(url!));
  if (source) return <img src={source} alt={site.isDemo ? `${site.name} illustrative creative` : selectedPhoto?.caption || `${site.name} site photograph`} className="ws-site-photo" loading={large ? 'eager' : 'lazy'} decoding="async" onError={() => setFailedSources(current => [...current, source])}/>;
  return <div className={`ws-photo-missing${large ? ' is-large' : ''}`}><ImageIcon size={large ? 34 : 25}/><strong>{site.isDemo ? 'Concept location' : fullSource ? 'Photograph unavailable' : 'Photograph not supplied'}</strong><span>{site.mediaCode || site.city}</span></div>;
}
function LocationGallery({ site }: { site: Site }) {
  const photos = sitePhotos(site), [selected, setSelected] = useState(0);
  const index = Math.min(selected, Math.max(0, photos.length - 1)), photo = photos[index];
  return <div className="ws-location-gallery">
    <div className="ws-gallery-stage"><LocationArt site={site} large photo={photo}/>{photos.length > 1 && <div className="ws-gallery-arrows"><button type="button" aria-label="Previous site photograph" disabled={index === 0} onClick={() => setSelected(index - 1)}><ChevronLeft size={21}/></button><span>{index + 1} / {photos.length}</span><button type="button" aria-label="Next site photograph" disabled={index === photos.length - 1} onClick={() => setSelected(index + 1)}><ChevronRight size={21}/></button></div>}</div>
    {photo && <div className="ws-gallery-caption"><span>{photo.caption || 'Site photograph'}{photo.sourceFile && <small>{photo.sourceFile}{photo.sourceSlide ? ` · slide ${photo.sourceSlide}` : ''}</small>}</span><a href={photo.url} target="_blank" rel="noopener noreferrer" aria-label="Open full site photograph"><ExternalLink size={16}/><span>Full image</span></a></div>}
    {photos.length > 1 && <div className="ws-gallery-thumbs" aria-label="Site photographs">{photos.map((item, i) => <button key={item.url} type="button" aria-label={`Show site photograph ${i + 1}`} aria-pressed={i === index} onClick={() => setSelected(i)}><img src={item.thumb || item.url} alt="" loading="lazy" decoding="async"/></button>)}</div>}
  </div>;
}
function SiteSpecifications({ site }: { site: Site }) {
  const values: Array<[string, string | number | null | undefined]> = [
    ['Media code', site.mediaCode], ['Format', formatLabel(site.format)], ['Media type', site.mediaType],
    ['Dimensions', dimensions(site)], ['Facing', site.facing || 'Not supplied'], ['Quantity', site.quantity],
    ['Total area', site.totalAreaSqft == null ? null : `${site.totalAreaSqft.toLocaleString('en-IN')} sq ft`],
    ['Lighting', site.lighting], ['Traffic direction', site.traffic], ['Resolution', site.resolution],
    ['Creative slot', site.slotSeconds == null ? null : `${site.slotSeconds} seconds`], ['Screen loop', site.loopSeconds == null ? null : `${site.loopSeconds} seconds`],
    ['Elevation', site.elevation == null ? null : `${site.elevation} ft`], ['City', site.city],
    ['Monthly rate', !site.isDemo && site.rate != null ? formatMoney(site.rate) : null],
  ];
  return <><dl className="ws-inventory-specs">{values.filter(([,value]) => value != null && value !== '').map(([label,value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>{site.dimensionUnitInferred && <p className="ws-source-note">Dimension units are inferred as feet from the source format; confirm before planning production.</p>}</>;
}
function SiteProvenance({ site }: { site: Site }) {
  const map = mapDetails(site), reference = site.sourceReference;
  const pinLabel = site.coordinateStatus === 'needs_review' ? 'Pin needs review' : site.mapMode === 'address_search' && site.coordinateStatus === 'provided' ? 'Landmark needs review' : map.exact ? site.coordinateStatus === 'verified' ? 'Verified map pin' : 'Source-provided map pin' : 'Exact pin not supplied';
  return <><div className={`ws-pin-note${map.exact ? '' : ' needs-review'}`}><MapPin size={19}/><div><strong>{pinLabel}</strong><p>{site.coordinateNotes || (map.exact ? 'Check the approach and viewing direction before an on-site visit.' : 'The map opens an address search, not a verified hoarding position.')}</p></div><a href={map.url} target="_blank" rel="noopener noreferrer">{map.label}<ExternalLink size={14}/></a></div>
    {!!site.sourceIssues?.length && <section className="ws-source-issues" aria-label="Source details to confirm"><h3>Source details to confirm</h3><ul>{site.sourceIssues.map(issue => <li key={issue.id}>{issue.note}</li>)}</ul></section>}
    {reference && <details className="ws-provenance"><summary><FileText size={16}/> Source & verification <ChevronDown size={15}/></summary><div><p><strong>Inventory record</strong>{reference.deckOnly ? `${reference.workbook} · slide ${reference.brochures?.[0]?.slide ?? ''} (not in the sheet yet)` : `${reference.workbook} · ${reference.sheet} · row ${reference.row}`}</p>{reference.brochures?.length > 0 && <p><strong>Supporting catalogue</strong>{reference.brochures.map(item => `${item.file} · slide ${item.slide}`).join('; ')}</p>}{site.sourceImportedAt && <p><strong>Imported</strong>{formatDate(site.sourceImportedAt)}</p>}<small>Photographs and specifications are supplied catalogue records. Current availability, final dimensions and commercial terms require confirmation.</small></div></details>}
  </>;
}

function SiteCard({ site, saved, pending, onView, onSave }: { site: Site; saved: boolean; pending: boolean; onView: (site: Site) => void; onSave: (site: Site) => void }) { return <article className="ws-site-card ws-inventory-card">
    <button className="ws-site-visual" onClick={() => onView(site)} aria-label={`View ${site.name}`}>
      <LocationArt site={site}/><span className={`ws-badge ${site.isDemo ? 'ws-badge-concept' : 'ws-badge-white'}`}>{site.isDemo ? 'Concept' : site.mediaCode || formatLabel(site.format)}</span>
      <span className="ws-visual-open"><ArrowUpRight size={19}/></span>{sitePhotos(site).length > 1 && <span className="ws-photo-count"><ImageIcon size={12}/>{sitePhotos(site).length} photos</span>}
    </button>
    <div className="ws-site-card-body"><div className="ws-card-eyebrow"><span><MapPin size={12}/>{site.city}</span><span>{formatLabel(site.format)}</span></div>
      <button className="ws-title-button" onClick={() => onView(site)}><h3>{site.name}</h3></button>
      {site.area && <p className="ws-card-area">{site.area}</p>}
      <div className="ws-site-meta"><span>{dimensions(site)}</span><span title={site.facing || undefined}>{site.facing || 'Facing not supplied'}</span></div>
      <div className="ws-site-footer"><button className="ws-card-detail" onClick={() => onView(site)}>View site details <ArrowRight size={14}/></button><button type="button" className={`ws-save-button${saved ? ' is-saved' : ''}`} disabled={pending} onClick={() => onSave(site)} aria-label={saved ? `Remove ${site.name} from shortlist` : `Save ${site.name} to shortlist`} aria-pressed={saved}>{pending ? <LoaderCircle size={17} className="ws-spin"/> : <Bookmark size={17} fill={saved ? 'currentColor' : 'none'}/>}</button></div>
      <div className="ws-card-availability"><span>{availability(site)}</span>{(site.coordinateStatus === 'needs_review' || site.mapMode === 'address_search' && site.coordinateStatus === 'provided') && <span className="ws-card-pin-note">{site.coordinateStatus === 'needs_review' ? 'Pin review' : 'Landmark review'}</span>}{site.quantity != null && <span>Qty {site.quantity}</span>}{!site.isDemo && site.rate != null && <span>{formatMoney(site.rate)} / month</span>}</div>
    </div>
  </article>;
}

export default function Workspace({ user, initialRole = 'member' }: { user: User; initialRole?: Role }) {
  const [view, setView] = useState<View>('overview');
  const [role, setRole] = useState<Role>(initialRole);
  const [sites, setSites] = useState<Site[]>([]);
  const [shortlist, setShortlist] = useState<string[]>([]);
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [traffic, setTraffic] = useState<Traffic | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [toast, setToast] = useState('');
  const [toastError, setToastError] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [search, setSearch] = useState('');
  const [format, setFormat] = useState('all'), [city, setCity] = useState('all');
  const [inventoryFilter, setInventoryFilter] = useState('actual');
  const [detail, setDetail] = useState<Site | null>(null);
  const [requestedSite, setRequestedSite] = useState<string | null>(null);
  const openedRequestedSite = useRef(false);
  const [pendingSites, setPendingSites] = useState<string[]>([]);
  const [proposalOpen, setProposalOpen] = useState(false);
  const [proposalDetail, setProposalDetail] = useState<Proposal | null>(null);
  const [proposalSiteIds, setProposalSiteIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [adminTab, setAdminTab] = useState<AdminTab>('inventory');
  const [managing, setManaging] = useState<string | null>(null), [adminSearch, setAdminSearch] = useState('');
  const requestedAdmin = useRef<string | null>(null);
  const [siteEditor, setSiteEditor] = useState<{ id?: string; draft: SiteDraft } | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [ownerOpen, setOwnerOpen] = useState(false);
  const [accountMenu, setAccountMenu] = useState(false);
  const [uploading, setUploading] = useState<'imageUrl' | 'modelUrl' | null>(null);
  const [importPreview, setImportPreview] = useState<ImportPreview | null>(null), [importBusy, setImportBusy] = useState(false), [importError, setImportError] = useState('');

  const loadImportPreview = useCallback(async () => {
    setImportBusy(true); setImportError('');
    try { setImportPreview(await api<ImportPreview>('/api/admin/inventory/import')); }
    catch (error) { setImportError(errorMessage(error)); }
    finally { setImportBusy(false); }
  }, []);
  useEffect(() => { if (role === 'admin' && view === 'admin' && adminTab === 'inventory') void loadImportPreview(); }, [role, view, adminTab, loadImportPreview]);
  const load = useCallback(async () => {
    setRefreshing(true);
    const result = await Promise.allSettled([
      api<{ user: User; role: Role }>('/api/me'), api<{ sites: Site[] }>('/api/sites?examples=1'), api<{ siteIds: string[] }>('/api/shortlist'), api<{ proposals: Proposal[] }>('/api/proposals'), api<Traffic>('/api/traffic')
    ]);
    const failures: string[] = [];
    const labels = ['Account', 'Locations', 'Shortlist', 'Proposals', 'Traffic'];
    result.forEach((r, i) => { if (r.status === 'rejected') failures.push(`${labels[i]}: ${errorMessage(r.reason)}`); });
    if (result[0].status === 'fulfilled') setRole(result[0].value.role);
    if (result[1].status === 'fulfilled') setSites(result[1].value.sites || []);
    if (result[2].status === 'fulfilled') setShortlist(result[2].value.siteIds || []);
    if (result[3].status === 'fulfilled') setProposals(result[3].value.proposals || []);
    if (result[4].status === 'fulfilled') setTraffic(result[4].value);
    setErrors(failures); setLoading(false); setRefreshing(false);
  }, []);
  useEffect(() => { const frame = requestAnimationFrame(() => { const params = new URLSearchParams(window.location.search); const tab = params.get('tab'); const requested = params.get('site'); requestedAdmin.current = params.get('admin'); if (requested) { setRequestedSite(requested.trim()); setView('locations'); } if (tab === 'analytics') setView('traffic'); else if (tab && ['overview', 'locations', 'shortlist', 'proposals', 'traffic'].includes(tab)) setView(tab as View); if (tab === 'shortlist') setInventoryFilter('all'); if (params.get('city')) setCity(params.get('city') || 'all'); if (params.get('q')) setSearch(params.get('q') || ''); if (params.get('format')) { setView('locations'); const f = params.get('format') || ''; if (['static', 'digital', 'unipole', 'transit', 'station', 'activation', 'street', 'other'].includes(f)) setFormat(f); } void load(); }); return () => cancelAnimationFrame(frame); }, [load]);
  useEffect(() => {
    if (!requestedSite || openedRequestedSite.current) return;
    const value = requestedSite.toLocaleLowerCase();
    const match = sites.find(site => site.mediaCode?.toLocaleLowerCase() === value || site.id.toLocaleLowerCase() === value);
    if (match) { openedRequestedSite.current = true; setDetail(match); }
  }, [requestedSite, sites]);
  useEffect(() => { if (!toast) return; const timer = setTimeout(() => setToast(''), 5000); return () => clearTimeout(timer); }, [toast]);
  useEffect(() => { const wanted = requestedAdmin.current as AdminTab | null; if (role !== 'admin' || loading || !wanted) return; requestedAdmin.current = null; if (ADMIN_TABS.includes(wanted)) { setView('admin'); setAdminTab(wanted); } }, [role, loading]);

  function showToast(message: string, isError = false) { setToast(message); setToastError(isError); }
  function navigate(next: View) { setView(next); setMobileNav(false); setSearch(''); setCity('all'); setFormat('all'); setInventoryFilter(next === 'shortlist' ? 'all' : 'actual'); }
  const realSites = sites.filter(s => !s.isDemo);
  const adminSites = realSites.filter(s => `${s.name} ${s.area || ''} ${s.city} ${s.mediaCode || ''}`.toLowerCase().includes(adminSearch.trim().toLowerCase())).sort((a, b) => (a.mediaCode || a.name).localeCompare(b.mediaCode || b.name));
  const managedSite = managing ? sites.find(s => s.id === managing && !s.isDemo) : undefined;
  const featuredSite = realSites.find(s => sitePhotos(s).length > 0);
  const demoSites = sites.filter(s => s.isDemo);
  const savedSites = sites.filter(s => shortlist.includes(s.id));
  const filteredSites = (view === 'shortlist' ? savedSites : sites).filter(s => `${s.name} ${s.city} ${s.address || ''} ${s.area || ''} ${s.mediaCode || ''} ${s.facing || ''} ${s.mediaType || ''}`.toLowerCase().includes(search.trim().toLowerCase()) && (city === 'all' || s.city === city) && (format === 'all' || s.format === format) && (inventoryFilter === 'all' || (inventoryFilter === 'actual' ? !s.isDemo : s.isDemo)));
  const cities = [...new Set(sites.filter(s => !s.isDemo).map(s => s.city).filter(Boolean))].sort();
  const clearFilters = () => { setSearch(''); setCity('all'); setFormat('all'); setInventoryFilter(view === 'shortlist' ? 'all' : 'actual'); };

  const cameras = traffic?.cameras || [];
  const trafficConnected = Boolean(traffic?.connected);
  const trafficTotal = traffic?.totals?.vehicles ?? traffic?.totals?.totalVehicles ?? traffic?.totals?.total ?? null;
  const hasObservations = traffic?.totals != null;
  const count = (value: number | null | undefined) => hasObservations && typeof value === 'number' ? value.toLocaleString('en-IN') : '—';
  const timeSeries = useMemo(() => {
    const byHour = new Map<number, number>();
    for (const b of traffic?.buckets || []) { const t = Date.parse(b.timestamp || b.time || ''); const value = b.total ?? b.count ?? b.vehicles; if (Number.isFinite(t) && typeof value === 'number') { const hour = Math.floor(t / 3600000) * 3600000; byHour.set(hour, (byHour.get(hour) || 0) + value); } }
    return [...byHour].sort(([a], [b]) => a - b).map(([timestamp, total]) => ({ timestamp, total }));
  }, [traffic]);

  async function importCatalogue() {
    if (importBusy || !importPreview?.pendingCount) return;
    setImportBusy(true); setImportError('');
    try {
      const result = await api<{ inserted: number; skipped: number; total: number; datasetId: string; photosAdded?: number }>('/api/admin/inventory/import', { method: 'POST', body: '{}' });
      showToast(`${result.inserted} catalogue locations imported. ${result.skipped} existing records kept.${result.photosAdded ? ` ${result.photosAdded} photos added to existing listings.` : ''}`);
      await load(); await loadImportPreview();
    } catch (error) { setImportError(errorMessage(error)); }
    finally { setImportBusy(false); }
  }
  async function toggleSite(site: Site) {
    if (pendingSites.includes(site.id)) return;
    const selected = !shortlist.includes(site.id);
    setPendingSites(ids => [...ids, site.id]);
    try {
      await api('/api/shortlist', { method: 'POST', body: JSON.stringify({ siteId: site.id, selected }) });
      setShortlist(ids => selected ? [...new Set([...ids, site.id])] : ids.filter(id => id !== site.id));
      showToast(selected ? `${site.name} added to your shortlist.` : 'Location removed from your shortlist.');
    } catch (error) { showToast(errorMessage(error), true); }
    finally { setPendingSites(ids => ids.filter(id => id !== site.id)); }
  }
  function openProposal() { setFormError(''); setProposalSiteIds([...shortlist]); setProposalOpen(true); }
  async function submitProposal(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setFormError('');
    const data = new FormData(event.currentTarget);
    const startDate = String(data.get('startDate') || ''); const endDate = String(data.get('endDate') || '');
    if (proposalSiteIds.length > 50) { setFormError('Choose up to 50 locations per proposal.'); return; }
    if (!proposalSiteIds.length) { setFormError('Choose at least one location for your proposal.'); return; }
    if (endDate < startDate) { setFormError('The end date must be on or after the start date.'); return; }
    setSaving(true);
    try {
      const result = await api<{ proposal: Proposal }>('/api/proposals', { method: 'POST', body: JSON.stringify({ title: String(data.get('title')).trim(), company: String(data.get('company')).trim(), startDate, endDate, budget: numberValue(String(data.get('budget') || '')), message: String(data.get('message') || '').trim(), siteIds: proposalSiteIds }) });
      setProposals(current => [result.proposal, ...current]);
      setProposalOpen(false); navigate('proposals'); showToast('Your proposal brief has been saved.');
    } catch (error) { setFormError(errorMessage(error)); } finally { setSaving(false); }
  }
  function editSite(site?: Site) {
    const draft = { ...EMPTY_SITE };
    if (site) Object.keys(draft).forEach(k => { const key = k as keyof SiteDraft; draft[key] = site[key] == null ? '' : String(site[key]); });
    setFormError(''); setSiteEditor({ id: site?.id, draft });
  }
  async function saveSite(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!siteEditor) return; setSaving(true); setFormError('');
    const d = siteEditor.draft;
    const body = { ...d, id: siteEditor.id, lat: numberValue(d.lat), lng: numberValue(d.lng), width: numberValue(d.width), height: numberValue(d.height), elevation: numberValue(d.elevation), rate: numberValue(d.rate), facing: d.facing.trim() || null, imageUrl: d.imageUrl.trim() || null, modelUrl: d.modelUrl.trim() || null };
    try {
      const result = await api<{ site: Site }>('/api/sites', { method: siteEditor.id ? 'PUT' : 'POST', body: JSON.stringify(body) });
      setSites(current => [result.site, ...current.filter(s => s.id !== result.site.id)]); setSiteEditor(null); showToast('Inventory location saved.');
    } catch (error) { setFormError(errorMessage(error)); } finally { setSaving(false); }
  }
  async function saveCamera(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setFormError(''); const d = new FormData(event.currentTarget);
    try {
      const result = await api<{ camera: Camera }>('/api/cameras', { method: 'POST', body: JSON.stringify({ siteId: d.get('siteId'), name: String(d.get('name')).trim(), externalId: String(d.get('externalId')).trim() }) });
      setTraffic(current => ({ ...(current || { totals: null, buckets: [], connected: false }), cameras: [...(current?.cameras || []), result.camera] })); setCameraOpen(false); showToast('Camera mapped. Traffic appears after the first feed event.');
    } catch (error) { setFormError(errorMessage(error)); } finally { setSaving(false); }
  }
  async function uploadAsset(file: File | undefined, field: 'imageUrl' | 'modelUrl') {
    if (!file) return; if (file.size > 25 * 1024 * 1024) { setFormError('Choose a file smaller than 25 MB.'); return; }
    setUploading(field); setFormError('');
    try { const response = await fetch('/api/uploads', { ...(await uploadRequest(file, 'file')), credentials: 'same-origin' }); const result = await response.json().catch(() => ({})) as { url?: string; error?: string }; if (!response.ok || !result.url) throw new Error(uploadFailure(response.status, result.error)); setSiteEditor(current => current ? { ...current, draft: { ...current.draft, [field]: result.url! } } : current); showToast(`${field === 'imageUrl' ? 'Image' : '3D model'} uploaded. Save the location to attach it.`); } catch (error) { setFormError(errorMessage(error)); } finally { setUploading(null); }
  }
  async function claimOwner(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setFormError(''); const data = new FormData(event.currentTarget);
    try { const account = await api<{ role: Role }>('/api/admin/claim', { method: 'POST', body: JSON.stringify({ key: String(data.get('key') || '').trim() }) }); setRole(account.role); setOwnerOpen(false); showToast('Owner access is ready. You can now manage the network.'); } catch (error) { setFormError(errorMessage(error)); } finally { setSaving(false); }
  }
  const FilterBar = () => <div className="ws-filterbar ws-inventory-filters">
    <label className="ws-search"><Search size={18}/><input aria-label="Search locations by name, area, media code or facing" placeholder="Search area, media code, facing…" value={search} onChange={e => setSearch(e.target.value)}/>{search && <button aria-label="Clear search" onClick={() => setSearch('')}><X size={16}/></button>}</label>
    <label className="ws-select"><MapPin size={16}/><select aria-label="Filter by city" value={city} onChange={e => setCity(e.target.value)}><option value="all">All cities</option>{cities.map(value => <option key={value} value={value}>{value}</option>)}</select><ChevronDown size={14}/></label>
    <label className="ws-select"><SlidersHorizontal size={16}/><select aria-label="Filter by format" value={format} onChange={e => setFormat(e.target.value)}><option value="all">All formats</option>{[...new Set(sites.map(s => s.format).filter(Boolean))].sort().map(f => <option key={f} value={f}>{formatLabel(f)}</option>)}</select><ChevronDown size={14}/></label>
    <label className="ws-select"><select aria-label="Filter inventory type" value={inventoryFilter} onChange={e => setInventoryFilter(e.target.value)}><option value="actual">Actual inventory</option><option value="all">All locations</option><option value="concept">Concept locations</option></select><ChevronDown size={14}/></label>
  </div>;
  const ImportControl = () => <section className="ws-import-panel" aria-label="Import source catalogue">
    <div><span className="ws-eyebrow">SOURCE CATALOGUE</span><h3>Bring the network into your workspace.</h3><p>{importPreview ? `${importPreview.dataset.total} source records · ${importPreview.dataset.photoCount} photographs · ${importPreview.existingCount} already imported` : importBusy ? 'Checking the supplied inventory catalogue…' : 'Import the supplied location records and their photographs.'}</p>{importPreview && <small>{importPreview.dataset.flaggedCoordinates} coordinate records need review. Import keeps existing locations and does not confirm availability.</small>}</div>
    <div className="ws-import-actions"><button className="ws-button ws-button-primary" disabled={importBusy || !importPreview?.pendingCount} onClick={() => void importCatalogue()}>{importBusy ? <LoaderCircle size={17} className="ws-spin"/> : <Download size={17}/>}{importBusy ? 'Checking catalogue…' : importPreview?.pendingCount ? `Import ${importPreview.pendingCount} locations` : importPreview ? 'Catalogue imported' : 'Import catalogue'}</button><button className="ws-text-button" disabled={importBusy} onClick={() => void loadImportPreview()}><RefreshCw size={14}/> Refresh source status</button></div>
    {Boolean(importPreview?.documents?.length) && <div className="ws-catalogue-downloads"><span>Source documents</span>{importPreview!.documents!.map(document => <a key={document.id} href={document.url} download><Download size={15}/>{document.name}</a>)}</div>}
    {importError && <p className="ws-import-error" role="alert">{importError}</p>}
  </section>;


  return <div className="ws-shell">
    {mobileNav && <button className="ws-mobile-scrim" onClick={() => setMobileNav(false)} aria-label="Close navigation"/>}
    <aside className={`ws-sidebar${mobileNav ? ' is-open' : ''}`}>
      <a className="ws-brand" href="/" aria-label="ADMedia home"><img src="/brand/admedia-logo.png" alt="AD Media OOH" style={{width:170,height:"auto",display:"block"}}/></a>
      <div className="ws-workspace-label"><span className="ws-workspace-dot"/> Campaign workspace <ChevronDown size={13}/></div>
      <nav aria-label="Workspace navigation"><span className="ws-nav-label">YOUR WORKSPACE</span>{NAV.map(item => <button key={item.id} onClick={() => navigate(item.id)} className={`ws-nav-item${view === item.id ? ' is-active' : ''}`} aria-current={view === item.id ? 'page' : undefined}><item.icon size={19}/><span>{item.label}</span>{item.id === 'shortlist' && shortlist.length > 0 && <small>{shortlist.length}</small>}{item.id === 'overview' && <ChevronRight size={14} className="ws-nav-arrow"/>}</button>)}{role === 'admin' && <><span className="ws-nav-label ws-nav-section">MANAGEMENT</span><button onClick={() => navigate('admin')} className={`ws-nav-item${view === 'admin' ? ' is-active' : ''}`} aria-current={view === 'admin' ? 'page' : undefined}><Settings2 size={19}/><span>Network admin</span></button></>}</nav>
      <div className="ws-sidebar-bottom"><div className="ws-sidebar-prompt"><span><Sparkles size={17}/> A new perspective</span><p>See your campaign<br/>from the road.</p><a href="/drive" target="_blank" rel="noreferrer">Enter 3D experience <ArrowUpRight size={16}/></a></div><a href="/" className="ws-help-link"><ArrowDownLeft size={16}/> Back to ADMedia</a><div className="ws-account-container">{accountMenu && <div className="ws-account-menu"><strong>{user.displayName || "Your account"}</strong><small>{user.email}</small>{role !== "admin" && <button onClick={() => { setAccountMenu(false); setFormError(''); setOwnerOpen(true); }}><ShieldCheck size={15}/> Set up owner access</button>}<a href="/">Back to ADMedia <ArrowUpRight size={14}/></a><a href="/api/auth/logout?return_to=%2F">Sign out <ArrowUpRight size={14}/></a></div>}<button className="ws-profile" type="button" aria-label="Account options" aria-expanded={accountMenu} onClick={() => setAccountMenu(!accountMenu)}><span className="ws-avatar">{(user.displayName || user.email || 'A').slice(0, 1).toUpperCase()}</span><div><strong>{user.displayName || user.email.split('@')[0]}</strong><small>{role === 'admin' ? 'Administrator' : 'Campaign planner'}</small></div><ChevronDown size={16}/></button></div></div>
    </aside>
    <div className="ws-main">
      <header className="ws-topbar"><div className="ws-breadcrumb"><button className="ws-mobile-menu ws-icon-btn" onClick={() => setMobileNav(true)} aria-label="Open navigation"><Menu size={21}/></button><span>Workspace</span><ChevronRight size={14}/><strong>{view === 'admin' ? 'Network admin' : NAV.find(n => n.id === view)?.label}</strong></div><div className="ws-topbar-actions"><span className="ws-account-tag"><span/> Secure workspace</span><button className="ws-icon-btn" onClick={() => void load()} disabled={refreshing} aria-label="Refresh workspace data"><RefreshCw size={17} className={refreshing ? 'ws-spin' : ''}/></button><span className="ws-avatar ws-avatar-small">{(user.displayName || user.email || 'A').slice(0, 1).toUpperCase()}</span></div></header>
      <main className="ws-content">
        <div className="ws-page-heading"><div><span className="ws-eyebrow">{view === 'overview' ? `WELCOME BACK, ${(user.displayName || user.email.split('@')[0]).split(' ')[0]}` : view === 'traffic' ? 'OBSERVE. UNDERSTAND. PLAN.' : 'BUILT FOR BIG IDEAS'}</span><h1>{TITLES[view]}</h1><p>{SUBTITLES[view]}</p></div>{view !== 'traffic' && view !== 'admin' && <button className="ws-button ws-button-primary" onClick={openProposal}><Plus size={17}/> New proposal</button>}{view === 'admin' && (adminTab === 'inventory' || adminTab === 'cameras') && <button className="ws-button ws-button-primary" onClick={() => adminTab === 'inventory' ? editSite() : (setFormError(''), setCameraOpen(true))}><Plus size={17}/>{adminTab === 'inventory' ? 'Add location' : 'Map camera'}</button>}</div>
        {errors.length > 0 && <div className="ws-error-banner" role="alert"><CircleHelp size={19}/><div><strong>Some workspace data could not be loaded.</strong>{errors.map(e => <p key={e}>{e}</p>)}</div><button onClick={() => void load()} disabled={refreshing}>Try again</button></div>}
        {loading ? <div className="ws-loading" role="status"><LoaderCircle className="ws-spin" size={29}/><h3>Getting your workspace ready</h3><p>Loading locations and your saved campaigns.</p></div> : <>
          {view === 'overview' && <>
            {featuredSite ? <section className="ws-inventory-hero"><LocationArt site={featuredSite} large/><div className="ws-inventory-hero-shade"/><div className="ws-inventory-hero-copy"><span className="ws-eyebrow">YOUR MEDIA NETWORK</span><h2>Real places.<br/>A clearer plan.</h2><p>Explore site photographs, compare specifications,<br/>and build a shortlist around your campaign.</p><button className="ws-button ws-button-white" onClick={() => navigate('locations')}>Explore inventory <ArrowUpRight size={17}/></button></div><button className="ws-featured-location" onClick={() => setDetail(featuredSite)}><MapPin size={16}/><span>{featuredSite.mediaCode && <small>{featuredSite.mediaCode}</small>}{featuredSite.name}</span><ArrowUpRight size={18}/></button></section> : <section className="ws-experience-hero"><video muted autoPlay loop playsInline preload="metadata" aria-label="Palm Beach Road reference footage"><source src="/experience/assets/reference.mp4" type="video/mp4"/></video><div className="ws-hero-shade"/><div className="ws-hero-copy"><span className="ws-hero-kicker"><span/> THE PALM BEACH EXPERIENCE</span><h2>Don’t just see the site.<br/><em>See the possibility.</em></h2><p>Take a drive through a concept corridor.<br/>Preview your creative, from every perspective.</p><a className="ws-button ws-button-white" href="/drive" target="_blank" rel="noreferrer"><MonitorPlay size={17}/> Explore in 3D <ArrowUpRight size={17}/></a></div><div className="ws-hero-bottom"><span><MapPin size={14}/> Palm Beach Road · Navi Mumbai</span><span>INTERACTIVE CONCEPT <span className="ws-hero-dot"/></span></div><span className="ws-hero-corner">A DIFFERENT<br/>POINT OF VIEW.</span></section>}

            <div className="ws-stat-grid"><button className="ws-stat" onClick={() => navigate('locations')}><span>Inventory locations <MapPin size={17}/></span><strong>{realSites.length.toString().padStart(2, '0')}</strong><small>{realSites.length ? 'Published to your workspace' : 'Awaiting verified inventory'}<ArrowUpRight size={15}/></small></button><button className="ws-stat" onClick={() => navigate('shortlist')}><span>Your shortlist <Bookmark size={17}/></span><strong>{shortlist.length.toString().padStart(2, '0')}</strong><small>Places with potential<ArrowUpRight size={15}/></small></button><button className="ws-stat" onClick={() => navigate('proposals')}><span>Campaign proposals <FileText size={17}/></span><strong>{proposals.length.toString().padStart(2, '0')}</strong><small>{proposals.length ? 'Your saved campaign briefs' : 'Your next campaign starts here'}<ArrowUpRight size={15}/></small></button><button className="ws-stat" onClick={() => navigate('traffic')}><span>Traffic connection <Signal size={17}/></span><strong className="ws-stat-connection">{trafficConnected ? 'Connected' : 'Not connected'}</strong><small>{trafficConnected ? 'View observations' : 'Awaiting a camera feed'}<ArrowUpRight size={15}/></small></button></div>
            <section><div className="ws-section-heading"><div><span className="ws-eyebrow">EXPLORE THE NETWORK</span><h2>{realSites.length ? 'Find your next landmark.' : 'A corridor of possibilities.'}</h2></div><button className="ws-text-button" onClick={() => navigate('locations')}>View all locations <ArrowRight size={17}/></button></div>{demoSites.length > 0 && !realSites.length && <p className="ws-section-note">Concept locations let you explore the experience. Verified inventory will appear here when added.</p>}{sites.length ? <div className="ws-site-grid">{(realSites.length ? realSites : demoSites).slice(0, 3).map(site => <SiteCard key={site.id} site={site} saved={shortlist.includes(site.id)} pending={pendingSites.includes(site.id)} onView={setDetail} onSave={site => void toggleSite(site)}/>)}</div> : <Empty icon={<MapPin size={25}/>} title="The network is taking shape">Published locations will appear here. You can explore the 3D concept while inventory is being added.</Empty>}</section>
            <section className="ws-next-step"><div className="ws-next-icon"><Waves size={26}/></div><div><h3>Big ideas deserve the right location.</h3><p>Save the sites you love and bring them together in one proposal.</p></div><button className="ws-button ws-button-outline" onClick={() => navigate('locations')}>Discover locations <ArrowRight size={17}/></button></section>
          </>}
          {(view === 'locations' || view === 'shortlist') && <><CatalogueDocuments admin={role === 'admin'}/>{FilterBar()}<div className="ws-results-heading"><p><strong>{filteredSites.length}</strong> {filteredSites.length === 1 ? 'location' : 'locations'}{view === 'shortlist' ? ' in your shortlist' : ' in this view'}{city !== 'all' && ` · ${city}`}</p><div className="ws-results-actions">{(search || city !== 'all' || format !== 'all' || inventoryFilter !== (view === 'shortlist' ? 'all' : 'actual')) && <button className="ws-text-button" onClick={clearFilters}>Reset filters <X size={13}/></button>}{view === 'shortlist' && savedSites.length > 0 && <button className="ws-text-button" onClick={openProposal}>Build a proposal <ArrowRight size={16}/></button>}</div></div>
            {filteredSites.some(s => s.isDemo) && <div className="ws-info-note"><Sparkles size={16}/><span>Concept locations are illustrative. Their dimensions and availability are not verified inventory.</span></div>}
            {!filteredSites.some(s => s.isDemo) && filteredSites.length > 0 && <p className="ws-inventory-note">Site photographs and source specifications. Current availability and final commercial terms are confirmed by the team.</p>}
            {filteredSites.length ? <div className="ws-site-grid ws-inventory-grid">{filteredSites.map(site => <SiteCard key={site.id} site={site} saved={shortlist.includes(site.id)} pending={pendingSites.includes(site.id)} onView={setDetail} onSave={site => void toggleSite(site)}/>)}</div> : <Empty icon={view === 'shortlist' ? <Bookmark size={26}/> : <Search size={26}/>} title={view === 'shortlist' && !savedSites.length ? 'Start with a location you love.' : 'No locations match this view.'} action={<button className="ws-button ws-button-outline" onClick={view === 'shortlist' && !savedSites.length ? () => navigate('locations') : clearFilters}>{view === 'shortlist' && !savedSites.length ? 'Explore locations' : 'Reset filters'}</button>}>{view === 'shortlist' && !savedSites.length ? 'Save locations using the bookmark icon. Your shortlist is kept with your account.' : realSites.length ? 'Try a different city, format, area or media code.' : 'Your administrator can import the supplied catalogue from Network admin.'}</Empty>}
          </>}

          {view === 'proposals' && <section className="ws-panel"><div className="ws-panel-heading"><h2>Your campaign briefs <span className="ws-count-badge">{proposals.length}</span></h2><span className="ws-muted">Saved to your account</span></div>{proposals.length ? <div className="ws-table-wrap"><table className="ws-table"><thead><tr><th>Campaign</th><th>Campaign dates</th><th>Locations</th><th>Budget</th><th>Status</th><th><span className="ws-sr-only">Open</span></th></tr></thead><tbody>{proposals.map(p => <tr key={p.id}><td><button className="ws-table-title" onClick={() => setProposalDetail(p)}>{p.title}</button><small>{p.company || 'Company not specified'}</small></td><td>{formatDate(p.startDate)}<small>to {formatDate(p.endDate)}</small></td><td>{p.siteIds?.length ?? '—'}</td><td>{formatMoney(p.budget)}</td><td><span className="ws-status-pill">{textStatus(p.status || 'Saved')}</span></td><td><button className="ws-icon-btn" onClick={() => setProposalDetail(p)} aria-label={`Open ${p.title}`}><ArrowUpRight size={18}/></button></td></tr>)}</tbody></table></div> : <Empty icon={<FileText size={28}/>} title="Your next campaign starts here." action={<button className="ws-button ws-button-primary" onClick={openProposal}><Plus size={17}/> Create a proposal</button>}>Bring your locations, dates and creative brief together. Save a proposal to start planning.</Empty>}<div className="ws-panel-footnote"><ShieldCheck size={14}/> A saved proposal is a campaign brief. It does not reserve inventory or confirm a booking.</div></section>}
          {view === 'traffic' && <>
            <div className={`ws-connection-banner${trafficConnected ? ' is-connected' : ''}`}><span className="ws-connection-icon"><Radio size={23}/></span><div><h3>{trafficConnected ? 'Traffic data is connected.' : hasObservations ? 'Historical observations are available.' : 'Ready when your cameras are.'}</h3><p>{trafficConnected ? `Observations are supplied by your connected feed.${traffic?.updatedAt ? ` Last update: ${new Date(traffic.updatedAt).toLocaleString('en-IN')}.` : ''}` : hasObservations ? 'No camera is currently reporting. The figures below show previously received observations in the selected window.' : 'Map a camera and connect its event feed to see observed traffic. No traffic estimates are shown as live data.'}</p></div><span className="ws-connection-status"><span/>{trafficConnected ? 'Connected' : 'Awaiting feed'}</span></div>
            <div className="ws-stat-grid ws-traffic-stats"><div className="ws-stat"><span>Observed vehicles <Gauge size={18}/></span><strong>{count(trafficTotal)}</strong><small>Reported observation period</small></div><div className="ws-stat"><span>Cars <Building2 size={18}/></span><strong>{count(traffic?.totals?.car)}</strong><small>From vehicle classifications</small></div><div className="ws-stat"><span>Two-wheelers <ArrowUpRight size={18}/></span><strong>{count(traffic?.totals?.motorcycle)}</strong><small>From vehicle classifications</small></div><div className="ws-stat"><span>Heavy vehicles <Video size={18}/></span><strong>{count(traffic?.totals?.truck != null || traffic?.totals?.bus != null ? (traffic?.totals?.truck || 0) + (traffic?.totals?.bus || 0) : null)}</strong><small>From vehicle classifications</small></div></div>
            <section className="ws-panel"><div className="ws-panel-heading"><div><h2>Traffic over time</h2><p>Vehicle observations, not advertising impressions.</p></div><span className="ws-outline-badge"><Clock3 size={13}/>{hasObservations ? 'Previous 24 hours' : 'Waiting for observations'}</span></div>{hasObservations && timeSeries.length ? <div className="ws-chart"><div className="ws-chart-bars">{timeSeries.map(b => { const max = Math.max(1, ...timeSeries.map(x => x.total)); return <div className="ws-chart-column" key={b.timestamp} title={`${new Date(b.timestamp).toLocaleString('en-IN')}: ${b.total} observed vehicle passages`}><span>{b.total.toLocaleString('en-IN')}</span><i style={{ height: `${b.total / max * 160}px` }}/><small>{new Date(b.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false })}</small></div>; })}</div>{traffic?.bucketsTruncated && <p className="ws-form-note">The chart shows a limited set of returned observations. Summary totals include all observations in the window.</p>}<p className="ws-form-note">Hourly totals of received observations. Missing reports are not filled with zero.</p></div> : <div className="ws-no-chart"><div className="ws-chart-grid"/><span className="ws-no-chart-icon"><Signal size={26}/></span><h3>No observations available</h3><p>Your first connected traffic events will build this view.</p></div>}</section>
            <section className="ws-panel"><div className="ws-panel-heading"><h2>Camera connections <span className="ws-count-badge">{cameras.length}</span></h2>{role === 'admin' && <button className="ws-text-button" onClick={() => { navigate('admin'); setAdminTab('cameras'); }}>Manage cameras <ArrowRight size={16}/></button>}</div>{cameras.length ? <CameraTable cameras={cameras} sites={sites}/> : <Empty icon={<Video size={25}/>} title="No cameras mapped yet">Camera mappings and their connection status will appear here. An administrator can add the first mapping.</Empty>}</section><div className="ws-info-note"><CircleHelp size={16}/><span>Traffic counts describe events detected by the connected system. They are not unique people, reach or verified views of a hoarding.</span></div>
          </>}
          {view === 'admin' && role === 'admin' && <>{adminTab === 'inventory' && <>{ImportControl()}<CatalogueDocuments admin/></>}<div className="ws-tabs"><button className={adminTab === 'inventory' ? 'is-active' : ''} onClick={() => setAdminTab('inventory')}><MapPin size={17}/> Inventory <span>{realSites.length}</span></button><button className={adminTab === 'bookings' ? 'is-active' : ''} onClick={() => setAdminTab('bookings')}><CalendarCheck size={17}/> Bookings</button><button className={adminTab === 'marketplace' ? 'is-active' : ''} onClick={() => setAdminTab('marketplace')}><Store size={17}/> Marketplace</button><button className={adminTab === 'cameras' ? 'is-active' : ''} onClick={() => setAdminTab('cameras')}><Video size={17}/> Camera mappings <span>{cameras.length}</span></button><button className={adminTab === 'enquiries' ? 'is-active' : ''} onClick={() => setAdminTab('enquiries')}><FileText size={17}/> Enquiries</button><button className={adminTab === 'opening' ? 'is-active' : ''} onClick={() => setAdminTab('opening')}><MonitorPlay size={17}/> Home opening</button></div>{adminTab === 'opening' ? <HeroPanel notify={showToast}/> : adminTab === 'enquiries' ? <EnquiryInbox/> : adminTab === 'bookings' ? <BookingInbox sites={realSites as unknown as AdminSite[]} notify={showToast}/> : adminTab === 'marketplace' ? <MarketplacePanel notify={showToast}/> : adminTab === 'inventory' ? <section className="ws-panel"><div className="ws-panel-heading"><div><h2>Actual inventory</h2><p>“Edit” changes the record. “Listing” manages its price, availability, photographs, mockup corners and 3D placement.</p></div><label className="ws-search ws-admin-search"><Search size={16}/><input aria-label="Find a location by name, area or media code" placeholder="Find by name or code…" value={adminSearch} onChange={e => setAdminSearch(e.target.value)}/>{adminSearch && <button type="button" aria-label="Clear search" onClick={() => setAdminSearch('')}><X size={15}/></button>}</label></div>{realSites.length ? <div className="ws-table-wrap"><table className="ws-table"><thead><tr><th>Location</th><th>Format</th><th>Size</th><th>Status</th><th>Rate / month</th><th/></tr></thead><tbody>{adminSites.map(s => <tr key={s.id}><td><strong>{s.area || s.name}</strong><small>{s.mediaCode ? `${s.mediaCode} · ` : ''}{s.city}</small></td><td>{s.format || '—'}</td><td>{dimensions(s)}</td><td><span className="ws-status-pill">{availability(s)}</span>{s.availabilityVerifiedAt && <small>checked {formatDate(s.availabilityVerifiedAt)}</small>}</td><td>{formatMoney(s.rate)}{s.rate != null && <small>{s.rateVerifiedAt ? `confirmed ${formatDate(s.rateVerifiedAt)}` : 'unverified'}</small>}</td><td><span className="ws-row-actions"><button className="ws-text-button" onClick={() => setManaging(s.id)}>Listing <ArrowUpRight size={14}/></button><button className="ws-text-button" onClick={() => editSite(s)}>Edit <ArrowUpRight size={14}/></button></span></td></tr>)}{!adminSites.length && <tr><td colSpan={6}>No location matches “{adminSearch}”.</td></tr>}</tbody></table></div> : <Empty icon={<Building2 size={27}/>} title="Add the first real location." action={<button className="ws-button ws-button-primary" onClick={() => editSite()}><Plus size={16}/> Add location</button>}>Concept sites stay separate from actual inventory. Add verified specifications, availability and imagery here.</Empty>}</section> : <section className="ws-panel"><div className="ws-panel-heading"><div><h2>Camera mappings</h2><p>Associate an external camera ID with an inventory location.</p></div></div>{cameras.length ? <CameraTable cameras={cameras} sites={sites}/> : <Empty icon={<Video size={27}/>} title="Connect the dots." action={<button className="ws-button ws-button-primary" onClick={() => { setFormError(''); setCameraOpen(true); }}><Plus size={16}/> Map a camera</button>}>A mapping identifies the source. Traffic appears after an event feed is connected and starts sending observations.</Empty>}<div className="ws-panel-footnote"><CircleHelp size={14}/> Mapping a camera does not connect a video stream or start analytics automatically.</div></section>}</>}
        </>}
        <footer className="ws-footer"><span>ADMedia <span>·</span> Made for the world outside.</span><span><span className="ws-footer-dot"/> Your ideas. A bigger canvas.</span></footer>
      </main>
    </div>
    {toast && <div className={`ws-toast${toastError ? ' ws-toast-error' : ''}`} role={toastError ? 'alert' : 'status'}>{toastError ? <CircleHelp size={19}/> : <CheckCircle2 size={19}/>}<span>{toast}</span><button onClick={() => setToast('')} aria-label="Dismiss notification"><X size={16}/></button></div>}
    {detail && <Dialog title={detail.name} eyebrow={detail.isDemo ? 'CONCEPT LOCATION' : `${detail.mediaCode ? `${detail.mediaCode} · ` : ''}${formatLabel(detail.format)} INVENTORY`} onClose={() => setDetail(null)} wide>
      <LocationGallery site={detail} key={detail.id}/>
      <div className="ws-dialog-body"><div className="ws-detail-heading"><p className="ws-detail-address"><MapPin size={17}/>{[detail.address, detail.area, detail.city].filter(Boolean).filter((value,index,values) => values.indexOf(value) === index).join(' · ')}</p><span className="ws-status-pill">{availability(detail)}</span></div>
        {detail.isDemo && <div className="ws-info-note"><Sparkles size={16}/><span>An illustrative concept location. Measurements and availability are not verified.</span></div>}
        <SiteSpecifications site={detail}/>{!detail.isDemo && <SiteProvenance site={detail}/>}
        <div className="ws-dialog-actions"><button className={`ws-button ${shortlist.includes(detail.id) ? 'ws-button-outline' : 'ws-button-primary'}`} onClick={() => void toggleSite(detail)} disabled={pendingSites.includes(detail.id)}>{shortlist.includes(detail.id) ? <Check size={17}/> : <Bookmark size={17}/>}{shortlist.includes(detail.id) ? 'Saved to shortlist' : 'Save to shortlist'}</button>{!detail.isDemo && detail.mediaCode && detail.status !== 'inactive' && <a className="ws-button ws-button-outline" href={`/explore/${encodeURIComponent(detail.mediaCode)}?view=tour`} target="_blank" rel="noreferrer"><MonitorPlay size={17}/> 3D tour and photo mockup <ExternalLink size={14}/></a>}<a className="ws-button ws-button-outline" href="/drive" target="_blank" rel="noreferrer"><MonitorPlay size={17}/> Explore concept in 3D <ExternalLink size={14}/></a>{detail.modelUrl && <a className="ws-text-button" href={`/model?url=${encodeURIComponent(detail.modelUrl)}`} target="_blank" rel="noreferrer">View site model <ExternalLink size={14}/></a>}</div>
        {!detail.isDemo && detail.rate == null && <p className="ws-source-note">Pricing is available on request. Saving a location does not reserve it.</p>}
      </div>
    </Dialog>}

    {proposalOpen && <Dialog title="Give your campaign a place." eyebrow="NEW PROPOSAL" onClose={() => !saving && setProposalOpen(false)} wide><form className="ws-dialog-body" onSubmit={submitProposal}><p className="ws-form-intro">Bring together your brief, dates and preferred locations. This saves a proposal without reserving inventory.</p><div className="ws-form-grid"><Field label="Campaign title"><input name="title" required maxLength={150} placeholder="e.g. The summer launch"/></Field><Field label="Company / brand"><input name="company" required maxLength={200} placeholder="Your company name"/></Field><Field label="Start date"><input name="startDate" type="date" required/></Field><Field label="End date"><input name="endDate" type="date" required/></Field><Field label="Indicative budget (₹)" hint="Optional. Final pricing is subject to availability."><input name="budget" type="number" min="0" step="1" placeholder="e.g. 250000"/></Field><Field label="Campaign brief" wide><textarea name="message" rows={3} maxLength={5000} placeholder="Your objective, audience and anything else we should know."/></Field></div><div className="ws-form-section-heading"><h3>Choose locations <span>{proposalSiteIds.length} selected</span></h3><button type="button" className="ws-text-button" onClick={() => setProposalSiteIds([...shortlist])}>Use my shortlist</button></div>{sites.length ? <div className="ws-location-checks">{sites.map(s => <label key={s.id} className={`ws-location-check${proposalSiteIds.includes(s.id) ? ' is-checked' : ''}`}><input type="checkbox" checked={proposalSiteIds.includes(s.id)} onChange={e => setProposalSiteIds(ids => e.target.checked ? [...ids, s.id] : ids.filter(id => id !== s.id))}/><MapPin size={17}/><span><strong>{s.name}</strong><small>{s.city} · {s.isDemo ? 'Concept location' : s.format || 'OOH'}</small></span>{s.isDemo && <span className="ws-outline-badge">Concept</span>}</label>)}</div> : <p className="ws-form-intro">No locations are available yet. An administrator must add inventory before a proposal can be saved.</p>}{proposalSiteIds.some(id => sites.find(s => s.id === id)?.isDemo) && <p className="ws-form-note">This brief includes concept locations. It is an exploration request, not a confirmed media plan.</p>}{formError && <div className="ws-form-error" role="alert">{formError}</div>}<div className="ws-dialog-actions ws-dialog-actions-end"><button type="button" className="ws-button ws-button-outline" onClick={() => setProposalOpen(false)} disabled={saving}>Cancel</button><button className="ws-button ws-button-primary" disabled={saving || !sites.length}>{saving ? <LoaderCircle size={17} className="ws-spin"/> : <FileText size={17}/>} {saving ? 'Saving proposal…' : 'Save proposal'}</button></div></form></Dialog>}
    {proposalDetail && <Dialog title={proposalDetail.title} eyebrow="CAMPAIGN BRIEF" onClose={() => setProposalDetail(null)}><div className="ws-dialog-body"><div className="ws-detail-specs"><div><small>Company</small><strong>{proposalDetail.company || 'Not specified'}</strong></div><div><small>Status</small><strong>{textStatus(proposalDetail.status || 'Saved')}</strong></div><div><small>Start date</small><strong>{formatDate(proposalDetail.startDate)}</strong></div><div><small>End date</small><strong>{formatDate(proposalDetail.endDate)}</strong></div><div><small>Budget</small><strong>{formatMoney(proposalDetail.budget)}</strong></div><div><small>Saved on</small><strong>{formatDate(proposalDetail.createdAt)}</strong></div></div><h3 className="ws-detail-subtitle">Selected locations</h3><ul className="ws-proposal-sites">{proposalDetail.siteIds?.map(id => <li key={id}><MapPin size={15}/>{sites.find(s => s.id === id)?.name || 'Location no longer listed'}{sites.find(s => s.id === id)?.isDemo && <span className="ws-outline-badge">Concept</span>}</li>)}</ul><h3 className="ws-detail-subtitle">Campaign brief</h3><p className="ws-brief-text">{proposalDetail.message || 'No additional brief provided.'}</p><div className="ws-info-note"><CircleHelp size={16}/><span>This proposal does not reserve inventory or confirm a booking.</span></div></div></Dialog>}
    {managedSite && <SiteManager site={managedSite as unknown as AdminSite} onClose={() => setManaging(null)} onSaved={updated => setSites(current => current.map(item => item.id === updated.id ? { ...item, ...(updated as unknown as Site) } : item))} notify={showToast}/>}
    {siteEditor && <Dialog title={siteEditor.id ? 'Update your location.' : 'Add a place to the network.'} eyebrow="LOCATION RECORD" onClose={() => !saving && !uploading && setSiteEditor(null)} wide><form className="ws-dialog-body" onSubmit={saveSite}><div className="ws-form-grid">{(['name', 'city', 'address', 'width', 'height', 'elevation', 'facing', 'lat', 'lng', 'rate', 'imageUrl', 'modelUrl'] as const).map(key => { const numeric = ['width', 'height', 'elevation', 'lat', 'lng', 'rate'].includes(key); const labels: Record<string, string> = { name: 'Location name', city: 'City', address: 'Address', width: 'Width (ft)', height: 'Height (ft)', elevation: 'Elevation (ft)', facing: 'Facing direction', lat: 'Latitude', lng: 'Longitude', rate: 'Monthly rate (₹)', imageUrl: 'Site image URL', modelUrl: '3D model URL' }; return <Field key={key} label={labels[key]} wide={key === 'address'} hint={key === 'imageUrl' || key === 'modelUrl' ? 'Optional. Enter an HTTPS URL or upload a file below.' : undefined}><input value={siteEditor.draft[key]} onChange={e => setSiteEditor({ ...siteEditor, draft: { ...siteEditor.draft, [key]: e.target.value } })} type={numeric ? 'number' : 'text'} step={numeric ? 'any' : undefined} min={key === 'lat' ? -90 : key === 'lng' ? -180 : key === 'width' || key === 'height' ? 0.01 : numeric ? 0 : undefined} max={key === 'lat' ? 90 : key === 'lng' ? 180 : key === 'width' || key === 'height' ? 500 : key === 'elevation' ? 1000 : key === 'rate' ? 10000000000 : undefined} required={['name', 'city', 'address'].includes(key)} maxLength={numeric ? undefined : key === 'name' ? 150 : key === 'city' ? 100 : key === 'address' ? 500 : key === 'facing' ? 80 : 2000}/></Field>; })}<div className="ws-upload-row"><div><strong>Upload location assets</strong><small>JPG, PNG or WebP images · GLB models · up to 25 MB</small></div>{(['imageUrl', 'modelUrl'] as const).map(field => <label key={field} className={`ws-button ws-button-outline ws-upload-button${uploading ? ' is-disabled' : ''}`}>{uploading === field ? <LoaderCircle size={15} className="ws-spin"/> : <Upload size={15}/>}{uploading === field ? 'Uploading…' : field === 'imageUrl' ? 'Upload image' : 'Upload 3D model'}<input className="ws-sr-only" type="file" aria-label={field === 'imageUrl' ? 'Upload location image' : 'Upload GLB model'} accept={field === 'imageUrl' ? 'image/jpeg,image/png,image/webp' : '.glb'} disabled={Boolean(uploading) || saving} onChange={e => { void uploadAsset(e.target.files?.[0], field); e.target.value = ''; }}/></label>)}</div><Field label="Media format"><select value={siteEditor.draft.format} onChange={e => setSiteEditor({ ...siteEditor, draft: { ...siteEditor.draft, format: e.target.value } })}><option value="digital">Digital</option><option value="static">Static</option><option value="unipole">Unipole</option><option value="transit">Train media</option><option value="station">Station</option><option value="activation">Promotion space</option><option value="street">Bus shelter &amp; street</option><option value="other">Other</option></select></Field><Field label="Availability"><select value={siteEditor.draft.status} onChange={e => setSiteEditor({ ...siteEditor, draft: { ...siteEditor.draft, status: e.target.value } })}><option value="unconfirmed">Unconfirmed</option><option value="available">Available</option><option value="booked">Booked</option><option value="maintenance">Maintenance</option><option value="inactive">Inactive</option></select></Field></div>{formError && <div className="ws-form-error" role="alert">{formError}</div>}<div className="ws-dialog-actions ws-dialog-actions-end"><button type="button" className="ws-button ws-button-outline" disabled={saving || Boolean(uploading)} onClick={() => setSiteEditor(null)}>Cancel</button><button className="ws-button ws-button-primary" disabled={saving || Boolean(uploading)}>{saving ? <LoaderCircle size={17} className="ws-spin"/> : <Check size={17}/>} Save location</button></div></form></Dialog>}
    {ownerOpen && <Dialog title="Set up owner access." eyebrow="ACCOUNT SETTINGS" onClose={() => !saving && setOwnerOpen(false)}><form className="ws-dialog-body" onSubmit={claimOwner}><p className="ws-form-intro">Enter your private, single-use setup code to enable inventory and camera administration for this account.</p><Field label="Owner setup code"><input name="key" type="password" required minLength={20} maxLength={500} autoComplete="off" placeholder="Enter your setup code"/></Field>{formError && <div className="ws-form-error" role="alert">{formError}</div>}<div className="ws-dialog-actions ws-dialog-actions-end"><button className="ws-button ws-button-outline" type="button" disabled={saving} onClick={() => setOwnerOpen(false)}>Cancel</button><button className="ws-button ws-button-primary" disabled={saving}>{saving ? <LoaderCircle size={17} className="ws-spin"/> : <ShieldCheck size={17}/>} Enable owner access</button></div></form></Dialog>}
    {cameraOpen && <Dialog title="Map a camera." eyebrow="TRAFFIC CONNECTIONS" onClose={() => !saving && setCameraOpen(false)}><form className="ws-dialog-body" onSubmit={saveCamera}><p className="ws-form-intro">Connect a camera identifier to a verified location. Your ingestion service must send observations for traffic data to appear.</p><div className="ws-form-grid ws-form-grid-single"><Field label="Camera name"><input name="name" required maxLength={150} placeholder="e.g. Northbound approach"/></Field><Field label="Inventory location"><select name="siteId" required defaultValue=""><option value="" disabled>Select a location</option>{realSites.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field><Field label="External camera ID" hint="The identifier used by your traffic data source. No passwords or stream credentials."><input name="externalId" required maxLength={100} pattern="[a-zA-Z0-9._:\-]+" title="Use letters, numbers, dots, underscores, colons or hyphens." placeholder="e.g. CAM-PBR-001"/></Field></div>{!realSites.length && <div className="ws-info-note"><CircleHelp size={16}/><span>Add an actual inventory location before mapping a camera.</span></div>}{formError && <div className="ws-form-error" role="alert">{formError}</div>}<div className="ws-dialog-actions ws-dialog-actions-end"><button type="button" className="ws-button ws-button-outline" disabled={saving} onClick={() => setCameraOpen(false)}>Cancel</button><button className="ws-button ws-button-primary" disabled={saving || !realSites.length}>{saving ? <LoaderCircle size={17} className="ws-spin"/> : <Plus size={17}/>} Map camera</button></div></form></Dialog>}
  </div>;
}
function CameraTable({ cameras, sites }: { cameras: Camera[]; sites: Site[] }) {
  return <div className="ws-table-wrap"><table className="ws-table"><thead><tr><th>Camera</th><th>Location</th><th>External ID</th><th>Connection</th><th>Last observation</th></tr></thead><tbody>{cameras.map(c => { const connected = c.connected === true || c.status === 'connected' || c.status === 'active'; return <tr key={c.id}><td><span className="ws-camera-name"><Video size={17}/><strong>{c.name}</strong></span></td><td>{sites.find(s => s.id === c.siteId)?.name || 'Unmapped'}</td><td><code>{c.externalId || '—'}</code></td><td><span className={`ws-status-pill${connected ? ' is-connected' : ' is-waiting'}`}><span/>{connected ? 'Connected' : 'Awaiting feed'}</span></td><td>{c.lastCapturedAt || c.lastEventAt || c.lastSeenAt ? new Date(c.lastCapturedAt || c.lastEventAt || c.lastSeenAt || '').toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'No events received'}</td></tr>; })}</tbody></table></div>;
}
