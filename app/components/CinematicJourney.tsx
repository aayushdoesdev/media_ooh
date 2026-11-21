'use client';

import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type TouchEvent } from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react';
import CinematicAtmosphere from './CinematicAtmosphere';
import '../cinematic-journey.css';

const CHAPTERS = [
  { id: 'ooh', label: 'OOH', number: '01', title: 'Own the skyline.', copy: 'A bigger canvas for your next big idea.', position: '50% 50%', mobilePosition: '50% 50%' },
  { id: 'train', label: 'TRAIN', number: '02', title: 'MOVE WITH MUMBAI.', copy: 'Your story, moving with the city.', position: '50% 50%', mobilePosition: '5.5% 50%' },
  { id: 'street', label: 'STREET', number: '03', title: 'Be part of the everyday.', copy: 'Make the familiar feel extraordinary.', position: '50% 50%', mobilePosition: '80% 50%' },
] as const;
type Connection = { saveData?: boolean; addEventListener?: (name: string, listener: () => void) => void; removeEventListener?: (name: string, listener: () => void) => void };
type Preferences = { ready: boolean; reduced: boolean; saveData: boolean };
type Timing = { current: number; duration: number };
const setFlag = (values: boolean[], index: number, value: boolean) => values[index] === value ? values : values.map((old, i) => i === index ? value : old);
const clock = (seconds: number) => `${Math.floor(seconds / 60).toString().padStart(2, '0')}:${Math.floor(seconds % 60).toString().padStart(2, '0')}`;

export default function CinematicJourney() {
  const section = useRef<HTMLElement>(null), stage = useRef<HTMLDivElement>(null);
  const videos = useRef<Array<HTMLVideoElement | null>>([]);
  const activeRef = useRef(0), generation = useRef(0), frame = useRef(0), headerOffset = useRef(76);
  const manualJump = useRef<{ top: number; until: number } | null>(null);
  const touch = useRef<{ x: number; y: number; time: number } | null>(null);
  const playbackIntent = useRef({ active: 0, permitted: false });
  const [active, setActive] = useState(0), [near, setNear] = useState(false), [visible, setVisible] = useState(false);
  const [pageVisible, setPageVisible] = useState(true), [paused, setPaused] = useState(false), [motionOptIn, setMotionOptIn] = useState(false);
  const [preferences, setPreferences] = useState<Preferences>({ ready: false, reduced: true, saveData: false });
  const [loaded, setLoaded] = useState([false, false, false]), [hasFrame, setHasFrame] = useState([false, false, false]);
  const [blocked, setBlocked] = useState([false, false, false]), [failed, setFailed] = useState([false, false, false]);
  const [playing, setPlaying] = useState([false, false, false]), [buffering, setBuffering] = useState([false, false, false]);
  const [timings, setTimings] = useState<Timing[]>(CHAPTERS.map(() => ({ current: 0, duration: 0 })));
  const [posterFailed, setPosterFailed] = useState([false, false, false]);
  const [retry, setRetry] = useState(0), [announcement, setAnnouncement] = useState('');
  const [ended, setEnded] = useState([false, false, false]);
  const [mediaRetry, setMediaRetry] = useState([0, 0, 0]);
  const permitted = preferences.ready && visible && pageVisible && !paused && !ended[active] && (!(preferences.reduced || preferences.saveData) || motionOptIn);
  activeRef.current = active;
  playbackIntent.current = { active, permitted };

  const pauseAll = useCallback(() => {
    playbackIntent.current.permitted = false;
    videos.current.forEach(video => video?.pause());
  }, []);
  const updateTime = useCallback((index: number, video: HTMLVideoElement) => {
    const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0;
    const current = Math.max(0, Math.min(duration || Infinity, video.currentTime || 0));
    setTimings(values => values[index].current === current && values[index].duration === duration ? values : values.map((value, i) => i === index ? { current, duration } : value));
  }, []);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const connection = (navigator as Navigator & { connection?: Connection }).connection;
    const read = () => {
      const reduced = media.matches, saveData = Boolean(connection?.saveData);
      setPreferences({ ready: true, reduced, saveData });
      if (reduced || saveData) { pauseAll(); setPaused(true); setMotionOptIn(false); }
    };
    const visibility = () => { if (document.hidden) pauseAll(); setPageVisible(!document.hidden); };
    const pageHide = () => { pauseAll(); setPageVisible(false); };
    read(); visibility();
    media.addEventListener('change', read); connection?.addEventListener?.('change', read);
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('pagehide', pageHide); window.addEventListener('pageshow', visibility);
    return () => {
      media.removeEventListener('change', read); connection?.removeEventListener?.('change', read);
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('pagehide', pageHide); window.removeEventListener('pageshow', visibility);
    };
  }, [pauseAll]);

  useEffect(() => {
    const node = stage.current;
    if (!node) return;
    if (typeof IntersectionObserver === 'undefined') { setNear(true); setVisible(true); return; }
    const preloadObserver = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) { setNear(true); preloadObserver.disconnect(); }
    }, { rootMargin: '450px 0px' });
    const visibilityObserver = new IntersectionObserver(entries => {
      const inView = entries.some(entry => entry.isIntersecting && entry.intersectionRatio > .12);
      if (!inView) pauseAll();
      setVisible(inView);
    }, { threshold: [0, .12, .3, .7, 1] });
    preloadObserver.observe(node); visibilityObserver.observe(node);
    return () => { preloadObserver.disconnect(); visibilityObserver.disconnect(); };
  }, [pauseAll]);

  useEffect(() => {
    const measure = () => {
      frame.current = 0;
      if (!section.current || !stage.current) return;
      const lock = manualJump.current;
      if (lock && Math.abs(window.scrollY - lock.top) > 4 && performance.now() < lock.until) return;
      manualJump.current = null;
      const rect = section.current.getBoundingClientRect();
      const travel = Math.max(1, section.current.offsetHeight - stage.current.offsetHeight);
      const progress = Math.max(0, Math.min(1, (headerOffset.current - rect.top) / travel));
      setActive(Math.max(0, Math.min(2, Math.floor(progress * 3))));
    };
    const onScroll = () => { if (!frame.current) frame.current = requestAnimationFrame(measure); };
    const onResize = () => {
      if (stage.current) headerOffset.current = parseFloat(getComputedStyle(stage.current).top) || 0;
      manualJump.current = null; onScroll();
    };
    const interruptJump = () => { manualJump.current = null; };
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(onResize);
    if (section.current) observer?.observe(section.current);
    if (stage.current) observer?.observe(stage.current);
    window.addEventListener('scroll', onScroll, { passive: true }); window.addEventListener('resize', onResize);
    window.addEventListener('wheel', interruptJump, { passive: true });
    onResize();
    return () => {
      window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onResize);
      window.removeEventListener('wheel', interruptJump); observer?.disconnect(); cancelAnimationFrame(frame.current);
    };
  }, []);

  useEffect(() => {
    if (!near || !preferences.ready || ((preferences.reduced || preferences.saveData) && !motionOptIn)) return;
    setLoaded(current => {
      const next = current.map((value, i) => value || i === active || (!preferences.saveData && Math.abs(i - active) === 1));
      return next.every((value, i) => value === current[i]) ? current : next;
    });
  }, [near, active, preferences, motionOptIn]);

  useEffect(() => {
    const token = ++generation.current;
    videos.current.forEach((video, i) => { if (video && (i !== active || !permitted)) video.pause(); });
    const video = videos.current[active];
    if (!video || !loaded[active] || !permitted || failed[active]) return;
    video.muted = true; video.defaultMuted = true; video.playsInline = true;
    const rejected = () => { if (generation.current === token) setBlocked(current => setFlag(current, active, true)); };
    try {
      Promise.resolve(video.play()).then(() => {
        // A delayed play promise must not wake a scene the visitor has left.
        const intent = playbackIntent.current;
        if (intent.active !== active || !intent.permitted) { video.pause(); return; }
        if (generation.current !== token) return;
        setBlocked(current => setFlag(current, active, false));
        if (video.readyState >= 2) setHasFrame(current => setFlag(current, active, true));
      }).catch(rejected);
    } catch { rejected(); }
    return () => { generation.current++; };
  }, [active, loaded, permitted, retry, failed]);

  useEffect(() => {
    const elements = videos.current;
    return () => { generation.current++; elements.forEach(video => { if (video) { video.pause(); video.removeAttribute('src'); video.load(); } }); };
  }, []);

  const jump = useCallback((index: number) => {
    const next = Math.max(0, Math.min(2, index));
    if (!section.current || !stage.current) return;
    const top = Math.max(0, section.current.getBoundingClientRect().top + window.scrollY - headerOffset.current + (section.current.offsetHeight - stage.current.offsetHeight) * next / 2);
    manualJump.current = { top, until: performance.now() + 1400 };
    activeRef.current = next;
    setActive(next); setAnnouncement(`Scene ${next + 1} of 3. ${CHAPTERS[next].label}.`);
    window.scrollTo({ top, behavior: preferences.reduced ? 'auto' : 'smooth' });
  }, [preferences.reduced]);

  function toggleMotion() {
    if (!paused && !blocked[active] && !failed[active] && !ended[active]) {
      playbackIntent.current.permitted = false;
      pauseAll(); setPaused(true); return;
    }
    if (ended[active]) {
      const video = videos.current[active];
      if (video && video.readyState > 0) { video.currentTime = 0; updateTime(active, video); }
      setEnded(current => setFlag(current, active, false));
    }
    setMotionOptIn(true); setPaused(false);
    if (failed[active]) {
      setMediaRetry(current => current.map((value, i) => i === active ? value + 1 : value));
      setHasFrame(current => setFlag(current, active, false));
    }
    setBlocked(current => setFlag(current, active, false)); setFailed(current => setFlag(current, active, false));
    setRetry(value => value + 1);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); jump(activeRef.current + (event.key === 'ArrowRight' ? 1 : -1)); }
    else if (event.key === 'Home' || event.key === 'End') { event.preventDefault(); jump(event.key === 'Home' ? 0 : 2); }
    else if (event.key === ' ' && event.target === event.currentTarget) { event.preventDefault(); toggleMotion(); }
  }
  function touchStart(event: TouchEvent<HTMLDivElement>) {
    manualJump.current = null;
    if ((event.target as Element).closest('button, a')) { touch.current = null; return; }
    const point = event.touches.length === 1 ? event.touches[0] : null;
    touch.current = point ? { x: point.clientX, y: point.clientY, time: performance.now() } : null;
  }
  function touchEnd(event: TouchEvent<HTMLDivElement>) {
    const start = touch.current, end = event.changedTouches[0]; touch.current = null;
    if (!start || !end || performance.now() - start.time > 900) return;
    const dx = end.clientX - start.x, dy = end.clientY - start.y;
    if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.8) jump(activeRef.current + (dx < 0 ? 1 : -1));
  }

  const chapter = CHAPTERS[active], timing = timings[active];
  const motionStopped = paused || blocked[active] || failed[active] || ended[active];
  const actualPlaying = playing[active] && permitted && !buffering[active] && !blocked[active] && !failed[active];
  const stillNote = ended[active] ? 'Scene complete · replay' : failed[active] ? 'Still preview · motion unavailable' : blocked[active] ? 'Still preview · tap play for motion' : paused ? preferences.saveData && !motionOptIn ? 'Data saver · still preview' : preferences.reduced && !motionOptIn ? 'Reduced motion · still preview' : 'Motion paused' : buffering[active] || !hasFrame[active] ? 'Loading motion…' : '';

  return <section className="cj-journey" id="journey" ref={section} aria-label="Outdoor, train and street advertising environments">
    <div className="cj-stage" ref={stage} tabIndex={0} data-chapter={chapter.id} data-playing={actualPlaying} data-motion={preferences.reduced ? 'reduced' : 'full'} onKeyDown={onKeyDown} onTouchStart={touchStart} onTouchEnd={touchEnd} onTouchCancel={() => { touch.current = null; }} aria-describedby="cj-keyboard-help">
      <div className="cj-scenes" aria-hidden="true">{CHAPTERS.map((item, i) => <div className={`cj-scene${active === i ? ' is-active' : ''}`} key={item.id} style={{ '--cj-position': item.position, '--cj-mobile-position': item.mobilePosition } as CSSProperties}>
        <img src={`/cinematic/media/${item.id}.jpg?v=9`} alt="" className="cj-poster" style={posterFailed[i] ? { opacity: 0 } : undefined} loading={i === 0 ? 'eager' : 'lazy'} fetchPriority={i === 0 ? 'high' : 'low'} onError={() => setPosterFailed(current => setFlag(current, i, true))}/>
        <video ref={node => { videos.current[i] = node; }} src={loaded[i] ? `/cinematic/media/${item.id}.mp4?v=9${mediaRetry[i] ? `&retry=${mediaRetry[i]}` : ''}` : undefined} poster={`/cinematic/media/${item.id}.jpg?v=9`} muted loop={item.id !== 'street'} playsInline preload={loaded[i] ? i === active ? 'auto' : 'metadata' : 'none'} disablePictureInPicture tabIndex={-1} className={hasFrame[i] && !failed[i] && !blocked[i] ? 'has-frame' : ''}
          onLoadedMetadata={event => updateTime(i, event.currentTarget)}
          onDurationChange={event => updateTime(i, event.currentTarget)}
          onTimeUpdate={event => updateTime(i, event.currentTarget)}
          onEnded={event => { updateTime(i, event.currentTarget); setEnded(current => setFlag(current, i, true)); setPlaying(current => setFlag(current, i, false)); setBuffering(current => setFlag(current, i, false)); }}
          onPlaying={event => {
            const intent = playbackIntent.current;
            if (intent.active !== i || !intent.permitted) { event.currentTarget.pause(); return; }
            if (event.currentTarget.readyState >= 2) setHasFrame(current => setFlag(current, i, true));
            setPlaying(current => setFlag(current, i, true)); setBuffering(current => setFlag(current, i, false)); setBlocked(current => setFlag(current, i, false));
          }}
          onPause={() => setPlaying(current => setFlag(current, i, false))}
          onWaiting={() => setBuffering(current => setFlag(current, i, true))}
          onCanPlay={() => setBuffering(current => setFlag(current, i, false))}
          onError={() => { if (loaded[i]) { setFailed(current => setFlag(current, i, true)); setHasFrame(current => setFlag(current, i, false)); setPlaying(current => setFlag(current, i, false)); setBuffering(current => setFlag(current, i, false)); } }}/>
      </div>)}</div>
      <CinematicAtmosphere chapter={chapter.id} playing={actualPlaying} reducedMotion={preferences.reduced || (preferences.saveData && !motionOptIn)}/>
      <div className="cj-shade" aria-hidden="true"/>
      <div className="cj-topline"><span>AD MEDIA OOH</span><span>Illustrative environment · Blender render</span></div>
      <div className="cj-copy" key={chapter.id}>
        <span className="cj-chapter-number">{chapter.number} <i/> {chapter.label === 'OOH' ? 'OUTDOOR' : chapter.label}</span>
        <h1 className={active === 1 ? 'cj-train-title' : undefined}>{chapter.title}</h1>
        <p>{chapter.copy}</p>
        {active === 2 && <a className="cj-cta" href="#contact">Plan your campaign <ArrowUpRight size={20}/></a>}
      </div>
      <div className="cj-bottom">
        <div className={`cj-playback${timing.duration ? ' is-ready' : ''}`} key={chapter.id}>
          <progress className="cj-progress" max={timing.duration || 1} value={timing.current} aria-label={`${chapter.label} scene playback`} aria-valuetext={timing.duration ? `${clock(timing.current)} of ${clock(timing.duration)}` : 'Still preview'}/>
        </div>
        <nav className="cj-chapters" aria-label="Choose an environment">{CHAPTERS.map((item, i) => <button type="button" key={item.id} aria-pressed={active === i} onClick={() => jump(i)}><span>{item.number}</span>{item.label}<i aria-hidden="true"/></button>)}</nav>
        <div className="cj-controls">
          <span className="cj-motion-status">{posterFailed[active] && !hasFrame[active] ? 'Preview unavailable' : stillNote || 'Scroll to explore'}</span>
          {timing.duration > 0 && <span className="cj-elapsed" aria-hidden="true">{clock(timing.current)}<span> / {clock(timing.duration)}</span></span>}
          <button type="button" className="cj-toggle" onClick={toggleMotion} aria-label={ended[active] ? 'Replay scene motion' : failed[active] ? 'Retry scene motion' : motionStopped ? 'Play scene motion' : 'Pause scene motion'} aria-pressed={!motionStopped} title={ended[active] ? 'Replay motion' : failed[active] ? 'Retry motion' : motionStopped ? 'Play motion' : 'Pause motion'}>{ended[active] ? <RotateCcw size={16}/> : motionStopped ? <Play size={17}/> : <Pause size={17}/>}</button>
          <span className="cj-control-divider"/>
          <button type="button" onClick={() => jump(active - 1)} disabled={active === 0} aria-label="Previous environment"><ChevronLeft size={20}/></button><button type="button" onClick={() => jump(active + 1)} disabled={active === 2} aria-label="Next environment"><ChevronRight size={20}/></button>
        </div>
      </div>
      <p className="cj-sr-only" id="cj-keyboard-help">Scroll vertically to explore. Use left and right arrow keys or swipe horizontally to change environment. Space pauses motion when this scene is focused. The street scene holds its final frame; use Replay to watch it again.</p>
      <p className="cj-sr-only" role="status" aria-live="polite">{announcement}</p>
    </div>
  </section>;
}
