'use client';
// The home page's opening, "Instant OS" (v39: docs/v39-calmer.md; earlier: v38-animated, v37-minimal, v36-hero, v35-hero).
// v39 (tone the motion down, keep the opening): boot -> film -> hero. The boot is shorter and steady (no barrel curve,
// no flicker), the broadcast card and the glitch tear are gone (a short fade leads into the film), the film is 5 s
// instead of 6, the bar opens earlier and is always usable within 7 s, and fewer glyphs drift out of the hero.
// v38 (owner, 1 Dec 2026, on the live v36: "Add this animation which u have removed and logo entry animation more
// better... Fully animated"; then chose "Animation wapas, hero clean"). As of v39:
//   1. The boot: a short log typed as real text in Doto on a tube (scanlines, a vignette). Every line is true: AD
//      Media's own catalogue counts, and the film's own loading. The boot never waits for the network.
//   2. A short fade into the film (v39; it was the broadcast card and a glitch).
//   3. The film (public/instant, v36's, with v38's logo entry): AD Media's mark builds itself out of glyphs, the camera
//      flies through its D, past the glyph hoardings, to the giant screen. The bar opens at 60% of the film.
//   4. The clean hero: once the camera has landed on the giant screen, the flat preview screen takes over from it (it
//      starts where the giant screen is in the picture and settles into its own place), the illustrative city fades
//      out and its frame is unloaded. What stays: the heading, one line, the bar, two examples, one honesty line and
//      the preview screen, which shows the visitor's words on the design as they type.
// The frame owns the 3D and is hidden from assistive technology; this component owns what is read and pressed. They
// talk by postMessage (docs/v36-hero.md). The film plays once per visit and can be skipped. A repeat visit, reduced
// motion, Save-Data, a 2g/3g connection or a link to a section get the clean hero at once, with no 3D code fetched.
// v39: the administrator chooses the opening in Network admin -> Home opening (lib/hero.ts): the film above, a video
// they uploaded (same boot, fade, bar and handoff; muted, inline, once; the bar opens at 60% of it or the cap, and it
// fades into the clean hero when it ends, after at most VIDEO_MAX seconds), or none (the clean hero at once).
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { HeroOpening } from '../../lib/hero';
import { ROUTES } from '../../lib/routes';
import CreativeCanvas, { type Design } from './CreativeCanvas';
import { MESSAGE_MAX, MOMENT_LABEL, MOMENT_SAMPLE, MOMENT_TEMPLATES, momentHref, type MomentTemplate } from './moments';

/** The film's frame (public/instant). The static copy of the site swaps its own address in. */
const FRAME = '/instant/index.html?v=39';
const SEEN = 'admedia.instant.intro';
/** The square brand film in the preview screen. */
const BANNER = '/hero/banner.mp4', BANNER_POSTER = '/hero/banner-poster.jpg';
/** The planner (CampaignPlanner) listens for this event, fills itself in from the text and scrolls into view. */
const PLAN_EVENT = 'ad-plan-campaign';
const PLAN_MAX = 160;
/** Seconds after the page started loading (performance.now) when the boot ends; it lasts at least BOOT_MIN once shown. */
const BOOT_END = 1.4, BOOT_MIN = .9;
/** How long the boot may wait for the film at its end before the hero opens without it (v39: longer, so a boot that
 *  ends sooner still gives the film until about 3.8 s after the page starts, as v38 did). */
const BOOT_GRACE = 2.4;
// v40: an uploaded video is a large file; the boot waits up to this long past its end for the first frame (was BOOT_GRACE,
// which a cold start could miss, so the opening was sometimes skipped).
const VIDEO_GRACE = 6;
/** v39: the boot fades into the film in this long (it was the broadcast card and a glitch). */
const FADE_MS = 280;
/** The bar opens when the film is this far through (v39: earlier still, so it is usable well within seven seconds on a
 *  slow phone); the giant screen is on from SCREEN_ON, and the example is typed from then. */
const UI_AT = .6, SCREEN_ON = .8;
/** Once the camera has landed on the giant screen, it is held this long, then the flat screen takes over in HANDOFF_MS
 *  and the frame is unloaded. */
const HOLD_MS = 400, HANDOFF_MS = 700;
/** However the loading goes, the bar is usable this many seconds after the page opens. */
const INTRO_CAP = 7;
/** v39: an uploaded opening video plays for at most this many seconds before the hero takes over. */
// v40: was 30, which cut the owner's 38-second video short. Counted on the video's own clock (time it was paused while
// scrolled away does not count), so a video up to this long always plays to its end.
const VIDEO_MAX = 90;
/** Skip is a link to this address, so it works even before the page's script has run (a link to a section skips the
 *  opening); with the script running it skips at once. */
const SKIP_HASH = '#skip-intro';
/** Glyphs that drift out of the hero as it scrolls away: character, left (%), bottom (%), speed, turn (fixed, so the
 *  server and the browser draw the same). */
const DRIFT = Array.from('#;7&D%@[', (glyph, i) => [glyph, (i * 37 + 11) % 97, (i * 23 + 5) % 40, .55 + ((i * 7) % 10) / 14, ((i * 53) % 90) - 45] as const);
/** The flat screen powers on in POWER_MS (without the film), then types the example once per design, a letter every
 *  TYPE_MS. */
const POWER_MS = 520, TYPE_MS = 58;
/** The campaign design's example wording (the same as creative.js TEMPLATES.campaign.sample). */
export const CAMPAIGN_SAMPLE = { message: 'New homes in Thane West', from: 'Site visits open this weekend' };
/** Briefs a visitor can start from (two: the hero is kept to the point). */
const EXAMPLES = ['New homes in Thane West, 5 lakh a month', 'A store opening in Andheri'];
/** The one honesty line under the bar (both modes). */

export type HeroTotals = { media?: number; digital?: number; stationsWithMedia?: number; photographed?: number } | null;
type Plan = { intro: boolean; reduced: boolean; src: string };
type Phase = 'wait' | 'boot' | 'fade' | 'film' | 'ready';
type Mode = 'campaign' | 'moment';
type Frame = { armed: boolean; shown: boolean; fallback: boolean; t: number; face: number[] | null };
/** The giant screen to the flat one: wait (the film is on), go (the flat screen takes over), done (no frame). */
type Handoff = 'wait' | 'go' | 'done';
type Screen = { message: string; from: string; typing: boolean };

/** A slow or data-saving connection: straight to the clean hero. */
function thin() {
  const link = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  return Boolean(link?.saveData || /(^|-)(2g|3g)$/.test(link?.effectiveType ?? ''));
}
/** What the preview screen shows for a campaign brief: the brand's words, without the budget or the duration. */
export function screenWords(text: string): string {
  const unit = '(?:k|lakh|lakhs|lac|lacs|cr|crore|crores|thousand)';
  const figures = new RegExp(`\\bbudget(?:\\s+of)?\\s*(?:₹|rs\\.?|inr)?\\s*\\d[\\d,.]*(?:\\s*${unit}\\b)?|(?:(?:₹|\\brs\\.?|\\binr)\\s*\\d[\\d,.]*(?:\\s*${unit}\\b)?|\\b\\d[\\d,.]*\\s*${unit}\\b)(?:\\s*(?:a|per|\\/)\\s*(?:month|mo)\\b|\\s+monthly\\b)?|\\b(?:for\\s+)?\\d+\\s*(?:months?|weeks?|days?)\\b|\\bbudget\\b|\\b(?:a|per)\\s+month\\b`, 'gi');
  const loose = /^(?:\s|[,;:.\-–—]|\b(?:for|of|at|with|under|within|upto|up to|around|about|and)\b)+|(?:\s|[,;:.\-–—]|\b(?:for|of|at|with|under|within|upto|up to|around|about|and|in)\b)+$/gi;
  return text.replace(figures, ' ').replace(/\s{2,}/g, ' ').replace(loose, '').replace(/\s+([,;.])/g, '$1').trim().slice(0, 60);
}
const count = (value?: number) => value && value > 0 ? value.toLocaleString('en-IN') : '';

type Line = { id: string; label: string; value: string; flag: string };

export default function InstantHero({ totals = null, media, stations, opening }: { totals?: HeroTotals; media?: number; stations?: number; opening?: HeroOpening }) {
  const kind = opening?.mode ?? 'film', videoUrl = kind === 'video' ? opening?.videoUrl ?? null : null, isVideo = Boolean(videoUrl);
  const [plan, setPlan] = useState<Plan | null>(null), [phase, setPhase] = useState<Phase>('wait'), [clock, setClock] = useState(0);
  const [frameState, setFrameState] = useState<Frame>({ armed: false, shown: false, fallback: false, t: 0, face: null });
  const [handoffState, setHandoff] = useState<Handoff>('wait'), [flip, setFlip] = useState<CSSProperties | null>(null);
  const [mode, setMode] = useState<Mode>('campaign'), [template, setTemplate] = useState<MomentTemplate>('birthday');
  const [brief, setBrief] = useState(''), [message, setMessage] = useState('');
  const [boot, setBoot] = useState({ start: 0, end: 0 }), [caret, setCaret] = useState<number[] | null>(null);
  /** The example being typed on the screen (which design, how many letters), and the designs already typed once. */
  const [demo, setDemo] = useState<{ design: Design; length: number } | null>(null), [typedOnce, setTypedOnce] = useState<ReadonlySet<Design>>(() => new Set());
  const stage = useRef<HTMLElement>(null), frame = useRef<HTMLIFrameElement>(null), copy = useRef<HTMLDivElement>(null), glass = useRef<HTMLDivElement>(null);
  const banner = useRef<HTMLVideoElement>(null);
  const video = useRef<HTMLVideoElement>(null), videoStarted = useRef(false);
  const done = useRef(false), sent = useRef(''), rect = useRef('');
  // A frame that was never shown (the visitor skipped during the boot or the fade) is not waited for: the hero is clean.
  const handoff: Handoff = phase === 'ready' && handoffState === 'wait' && !frameState.shown ? 'done' : handoffState;
  const media_ = totals?.media ?? media, stations_ = totals?.stationsWithMedia ?? stations;

  const post = useCallback((data: Record<string, unknown>) => { try { frame.current?.contentWindow?.postMessage({ type: 'ad-hero', ...data }, location.origin); } catch { /* the frame is not there (yet, or any more) */ } }, []);
  const finish = useCallback(() => {
    if (done.current) return; done.current = true; setPhase('ready');
    try { sessionStorage.setItem(SEEN, '1'); } catch { /* private mode */ }
  }, []);
  /** Straight to the clean hero: the bar, the flat screen, and no frame (a skip before the film has answered, a frame
   *  that cannot draw, or the cap). */
  const clean = useCallback(() => { finish(); setHandoff('done'); }, [finish]);
  const skip = useCallback(() => {
    // v39: a skipped video stops and fades into the clean hero at once.
    if (isVideo) { video.current?.pause(); finish(); setHandoff(state => state === 'wait' ? 'go' : state); return; }
    post({ action: 'skip' }); finish();
  }, [post, finish, isVideo]);
  /** v39: the video has ended (or played VIDEO_MAX seconds): the bar is open, and the video fades into the clean hero. */
  const videoEnded = useCallback(() => { finish(); setHandoff(state => state === 'wait' ? 'go' : state); }, [finish]);

  // The boot's lines, from what is known now (a count shows once the marketplace has answered).
  const lines = useMemo<Line[]>(() => [
    { id: 'media', label: 'MEDIA LISTED', value: count(media_), flag: count(media_) ? 'OK' : '' },
    { id: 'photographed', label: 'PHOTOGRAPHED ON SITE', value: count(totals?.photographed), flag: count(totals?.photographed) ? 'OK' : '' },
    { id: 'digital', label: 'DIGITAL SCREENS', value: count(totals?.digital), flag: count(totals?.digital) ? 'OK' : '' },
    { id: 'stations', label: 'RAILWAY STATIONS', value: count(stations_), flag: count(stations_) ? 'OK' : '' },
    isVideo
      ? { id: 'film', label: 'OPENING VIDEO', value: '', flag: frameState.fallback ? 'OFF' : frameState.armed ? 'OK' : '' }
      : { id: 'film', label: 'OPENING FILM (ILLUSTRATIVE)', value: '', flag: frameState.fallback ? 'OFF' : frameState.armed ? 'OK' : '' },
    { id: 'ready', label: 'SYSTEM READY', value: '', flag: '' },
  ], [media_, stations_, totals?.digital, totals?.photographed, frameState.armed, frameState.fallback, isVideo]);

  // Decide once, in the browser and before the first paint, whether the opening plays.
  useLayoutEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches, slow = thin();
    // v39: ?opening replays it (Network admin -> Home opening -> "Watch on the home page").
    let seen = false; try { seen = sessionStorage.getItem(SEEN) === '1' && !/[?&]opening\b/.test(location.search); } catch { /* private mode */ }
    const intro = kind !== 'none' && !reduced && !slow && !seen && location.hash.length <= 1 && !document.documentElement.hasAttribute('data-in-skip');
    // A Skip pressed before the script ran leaves its address behind: it has done its job.
    if (location.hash === SKIP_HASH) history.replaceState(history.state, '', location.pathname + location.search);
    // ?debug on the home page's address reaches the frame too (its frame-time log: window.__instant.stats() inside it).
    const debug = /[?&]debug/.test(location.search) ? '&debug' : '';
    setPlan({ intro, reduced, src: intro && !isVideo ? `${FRAME}${debug}` : '' });
    if (!intro) { clean(); return; }
    const now = performance.now() / 1000; setBoot({ start: now, end: Math.max(now + BOOT_MIN, BOOT_END) });
    setPhase('boot');
  }, [clean, kind, isVideo]);

  // Hidden words cannot be reached by keyboard (a ref, so it works in React 18 and 19 alike).
  useLayoutEffect(() => { copy.current?.toggleAttribute('inert', phase !== 'ready'); }, [phase]);
  // The rest of the page (the header's logo, the sections' entrances) starts its own motion once the hero is open.
  useEffect(() => { if (phase === 'ready') document.documentElement.setAttribute('data-in-ready', ''); }, [phase]);

  // The boot's clock: elapsed time, so a slow frame never stops it; it ends on time whatever the network does.
  useEffect(() => {
    if (phase !== 'boot') return;
    let raf = 0, last = 0;
    const tick = (stamp: number) => {
      const now = performance.now() / 1000;
      if (stamp - last > 30) { last = stamp; setClock(now - boot.start); }
      if (now >= boot.end && (frameState.armed || frameState.fallback)) { setPhase('fade'); return; }
      if (now >= boot.end + (isVideo ? VIDEO_GRACE : BOOT_GRACE)) { clean(); return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase, boot, frameState.armed, frameState.fallback, clean, isVideo]);

  // The fade: the boot fades out as the film starts behind it (a frame that cannot draw goes straight to the clean hero).
  useEffect(() => {
    if (phase !== 'fade') return;
    const reveal = window.setTimeout(() => {
      setFrameState(state => ({ ...state, shown: true })); post({ action: 'start' });
      // v39: an uploaded video starts as the boot fades (muted and inline, so browsers let it play).
      if (isVideo) video.current?.play().catch(() => clean());
    }, FADE_MS / 2);
    const end = window.setTimeout(() => { if (frameState.fallback) clean(); else setPhase('film'); }, FADE_MS);
    return () => { clearTimeout(reveal); clearTimeout(end); };
  }, [phase, post, clean, frameState.fallback, isVideo]);

  // However the loading goes, the bar is usable INTRO_CAP seconds after the page opened, and the hero is clean soon after.
  useEffect(() => {
    if (!plan?.intro) return;
    const cap = Math.max(1, INTRO_CAP - performance.now() / 1000) * 1000;
    // v39: an uploaded video keeps playing behind the open bar (up to VIDEO_MAX seconds); the film is skipped.
    const timer = window.setTimeout(() => { if (!done.current) { if (isVideo) finish(); else skip(); } }, cap);
    // v40: a video is no longer removed by the clock (it ended at 32 s whatever it showed); it fades out when it ends.
    // The clock only clears a video that never started playing (a stalled download).
    const last = window.setTimeout(() => { if (!isVideo || !videoStarted.current) setHandoff(state => state === 'wait' ? 'done' : state); }, cap + 5000);
    return () => { clearTimeout(timer); clearTimeout(last); };
  }, [plan, skip, finish, isVideo]);

  // Where the giant screen lands: where the flat screen sits (made larger by the share of the giant screen's frame that
  // is its face, so the two faces match), in the hero's own pixels, which are the frame's.
  const measure = useCallback(() => {
    const section = stage.current, face = glass.current; if (!section || !face) return;
    const a = section.getBoundingClientRect(), b = face.getBoundingClientRect(); if (!b.width || !b.height) return;
    const cx = b.left - a.left + b.width / 2, cy = b.top - a.top + b.height / 2, w = b.width * 1.255, h = b.height * 1.4;
    const next = { x: Math.round(cx - w / 2), y: Math.round(cy - h / 2), w: Math.round(w), h: Math.round(h) }, key = JSON.stringify(next);
    if (key !== rect.current) { rect.current = key; post({ action: 'view', rect: next }); }
  }, [post]);
  useEffect(() => {
    // Once the handoff has started the giant screen stays where it is (the flat screen is on its way from it).
    if (!plan?.intro || handoff !== 'wait') return;
    measure();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => measure());
    if (stage.current) observer?.observe(stage.current); if (glass.current) observer?.observe(glass.current);
    addEventListener('resize', measure);
    return () => { observer?.disconnect(); removeEventListener('resize', measure); };
  }, [plan, measure, mode, handoff]);

  // What the screens show: the visitor's words, or the example for this mode, typed on once once the screen is on.
  const sample = mode === 'campaign' ? CAMPAIGN_SAMPLE : MOMENT_SAMPLE[template], design: Design = mode === 'campaign' ? 'campaign' : template;
  const typed = mode === 'campaign' ? screenWords(brief) : message.trim();
  const on = frameState.t >= SCREEN_ON || (phase === 'ready' && (!frameState.shown || handoff === 'done'));
  const typing = on && !typed && Boolean(plan) && !plan?.reduced && !typedOnce.has(design), first = typedOnce.size === 0;
  useEffect(() => {
    if (!typing) return;
    let length = 0, timer = 0;
    // The first example waits for the screen to power on; a design picked later starts typing at once.
    const start = window.setTimeout(() => {
      timer = window.setInterval(() => {
        length += 1; setDemo({ design, length });
        if (length >= sample.message.length) { clearInterval(timer); setTypedOnce(set => new Set(set).add(design)); }
      }, TYPE_MS);
    }, first ? POWER_MS : 160);
    return () => { clearTimeout(start); clearInterval(timer); setDemo(null); };
  }, [typing, design, sample, first]);
  const screen: Screen = typed ? { message: typed, from: '', typing: false }
    : !on ? { message: '', from: '', typing: false }
    : typing ? { message: sample.message.slice(0, demo?.design === design ? demo.length : 0), from: '', typing: true }
    : { message: sample.message, from: sample.from, typing: false };
  // The giant screen shows the same as the flat one, while the frame is there.
  const show = useCallback((force = false) => {
    const creative = { template: design, message: screen.message, from: screen.from, caret: true }, key = JSON.stringify(creative);
    if (key !== sent.current || force) { sent.current = key; post({ action: 'creative', creative }); }
  }, [post, design, screen.message, screen.from]);
  useEffect(() => { if (plan?.intro && handoff !== 'done') show(); }, [plan, handoff, show]);

  // The frame's reports. Messages sent before its script was listening are lost, so the view and the design are sent again.
  useEffect(() => {
    if (!plan?.intro || handoff === 'done') return;
    const hear = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow) return;
      const data = event.data as { type?: string; phase?: string; t?: number; armed?: boolean; box?: number[]; corners?: number[][] } | null;
      if (!data || data.type !== 'ad-hero-state') return;
      if (data.phase === 'loading' || data.phase === 'ready' || data.phase === 'fallback') { if (handoff === 'wait') { rect.current = ''; measure(); } show(true); }
      if (data.phase === 'loading' && data.armed) setFrameState(state => ({ ...state, armed: true }));
      if (data.phase === 'loading' && done.current) post({ action: 'skip' });
      if (data.phase === 'intro') { const t = Number(data.t) || 0; setFrameState(state => ({ ...state, armed: true, t })); if (t >= UI_AT) finish(); }
      if (data.phase === 'fallback') { setFrameState(state => ({ ...state, fallback: true })); if (done.current || frameState.shown) clean(); }
      if (data.phase === 'ready') {
        const xs = (data.corners ?? []).map(p => p[0]), ys = (data.corners ?? []).map(p => p[1]);
        const face = xs.length === 4 ? [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] : null;
        if (Array.isArray(data.box) && stage.current) stage.current.dataset.screen = data.box.join(' ');
        setFrameState(state => ({ ...state, armed: true, t: 1, face }));
        finish();
      }
    };
    addEventListener('message', hear);
    return () => removeEventListener('message', hear);
  }, [plan, handoff, finish, clean, post, measure, show, frameState.shown]);

  // The handoff: once the camera has landed (and the bar is open), the flat screen starts where the giant screen is in
  // the picture and settles into its own place while the city fades out; then the frame is unloaded.
  useEffect(() => {
    if (handoff !== 'wait' || phase !== 'ready' || !frameState.face || !frameState.shown) return;
    const timer = window.setTimeout(() => {
      const section = stage.current, face = glass.current, from = frameState.face;
      if (section && face && from) {
        const a = section.getBoundingClientRect(), b = face.getBoundingClientRect(), x = b.left - a.left, y = b.top - a.top;
        const sx = (from[2] - from[0]) / Math.max(1, b.width), sy = (from[3] - from[1]) / Math.max(1, b.height);
        if (Number.isFinite(sx) && sx > .2 && sx < 5 && Number.isFinite(sy) && sy > .2 && sy < 5)
          setFlip({ '--in-flip': `translate(${(from[0] - x).toFixed(1)}px, ${(from[1] - y).toFixed(1)}px) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})` } as CSSProperties);
      }
      setHandoff('go');
    }, HOLD_MS);
    return () => clearTimeout(timer);
  }, [handoff, phase, frameState.face, frameState.shown]);
  useEffect(() => {
    if (handoff !== 'go') return;
    const timer = window.setTimeout(() => setHandoff('done'), HANDOFF_MS);
    return () => clearTimeout(timer);
  }, [handoff]);

  // As the hero scrolls away, its glyphs drift out (and the frame, while it is there, pulls back).
  useEffect(() => {
    const section = stage.current; if (!section || !plan) return;
    let raf = 0, last = -1;
    const read = () => {
      raf = 0; const box = section.getBoundingClientRect(), p = Math.max(0, Math.min(1, -box.top / Math.max(1, box.height * .85)));
      if (Math.abs(p - last) < .004) return; last = p;
      section.style.setProperty('--in-scroll', p.toFixed(3)); post({ action: 'scroll', p: +p.toFixed(3) });
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(read); };
    read(); addEventListener('scroll', onScroll, { passive: true });
    return () => { removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); };
  }, [plan, post]);

  // The frame draws only while the hero is on screen.
  useEffect(() => {
    const element = stage.current; if (!element || !plan?.intro || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => {
      post({ action: entry.isIntersecting ? 'resume' : 'pause' });
      // v39: so does an uploaded video.
      const clip = video.current; if (!clip || clip.ended || !frameRef.current) return;
      if (entry.isIntersecting) clip.play().catch(() => {}); else clip.pause();
    }, { threshold: .02 });
    observer.observe(element);
    return () => observer.disconnect();
  }, [post, plan]);
  const frameRef = useRef(false); frameRef.current = frameState.shown;
  /** v39: the uploaded video's progress opens the bar and powers the screen as the film's does. */
  const onVideoTime = () => {
    const clip = video.current; if (!clip || !clip.duration) return;
    const t = Math.min(1, clip.currentTime / clip.duration);
    setFrameState(state => Math.abs(state.t - t) < .02 ? state : { ...state, t });
    if (t >= UI_AT) finish();
    if (clip.currentTime >= VIDEO_MAX) { clip.pause(); videoEnded(); }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (mode === 'campaign') window.dispatchEvent(new CustomEvent(PLAN_EVENT, { detail: { text: brief.trim().slice(0, PLAN_MAX) || undefined } }));
    else location.assign(momentHref(ROUTES.moment, { template, message: message.trim() || undefined }));
  };

  // The boot's typing: each line types its label, then shows its figure and flag.
  const span = Math.max(.6, boot.end - boot.start - .3), gap = span / lines.length, letters = Math.min(.3, gap * .7);
  const reveal = (index: number) => { const at = index * gap, k = Math.max(0, Math.min(1, (clock - at) / letters)); return { on: clock >= at, k, full: clock >= at + letters }; };
  const intro = Boolean(plan?.intro) && phase !== 'ready';
  // The banner film fills the preview screen until the visitor types a campaign or switches to Moment. It waits for the
  // opening to hand over, and stays on its poster with reduced motion, Save-Data or a slow connection.
  const showBanner = mode === 'campaign' && brief.trim() === '', playBanner = showBanner && phase === 'ready' && handoff !== 'wait';
  useEffect(() => {
    const film = banner.current; if (!film) return;
    if (playBanner && !matchMedia('(prefers-reduced-motion: reduce)').matches && !thin()) { film.muted = true; film.play().catch(() => { /* autoplay refused: the poster stays */ }); }
    else film.pause();
  }, [playBanner]);
  const blink = on && !plan?.reduced && screen.message !== '' && caret;
  const film = Boolean(plan?.intro) && handoff !== 'done';

  return <section ref={stage} className="in-hero" data-state={phase} data-mode={mode} data-entry={plan?.intro ? 'film' : 'plain'} data-handoff={handoff} data-frame={frameState.shown && film ? 'shown' : undefined} aria-labelledby="in-hero-title">
    {/* Before the page's script runs: a visitor who will not get the opening never sees its boot. */}
    {/* (v39: no barrel curve on the boot any more.) */}
    <script dangerouslySetInnerHTML={{ __html: `try{var c=navigator.connection||{};if(${kind === 'none' ? 'true||' : ''}(sessionStorage.getItem('${SEEN}')==='1'&&!/[?&]opening\\b/.test(location.search))||matchMedia('(prefers-reduced-motion: reduce)').matches||location.hash.length>1||c.saveData||/(^|-)(2g|3g)$/.test(c.effectiveType||''))document.documentElement.setAttribute('data-in-skip','')}catch(e){}` }}/>
    {film && <div className="in-hero-media" aria-hidden="true">
      {plan?.src && <iframe ref={frame} className="in-hero-frame" src={plan.src} title="Illustrative opening film" tabIndex={-1} aria-hidden="true" allow="accelerometer 'none'; camera 'none'; microphone 'none'; geolocation 'none'"/>}
      {/* v39: the administrator's own opening video (Network admin -> Home opening). */}
      {isVideo && videoUrl && <video ref={video} className="in-hero-video" src={videoUrl} muted playsInline preload="auto" tabIndex={-1} aria-hidden="true"
        onLoadedData={() => setFrameState(state => ({ ...state, armed: true }))} onPlaying={() => { videoStarted.current = true; }}
        onError={() => { setFrameState(state => ({ ...state, fallback: true })); if (done.current || frameRef.current) clean(); }}
        onTimeUpdate={onVideoTime} onEnded={videoEnded}/>}
      <span className="in-hero-shade"/>
      {!isVideo && <p className="in-hero-note">Illustrative</p>}
    </div>}

    {(phase === 'wait' || phase === 'boot' || phase === 'fade') && <div className="in-boot" aria-hidden="true">
      <p className="in-boot-head">INSTANT OS v39</p>
      <p className="in-boot-sub">(C) 2026 AD MEDIA OOH · MUMBAI</p>
      <ol className="in-boot-log">{lines.map((line, index) => {
        const r = reveal(index); if (phase === 'wait' || !r.on) return null;
        const label = line.label.slice(0, Math.ceil(line.label.length * r.k)), ready = line.id === 'ready', wait = line.id === 'film' && !line.flag;
        return <li key={line.id} className="in-boot-line" data-kind={ready ? 'ready' : line.id === 'film' ? 'film' : 'count'}>
          <span className="in-boot-row"><span className="in-boot-label">{label}{!r.full && <span className="in-boot-caret"/>}</span>
            {!ready && r.full && <><span className="in-boot-dots"/><span className="in-boot-value">{line.value}</span><span className="in-boot-flag" data-wait={wait ? '' : undefined}>{wait ? '...' : line.flag}</span></>}</span>
        </li>;
      })}</ol>
    </div>}
    {(intro || phase === 'wait') && <a className="in-skip" href={SKIP_HASH} onClick={event => { event.preventDefault(); if (frameState.shown) skip(); else clean(); }}>Skip intro</a>}
    <div className="in-drift" aria-hidden="true">{DRIFT.map(([glyph, x, y, v, r], i) => <i key={i} style={{ left: `${x}%`, bottom: `${y}%`, '--v': v, '--r': `${r}deg` } as CSSProperties}>{glyph}</i>)}</div>

    <div ref={copy} className="in-hero-copy">
      <h1 id="in-hero-title">Book media.<br/>Instantly.</h1>
      <p className="in-hero-sub">{mode === 'campaign' ? 'Hoardings, stations, trains and screens across Mumbai.' : 'A one-time message on a city screen.'}</p>
      <fieldset className="in-modes">
        <legend className="in-sr">What do you want to book?</legend>
        <label><input type="radio" name="in-hero-mode" value="campaign" checked={mode === 'campaign'} onChange={() => setMode('campaign')}/><span>Campaign</span></label>
        <label><input type="radio" name="in-hero-mode" value="moment" checked={mode === 'moment'} onChange={() => setMode('moment')}/><span>Moment</span></label>
      </fieldset>
      <form className="in-bar" onSubmit={submit}>
        <label htmlFor="in-hero-input">{mode === 'campaign' ? 'What are you promoting, and where?' : 'What should Mumbai see tonight?'}</label>
        <div className="in-bar-row">
          {mode === 'campaign'
            ? <input key="campaign" id="in-hero-input" type="text" value={brief} maxLength={PLAN_MAX} placeholder={`${CAMPAIGN_SAMPLE.message}, 5 lakh a month`} autoComplete="off" autoCapitalize="sentences" enterKeyHint="go" onChange={event => setBrief(event.target.value)}/>
            : <input key="moment" id="in-hero-input" type="text" value={message} maxLength={MESSAGE_MAX} placeholder={sample.message} autoComplete="off" autoCapitalize="sentences" enterKeyHint="go" onChange={event => setMessage(event.target.value)}/>}
          <button type="submit" className="in-bar-go">{mode === 'campaign'
            ? <><span className="in-long">Plan my campaign</span><span className="in-short">Plan it</span></>
            : <><span className="in-long">Book this moment</span><span className="in-short">Book it</span></>}<ArrowUpRight size={18} aria-hidden="true"/></button>
        </div>
      </form>
      {mode === 'campaign'
        ? <div className="in-try" role="group" aria-label="Examples">{EXAMPLES.map(example => <button key={example} type="button" onClick={() => setBrief(example)}>{example}</button>)}</div>
        : <fieldset className="in-chips"><legend className="in-sr">Design</legend>{MOMENT_TEMPLATES.map(item => <label key={item}><input type="radio" name="in-hero-design" value={item} checked={item === template} onChange={() => setTemplate(item)}/><span>{MOMENT_LABEL[item]}</span></label>)}</fieldset>}
    </div>

    {/* The preview screen: the words typed in the bar, on the design they would go out on (a preview, not a real site). */}
    <div className="in-screen in-corners" aria-hidden="true">
      <div ref={glass} className="in-screen-glass" style={flip ?? undefined}>
        <div className="in-screen-design">
          <CreativeCanvas template={design} message={screen.message} from={screen.from} onCaret={setCaret}/>
          {blink && !showBanner && <i className="in-screen-caret" style={{ left: `${caret[0] * 100}%`, top: `${caret[1] * 100}%`, width: `${caret[2] * 100}%`, height: `${caret[3] * 100}%` }}/>}
        </div>
        <video ref={banner} className="in-screen-banner" data-on={showBanner ? '' : undefined} src={BANNER} poster={BANNER_POSTER} muted loop playsInline preload="none" tabIndex={-1}/>
      </div>
    </div>
  </section>;
}
