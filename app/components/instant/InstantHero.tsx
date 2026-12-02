'use client';
// The home page's opening, "Instant OS" (v38: docs/v38-animated.md; earlier: v37-minimal, v36-hero, v35-hero).
// v38 (owner, 1 Dec 2026, on the live v36: "Add this animation which u have removed and logo entry animation more
// better... Fully animated"; then chose "Animation wapas, hero clean"):
//   1. The boot: a short log typed as real text in Doto on a CRT (bloom, scanlines, a slight barrel curve where the
//      browser draws SVG filters on the GPU, flicker, a vignette). Every line is true: AD Media's own catalogue counts,
//      and the film's own loading. The boot never waits for the network.
//   2. The broadcast card: AD Media's colour bars, [ ENTER ] and the counts. It continues by itself; a tap continues at
//      once. Then a glitch.
//   3. The film (public/instant, v36's, with a new logo entry): AD Media's mark builds itself out of glyphs, the camera
//      flies through its D, past the glyph hoardings, to the giant screen. The bar opens at 80% of the film.
//   4. The clean hero: once the camera has landed on the giant screen, the flat preview screen takes over from it (it
//      starts where the giant screen is in the picture and settles into its own place), the illustrative city fades
//      out and its frame is unloaded. What stays: the heading, one line, the bar, two examples, one honesty line and
//      the preview screen, which shows the visitor's words on the design as they type.
// The frame owns the 3D and is hidden from assistive technology; this component owns what is read and pressed. They
// talk by postMessage (docs/v36-hero.md). The film plays once per visit and can be skipped. A repeat visit, reduced
// motion, Save-Data, a 2g/3g connection or a link to a section get the clean hero at once, with no 3D code fetched.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { ROUTES } from '../../lib/routes';
import CreativeCanvas, { type Design } from './CreativeCanvas';
import { MESSAGE_MAX, MOMENT_LABEL, MOMENT_SAMPLE, MOMENT_TEMPLATES, momentHref, type MomentTemplate } from './moments';

/** The film's frame (public/instant). The static copy of the site swaps its own address in. */
const FRAME = '/instant/index.html?v=38';
const SEEN = 'admedia.instant.intro';
/** The planner (CampaignPlanner) listens for this event, fills itself in from the text and scrolls into view. */
const PLAN_EVENT = 'ad-plan-campaign';
const PLAN_MAX = 160;
/** Seconds after the page started loading (performance.now) when the boot ends; it lasts at least BOOT_MIN once shown. */
const BOOT_END = 2.6, BOOT_MIN = 1.5;
/** How long the boot may wait for the film at its end before the hero opens without it. */
const BOOT_GRACE = 1.2;
/** The broadcast card after SYSTEM READY: it continues by itself after this long (a tap continues at once). */
const CARD_MS = 900;
const GLITCH_MS = 320;
/** The bar opens when the film is this far through (v38: a little earlier, so it is usable well within ten seconds on a
 *  slow phone); the giant screen is on from SCREEN_ON, and the example is typed from then. */
const UI_AT = .72, SCREEN_ON = .8;
/** Once the camera has landed on the giant screen, it is held this long, then the flat screen takes over in HANDOFF_MS
 *  and the frame is unloaded. */
const HOLD_MS = 650, HANDOFF_MS = 900;
/** However the loading goes, the bar is usable this many seconds after the page opens. */
const INTRO_CAP = 10;
/** Skip is a link to this address, so it works even before the page's script has run (a link to a section skips the
 *  opening); with the script running it skips at once. */
const SKIP_HASH = '#skip-intro';
/** AD Media's colours (the logo's), as the broadcast card's colour bars. */
const SPECTRUM = ['#22A93A', '#DBDB00', '#F06A00', '#E01B24', '#DF1482', '#6D2683', '#2B3A9B', '#07B2F2'];
/** Glyphs that drift out of the hero as it scrolls away: character, left (%), bottom (%), speed, turn (fixed, so the
 *  server and the browser draw the same). */
const DRIFT = Array.from('#;7&D%@[]*0+=/<1>$', (glyph, i) => [glyph, (i * 37 + 11) % 97, (i * 23 + 5) % 40, .55 + ((i * 7) % 10) / 14, ((i * 53) % 90) - 45] as const);
/** The tube's slight barrel curve on the boot: a displacement map for an SVG filter (red: across, green: down; mid-grey
 *  moves nothing; made by scripts/instant-barrel.py). It bends the boot's text and its scanlines together. */
const BARREL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAeCAIAAADlxgqWAAAD9klEQVR42rWX3XLcNgyFD364K9uZ5JX72E1WBHpBgAS1atNeVIOhZa9n9ekcEATo4+uPz4YPxUfDoXhmPARN8BCooAmUI4QhlCuBkSvAgHis4hCLVTNah3Y8OlrHo+N5RhwnPl74OPH5gh4/cLSEyGgSoYLGUAkUZjDFSiMAEOblDgfcYQ5ykIEc3YARHTBQBzpoxBnBY31Bn9/xqDQS2kwg4T0SiAmEYCIKjqAB4CAHDPCgoQwkUMXiE3xCTujzW9JIaLM8KuuwaaH8TqEh0sKaZCkSGaiDJ1APJn18LZQqTCSNFFXGDW1MwUNBQ1iWoQQNkZIp1EqFuAeQdOjjc0OZGaMMKTTCV5RpVr0cgOdaRXLA0C3gqDJZAEmHdGg7UpKiipaMkUIzOKo82IFQgMzBvquVOs18og42iEE6XgNIjyJJUWVxTG3GDTZ5gocKSggVTPGrhVRk6AnEDjb0jnMwGc4O1eeqMRdhNhratnr1i4pflK5NrFCIE6gwDaBTUiTDaVB5bGLcosykqfKAbhzzKVYRicu+IwcxyGGG7mCD5H03dINK24rvuyrDJr7YdDHrLYeI4KmYI9MIKZLDGDZRBo2jG5TbVl2uvrxxoNDQHdA0juJHkNUStUooh3IRA2g+lS/WXHJl3GNX6P2iZPLyAg4fTElm5ZCpB46SXp8dX0Lr2UsIwt8ZdaNTyXZPgYMpna0HzlgL0HrDey+WPP/6cmwW11fxWSNqSXcoGtYnN1/2v118b7e6LrlQlNz4y7GA/yJSiEr7n0pKTP1mwiTQvgXquT23LvkmOP0Opf4H0fXZuN3IBLUGt1W45g3XLZrbZJZgyq1042wpCjeb9K3GboWXodZgFjUgmKygFPEGxywtVOryxrP3JJsSVZIkoFqNGdpb1OxRKEchH3yzqo604jzGQyG/34zAmyN4K/2FYHXoDGFofwSQGczQDWzgCZRYy8rp2jwl3lO25MrmyB1KtH4Zej5x9jhsefRKBp4tSzKNFqKKNLEi34tZ9C7P3sPUnkLLSKMCPQ+c2a3JUKiDbQeyrR9lvzJt+7zQ3NhU3JntV6CMeB1J0yEDZe8vUbp0qsb5P+0y2jvMiyqyd6eak0UT6K9PSIec0djOxnsyreY8vRuNKbJiLSxalfCikFRtCs3WziseAv31BRljUQefO1BfQ8KcHKpxsfl960amPIGyO1VHqwvKGAz157cYiMbsSLtOY4yqMdSiUp+uClWmksJb5soaACfKmJ7153fIqwCdoHNNluglmcq8RznfzM6BsW31lTd7CldhJsocnZ8N+ucP8CvmaipM1DesbRzOWuC+H8N38nCRp8mWN5Xm2XAojoa/ACt6xKYLz1rXAAAAAElFTkSuQmCC';
/** Sets html[data-in-curve] where SVG filters are drawn on the GPU (Chromium, Firefox). WebKit (Safari, and every browser
 *  on iOS) draws them on the CPU at each repaint, so the boot keeps straight lines there. */
const CURVE_SCRIPT = "try{var u=navigator.userAgent;if(!(/AppleWebKit/.test(u)&&!/Chrome|Chromium|Android/.test(u)))document.documentElement.setAttribute('data-in-curve','')}catch(e){}";
const webkitOnly = (u: string) => /AppleWebKit/.test(u) && !/Chrome|Chromium|Android/.test(u);
/** The flat screen powers on in POWER_MS (without the film), then types the example once per design, a letter every
 *  TYPE_MS. */
const POWER_MS = 520, TYPE_MS = 58;
/** The campaign design's example wording (the same as creative.js TEMPLATES.campaign.sample). */
export const CAMPAIGN_SAMPLE = { message: 'New homes in Thane West', from: 'Site visits open this weekend' };
/** Briefs a visitor can start from (two: the hero is kept to the point). */
const EXAMPLES = ['New homes in Thane West, 5 lakh a month', 'A store opening in Andheri'];
/** The one honesty line under the bar (both modes). */
const HONEST = 'Nothing is booked online; AD Media confirms availability and price.';

export type HeroTotals = { media?: number; digital?: number; stationsWithMedia?: number; photographed?: number } | null;
type Plan = { intro: boolean; reduced: boolean; src: string };
type Phase = 'wait' | 'boot' | 'card' | 'glitch' | 'film' | 'ready';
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

export default function InstantHero({ totals = null, media, stations }: { totals?: HeroTotals; media?: number; stations?: number }) {
  const [plan, setPlan] = useState<Plan | null>(null), [phase, setPhase] = useState<Phase>('wait'), [clock, setClock] = useState(0);
  const [frameState, setFrameState] = useState<Frame>({ armed: false, shown: false, fallback: false, t: 0, face: null });
  const [handoffState, setHandoff] = useState<Handoff>('wait'), [flip, setFlip] = useState<CSSProperties | null>(null);
  const [mode, setMode] = useState<Mode>('campaign'), [template, setTemplate] = useState<MomentTemplate>('birthday');
  const [brief, setBrief] = useState(''), [message, setMessage] = useState('');
  const [boot, setBoot] = useState({ start: 0, end: 0 }), [caret, setCaret] = useState<number[] | null>(null);
  /** The example being typed on the screen (which design, how many letters), and the designs already typed once. */
  const [demo, setDemo] = useState<{ design: Design; length: number } | null>(null), [typedOnce, setTypedOnce] = useState<ReadonlySet<Design>>(() => new Set());
  const stage = useRef<HTMLElement>(null), frame = useRef<HTMLIFrameElement>(null), copy = useRef<HTMLDivElement>(null), glass = useRef<HTMLDivElement>(null);
  const done = useRef(false), sent = useRef(''), rect = useRef('');
  // A frame that was never shown (the visitor skipped during the boot or the card) is not waited for: the hero is clean.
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
  const skip = useCallback(() => { post({ action: 'skip' }); finish(); }, [post, finish]);

  // The boot's lines, from what is known now (a count shows once the marketplace has answered).
  const lines = useMemo<Line[]>(() => [
    { id: 'media', label: 'MEDIA LISTED', value: count(media_), flag: count(media_) ? 'OK' : '' },
    { id: 'photographed', label: 'PHOTOGRAPHED ON SITE', value: count(totals?.photographed), flag: count(totals?.photographed) ? 'OK' : '' },
    { id: 'digital', label: 'DIGITAL SCREENS', value: count(totals?.digital), flag: count(totals?.digital) ? 'OK' : '' },
    { id: 'stations', label: 'RAILWAY STATIONS', value: count(stations_), flag: count(stations_) ? 'OK' : '' },
    { id: 'film', label: 'OPENING FILM (ILLUSTRATIVE)', value: '', flag: frameState.fallback ? 'OFF' : frameState.armed ? 'OK' : '' },
    { id: 'ready', label: 'SYSTEM READY', value: '', flag: '' },
  ], [media_, stations_, totals?.digital, totals?.photographed, frameState.armed, frameState.fallback]);

  // Decide once, in the browser and before the first paint, whether the opening plays.
  useLayoutEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches, slow = thin();
    let seen = false; try { seen = sessionStorage.getItem(SEEN) === '1'; } catch { /* private mode */ }
    const intro = !reduced && !slow && !seen && location.hash.length <= 1 && !document.documentElement.hasAttribute('data-in-skip');
    if (!webkitOnly(navigator.userAgent)) document.documentElement.setAttribute('data-in-curve', '');
    // A Skip pressed before the script ran leaves its address behind: it has done its job.
    if (location.hash === SKIP_HASH) history.replaceState(history.state, '', location.pathname + location.search);
    // ?debug on the home page's address reaches the frame too (its frame-time log: window.__instant.stats() inside it).
    const debug = /[?&]debug/.test(location.search) ? '&debug' : '';
    setPlan({ intro, reduced, src: intro ? `${FRAME}${debug}` : '' });
    if (!intro) { clean(); return; }
    const now = performance.now() / 1000; setBoot({ start: now, end: Math.max(now + BOOT_MIN, BOOT_END) });
    setPhase('boot');
  }, [clean]);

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
      if (now >= boot.end && (frameState.armed || frameState.fallback)) { setPhase('card'); return; }
      if (now >= boot.end + BOOT_GRACE) { clean(); return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase, boot, frameState.armed, frameState.fallback, clean]);

  // The broadcast card: it continues by itself; [ ENTER ] continues at once. The glitch always follows it, and tears it.
  const enter = useCallback(() => setPhase(current => current === 'card' ? 'glitch' : current), []);
  useEffect(() => {
    if (phase !== 'card') return;
    const timer = window.setTimeout(enter, CARD_MS);
    return () => clearTimeout(timer);
  }, [phase, enter]);
  // The glitch: the film starts behind it (a frame that cannot draw goes straight to the clean hero).
  useEffect(() => {
    if (phase !== 'glitch') return;
    const reveal = window.setTimeout(() => { setFrameState(state => ({ ...state, shown: true })); post({ action: 'start' }); }, GLITCH_MS / 2);
    const end = window.setTimeout(() => { if (frameState.fallback) clean(); else setPhase('film'); }, GLITCH_MS);
    return () => { clearTimeout(reveal); clearTimeout(end); };
  }, [phase, post, clean, frameState.fallback]);

  // However the loading goes, the bar is usable INTRO_CAP seconds after the page opened, and the hero is clean soon after.
  useEffect(() => {
    if (!plan?.intro) return;
    const cap = Math.max(1, INTRO_CAP - performance.now() / 1000) * 1000;
    const timer = window.setTimeout(() => { if (!done.current) skip(); }, cap), last = window.setTimeout(() => setHandoff(state => state === 'wait' ? 'done' : state), cap + 5000);
    return () => { clearTimeout(timer); clearTimeout(last); };
  }, [plan, skip]);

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
    const observer = new IntersectionObserver(([entry]) => post({ action: entry.isIntersecting ? 'resume' : 'pause' }), { threshold: .02 });
    observer.observe(element);
    return () => observer.disconnect();
  }, [post, plan]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (mode === 'campaign') window.dispatchEvent(new CustomEvent(PLAN_EVENT, { detail: { text: brief.trim().slice(0, PLAN_MAX) || undefined } }));
    else location.assign(momentHref(ROUTES.moment, { template, message: message.trim() || undefined }));
  };

  // The boot's typing: each line types its label, then shows its figure and flag.
  const span = Math.max(.6, boot.end - boot.start - .3), gap = span / lines.length, letters = Math.min(.3, gap * .7);
  const reveal = (index: number) => { const at = index * gap, k = Math.max(0, Math.min(1, (clock - at) / letters)); return { on: clock >= at, k, full: clock >= at + letters }; };
  const intro = Boolean(plan?.intro) && phase !== 'ready';
  const blink = on && !plan?.reduced && screen.message !== '' && caret;
  const film = Boolean(plan?.intro) && handoff !== 'done';

  return <section ref={stage} className="in-hero" data-state={phase} data-mode={mode} data-entry={plan?.intro ? 'film' : 'plain'} data-handoff={handoff} data-frame={frameState.shown && film ? 'shown' : undefined} aria-labelledby="in-hero-title">
    {/* Before the page's script runs: a visitor who will not get the opening never sees its boot. */}
    {/* (And the tube's curve only where the browser draws SVG filters on the GPU: not Safari, nor any browser on iOS.) */}
    <script dangerouslySetInnerHTML={{ __html: `try{var c=navigator.connection||{};if(sessionStorage.getItem('${SEEN}')==='1'||matchMedia('(prefers-reduced-motion: reduce)').matches||location.hash.length>1||c.saveData||/(^|-)(2g|3g)$/.test(c.effectiveType||''))document.documentElement.setAttribute('data-in-skip','')}catch(e){}${CURVE_SCRIPT}` }}/>
    {film && <div className="in-hero-media" aria-hidden="true">
      {plan?.src && <iframe ref={frame} className="in-hero-frame" src={plan.src} title="Illustrative opening film" tabIndex={-1} aria-hidden="true" allow="accelerometer 'none'; camera 'none'; microphone 'none'; geolocation 'none'"/>}
      <span className="in-hero-shade"/>
      <p className="in-hero-note">Illustrative</p>
    </div>}

    <svg className="in-defs" aria-hidden="true" focusable="false"><filter id="in-barrel" x="0" y="0" width="1" height="1" colorInterpolationFilters="sRGB"><feImage href={BARREL} preserveAspectRatio="none" result="map"/><feDisplacementMap in="SourceGraphic" in2="map" scale="26" xChannelSelector="R" yChannelSelector="G"/></filter></svg>
    {(phase === 'wait' || phase === 'boot' || phase === 'card') && <div className="in-boot" aria-hidden="true">
      <p className="in-boot-head">INSTANT OS v38</p>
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
    {(phase === 'card' || phase === 'glitch') && <div className="in-tc" aria-hidden="true">
      <div className="in-tc-bars">{SPECTRUM.map(colour => <i key={colour} style={{ background: colour }}/>)}</div>
      <p className="in-tc-kicker">AD MEDIA OOH</p>
      <button type="button" className="in-tc-go" tabIndex={-1} onClick={enter}>[ ENTER ]</button>
      <p className="in-tc-meta">{media_ && stations_ ? `${count(media_)} MEDIA · ${stations_} STATIONS · MUMBAI` : 'OUTDOOR MEDIA · MUMBAI'}</p>
      <div className="in-tc-bars">{[...SPECTRUM].reverse().map(colour => <i key={colour} style={{ background: colour }}/>)}</div>
      <span className="in-tc-timer" style={{ animationDuration: `${CARD_MS}ms` }}/>
    </div>}
    {phase === 'glitch' && <div className="in-glitch" aria-hidden="true"/>}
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
      <p className="in-hero-more">{HONEST}</p>
    </div>

    {/* The preview screen: the words typed in the bar, on the design they would go out on (a preview, not a real site). */}
    <div className="in-screen in-corners" aria-hidden="true">
      <div ref={glass} className="in-screen-glass" style={flip ?? undefined}>
        <CreativeCanvas template={design} message={screen.message} from={screen.from} onCaret={setCaret}/>
        {blink && <i className="in-screen-caret" style={{ left: `${caret[0] * 100}%`, top: `${caret[1] * 100}%`, width: `${caret[2] * 100}%`, height: `${caret[3] * 100}%` }}/>}
      </div>
    </div>
  </section>;
}
