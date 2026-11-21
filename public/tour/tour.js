// AD Media site tour: loads one listed site, builds an approximate scene around its
// map pin and lets a visitor look at it from the road, the footpath and the air.
//
// Honesty rules enforced here:
//  * the display is drawn at the catalogue size; nothing about the site is invented;
//  * direction and mounting height are used only when supplied, otherwise an estimate
//    or an assumption is used and labelled on screen and in "What is real in this view";
//  * a visitor's artwork never leaves the device.
import * as THREE from 'three';
import * as geo from './geo.js';
import { canvasToTexture, createWorld, placeholderCanvas, slotCanvas, toWorld } from './scene.js';

const $ = id => document.getElementById(id);
const app = $('app'), stage = $('stage');
const params = new URLSearchParams(location.search);
const code = (params.get('code') || '').trim();
const embedded = window.parent !== window;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const post = message => { if (embedded) parent.postMessage(message, location.origin); };
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const todayIST = () => new Date(Date.now() + geo.IST_OFFSET_MINUTES * 60000).toISOString().slice(0, 10);
const nowMinutesIST = () => { const d = new Date(Date.now() + geo.IST_OFFSET_MINUTES * 60000); return d.getUTCHours() * 60 + d.getUTCMinutes(); };
const SAMPLES = [
  { id: 'aster', label: 'Sample: automotive', image: '/experience/assets/campaigns/aster.jpg', video: '/experience/assets/campaigns/aster.mp4' },
  { id: 'tideline', label: 'Sample: living', image: '/experience/assets/campaigns/tideline.jpg', video: '/experience/assets/campaigns/tideline.mp4' },
  { id: 'daybreak', label: 'Sample: lifestyle', image: '/experience/assets/campaigns/daybreak.jpg', video: '/experience/assets/campaigns/daybreak.mp4' },
];

const state = {
  site: null, config: null, context: null, placement: null, clearance: 0, clearanceSource: 'assumed',
  mode: 'aerial', weather: 'clear', date: todayIST(), minutes: 14 * 60 + 30, sunTimes: null,
  drive: { s: 0, speed: 50, playing: !reducedMotion.matches, yaw: 0, pitch: 0 },
  walk: { distance: 55, yaw: 0, pitch: 0 },
  aerial: { azimuth: 0.55, polar: 0.98, radius: 150, auto: !reducedMotion.matches, direction: 1 },
  creative: { kind: 'placeholder', name: null, element: null, width: 0, height: 0, url: null, sample: null },
  fit: 'fill', loop: false, loopSlot: -1,
  visible: true, pageVisible: !document.hidden, tab: null, pinned: true,
};
let renderer = null, world = null, camera = null, quality = null, analysis = null;
let approach = [], approachLength = 0, running = false, dirty = true, lastFrame = 0, elapsed = 0, transition = null;
let faceTexture = null, slotTextures = [], frameTimes = [], qualityChecked = false;

// ---------------------------------------------------------------------------
// Loading
// ---------------------------------------------------------------------------
function timeoutSignal(ms) {
  if (typeof AbortSignal.timeout === 'function') return AbortSignal.timeout(ms);
  const controller = new AbortController(); setTimeout(() => controller.abort(), ms); return controller.signal;
}
async function fetchJson(url, ms = 15000, init = {}) {
  const response = await fetch(url, { credentials: 'same-origin', signal: timeoutSignal(ms), ...init });
  if (!response.ok) { void response.body?.cancel().catch(() => {}); throw Object.assign(new Error(`HTTP ${response.status}`), { status: response.status }); }
  return response.json();
}
function setStatus(text) { $('status-text').textContent = text; }

function showFallback(title, text, reason) {
  app.dataset.state = 'fallback';
  $('fallback').hidden = false; $('fallback-title').textContent = title; $('fallback-text').textContent = text;
  const photo = state.site?.photos?.[0]?.url;
  if (photo) { const image = $('fallback-image'); image.src = photo; image.hidden = false; }
  post({ type: 'ad-tour-fallback', code, reason });
}

async function loadContext(site, config) {
  if (site.lat == null || site.lng == null) return geo.schematicContext(19.076, 72.8777);
  try {
    const saved = await fetchJson(`/api/marketplace/context?code=${encodeURIComponent(site.mediaCode || site.id)}`, 9000);
    if (saved?.v === 1 && Array.isArray(saved.roads) && saved.roads.length) return { ...saved, delivery: 'saved' };
  } catch { /* none saved yet */ }
  if (config?.context?.visitorFetch !== false) {
    const key = `ad-context:${site.lat.toFixed(5)},${site.lng.toFixed(5)}`;
    try { const cached = JSON.parse(sessionStorage.getItem(key) || 'null'); if (cached?.v === 1 && cached.roads?.length) return { ...cached, delivery: 'live' }; } catch { /* storage unavailable */ }
    try {
      const endpoint = config?.context?.endpoint || 'https://overpass-api.de/api/interpreter';
      const response = await fetch(endpoint, { method: 'POST', body: new URLSearchParams({ data: geo.overpassQuery(site.lat, site.lng, 320) }), signal: timeoutSignal(16000) });
      if (!response.ok) throw new Error('context');
      const context = geo.simplifyOverpass(await response.json(), site.lat, site.lng, 320);
      if (context.roads.length) {
        try { sessionStorage.setItem(key, JSON.stringify(context)); } catch { /* too large or blocked */ }
        return { ...context, delivery: 'live' };
      }
    } catch { /* offline, blocked or rate-limited: fall through to the schematic scene */ }
  }
  return geo.schematicContext(site.lat, site.lng);
}

function createRenderer() {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
  if (!context) throw new Error('WebGL 2 is not available');
  const created = new THREE.WebGLRenderer({ canvas, context, antialias: true, alpha: false });
  created.outputColorSpace = THREE.SRGBColorSpace;
  created.toneMapping = THREE.ACESFilmicToneMapping;
  stage.appendChild(canvas);
  return created;
}

function chooseQuality() {
  const coarse = matchMedia('(pointer: coarse)').matches, small = Math.min(innerWidth, innerHeight) < 620;
  const modest = (navigator.hardwareConcurrency || 4) <= 4 || (navigator.deviceMemory || 4) <= 4;
  const saver = navigator.connection?.saveData === true;
  const forced = params.get('quality');
  const high = forced === 'high' || (!(coarse || small || modest || saver) && forced !== 'low');
  return { tier: high ? 'high' : 'low', shadows: high, vehicles: high ? 44 : 16, rain: high ? 2600 : 1100, pixelRatio: Math.min(devicePixelRatio || 1, high ? 2 : 1.5) };
}

async function load() {
  if (!code) return showFallback('No site selected', 'Open a site from the marketplace to see its 3D view.', 'no-site');
  let sites, config;
  try { [sites, config] = await Promise.all([fetchJson('/api/marketplace/sites'), fetchJson('/api/marketplace/config').catch(() => null)]); }
  catch { return showFallback('The site could not be loaded', 'Check your connection and reload this page.', 'network'); }
  const wanted = code.toLowerCase();
  const site = (sites.sites || []).find(item => (item.mediaCode || '').toLowerCase() === wanted || item.id.toLowerCase() === wanted);
  if (!site) return showFallback('Site not found', 'This site is no longer listed.', 'not-found');
  // Administrator preview of an unsaved direction or height. Labelled as a preview in the view itself.
  state.preview = false;
  if (params.has('heading') && Number.isFinite(Number(params.get('heading')))) { site.headingDeg = clamp(Number(params.get('heading')), 0, 360); state.preview = true; }
  if (params.has('clearance') && Number.isFinite(Number(params.get('clearance')))) { site.elevation = clamp(Number(params.get('clearance')), 0, 300); state.preview = true; }
  state.site = site; state.config = config; state.pinned = site.lat != null && site.lng != null;
  try { renderer = createRenderer(); }
  catch { return showFallback('3D view is not supported on this device', 'Use the site photographs, the real-photo mockup and the map instead.', 'webgl'); }
  setStatus('Loading roads and buildings…');
  state.context = await loadContext(site, config);
  setStatus('Building the scene…');
  await new Promise(resolve => requestAnimationFrame(resolve));
  try { build(); }
  catch (error) { console.error('Tour build failed', error); return showFallback('The 3D view could not be built', 'Use the site photographs, the real-photo mockup and the map instead.', 'build'); }
}

// ---------------------------------------------------------------------------
// Scene assembly
// ---------------------------------------------------------------------------
function build() {
  const { site, context } = state;
  const placement = geo.estimatePlacement(context, site);
  if (context.schematic && placement.headingSource !== 'admin') placement.headingSource = 'schematic';
  state.placement = placement;
  state.clearance = site.elevation != null ? site.elevation * geo.FT : geo.assumedClearance(site);
  state.clearanceSource = site.elevation != null ? 'supplied' : 'assumed';
  if (placement.onBuilding) { state.clearance = Math.max(state.clearance, placement.onBuilding.h + 0.6); state.clearanceSource = 'rooftop'; }
  quality = chooseQuality();
  renderer.setPixelRatio(quality.pixelRatio);
  world = createWorld({ renderer, context, placement, site, clearance: state.clearance, quality });
  camera = new THREE.PerspectiveCamera(46, 1, 0.3, 6000);
  approach = placement.approach; approachLength = geo.pathLength(approach);
  state.drive.s = Math.max(0, placement.besideAlong - 300);
  state.walk.distance = clamp(Math.max(world.hoarding.width, world.hoarding.height) * 3.2, 25, 90);
  state.aerial.radius = clamp(Math.max(world.hoarding.width, world.hoarding.height) * 8.5, 85, 210);
  resize();
  applyCreative();
  buildInterface();
  applyEnvironment();
  analyse();
  setMode(params.get('view') && ['aerial', 'drive', 'walk'].includes(params.get('view')) ? params.get('view') : 'aerial', true);
  pose(camera); camera.updateProjectionMatrix();
  app.dataset.state = 'ready';
  running = true; lastFrame = performance.now(); requestAnimationFrame(frame);
  document.fonts?.ready.then(() => { if (state.creative.kind === 'placeholder') applyCreative(); });
  post({ type: 'ad-tour-ready', code, renderer: 'webgl', context: context.schematic ? 'schematic' : 'openstreetmap', headingSource: placement.headingSource, bearing: placement.bearing, clearanceSource: state.clearanceSource });
}

function resize() {
  if (!renderer || !camera) return;
  const width = Math.max(1, stage.clientWidth), height = Math.max(1, stage.clientHeight);
  renderer.setSize(width, height, false);
  camera.aspect = width / height; camera.updateProjectionMatrix(); dirty = true;
}

// ---------------------------------------------------------------------------
// Cameras
// ---------------------------------------------------------------------------
const scratch = { position: new THREE.Vector3(), target: new THREE.Vector3(), quaternion: new THREE.Quaternion(), matrix: new THREE.Matrix4(), up: new THREE.Vector3(0, 1, 0) };
function driveEye(s, out = new THREE.Vector3()) {
  const at = geo.pointAlong(approach, s), offset = state.placement.laneOffset;
  toWorld(at.x + -at.tn * offset, at.n + at.tx * offset, 1.25, out);
  return { position: out, forwardX: at.tx, forwardZ: -at.tn };
}
function walkEye(distance, out = new THREE.Vector3()) {
  const at = geo.pointAlong(approach, Math.max(0, state.placement.besideAlong - distance)), offset = state.placement.roadWidth / 2 + 1.7;
  return toWorld(at.x + -at.tn * offset, at.n + at.tx * offset, 1.62, out);
}
function lookFrom(position, yaw, pitch, out) {
  scratch.target.set(position.x + Math.sin(yaw) * Math.cos(pitch), position.y + Math.sin(pitch), position.z + Math.cos(yaw) * Math.cos(pitch));
  scratch.matrix.lookAt(position, scratch.target, scratch.up);
  out.quaternion.setFromRotationMatrix(scratch.matrix);
}
/** Writes the pose for the current mode into `out` ({ position, quaternion, fov }). */
function pose(out) {
  const centre = world.centre;
  if (state.mode === 'aerial') {
    const { azimuth, polar, radius } = state.aerial, around = Math.atan2(world.normal.x, world.normal.z) + azimuth;
    out.position.set(centre.x + Math.sin(around) * Math.sin(polar) * radius, Math.max(2.5, centre.y + Math.cos(polar) * radius), centre.z + Math.cos(around) * Math.sin(polar) * radius);
    scratch.matrix.lookAt(out.position, scratch.target.copy(centre).setY(centre.y * 0.82), scratch.up);
    out.quaternion.setFromRotationMatrix(scratch.matrix); out.fov = 42;
  } else if (state.mode === 'drive') {
    const eye = driveEye(state.drive.s, out.position);
    lookFrom(out.position, Math.atan2(eye.forwardX, eye.forwardZ) - state.drive.yaw, state.drive.pitch + 0.03, out); out.fov = 62;
  } else {
    walkEye(state.walk.distance, out.position);
    const toFace = Math.atan2(centre.x - out.position.x, centre.z - out.position.z);
    const lift = Math.atan2(centre.y - out.position.y, Math.hypot(centre.x - out.position.x, centre.z - out.position.z));
    lookFrom(out.position, toFace - state.walk.yaw, clamp(lift * 0.85 + state.walk.pitch, -0.9, 1.35), out); out.fov = 66;
  }
  return out;
}
const targetPose = { position: new THREE.Vector3(), quaternion: new THREE.Quaternion(), fov: 46 };

function setMode(mode, immediate = false) {
  if (!world) return;
  if (!immediate && mode !== state.mode) transition = { position: camera.position.clone(), quaternion: camera.quaternion.clone(), fov: camera.fov, start: performance.now(), duration: reducedMotion.matches ? 0 : 1500 };
  state.mode = mode; app.dataset.mode = mode;
  for (const button of document.querySelectorAll('.t-modes button')) button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
  for (const row of document.querySelectorAll('[data-for]')) row.hidden = row.dataset.for !== mode;
  $('view-hint').textContent = mode === 'aerial' ? 'Drag to orbit. Pinch or scroll to zoom.' : mode === 'drive' ? 'Drag to look around from the driver’s seat.' : 'Drag to look around from the footpath.';
  if (mode === 'drive') { state.drive.yaw = 0; state.drive.pitch = 0; }
  if (mode === 'walk') { state.walk.yaw = 0; state.walk.pitch = 0; }
  updateReadout(); dirty = true;
  post({ type: 'ad-tour-mode', mode });
}

function updateReadout() {
  if (!world) return;
  const p = state.placement, facing = geo.compassWord(p.bearing);
  let text = '';
  if (state.mode === 'drive') {
    const metres = Math.round(Math.max(0, p.besideAlong - state.drive.s));
    text = state.drive.s < p.besideAlong ? `${metres} m to the display · ${state.drive.speed} km/h` : `Passing the display · ${state.drive.speed} km/h`;
    $('drive-distance').textContent = state.drive.s < p.besideAlong ? `${metres} m before` : 'past the display';
    $('drive-scrub').value = String(Math.round(state.drive.s / approachLength * 1000));
  } else if (state.mode === 'walk') {
    text = `${Math.round(state.walk.distance)} m from the display · eye level`;
    $('walk-distance-label').textContent = `${Math.round(state.walk.distance)} m`;
  } else {
    text = p.headingSource === 'admin' ? `Faces ${facing}` : p.headingSource === 'estimated' ? `Faces ${facing} — estimated from the road` : 'Direction not available — placeholder';
  }
  $('readout').textContent = state.preview ? `${text} · unsaved preview` : text;
}

// ---------------------------------------------------------------------------
// Sun and weather
// ---------------------------------------------------------------------------
function applyEnvironment() {
  const { site } = state, lat = site.lat ?? 19.076, lng = site.lng ?? 72.8777;
  const sun = geo.sunPosition(geo.istToUtc(state.date, state.minutes), lat, lng);
  world.setEnvironment({ altitude: sun.altitude, azimuth: sun.azimuth, weather: state.weather });
  state.sunTimes = geo.sunTimes(state.date, lat, lng);
  const date = new Date(`${state.date}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  $('time-label').textContent = `${geo.formatClock(state.minutes)} IST · ${date}`;
  const altitude = Math.round(sun.altitude * 180 / Math.PI), from = geo.compassWord(sun.azimuth * 180 / Math.PI);
  const times = state.sunTimes.sunrise != null && state.sunTimes.sunset != null ? ` Sunrise ${geo.formatClock(state.sunTimes.sunrise)}, sunset ${geo.formatClock(state.sunTimes.sunset)}.` : '';
  $('sun-readout').textContent = `${altitude > 0 ? `Sun ${altitude}° above the horizon, in the ${from}.` : 'The sun is below the horizon.'}${times} Calculated for ${state.pinned ? 'this site’s map pin' : 'Mumbai, because this site has no confirmed pin'}.`;
  $('time').value = String(state.minutes);
  dirty = true;
}
function preset(name) {
  const times = state.sunTimes ?? geo.sunTimes(state.date, state.site.lat ?? 19.076, state.site.lng ?? 72.8777);
  const minutes = { morning: (times.sunrise ?? 390) + 95, noon: times.noon, golden: (times.sunset ?? 1110) - 40, night: (times.sunset ?? 1110) + 130, now: nowMinutesIST() }[name];
  if (name === 'now') { state.date = todayIST(); $('date').value = state.date; }
  state.minutes = clamp(Math.round(minutes / 5) * 5, 0, 1435); applyEnvironment();
}

// ---------------------------------------------------------------------------
// Creative
// ---------------------------------------------------------------------------
function faceAspect() { return world.hoarding.width / world.hoarding.height; }
function setFaceTexture(texture, scaleX = 1, scaleY = 1) {
  const { faceMaterial, face } = world.hoarding;
  faceMaterial.map = texture; faceMaterial.emissiveMap = texture; faceMaterial.needsUpdate = true;
  face.scale.set(scaleX, scaleY, 1); dirty = true;
}
function imageToCanvas(source, sourceWidth, sourceHeight) {
  const aspect = faceAspect(), canvas = document.createElement('canvas');
  const long = Math.min(2048, renderer.capabilities.maxTextureSize);
  canvas.width = aspect >= 1 ? long : Math.round(long * aspect); canvas.height = aspect >= 1 ? Math.round(long / aspect) : long;
  const context = canvas.getContext('2d');
  context.fillStyle = '#050607'; context.fillRect(0, 0, canvas.width, canvas.height);
  const media = sourceWidth / sourceHeight;
  if (state.fit === 'fill') {
    const uv = geo.coverUv(media, aspect);
    context.drawImage(source, uv.offsetX * sourceWidth, uv.offsetY * sourceHeight, uv.repeatX * sourceWidth, uv.repeatY * sourceHeight, 0, 0, canvas.width, canvas.height);
  } else {
    const scale = geo.containScale(media, aspect), w = canvas.width * scale.x, h = canvas.height * scale.y;
    context.drawImage(source, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
  }
  return canvas;
}
function applyCreative() {
  if (!world) return;
  const creative = state.creative, previous = faceTexture;
  if (creative.kind === 'video') {
    const texture = new THREE.VideoTexture(creative.element);
    texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const media = creative.width / creative.height;
    if (state.fit === 'fill') { const uv = geo.coverUv(media, faceAspect()); texture.repeat.set(uv.repeatX, uv.repeatY); texture.offset.set(uv.offsetX, uv.offsetY); setFaceTexture(texture); }
    else { const scale = geo.containScale(media, faceAspect()); setFaceTexture(texture, scale.x, scale.y); }
    faceTexture = texture;
  } else {
    const canvas = creative.kind === 'image' ? imageToCanvas(creative.element, creative.width, creative.height) : placeholderCanvas(state.site);
    faceTexture = canvasToTexture(canvas, renderer); setFaceTexture(faceTexture);
  }
  previous?.dispose();
  state.loopSlot = -1;
  describeCreative();
}
function describeCreative() {
  const { site, creative } = state, lines = [];
  if (creative.kind === 'placeholder') lines.push('Your file stays on this device. It is not uploaded.');
  else {
    const media = creative.width / creative.height, aspect = faceAspect();
    const cropped = Math.round(geo.coverUv(media, aspect).cropped * 100);
    lines.push(`${creative.name || 'Artwork'} · ${creative.width} × ${creative.height} px.`);
    lines.push(cropped < 2 ? 'It matches the shape of this face.' : state.fit === 'fill' ? `Fill crops about ${cropped}% of it to match the ${site.width} × ${site.height} ft face.` : 'Fit shows it whole, with bars where the shapes differ.');
    if (!creative.sample) lines.push('It stays on this device.');
  }
  if (site.resolution) lines.push(`Source screen resolution: ${site.resolution} px — confirm before producing artwork.`);
  $('creative-readout').textContent = lines.join(' ');
  $('creative-clear').hidden = creative.kind === 'placeholder';
  for (const button of document.querySelectorAll('.t-sample')) button.setAttribute('aria-pressed', String(button.dataset.sample === creative.sample));
}
function releaseCreative() {
  const { creative } = state;
  if (creative.kind === 'video') { creative.element.pause(); creative.element.removeAttribute('src'); creative.element.load(); }
  if (creative.url?.startsWith('blob:')) URL.revokeObjectURL(creative.url);
}
async function setCreative(source, { name, sample = null, isVideo, notify = true, file = null } = {}) {
  // source: a URL (blob: for uploads, a path for samples) or null for the placeholder
  if (!source) { releaseCreative(); state.creative = { kind: 'placeholder', name: null, element: null, width: 0, height: 0, url: null, sample: null }; applyCreative(); if (notify) post({ type: 'ad-tour-creative-file', file: null }); return; }
  try {
    let next;
    if (isVideo) {
      const video = document.createElement('video');
      Object.assign(video, { src: source, muted: true, loop: true, playsInline: true, preload: 'auto', crossOrigin: 'anonymous' });
      await new Promise((resolve, reject) => { video.addEventListener('loadeddata', resolve, { once: true }); video.addEventListener('error', () => reject(new Error('video')), { once: true }); setTimeout(() => reject(new Error('timeout')), 20000); });
      if (!video.videoWidth) throw new Error('video');
      next = { kind: 'video', name, element: video, width: video.videoWidth, height: video.videoHeight, url: source, sample };
      video.play().catch(() => { /* autoplay blocked: the first frame still shows */ });
    } else {
      const image = new Image(); image.decoding = 'async'; image.src = source;
      await image.decode();
      next = { kind: 'image', name, element: image, width: image.naturalWidth, height: image.naturalHeight, url: source, sample };
    }
    releaseCreative(); state.creative = next; applyCreative();
    if (notify) post({ type: 'ad-tour-creative-file', file });
  } catch {
    if (source.startsWith('blob:')) URL.revokeObjectURL(source);
    $('creative-readout').textContent = 'That file could not be opened. Use a JPG, PNG or WebP image, or an MP4 or WebM video.';
  }
}
function useFile(file, notify = true) {
  if (!file) return setCreative(null, { notify });
  const isVideo = file.type.startsWith('video/');
  if (!isVideo && !file.type.startsWith('image/')) { $('creative-readout').textContent = 'Use a JPG, PNG or WebP image, or an MP4 or WebM video.'; return; }
  if (file.size > 300 * 1024 * 1024) { $('creative-readout').textContent = 'That file is larger than 300 MB. Choose a smaller one for the preview.'; return; }
  return setCreative(URL.createObjectURL(file), { name: file.name, isVideo, notify, file });
}

// Digital screens share a loop between advertisers. The slot and loop lengths come from the catalogue.
function loopInfo() {
  const { site } = state;
  if (site.format !== 'digital' || !(site.slotSeconds > 0) || !(site.loopSeconds > site.slotSeconds)) return null;
  return { slot: site.slotSeconds, loop: site.loopSeconds, slots: Math.max(2, Math.round(site.loopSeconds / site.slotSeconds)) };
}
function updateLoop() {
  const info = loopInfo();
  if (!state.loop || !info) return;
  const t = elapsed % info.loop, slot = Math.min(info.slots - 1, Math.floor(t / info.slot));
  const bars = $('loop-bar').children;
  for (let i = 0; i < bars.length; i++) bars[i].firstChild.style.transform = `scaleX(${i < slot ? 1 : i === slot ? (t - slot * info.slot) / info.slot : 0})`;
  if (slot === state.loopSlot) return;
  state.loopSlot = slot;
  if (slot === 0) {
    if (state.creative.kind === 'video') { state.creative.element.currentTime = 0; state.creative.element.play().catch(() => {}); }
    const scaleFit = state.creative.kind === 'video' && state.fit === 'fit' ? geo.containScale(state.creative.width / state.creative.height, faceAspect()) : { x: 1, y: 1 };
    setFaceTexture(faceTexture, scaleFit.x, scaleFit.y);
    $('loop-text').textContent = `Your slot — ${info.slot} s of every ${info.loop} s`;
  } else {
    if (state.creative.kind === 'video') state.creative.element.pause();
    slotTextures[slot] ??= canvasToTexture(slotCanvas(state.site, slot, info.slots), renderer);
    setFaceTexture(slotTextures[slot]);
    $('loop-text').textContent = `Slot ${slot + 1} of ${info.slots} — another advertiser`;
  }
}
function setLoop(on) {
  const info = loopInfo();
  state.loop = Boolean(on && info); state.loopSlot = -1;
  $('loop').hidden = !state.loop; $('loop-toggle').checked = state.loop;
  if (state.loop) { $('loop-bar').replaceChildren(...Array.from({ length: info.slots }, (_, i) => { const bar = document.createElement('i'); if (i === 0) bar.className = 'is-yours'; bar.appendChild(document.createElement('b')); return bar; })); }
  else { applyCreative(); if (state.creative.kind === 'video') state.creative.element.play().catch(() => {}); }
  dirty = true;
}

// ---------------------------------------------------------------------------
// Visibility estimates (from this approximate scene only)
// ---------------------------------------------------------------------------
function analyse() {
  const { placement } = state, step = 5, eye = new THREE.Vector3(), flags = [], distances = [];
  const corners = [-0.42, 0, 0.42].map(offset => world.centre.clone().addScaledVector(new THREE.Vector3(world.normal.z, 0, -world.normal.x), offset * world.hoarding.width));
  for (let s = 0; s <= placement.besideAlong; s += step) {
    driveEye(s, eye);
    const away = eye.clone().sub(world.centre), distance = away.length();
    // The face must be turned towards the viewer by a useful angle and not hidden behind a mapped building.
    const facing = away.normalize().dot(world.normal) > Math.cos(76 * Math.PI / 180);
    flags.push(facing && corners.filter(point => world.sightlineClear(eye, point)).length >= 2);
    distances.push(distance);
  }
  const run = geo.longestRun(flags);
  const height = world.hoarding.height, letter = height * 0.15, reading = geo.legibility(letter);
  analysis = { step, run, first: run ? distances[run.start] : null, last: run ? distances[run.end] : null, reachesEdge: Boolean(run && run.start === 0), letter, reading, mapped: !state.context.schematic && state.context.buildings.length > 0 };
  renderInsights();
}
function renderInsights() {
  if (!analysis) return;
  const { site, placement } = state, speed = state.drive.speed, facts = [];
  const add = (term, value, note) => facts.push([term, value, note]);
  if (analysis.run) {
    const span = Math.max(0, analysis.first - analysis.last), seconds = span / (speed / 3.6);
    add('Clear approach', `${analysis.reachesEdge ? 'At least ' : 'About '}${Math.round(analysis.first / 5) * 5} m`, analysis.mapped ? `Straight-line sight from the approach lane, past mapped buildings${analysis.reachesEdge ? ', to the edge of the loaded area' : ''}.` : 'No mapped buildings are loaded, so obstructions are not accounted for.');
    add('Time in view', `About ${seconds < 10 ? seconds.toFixed(1) : Math.round(seconds)} s at ${speed} km/h`, 'Free-flowing traffic. Slow traffic gives longer.');
  } else add('Clear approach', 'Not found on this road', 'The estimated direction may be wrong for this site. Ask the team to confirm the facing.');
  add('Headline size', `${(analysis.letter * 100).toFixed(0)} cm letters at 15% of the face height`, `Comfortable to read to about ${Math.round(analysis.reading.comfortableM / 10) * 10} m; legible to about ${Math.round(analysis.reading.maximumM / 10) * 10} m (sign-industry rule of thumb).`);
  if (analysis.run) { const need = geo.letterHeightFor(analysis.first); add('Letters for the full approach', `${Math.round(need.minimumM * 100)} cm minimum, ${Math.round(need.comfortableM * 100)} cm comfortable`, `To be read from ${Math.round(analysis.first / 5) * 5} m away.`); }
  const loop = loopInfo();
  if (loop) add('Share of the screen loop', `${loop.slot} s in every ${loop.loop} s`, 'From the source catalogue. Operating hours are not supplied.');
  add('Basis', placement.headingSource === 'admin' ? 'Direction set by AD Media' : placement.headingSource === 'estimated' ? 'Direction estimated from the road' : 'Placeholder direction', site.width != null ? `Face ${site.width} × ${site.height} ft from the catalogue${site.dimensionUnitInferred ? ' (unit inferred)' : ''}.` : undefined);
  $('insights').replaceChildren(...facts.map(([term, value, note]) => { const row = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = term; dd.textContent = value; if (note) { const small = document.createElement('small'); small.textContent = note; dd.appendChild(small); } row.append(dt, dd); return row; }));
  post({ type: 'ad-tour-insights', code, facts, headingSource: placement.headingSource });
}

// ---------------------------------------------------------------------------
// "What is real in this view"
// ---------------------------------------------------------------------------
function truthItems() {
  const { site, context, placement } = state, items = [];
  const date = value => value ? new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
  items.push(['source', 'Display size', site.width != null ? `${site.width} × ${site.height} ft from the inventory record.${site.dimensionUnitInferred ? ' The source does not name the unit; feet are inferred.' : ''}` : 'Not supplied. A placeholder size is shown.']);
  items.push([!state.pinned ? 'missing' : site.coordinateStatus === 'verified' ? 'verified' : 'source', 'Location', !state.pinned ? 'This site has no confirmed map pin, so the surroundings are a stand-in.' : site.coordinateStatus === 'verified' ? 'Map pin confirmed by AD Media.' : 'Map pin from the supplied inventory. It has not been independently verified.']);
  if (placement.positionSource === 'roadside' && !context.schematic) items.push(['estimated', 'Position on the road', 'The pin sits on the carriageway, so the structure is drawn at the roadside, on the left of approaching traffic.']);
  items.push([placement.headingSource === 'admin' ? (state.preview ? 'estimated' : 'verified') : placement.headingSource === 'estimated' ? 'estimated' : 'missing', 'Direction it faces',
    placement.headingSource === 'admin' ? `${Math.round(placement.bearing)}° (${geo.compassWord(placement.bearing)}), ${state.preview ? 'an unsaved preview' : 'entered by AD Media'}.` : placement.headingSource === 'estimated' ? `Not supplied. Estimated as ${geo.compassWord(placement.bearing)} from the nearest mapped road. ${placement.notes.find(note => /road/i.test(note)) || ''}` : 'Not supplied, and no road data is loaded to estimate it.']);
  items.push([state.clearanceSource === 'supplied' ? 'source' : 'assumed', 'Height above the ground', state.clearanceSource === 'supplied' ? `${site.elevation} ft to the base, from the inventory record.` : state.clearanceSource === 'rooftop' ? 'Not supplied. The pin falls on a mapped building, so the display is drawn above its roofline.' : `Not supplied. A typical ${state.clearance.toFixed(1)} m clearance is assumed.`]);
  items.push([site.lighting ? 'source' : 'missing', 'Lighting', site.lighting ? `${String(site.lighting).replaceAll('_', ' ')} from the inventory record. Night views follow it.` : site.format === 'digital' ? 'Not supplied. Shown as a self-lit screen because the format is digital.' : 'Not supplied. The face is shown unlit at night.']);
  if (context.schematic) items.push(['missing', 'Roads and buildings', 'Map data could not be loaded, so a plain stand-in road is shown. No real surroundings are represented.']);
  else {
    const estimated = context.buildings.filter(building => building.e).length;
    items.push(['source', 'Roads and building outlines', `${context.roads.length} road sections and ${context.buildings.length} building outlines from OpenStreetMap${context.fetchedAt ? `, retrieved ${date(context.fetchedAt)}` : ''}. Open map data can be incomplete or out of date.`]);
    if (context.buildings.length) items.push(['assumed', 'Building heights', estimated ? `${context.buildings.length - estimated} of ${context.buildings.length} have a mapped height or floor count; the rest are drawn at an assumed three storeys.` : 'All shown heights come from mapped heights or floor counts.']);
    items.push(['generic', 'Flat ground', 'Flyovers, bridges and slopes are drawn at ground level.']);
  }
  items.push(['source', 'Sun position', `Calculated for ${state.pinned ? 'the site pin' : 'Mumbai'} from the date and time you choose.`]);
  items.push(['generic', 'Everything else', 'Building facades, vehicles, street lamps, road surfaces, sky and weather are generic. Trees, poles, cables and other hoardings are not shown.']);
  return items;
}
function renderTruth() {
  $('truth').replaceChildren(...truthItems().map(([kind, title, text]) => { const item = document.createElement('li'), tag = document.createElement('span'), strong = document.createElement('strong'), p = document.createElement('p'); tag.className = 't-tag'; tag.dataset.kind = kind; tag.textContent = kind === 'source' ? 'From record' : kind; strong.textContent = title; p.textContent = text; item.append(tag, strong, p); return item; }));
  $('about-foot').textContent = state.context.schematic ? '' : 'Map data © OpenStreetMap contributors, available under the Open Database Licence.';
}

// ---------------------------------------------------------------------------
// Interface wiring
// ---------------------------------------------------------------------------
function selectTab(name) {
  state.tab = state.tab === name ? null : name;
  for (const tab of document.querySelectorAll('.t-tabs button')) tab.setAttribute('aria-selected', String(tab.dataset.tab === state.tab));
  for (const panel of document.querySelectorAll('.t-panel')) panel.hidden = panel.dataset.panel !== state.tab;
}
function buildInterface() {
  const { site, context } = state;
  if (!embedded) { const title = $('title'); title.hidden = false; title.firstElementChild.textContent = site.mediaCode || site.name; title.lastElementChild.textContent = [site.area, site.city].filter(Boolean).join(' · '); document.title = `${site.mediaCode || site.name} — 3D site tour`; }
  $('accuracy-label').textContent = context.schematic ? 'Schematic scene' : 'Approximate scene';
  $('attribution').hidden = Boolean(context.schematic);
  $('date').value = state.date; $('date').min = '2020-01-01'; $('date').max = '2035-12-31';
  $('samples').replaceChildren(...SAMPLES.map(sample => { const button = document.createElement('button'), image = document.createElement('img'); button.type = 'button'; button.className = 't-sample'; button.dataset.sample = sample.id; button.title = sample.label; button.setAttribute('aria-label', sample.label); button.setAttribute('aria-pressed', 'false'); image.src = sample.image; image.alt = ''; image.loading = 'lazy'; button.appendChild(image); button.addEventListener('click', () => { const video = site.format === 'digital'; void setCreative(video ? sample.video : sample.image, { name: sample.label, sample: sample.id, isVideo: video, notify: false }); }); return button; }));
  const loop = loopInfo();
  $('loop-toggle-row').hidden = !loop;
  if (loop) $('loop-toggle-label').textContent = `Show the screen loop (${loop.slot} s slot in a ${loop.loop} s loop)`;
  renderTruth();

  for (const button of document.querySelectorAll('.t-modes button')) button.addEventListener('click', () => setMode(button.dataset.mode));
  for (const tab of document.querySelectorAll('.t-tabs button')) tab.addEventListener('click', () => selectTab(tab.dataset.tab));
  $('about-open').addEventListener('click', () => { renderTruth(); $('about').showModal(); });
  $('about').addEventListener('click', event => { if (event.target === $('about')) $('about').close(); });
  $('time').addEventListener('input', event => { state.minutes = Number(event.target.value); applyEnvironment(); });
  $('date').addEventListener('change', event => { if (/^\d{4}-\d{2}-\d{2}$/.test(event.target.value)) { state.date = event.target.value; applyEnvironment(); } });
  for (const button of document.querySelectorAll('[data-preset]')) button.addEventListener('click', () => preset(button.dataset.preset));
  for (const button of document.querySelectorAll('[data-weather]')) button.addEventListener('click', () => { state.weather = button.dataset.weather; for (const other of document.querySelectorAll('[data-weather]')) other.setAttribute('aria-pressed', String(other === button)); applyEnvironment(); });
  for (const button of document.querySelectorAll('[data-fit]')) button.addEventListener('click', () => { state.fit = button.dataset.fit; for (const other of document.querySelectorAll('[data-fit]')) other.setAttribute('aria-pressed', String(other === button)); applyCreative(); });
  $('creative-file').addEventListener('change', event => { const file = event.target.files?.[0]; event.target.value = ''; if (file) void useFile(file); });
  $('creative-clear').addEventListener('click', () => void setCreative(null));
  $('loop-toggle').addEventListener('change', event => setLoop(event.target.checked));
  $('drive-play').addEventListener('click', () => setPlaying(!state.drive.playing));
  $('drive-speed').addEventListener('change', event => { state.drive.speed = Number(event.target.value); updateReadout(); renderInsights(); });
  $('drive-scrub').addEventListener('input', event => { state.drive.s = Number(event.target.value) / 1000 * approachLength; updateReadout(); dirty = true; });
  $('walk-distance').addEventListener('input', event => { state.walk.distance = Number(event.target.value); updateReadout(); dirty = true; });
  $('walk-distance').max = String(Math.round(clamp(state.placement.besideAlong - 5, 30, 220))); $('walk-distance').value = String(Math.round(state.walk.distance));
  $('orbit-toggle').addEventListener('click', () => setOrbit(!state.aerial.auto));
  $('view-reset').addEventListener('click', () => { Object.assign(state.aerial, { azimuth: 0.55, polar: 0.98, radius: clamp(Math.max(world.hoarding.width, world.hoarding.height) * 8.5, 85, 210) }); dirty = true; });
  $('shot').addEventListener('click', saveImage);
  setPlaying(state.drive.playing); setOrbit(state.aerial.auto);
  if (!embedded && innerWidth > 900) selectTab('light');
}
function setPlaying(playing) { state.drive.playing = playing; const button = $('drive-play'); button.textContent = playing ? 'Pause' : 'Play'; button.setAttribute('aria-pressed', String(playing)); dirty = true; }
function setOrbit(auto) { state.aerial.auto = auto; const button = $('orbit-toggle'); button.textContent = auto ? 'Pause orbit' : 'Auto-orbit'; button.setAttribute('aria-pressed', String(auto)); dirty = true; }

// Pointer, wheel and keyboard
const pointers = new Map();
let pinchStart = 0, pinchValue = 0, lastInteraction = 0;
function dragBy(dx, dy) {
  lastInteraction = performance.now();
  if (state.mode === 'aerial') { state.aerial.azimuth -= dx * 0.0055; state.aerial.polar = clamp(state.aerial.polar - dy * 0.004, 0.2, 1.5); }
  else { const view = state[state.mode]; view.yaw = state.mode === 'drive' ? clamp(view.yaw - dx * 0.004, -2.5, 2.5) : view.yaw - dx * 0.004; view.pitch = clamp(view.pitch + dy * 0.003, -0.7, 0.9); }
  dirty = true;
}
function zoomBy(factor) {
  lastInteraction = performance.now();
  if (state.mode === 'aerial') state.aerial.radius = clamp(state.aerial.radius * factor, 30, 520);
  else if (state.mode === 'walk') { state.walk.distance = clamp(state.walk.distance * factor, 12, Number($('walk-distance').max)); $('walk-distance').value = String(Math.round(state.walk.distance)); }
  else state.drive.s = clamp(state.drive.s - (factor - 1) * 120, 0, approachLength);
  updateReadout(); dirty = true;
}
function wireInput() {
  stage.style.touchAction = embedded ? 'pan-y' : 'none'; // an embedded view must never trap page scrolling on a phone
  stage.addEventListener('pointerdown', event => {
    if (event.button > 0) return;
    stage.setPointerCapture(event.pointerId); pointers.set(event.pointerId, { x: event.clientX, y: event.clientY }); stage.classList.add('is-dragging'); stage.focus({ preventScroll: true });
    if (pointers.size === 2) { const [a, b] = [...pointers.values()]; pinchStart = Math.hypot(a.x - b.x, a.y - b.y); pinchValue = 1; }
  });
  stage.addEventListener('pointermove', event => {
    const previous = pointers.get(event.pointerId);
    if (!previous) return;
    const next = { x: event.clientX, y: event.clientY }; pointers.set(event.pointerId, next);
    if (pointers.size === 1) dragBy(next.x - previous.x, embedded && event.pointerType === 'touch' ? 0 : next.y - previous.y);
    else if (pointers.size === 2 && pinchStart > 0) { const [a, b] = [...pointers.values()], ratio = Math.hypot(a.x - b.x, a.y - b.y) / pinchStart; zoomBy(pinchValue / ratio); pinchValue = ratio; }
  });
  const release = event => { pointers.delete(event.pointerId); if (!pointers.size) stage.classList.remove('is-dragging'); pinchStart = 0; };
  stage.addEventListener('pointerup', release); stage.addEventListener('pointercancel', release);
  stage.addEventListener('pointerleave', () => { if (embedded && !pointers.size) stage.blur(); });
  stage.addEventListener('wheel', event => {
    // Embedded: zoom only after the visitor has clicked into the view, so the page still scrolls past it.
    if (embedded && document.activeElement !== stage && !event.ctrlKey) return;
    event.preventDefault(); zoomBy(Math.exp(clamp(event.deltaY, -120, 120) * 0.0016));
  }, { passive: false });
  stage.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const key = event.key;
    if (key === '1' || key === '2' || key === '3') setMode(['aerial', 'drive', 'walk'][Number(key) - 1]);
    else if (key === 'ArrowLeft') dragBy(40, 0); else if (key === 'ArrowRight') dragBy(-40, 0);
    else if (key === 'ArrowUp') state.mode === 'aerial' ? dragBy(0, 30) : zoomBy(0.9); else if (key === 'ArrowDown') state.mode === 'aerial' ? dragBy(0, -30) : zoomBy(1.1);
    else if (key === '+' || key === '=') zoomBy(0.88); else if (key === '-') zoomBy(1.14);
    else if (key === ' ') state.mode === 'drive' ? setPlaying(!state.drive.playing) : setOrbit(!state.aerial.auto);
    else return;
    event.preventDefault();
  });
  new ResizeObserver(resize).observe(stage);
  document.addEventListener('visibilitychange', () => { state.pageVisible = !document.hidden; if (state.pageVisible) wake(); });
  if ('IntersectionObserver' in window) new IntersectionObserver(entries => { state.visible = entries.some(entry => entry.isIntersecting); if (state.visible) wake(); }).observe(stage);
  reducedMotion.addEventListener('change', () => { if (reducedMotion.matches) { setPlaying(false); setOrbit(false); } });
  addEventListener('message', event => {
    if (event.origin !== location.origin || event.source !== parent || !event.data) return;
    const data = event.data;
    if (data.type === 'ad-tour-creative') void useFile(data.file instanceof Blob ? data.file : null, false);
    if (data.type === 'ad-tour-mode' && ['aerial', 'drive', 'walk'].includes(data.mode)) setMode(data.mode);
    if (data.type === 'ad-tour-visible') { state.visible = data.visible !== false; if (state.visible) wake(); }
  });
}

// ---------------------------------------------------------------------------
// Save image (with the "approximate" label burnt in so a shared image keeps its caveat)
// ---------------------------------------------------------------------------
function saveImage() {
  if (!world) return;
  renderer.render(world.scene, camera);
  const source = renderer.domElement, canvas = document.createElement('canvas');
  canvas.width = source.width; canvas.height = source.height;
  const context = canvas.getContext('2d'); context.drawImage(source, 0, 0);
  const bar = Math.max(34, Math.round(canvas.height * 0.055)), size = Math.round(bar * 0.4);
  context.fillStyle = 'rgba(16,26,34,.82)'; context.fillRect(0, canvas.height - bar, canvas.width, bar);
  context.fillStyle = '#fff'; context.font = `600 ${size}px "DM Sans", Arial, sans-serif`; context.textBaseline = 'middle';
  const site = state.site, label = `${site.mediaCode || site.name} · ${state.context.schematic ? 'Schematic' : 'Approximate'} preview, not a photograph · AD Media OOH`;
  context.fillText(label, bar * 0.4, canvas.height - bar / 2, canvas.width - bar * 0.8);
  canvas.toBlob(blob => { if (!blob) return; const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = `${(site.mediaCode || 'site').replace(/[^a-zA-Z0-9-]/g, '-')}-preview.png`; link.click(); setTimeout(() => URL.revokeObjectURL(link.href), 4000); }, 'image/png');
}

// ---------------------------------------------------------------------------
// Frame loop
// ---------------------------------------------------------------------------
function wake() { if (running) return; if (!world || app.dataset.state !== 'ready') return; running = true; lastFrame = performance.now(); requestAnimationFrame(frame); }
function frame(now) {
  if (!state.pageVisible || !state.visible) { running = false; return; }
  const dt = Math.min(0.1, Math.max(0, (now - lastFrame) / 1000)); lastFrame = now;
  const still = reducedMotion.matches;
  if (!still) elapsed += dt;
  if (state.mode === 'drive' && state.drive.playing && !pointers.size) {
    state.drive.s += state.drive.speed / 3.6 * dt;
    if (state.drive.s >= approachLength - 2) restartDrive();
    updateReadout(); dirty = true;
  }
  if (state.mode === 'aerial' && state.aerial.auto && !still && now - lastInteraction > 2500 && !pointers.size) {
    if (state.aerial.azimuth > 1.15) state.aerial.direction = -1; else if (state.aerial.azimuth < -1.15) state.aerial.direction = 1;
    state.aerial.azimuth += state.aerial.direction * dt * 0.055; dirty = true;
  }
  if (state.mode !== 'aerial' && !pointers.size && now - lastInteraction > 3500) { const view = state[state.mode]; if (Math.abs(view.yaw) > 0.002 && state.mode === 'drive') { view.yaw *= 1 - Math.min(1, dt * 1.6); dirty = true; } }
  updateLoop();
  const moving = !still || dirty || transition;
  if (moving) {
    pose(targetPose);
    if (transition) {
      const k = transition.duration ? clamp((now - transition.start) / transition.duration, 0, 1) : 1, e = ease(k);
      camera.position.lerpVectors(transition.position, targetPose.position, e);
      camera.quaternion.slerpQuaternions(transition.quaternion, targetPose.quaternion, e);
      camera.fov = transition.fov + (targetPose.fov - transition.fov) * e;
      if (k >= 1) transition = null;
    } else { camera.position.copy(targetPose.position); camera.quaternion.copy(targetPose.quaternion); camera.fov = targetPose.fov; }
    camera.updateProjectionMatrix();
    world.update(still ? 0 : dt, elapsed, camera, state.mode === 'drive' ? camera.position : null);
    renderer.render(world.scene, camera);
    dirty = false;
    if (!qualityChecked && !still) adaptQuality(dt);
  }
  requestAnimationFrame(frame);
}
function restartDrive() {
  const fade = $('fade'); fade.classList.add('is-on');
  state.drive.s = Math.max(0, state.placement.besideAlong - 300);
  setTimeout(() => fade.classList.remove('is-on'), 380);
}
/** Drop detail on devices that cannot hold a usable frame rate. */
function adaptQuality(dt) {
  frameTimes.push(dt);
  if (frameTimes.length < 70) return;
  const typical = frameTimes.slice(10).sort((a, b) => a - b)[30];
  qualityChecked = true; frameTimes = [];
  if (typical > 0.042 && params.get('quality') !== 'high') { quality.shadows = false; renderer.setPixelRatio(Math.min(renderer.getPixelRatio(), 1)); renderer.shadowMap.enabled = false; world.scene.traverse(object => { if (object.isLight) object.castShadow = false; }); resize(); }
}

wireInput();
load();
