'use client';
// The ways to look at one site: the 3D tour, the real-photo mockup and Street View.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Box, Download, ExternalLink, Eye, ImageIcon, Upload, X } from 'lucide-react';
import { googleMaps } from './MapView';
import { applyHomography, artworkFit, codeOf, cssMatrix, homography, quadIsUsable, sizeLabel, titleOf, type MarketConfig, type PublicPhoto, type PublicSite, type Quad } from './model';
import { CREATIVE_TYPES, creativeActions, useCreative, type Creative } from './store';

// ---------------------------------------------------------------------------
// Artwork picker shared by the tour and the mockup
// ---------------------------------------------------------------------------
/** Pixel size of the visitor's artwork, read on this device. */
function useCreativeSize(creative: Creative) {
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  useEffect(() => {
    setSize(null);
    if (!creative) return;
    let live = true;
    if (creative.kind === 'image') {
      const image = new Image();
      image.onload = () => { if (live && image.naturalWidth) setSize({ width: image.naturalWidth, height: image.naturalHeight }); };
      image.src = creative.url;
    } else {
      const video = document.createElement('video');
      video.preload = 'metadata'; video.muted = true;
      video.onloadedmetadata = () => { if (live && video.videoWidth) setSize({ width: video.videoWidth, height: video.videoHeight }); };
      video.src = creative.url;
    }
    return () => { live = false; };
  }, [creative]);
  return size;
}
export function CreativeBar({ site }: { site?: PublicSite }) {
  const creative = useCreative(), size = useCreativeSize(creative);
  const [error, setError] = useState('');
  const fit = site && size ? artworkFit(site.width, site.height, size.width, size.height) : null;
  const screen = site?.format === 'digital' && site.resolution ? ` The catalogue lists this screen at ${site.resolution}.` : '';
  return <div className="mk-creative-wrap">
    <div className="mk-creative">
      <div className="mk-creative-thumb" aria-hidden="true">{creative ? creative.kind === 'video' ? <video src={creative.url} muted playsInline preload="metadata"/> : <img src={creative.url} alt=""/> : <ImageIcon size={18}/>}</div>
      <div className="mk-creative-copy"><strong>{creative ? creative.file.name : 'Preview your own artwork'}</strong><span>{error || (creative ? 'Shown in the 3D tour and on the site photograph. It stays on this device.' : 'Add an image or video to see it on this site. It stays on this device and is never uploaded.')}</span></div>
      <label className="mk-button mk-button-outline mk-upload"><Upload size={16}/>{creative ? 'Replace' : 'Add artwork'}<input type="file" accept={CREATIVE_TYPES} onChange={event => { const file = event.target.files?.[0]; event.target.value = ''; if (file) setError(creativeActions.set(file) ?? ''); }}/></label>
      {creative && <button type="button" className="mk-icon-button" aria-label="Remove artwork" onClick={() => { creativeActions.set(null); setError(''); }}><X size={18}/></button>}
    </div>
    {site && fit && size && <p className="mk-creative-fit" data-ok={fit.matches} role="status">{fit.matches
      ? <>Your artwork ({size.width} × {size.height} px) matches the shape of this face — {fit.face}, {sizeLabel(site)}.{screen}</>
      : <>This face is <strong>{fit.face}</strong> ({sizeLabel(site)}) and your artwork is <strong>{fit.artwork}</strong> ({size.width} × {size.height} px). Fill crops about {fit.croppedPercent}% of it; Fit shows all of it with bars. A {fit.face} version would use the whole face.{screen}</>}</p>}
  </div>;
}

// ---------------------------------------------------------------------------
// 3D tour (a self-contained page in an iframe, loaded only when asked for)
// ---------------------------------------------------------------------------
export type TourFacts = Array<[string, string, string | undefined]>;
export function TourFrame({ site, onFacts, onFallback }: { site: PublicSite; onFacts: (facts: TourFacts, headingSource: string) => void; onFallback: () => void }) {
  const frame = useRef<HTMLIFrameElement>(null), host = useRef<HTMLDivElement>(null);
  const creative = useCreative();
  const [started, setStarted] = useState(false), [ready, setReady] = useState(false), [failed, setFailed] = useState('');
  const callbacks = useRef({ onFacts, onFallback }); callbacks.current = { onFacts, onFallback };
  const current = useRef<Creative>(creative); current.current = creative;
  const fromTour = useRef<File | null>(null);
  const send = useCallback((message: Record<string, unknown>) => frame.current?.contentWindow?.postMessage(message, location.origin), []);
  useEffect(() => {
    const listener = (event: MessageEvent) => {
      if (event.origin !== location.origin || event.source !== frame.current?.contentWindow || !event.data) return;
      const data = event.data as { type?: string; facts?: TourFacts; headingSource?: string; file?: unknown; reason?: string };
      if (data.type === 'ad-tour-ready') { setReady(true); if (current.current) send({ type: 'ad-tour-creative', file: current.current.file }); }
      if (data.type === 'ad-tour-insights' && Array.isArray(data.facts)) callbacks.current.onFacts(data.facts, data.headingSource ?? '');
      if (data.type === 'ad-tour-fallback') { setFailed(data.reason ?? 'unavailable'); callbacks.current.onFallback(); }
      // Artwork chosen inside the tour becomes the visitor's artwork everywhere on the page.
      if (data.type === 'ad-tour-creative-file') { fromTour.current = data.file instanceof File ? data.file : null; creativeActions.set(fromTour.current); }
    };
    addEventListener('message', listener);
    return () => removeEventListener('message', listener);
  }, [send]);
  useEffect(() => { if (ready && creative?.file !== fromTour.current) { fromTour.current = creative?.file ?? null; send({ type: 'ad-tour-creative', file: creative?.file ?? null }); } }, [creative, ready, send]);
  useEffect(() => {
    const node = host.current; if (!node || !started) return;
    const observer = new IntersectionObserver(entries => send({ type: 'ad-tour-visible', visible: entries.some(entry => entry.isIntersecting) }), { threshold: 0.05 });
    observer.observe(node); return () => observer.disconnect();
  }, [started, send]);
  const poster = site.photos[0];
  return <div className="mk-tour" ref={host}>
    {started ? <iframe ref={frame} src={`/tour/index.html?code=${encodeURIComponent(codeOf(site))}`} title={`Approximate 3D view of ${titleOf(site)}`} allow="autoplay; fullscreen"/>
      : <div className="mk-tour-poster">{poster && <img src={poster.url} alt="" loading="lazy"/>}<div>
        <span className="mk-eyebrow"><i/>3D SITE TOUR</span><h3>See the approach, the scale and the light.</h3>
        <p>Drive up to it, stand under it, or look from the air. Change the time of day and the weather, and put your artwork on the face.</p>
        <button type="button" className="mk-button" onClick={() => setStarted(true)}><Box size={17}/>Enter the 3D tour</button>
        <small>An approximate scene built from the inventory record and open map data — not a survey or a photograph.</small></div></div>}
    {started && failed && <p className="mk-tour-note" role="status">{failed === 'webgl' ? '3D is not supported on this device. The photographs, the mockup and the map show the same site.' : 'The 3D view could not be shown. The photographs, the mockup and the map show the same site.'}</p>}
    {started && <a className="mk-tour-full" href={`/tour/index.html?code=${encodeURIComponent(codeOf(site))}`} target="_blank" rel="noopener noreferrer"><ExternalLink size={14}/>Full screen</a>}
  </div>;
}

// ---------------------------------------------------------------------------
// Real-photo mockup: the visitor's artwork fitted to the display in a supplied site photograph
// ---------------------------------------------------------------------------
const FACE_WIDTH = 1000;
function faceAspect(site: PublicSite, quad: Quad, naturalAspect: number): number {
  if (site.width && site.height) return site.width / site.height;
  // No catalogue size: estimate the shape from the marked corners in image space.
  const width = (Math.hypot(quad[1][0] - quad[0][0], (quad[1][1] - quad[0][1]) / naturalAspect) + Math.hypot(quad[2][0] - quad[3][0], (quad[2][1] - quad[3][1]) / naturalAspect)) / 2;
  const height = (Math.hypot(quad[3][0] - quad[0][0], (quad[3][1] - quad[0][1]) / naturalAspect) + Math.hypot(quad[2][0] - quad[1][0], (quad[2][1] - quad[1][1]) / naturalAspect)) / 2;
  return Math.max(0.2, Math.min(6, width / Math.max(1e-6, height)));
}
function drawPlaceholder(canvas: HTMLCanvasElement, site: PublicSite) {
  const context = canvas.getContext('2d')!, { width, height } = canvas, unit = Math.min(width, height);
  const gradient = context.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, '#ef562b'); gradient.addColorStop(0.5, '#dd3981'); gradient.addColorStop(1, '#7a45c2');
  context.fillStyle = gradient; context.fillRect(0, 0, width, height);
  context.fillStyle = '#fff'; context.textAlign = 'center'; context.textBaseline = 'middle';
  let size = unit * 0.15; context.font = `700 ${size}px Manrope, "DM Sans", Arial, sans-serif`;
  while (context.measureText('YOUR BRAND HERE').width > width * 0.84 && size > 10) { size *= 0.92; context.font = `700 ${size}px Manrope, "DM Sans", Arial, sans-serif`; }
  context.fillText('YOUR BRAND HERE', width / 2, height * 0.47);
  if (site.width != null && site.height != null) { context.globalAlpha = 0.9; context.font = `500 ${Math.max(12, size * 0.36)}px "DM Sans", Arial, sans-serif`; context.fillText(`${site.width} × ${site.height} ft`, width / 2, height * 0.47 + size * 0.95); context.globalAlpha = 1; }
}
/** Draw `face` into `context` so that its corners land on `corners` (pixels), using small affine triangles. */
function drawWarped(context: CanvasRenderingContext2D, face: HTMLCanvasElement, corners: [number, number][]) {
  const h = homography([[0, 0], [face.width, 0], [face.width, face.height], [0, face.height]], corners);
  if (!h) return;
  const steps = 28;
  const triangle = (s: [number, number][], d: [number, number][]) => {
    const den = s[0][0] * (s[1][1] - s[2][1]) + s[1][0] * (s[2][1] - s[0][1]) + s[2][0] * (s[0][1] - s[1][1]);
    if (Math.abs(den) < 1e-9) return;
    const solve = (i: 0 | 1) => [
      (d[0][i] * (s[1][1] - s[2][1]) + d[1][i] * (s[2][1] - s[0][1]) + d[2][i] * (s[0][1] - s[1][1])) / den,
      (d[0][i] * (s[2][0] - s[1][0]) + d[1][i] * (s[0][0] - s[2][0]) + d[2][i] * (s[1][0] - s[0][0])) / den,
      (d[0][i] * (s[1][0] * s[2][1] - s[2][0] * s[1][1]) + d[1][i] * (s[2][0] * s[0][1] - s[0][0] * s[2][1]) + d[2][i] * (s[0][0] * s[1][1] - s[1][0] * s[0][1])) / den,
    ];
    const [a, c, e] = solve(0), [b, dd, f] = solve(1);
    // Grow the clip a little so neighbouring triangles overlap and no seams show.
    const cx = (d[0][0] + d[1][0] + d[2][0]) / 3, cy = (d[0][1] + d[1][1] + d[2][1]) / 3;
    context.save(); context.beginPath();
    d.forEach(([x, y], index) => { const px = x + (x - cx) * 0.03 + Math.sign(x - cx) * 0.6, py = y + (y - cy) * 0.03 + Math.sign(y - cy) * 0.6; if (index) context.lineTo(px, py); else context.moveTo(px, py); });
    context.closePath(); context.clip(); context.setTransform(a, b, c, dd, e, f); context.drawImage(face, 0, 0); context.restore();
  };
  for (let row = 0; row < steps; row++) for (let column = 0; column < steps; column++) {
    const x0 = face.width * column / steps, x1 = face.width * (column + 1) / steps, y0 = face.height * row / steps, y1 = face.height * (row + 1) / steps;
    const p = (x: number, y: number) => applyHomography(h, x, y);
    triangle([[x0, y0], [x1, y0], [x1, y1]], [p(x0, y0), p(x1, y0), p(x1, y1)]);
    triangle([[x0, y0], [x1, y1], [x0, y1]], [p(x0, y0), p(x1, y1), p(x0, y1)]);
  }
}

export function PhotoMockup({ site }: { site: PublicSite }) {
  const photos = useMemo(() => site.photos.filter((photo): photo is PublicPhoto & { quad: Quad } => quadIsUsable(photo.quad)), [site.photos]);
  const creative = useCreative();
  const [index, setIndex] = useState(0), [fit, setFit] = useState<'fill' | 'fit'>('fill'), [original, setOriginal] = useState(false), [busy, setBusy] = useState(false), [note, setNote] = useState('');
  const [box, setBox] = useState({ width: 0, height: 0 }), [natural, setNatural] = useState({ width: 4, height: 3 });
  const stage = useRef<HTMLDivElement>(null), image = useRef<HTMLImageElement>(null), media = useRef<HTMLImageElement | HTMLVideoElement | null>(null), placeholder = useRef<HTMLCanvasElement>(null);
  const photo = photos[Math.min(index, photos.length - 1)];
  useEffect(() => {
    const node = stage.current; if (!node) return;
    const observer = new ResizeObserver(() => setBox({ width: node.clientWidth, height: node.clientHeight }));
    observer.observe(node); return () => observer.disconnect();
  }, [photo?.url]);
  const aspect = photo ? faceAspect(site, photo.quad, natural.width / natural.height) : 1;
  const faceHeight = Math.round(FACE_WIDTH / aspect);
  const matrix = photo && box.width ? cssMatrix(FACE_WIDTH, faceHeight, photo.quad.map(([x, y]) => [x * box.width, y * box.height] as [number, number])) : null;
  // The placeholder canvas only exists once the face has been laid out, so the drawing waits for that too.
  const laidOut = matrix !== null;
  useEffect(() => { if (!creative && laidOut && placeholder.current) { const draw = () => placeholder.current && drawPlaceholder(placeholder.current, site); draw(); void document.fonts?.ready.then(draw); } }, [creative, site, faceHeight, laidOut, photo?.url]);

  async function save() {
    const picture = image.current; if (!picture || !photo || busy) return;
    setBusy(true); setNote('');
    try {
      const canvas = document.createElement('canvas'); canvas.width = picture.naturalWidth; canvas.height = picture.naturalHeight;
      const context = canvas.getContext('2d')!; context.drawImage(picture, 0, 0);
      const face = document.createElement('canvas'); face.width = 1400; face.height = Math.round(1400 / aspect);
      const faceContext = face.getContext('2d')!; faceContext.fillStyle = '#050607'; faceContext.fillRect(0, 0, face.width, face.height);
      const source = media.current;
      if (creative && source) {
        const sw = source instanceof HTMLVideoElement ? source.videoWidth : source.naturalWidth, sh = source instanceof HTMLVideoElement ? source.videoHeight : source.naturalHeight;
        if (!sw || !sh) throw new Error('artwork');
        const scale = fit === 'fill' ? Math.max(face.width / sw, face.height / sh) : Math.min(face.width / sw, face.height / sh);
        faceContext.drawImage(source, (face.width - sw * scale) / 2, (face.height - sh * scale) / 2, sw * scale, sh * scale);
      } else drawPlaceholder(face, site);
      drawWarped(context, face, photo.quad.map(([x, y]) => [x * canvas.width, y * canvas.height] as [number, number]));
      context.setTransform(1, 0, 0, 1, 0, 0);
      const bar = Math.max(30, Math.round(canvas.height * 0.05));
      context.fillStyle = 'rgba(16,26,34,.84)'; context.fillRect(0, canvas.height - bar, canvas.width, bar);
      context.fillStyle = '#fff'; context.textBaseline = 'middle'; context.font = `600 ${Math.round(bar * 0.4)}px "DM Sans", Arial, sans-serif`;
      context.fillText(`${site.mediaCode || site.name} · Artwork mockup on a supplied site photograph · AD Media OOH`, bar * 0.4, canvas.height - bar / 2, canvas.width - bar * 0.8);
      const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.92));
      if (!blob) throw new Error('export');
      const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = `${codeOf(site).replace(/[^a-zA-Z0-9-]/g, '-')}-mockup.jpg`; link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 4000);
    } catch { setNote('The image could not be saved on this device.'); }
    finally { setBusy(false); }
  }

  if (!photo) return <div className="mk-mockup-empty"><ImageIcon size={26}/><h3>No marked-up photograph yet</h3><p>{site.photos.length ? 'The team has not marked the display in this site’s photographs, so artwork cannot be fitted to them yet. The 3D tour shows your artwork at the catalogue size.' : 'No photograph was supplied for this site. The 3D tour shows your artwork at the catalogue size.'}</p></div>;
  return <div className="mk-mockup">
    <div className="mk-mockup-stage" ref={stage}>
      <img ref={image} src={photo.url} alt={`Site photograph of ${titleOf(site)}`} onLoad={event => { setNatural({ width: event.currentTarget.naturalWidth, height: event.currentTarget.naturalHeight }); setBox({ width: stage.current?.clientWidth ?? 0, height: stage.current?.clientHeight ?? 0 }); }}/>
      {matrix && <div className="mk-mockup-face" data-fit={fit} style={{ width: FACE_WIDTH, height: faceHeight, transform: matrix, visibility: original ? 'hidden' : 'visible' }} aria-hidden="true">
        {creative ? creative.kind === 'video' ? <video ref={node => { media.current = node; }} src={creative.url} muted loop autoPlay playsInline/> : <img ref={node => { media.current = node; }} src={creative.url} alt=""/> : <canvas ref={placeholder} width={FACE_WIDTH} height={faceHeight}/>}
      </div>}
      <span className="mk-mockup-badge">{original ? 'Original photograph' : photo.quadStatus === 'confirmed' ? 'Artwork mockup' : 'Artwork mockup · draft alignment'}</span>
    </div>
    <div className="mk-mockup-tools">
      {photos.length > 1 && <div className="mk-mockup-thumbs" role="group" aria-label="Choose a photograph">{photos.map((item, i) => <button type="button" key={item.url} aria-pressed={i === index} aria-label={`Photograph ${i + 1}`} onClick={() => setIndex(i)}><img src={item.thumb || item.url} alt="" loading="lazy"/></button>)}</div>}
      <div className="mk-seg" role="group" aria-label="How the artwork fits the face"><button type="button" aria-pressed={fit === 'fill'} onClick={() => setFit('fill')}>Fill</button><button type="button" aria-pressed={fit === 'fit'} onClick={() => setFit('fit')}>Fit</button></div>
      <button type="button" className="mk-button mk-button-outline" aria-pressed={original} onClick={() => setOriginal(value => !value)}><Eye size={16}/>{original ? 'Show mockup' : 'Show original'}</button>
      <button type="button" className="mk-button mk-button-outline" onClick={() => void save()} disabled={busy}><Download size={16}/>{busy ? 'Saving…' : 'Save image'}</button>
    </div>
    <p className="mk-fineprint">{note || `Your artwork is fitted to the display in a photograph from the supplied catalogue. ${photo.quadStatus === 'confirmed' ? 'The display corners were confirmed by AD Media.' : 'The display corners are a draft marking and may be a little off.'} Objects in front of the display are covered, and the photograph’s lighting is not applied to the artwork.`}</p>
  </div>;
}

// ---------------------------------------------------------------------------
// Street View: real imagery from Google when a key is configured, a link out otherwise
// ---------------------------------------------------------------------------
function bearing(from: { lat: number; lng: number }, to: { lat: number; lng: number }) {
  const rad = Math.PI / 180, dLng = (to.lng - from.lng) * rad;
  const y = Math.sin(dLng) * Math.cos(to.lat * rad), x = Math.cos(from.lat * rad) * Math.sin(to.lat * rad) - Math.sin(from.lat * rad) * Math.cos(to.lat * rad) * Math.cos(dLng);
  return (Math.atan2(y, x) / rad + 360) % 360;
}
export function StreetView({ site, config }: { site: PublicSite; config: MarketConfig | null }) {
  const host = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<'idle' | 'loading' | 'shown' | 'none' | 'error'>('idle');
  const key = config?.map.googleMapsKey ?? null;
  const link = site.lat != null && site.lng != null ? `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${site.lat},${site.lng}` : null;
  useEffect(() => {
    if (!key || site.lat == null || site.lng == null || !host.current) return;
    let cancelled = false; const pin = { lat: site.lat, lng: site.lng };
    setState('loading');
    (async () => {
      const g = await googleMaps(key);
      const { StreetViewService, StreetViewPanorama } = await g.maps.importLibrary!('streetView');
      // Nearest outdoor panorama within 150 m of the source pin. No result means no coverage there.
      const found = await new StreetViewService().getPanorama({ location: pin, radius: 150, preference: 'nearest', sources: ['outdoor'] }).catch(() => null);
      if (cancelled || !host.current) return;
      const location = found?.data?.location;
      if (!location?.pano) { setState('none'); return; }
      const from = { lat: location.latLng.lat(), lng: location.latLng.lng() };
      new StreetViewPanorama(host.current, { pano: location.pano, pov: { heading: bearing(from, pin), pitch: 8 }, zoom: 0, addressControl: false, fullscreenControl: true, motionTracking: false, motionTrackingControl: false, showRoadLabels: true });
      setState('shown');
    })().catch(() => { if (!cancelled) setState('error'); });
    return () => { cancelled = true; };
  }, [key, site.lat, site.lng]);
  if (!link) return <div className="mk-mockup-empty"><h3>No map pin for this site</h3><p>Street View needs a confirmed location. The team can share the exact position when you enquire.</p></div>;
  return <div className="mk-street">
    {key && <div className="mk-street-canvas" ref={host} hidden={state !== 'shown' && state !== 'loading'} aria-label="Google Street View near this site"/>}
    {(!key || state === 'none' || state === 'error') && <div className="mk-mockup-empty">
      <h3>{state === 'none' ? 'No Street View imagery near this pin' : state === 'error' ? 'Street View could not be loaded' : 'See the street on Google Maps'}</h3>
      <p>{state === 'none' ? 'Google has no outdoor panorama within 150 m of the source pin.' : 'Street View opens in Google Maps at this site’s source pin. Imagery dates vary, so the display you see there may differ from today.'}</p>
      <a className="mk-button" href={link} target="_blank" rel="noopener noreferrer">Open Street View<ExternalLink size={15}/></a></div>}
    {key && state === 'shown' && <p className="mk-fineprint">Google Street View imagery nearest to the source pin, turned towards it. Imagery dates vary and the pin is unverified, so the display may not be in view. <a href={link} target="_blank" rel="noopener noreferrer">Open in Google Maps</a></p>}
  </div>;
}
