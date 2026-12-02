'use client';
// v35: "Plan a campaign", the home page's strongest section (campaigns are AD Media's main business). The visitor says
// what they promote, the goal, where, a monthly budget, how long and, if they like, the media; Instant plans it from the
// real catalogue (planner.ts says how; "How it picks" on the page too). Nothing is booked or charged here: AD Media
// confirms availability and the price. On the deployed site a quote request is saved in the team's enquiry inbox; the
// static copy has no server (its build sets SENDS to false), so it hands the same request to WhatsApp for the visitor
// to send. "Near me" asks the browser for the position only when tapped; it stays in this page, never stored or sent.
// v36 (owner: "More better", then "minimalist, to the point"):
//   - It plans live. A starting plan from the default answers shows as soon as the section is near the screen, labelled
//     so; every change re-plans after a short pause. Removed or swapped-out listings stay out; a new duration keeps the
//     picks (rates are monthly).
//   - Results first. On a desktop the answers sit in a compact sticky column beside the plan. On a phone they fold into
//     one line with Edit, the plan comes right below, and a sticky bar carries the monthly total and "Request a quote".
//   - The plan is shown, not only listed: the budget split by media type, a small map of the picks drawn on Natural
//     Earth's coast (the file the opening loads), bigger photo cards numbered as on the map, and one honest stretch:
//     "With ₹X more a month: <a real listing>", X being exactly its sheet cost minus what is left.
//   - Example briefs as chips that fill the answers and plan at once.
//   - Few words: terse labels, one line for the rates and "not a booking", "How it picks" folded away.
// Photos, the coast and the area research load only when the section comes near the screen, so the opening above it
// carries none of their weight. The section around this component (id="campaign", its heading and counts) belongs to
// the home page (Landing.tsx).
import { memo, startTransition, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type FormEvent, type RefObject } from 'react';
import { ArrowUpRight, Check, ChevronDown, LocateFixed, Mail, Map as MapIcon, MessageCircle, Plus, Printer, Shuffle, SlidersHorizontal, Trash2, X } from 'lucide-react';
import { ROUTES } from '../../lib/routes';
import { whatsappHref } from '../../lib/whatsapp';
import { availabilityFor, codeOf, formatLabel, money, regionLabel, sitePath, titleOf, type AreaKnowledge } from '../market/model';
import { PLAN_LIMIT, planActions, useCatalogue, usePlan } from '../market/store';
import { CONTACT } from '../site/SiteChrome';
import { useWhatsapp } from '../site/WhatsApp';
import { PLAN_EVENT, PLAN_TEXT_MAX, plannerMounted, type PlanEventDetail } from './plan-link';
import { figureSource, listingFacts, loadKnowledge, placesOf, rateSource, type PlaceFact } from './places';
import {
  DEFAULT_BUDGET, DEFAULT_DURATION, GOALS, MAX_PICKS, MEDIA_HUES, NEAR_KM, PLAN_FORMATS, PRESETS, acceptStretch, answersLine, areaLabel, budgetShort,
  budgetSplit, budgetStops, buildPlan, costWords, durationLabel, durationStops, exploreSelection, fillPlan, fitView, mapPoints, monthsFor,
  pinsNote, planAsText, planSteps, prefillFrom, quoteRequest, regionChoices, removePick, sameArea, sameDuration, scaleBarKm, stationChoices, stretchFor, suggestAreas,
  swapPick, wherePhrase, withDuration, type Area, type CampaignPlan, type Duration, type Goal, type MapPoint, type PlannerInput, type Preset, type QuoteContact,
  type Stretch,
} from './planner';
import { FORMAT_PLURAL, type Spot } from './search';

export { openPlanner } from './plan-link';

/** True where a server saves the request (the deployed site); the static copy's build sets this to false. */
const SENDS = true;
/** The coast the plan's map is drawn on (Natural Earth, public domain). The opening loads the same file. */
const COAST_DATA = '/journey/data/coast.json';

const validPhone = (value: string) => /^[+\d\s().-]+$/.test(value) && value.replace(/\D/g, '').length >= 7 && value.replace(/\D/g, '').length <= 15;
const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Under 1000 px the answers fold into one line (instant-ai.css uses the same width). */
const folded = () => typeof matchMedia === 'function' && matchMedia('(max-width: 999px)').matches;
/** Scrolls an element to just below the sticky header, unless it is already in view there. */
function scrollBelowHeader(element: Element | null | undefined) {
  if (!element) return;
  const header = document.querySelector('.nx-header')?.getBoundingClientRect().bottom ?? 0, box = element.getBoundingClientRect();
  if (box.top >= header && box.top < window.innerHeight * .6) return;
  window.scrollTo({ top: Math.max(0, box.top + window.scrollY - header - 12), behavior: reducedMotion() ? 'auto' : 'smooth' });
}
/** "46%"; "<1%" for a sliver. */
const pct = (share: number) => share > 0 && share < .005 ? '<1%' : `${Math.round(share * 100)}%`;
const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;
type Ring = Array<[number, number]>;
let coastLoad: Promise<Ring> | null = null;
/** The coast, once per page view. An empty ring when it cannot be read: the map then shows the pins without land. */
function loadCoast(): Promise<Ring> {
  coastLoad ??= fetch(COAST_DATA)
    .then(response => response.ok ? response.json() as Promise<{ ring?: unknown }> : Promise.reject(new Error('coast')))
    .then(data => (Array.isArray(data.ring) ? data.ring : []).filter((point): point is [number, number] => Array.isArray(point) && Number.isFinite(point[0]) && Number.isFinite(point[1])))
    .catch(() => { coastLoad = null; return []; });
  return coastLoad;
}
type Locating = 'idle' | 'asking' | 'denied' | 'unavailable';
type Sent = { text: string; reference?: string; opened?: boolean };
/** A function that keeps its identity from render to render but always runs the latest one given: the plan (a large
 *  tree, memoised) is then not redrawn at every key press or slider step only because its handlers were made anew. */
function useStable<A extends unknown[], R>(fn: (...args: A) => R): (...args: A) => R {
  const ref = useRef(fn);
  useLayoutEffect(() => { ref.current = fn; });
  return useCallback((...args: A) => ref.current(...args), []);
}

export default function CampaignPlanner() {
  const { sites, error, retry } = useCatalogue(), whatsapp = useWhatsapp(), mediaPlan = usePlan();
  const id = useId();
  const root = useRef<HTMLDivElement>(null), briefBox = useRef<HTMLInputElement>(null), budgetRange = useRef<HTMLInputElement>(null);
  const summary = useRef<HTMLDivElement>(null), bar = useRef<HTMLDivElement>(null);
  const [knowledge, setKnowledge] = useState<AreaKnowledge | null>(null), [knowledgeFailed, setKnowledgeFailed] = useState(false), [coast, setCoast] = useState<Ring | null>(null);
  const [brief, setBrief] = useState(''), [goal, setGoal] = useState<Goal>('launch'), [areas, setAreas] = useState<Area[]>([]);
  const [near, setNear] = useState<Spot | null>(null), [locating, setLocating] = useState<Locating>('idle');
  const [budget, setBudget] = useState(DEFAULT_BUDGET), [ownBudget, setOwnBudget] = useState<number | null>(null);
  // v35 (review): true when words from elsewhere were planned without a budget in them, so the page says which it used.
  const [assumed, setAssumed] = useState(false);
  const [duration, setDuration] = useState<Duration>(DEFAULT_DURATION), [ownDuration, setOwnDuration] = useState<Duration | null>(null), [formats, setFormats] = useState<string[]>([]);
  // v36: the answers are the defaults until the visitor (or a brief from elsewhere, or an example) changes one.
  const [touched, setTouched] = useState(false), [preset, setPreset] = useState<string | null>(null);
  // v36: `nearScreen`: the plan, photos and the coast are made only then. `editing`: a phone's answers are open.
  const [nearScreen, setNearScreen] = useState(false), [editing, setEditing] = useState(false), [barShown, setBarShown] = useState(false);
  const [excluded, setExcluded] = useState<string[]>([]), [edits, setEdits] = useState<{ key: string; plan: CampaignPlan } | null>(null);
  const [pending, setPending] = useState<string | null>(null), [focusPlan, setFocusPlan] = useState(false), [announce, setAnnounce] = useState('');
  const [open, setOpen] = useState<string | null>(null), [quoting, setQuoting] = useState(false), [stationPick, setStationPick] = useState('');
  // v36: after a swap, a removal, a fill or the stretch, the focus goes to the changed card (or the one now in its place).
  const [refocus, setRefocus] = useState<number | null>(null);

  // The section is planned as it comes near the screen: the opening above it carries none of this. The first plan is a
  // large render, so while the opening still plays it waits until the planner itself is on screen (main, v36 review: on a
  // phone at CPU x4 it made a 418 ms task in the middle of the boot).
  useEffect(() => {
    const element = root.current;
    if (!element || typeof IntersectionObserver === 'undefined') { setNearScreen(true); return; }
    const hero = document.querySelector('.in-hero');
    const openingDone = () => !hero || !hero.isConnected || hero.getAttribute('data-state') === 'ready';
    let near = false, started = false;
    const nearby = new IntersectionObserver(entries => { near = entries.some(entry => entry.isIntersecting); check(); }, { rootMargin: '700px 0px' });
    const onScreen = new IntersectionObserver(entries => { if (entries.some(entry => entry.isIntersecting)) start(); });
    const watch = hero ? new MutationObserver(() => check()) : null;
    const stop = () => { nearby.disconnect(); onScreen.disconnect(); watch?.disconnect(); };
    const start = () => { if (started) return; started = true; stop(); startTransition(() => setNearScreen(true)); };
    const check = () => { if (near && openingDone()) start(); };
    nearby.observe(element); onScreen.observe(element);
    if (hero && watch) watch.observe(hero, { attributes: true, attributeFilter: ['data-state'] });
    return stop;
  }, []);
  // The area research (40 KB) and the coast (4 KB) are fetched then too, not with the page.
  // (As transitions: the first plan is drawn in slices the browser can interrupt.)
  useEffect(() => { if (!nearScreen) return; let live = true; loadKnowledge().then(value => { if (live) startTransition(() => setKnowledge(value)); }).catch(() => { if (live) startTransition(() => setKnowledgeFailed(true)); }); return () => { live = false; }; }, [nearScreen]);
  useEffect(() => { if (!nearScreen) return; let live = true; void loadCoast().then(ring => { if (live) setCoast(ring); }); return () => { live = false; }; }, [nearScreen]);

  // The answers, and the answers the plan is made from: those follow after a short pause (a slider is not re-planned at
  // every step), or at once after an example, a brief from elsewhere or the stretch. The new plan is drawn as a
  // transition, in slices the browser can interrupt, so the answers themselves never wait for it.
  const input: PlannerInput = useMemo(() => ({ brief, goal, areas, near, budget, duration, formats }), [brief, goal, areas, near, budget, duration, formats]);
  // `shownTouched`: the plan's own label ("Starting plan" or "Your plan") changes with the plan, not at the first key press.
  const [planned, setPlanned] = useState<PlannerInput>(input), [shownTouched, setShownTouched] = useState(false), now = useRef(false);
  useEffect(() => {
    const follow = () => startTransition(() => { setPlanned(input); setShownTouched(touched); });
    if (now.current) { now.current = false; follow(); return; }
    const timer = window.setTimeout(follow, 160);
    return () => window.clearTimeout(timer);
  }, [input, touched]);
  const settled = planned === input;
  // The picks do not depend on the duration, so an edited plan is kept when only the duration changes.
  const plannedKey = useMemo(() => JSON.stringify({ ...planned, duration: null }), [planned]);
  const ready = nearScreen && Boolean(sites) && (Boolean(knowledge) || knowledgeFailed);
  const basePlan = useMemo(() => ready && sites ? buildPlan(planned, sites, { exclude: excluded }, knowledge) : null, [ready, sites, planned, excluded, knowledge]);
  const plan = useMemo(() => edits && edits.key === plannedKey ? withDuration(edits.plan, planned.duration) : basePlan, [edits, plannedKey, basePlan, planned.duration]);
  const stretch = useMemo(() => plan && sites ? stretchFor(plan, planned, sites, knowledge) : null, [plan, planned, sites, knowledge]);
  const edit = (next: CampaignPlan) => { setEdits({ key: plannedKey, plan: next }); setExcluded(next.excluded); };

  const regions = useMemo(() => regionChoices(sites ?? []), [sites]);
  const stations = useMemo(() => stationChoices(sites ?? []), [sites]);
  // Places found in the brief, except a station whose region is already chosen (it is in the plan's reach already).
  const suggested = useMemo(() => {
    if (!sites || brief.trim().length <= 2) return [];
    const chosenRegions = new Set(areas.filter(area => area.kind === 'region').map(area => area.value));
    return suggestAreas(brief, sites, areas).filter(area => area.kind !== 'station' || !sites.some(site => site.station === area.value && chosenRegions.has(site.city)));
  }, [sites, brief, areas]);
  // A budget or a length written in the brief is offered as a chip, not applied while the visitor is still typing.
  const found = useMemo(() => sites && brief.trim().length > 2 ? prefillFrom(brief, sites) : null, [sites, brief]);
  const foundBudget = found?.budget != null && found.budget >= 5000 && found.budget <= 1e8 && Math.round(found.budget) !== budget ? Math.round(found.budget) : null;
  const foundDuration = found?.duration && !sameDuration(found.duration, duration) ? found.duration : null;
  const stops = useMemo(() => budgetStops(ownBudget), [ownBudget]);
  const budgetIndex = Math.max(0, stops.indexOf(budget));
  const lengths = useMemo(() => durationStops(ownDuration), [ownDuration]);
  const durationIndex = Math.max(0, lengths.findIndex(stop => stop.count === duration.count && stop.unit === duration.unit));

  /** Any change by the visitor: the plan is theirs now, and no example is selected any more. */
  const touch = () => { setTouched(true); setPreset(null); };
  /** A new brief (an example, the hero, the address): earlier removals and edits no longer apply; it plans at once. */
  const fresh = () => { now.current = true; setTouched(true); setExcluded([]); setEdits(null); setNearScreen(true); };
  const reveal = useCallback((toPlan: boolean) => {
    if (toPlan) { setFocusPlan(true); return; }
    setEditing(true);
    scrollBelowHeader(root.current?.closest('section') ?? root.current);
    window.setTimeout(() => briefBox.current?.focus({ preventScroll: true }), 0);
  }, []);
  /** Fills the planner in from words typed elsewhere (the hero, or the address) and plans at once. */
  const apply = useCallback((text: string) => {
    if (!sites) { setPending(text); setNearScreen(true); return; }
    const fill = prefillFrom(text, sites);
    setBrief(fill.brief);
    if (fill.areas.length) setAreas(fill.areas);
    if (fill.formats.length) setFormats(fill.formats);
    if (fill.goal) setGoal(fill.goal);
    const given = fill.budget != null && fill.budget >= 5000 && fill.budget <= 1e8;
    if (given) { setOwnBudget(fill.budget); setBudget(Math.round(fill.budget!)); }
    setAssumed(!given);
    if (fill.duration) { setOwnDuration(fill.duration); setDuration(fill.duration); }
    setPreset(null);
    now.current = true; setTouched(true); setExcluded([]); setEdits(null); setNearScreen(true);
  }, [sites]);
  /** An example brief: every answer at once. */
  function applyPreset(example: Preset) {
    setBrief(example.brief); setGoal(example.goal); setAreas(example.areas.filter(area => area.kind === 'station' ? stations.some(station => station.value === area.value) : regions.some(region => region.value === area.value)));
    setNear(null); setFormats(example.formats);
    if (!budgetStops().includes(example.budget)) setOwnBudget(example.budget);
    setBudget(example.budget); setAssumed(false);
    if (!durationStops().some(stop => sameDuration(stop, example.duration))) setOwnDuration(example.duration);
    setDuration(example.duration);
    fresh(); setPreset(example.id);
  }

  // The home page's hero (and anything else) opens the planner with this event; see plan-link.ts.
  useEffect(() => {
    const release = plannerMounted();
    const onPlan = (event: Event) => {
      const text = (event as CustomEvent<PlanEventDetail>).detail?.text?.trim().slice(0, PLAN_TEXT_MAX);
      if (text) apply(text);
      reveal(Boolean(text));
    };
    addEventListener(PLAN_EVENT, onPlan);
    return () => { removeEventListener(PLAN_EVENT, onPlan); release(); };
  }, [apply, reveal]);
  // Another page sent the visitor here with a brief (?plan=…#campaign). Read once (the server has no address bar), then dropped.
  useEffect(() => {
    const given = new URLSearchParams(location.search).get('plan');
    if (!given?.trim()) return;
    try { history.replaceState(history.state, '', `${location.pathname}${location.hash}`); } catch { /* the address keeps it; harmless */ }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the brief in the address is applied once, on arrival
    apply(given.trim().slice(0, PLAN_TEXT_MAX)); reveal(true);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- once, on arrival
  // A brief that arrived before the catalogue did is planned as soon as it loads.
  // eslint-disable-next-line react-hooks/set-state-in-effect -- applying a queued brief once the catalogue has arrived
  useEffect(() => { if (sites && pending) { const text = pending; setPending(null); apply(text); } }, [sites, pending, apply]);
  // Once the plan for the new answers is drawn, its summary comes into view and takes the focus, so it is read out.
  // eslint-disable-next-line react-hooks/set-state-in-effect -- moving the focus once the plan is drawn
  useEffect(() => { if (focusPlan && plan && settled) { scrollBelowHeader(summary.current); summary.current?.focus({ preventScroll: true }); setFocusPlan(false); } }, [focusPlan, plan, settled]);
  // A short spoken line when the visitor's change re-plans (the summary itself is not a live region: it is long). A swap,
  // a removal or the stretch says what it did in its own notice (a status line), so it is not said twice.
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the line follows the plan
  useEffect(() => { if (touched && plan && settled) setAnnounce(plan.notice ? '' : plan.picks.length ? `Plan updated: ${money(plan.monthly)} a month, ${plural(plan.picks.length, 'listing')}.` : 'Nothing fits these answers yet.'); }, [touched, plan, settled]);
  // After a swap, a removal, a fill or the stretch, the focus goes to the changed card. (The stretch changes the budget
  // too, so its plan is drawn once the answers have settled: wait for that one.)
  useEffect(() => {
    if (refocus == null || !plan || !settled) return;
    const cards = root.current?.querySelectorAll<HTMLElement>('.in-plan-card') ?? [];
    const target = root.current?.querySelector<HTMLElement>('.in-plan-card[data-changed] h3 a') ?? (cards.length ? cards[Math.min(refocus, cards.length - 1)].querySelector<HTMLElement>('h3 a') : null);
    (target ?? summary.current)?.focus();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- moving the focus once the changed plan is drawn
    setRefocus(null);
  }, [refocus, plan, settled]);
  // A printout of the plan alone: the stylesheet shows only the plan while this attribute is on the page.
  useEffect(() => { const done = () => document.documentElement.removeAttribute('data-in-print'); addEventListener('afterprint', done); return () => removeEventListener('afterprint', done); }, []);
  // The phone's sticky bar says when it is on screen, so the WhatsApp button can step above it (instant-ai.css).
  useEffect(() => {
    const element = bar.current;
    if (!element || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => setBarShown(entry.isIntersecting && entry.intersectionRatio > 0));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const toggleArea = (area: Area) => { setAreas(list => list.some(item => sameArea(item, area)) ? list.filter(item => !sameArea(item, area)) : [...list, area]); touch(); };
  const toggleFormat = (format: string) => { setFormats(list => list.includes(format) ? list.filter(item => item !== format) : [...list, format]); touch(); };
  // The station list holds a choice and "Add" adds it: on some systems a closed list changes with every arrow key press,
  // so adding on each change would add one station after another.
  const addStation = () => { const value = stationPick; if (value) { setAreas(list => list.some(item => item.kind === 'station' && item.value === value) ? list : [...list, { kind: 'station', value }]); touch(); } setStationPick(''); };
  function locate() {
    if (near) { setNear(null); touch(); return; }
    if (!('geolocation' in navigator)) { setLocating('unavailable'); return; }
    setLocating('asking');
    navigator.geolocation.getCurrentPosition(
      position => { setNear({ lat: position.coords.latitude, lng: position.coords.longitude }); setLocating('idle'); touch(); },
      problem => setLocating(problem.code === problem.PERMISSION_DENIED ? 'denied' : 'unavailable'),
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 300000 },
    );
  }
  const setBudgetTo = (value: number) => { setAssumed(false); if (!stops.includes(value)) setOwnBudget(value); setBudget(value); touch(); };
  /** A chip that is used goes away: the focus goes back to the brief rather than to the page. */
  const keepFocus = () => briefBox.current?.focus({ preventScroll: true });
  const setDurationTo = (value: Duration) => { if (!lengths.some(stop => sameDuration(stop, value))) setOwnDuration(value); setDuration(value); touch(); };
  /** "Change it under Monthly budget": a phone's answers open, and the budget takes the focus. */
  function editBudget() {
    const phone = folded();
    if (phone) setEditing(true);
    window.setTimeout(() => { const range = budgetRange.current; if (!range) return; if (phone) { scrollBelowHeader(range.closest('.in-plan-field')); range.focus({ preventScroll: true }); } else range.focus(); }, 0);
  }
  /** Closes a phone's answers and shows the plan. */
  function showPlan() { setEditing(false); window.setTimeout(() => { scrollBelowHeader(summary.current); summary.current?.focus({ preventScroll: true }); }, 0); }
  function printPlan() {
    // The map, the places and the steps are printed too, so their disclosure is opened first.
    root.current?.querySelectorAll('details.in-plan-extra').forEach(element => element.setAttribute('open', ''));
    document.documentElement.setAttribute('data-in-print', ''); window.print();
  }
  /** The sticky bar's button: opens the quote form (which scrolls itself into view and takes the focus), or brings it
   *  back into view when it is already open. */
  function openQuote() {
    if (!quoting) { setQuoting(true); return; }
    const form = root.current?.querySelector('.in-plan-quote, .in-plan-sent');
    if (form) { scrollBelowHeader(form); form.querySelector<HTMLElement>('input, [tabindex]')?.focus({ preventScroll: true }); }
  }
  function takeStretch(choice: Stretch) {
    if (!plan || !sites) return;
    const taken = acceptStretch(plan, choice, planned, sites, knowledge);
    if (!stops.includes(taken.input.budget)) setOwnBudget(taken.input.budget);
    now.current = true; setBudget(taken.input.budget); setAssumed(false); touch(); setRefocus(plan.picks.length);
    setEdits({ key: JSON.stringify({ ...taken.input, duration: null }), plan: taken.plan }); setExcluded(taken.plan.excluded);
  }
  // The plan's handlers, stable (see useStable).
  const onSwap = useStable((site: string) => { if (!plan || !sites) return; setRefocus(plan.picks.findIndex(pick => pick.site.id === site)); edit(swapPick(plan, site, planned, sites, knowledge)); });
  const onRemove = useStable((site: string) => { if (!plan || !sites) return; setRefocus(plan.picks.findIndex(pick => pick.site.id === site)); edit(removePick(plan, site, planned, sites, knowledge)); });
  const onFill = useStable(() => { if (!plan || !sites) return; setRefocus(plan.picks.length); edit(fillPlan(plan, planned, sites, knowledge)); });
  const onStretch = useStable(takeStretch), onBudget = useStable(setBudgetTo), onEditBudget = useStable(editBudget), onPrint = useStable(printPlan);
  const onAllAreas = useStable(() => { setAreas([]); setNear(null); touch(); }), onAnyMedia = useStable(() => { setFormats([]); touch(); });
  const onReset = useStable(() => { setEdits(null); setExcluded([]); });

  const chosenStations = areas.filter(area => area.kind === 'station');
  const months = monthsFor(duration);

  return <div ref={root} className="in-planner" data-planner="" data-editing={editing ? '' : undefined}>
    <div className="in-plan-presets" role="group" aria-label="Example briefs">
      <span className="in-plan-presets-label" aria-hidden="true">Try an example</span>
      <div className="in-plan-presets-row">{PRESETS.map(example => <button key={example.id} type="button" className="in-plan-preset" aria-pressed={preset === example.id} onClick={() => applyPreset(example)} disabled={!sites}>
        <span>{example.label}</span><small>{budgetShort(example.budget)} a month{example.duration.count > 1 || example.duration.unit === 'week' ? ` · ${durationLabel(example.duration)}` : ''}</small>
      </button>)}</div>
    </div>

    <button type="button" className="in-plan-answers" aria-expanded={editing} aria-controls={`${id}-answers`} onClick={() => setEditing(value => !value)}>
      <span className="in-plan-answers-line"><span className="in-sr">Your answers: </span>{answersLine(input)}</span>
      <span className="in-plan-answers-edit"><SlidersHorizontal size={16} aria-hidden="true"/>{editing ? 'Done' : 'Edit'}</span>
    </button>

    <div className="in-plan-layout">
      <form id={`${id}-answers`} className="in-plan-controls" onSubmit={(event: FormEvent) => { event.preventDefault(); showPlan(); }} aria-label="Your answers">
        <div className="in-plan-field">
          <label className="in-plan-label" htmlFor={`${id}-brief`}>Brief</label>
          <input ref={briefBox} id={`${id}-brief`} className="in-plan-brief" type="text" maxLength={PLAN_TEXT_MAX} value={brief} onChange={event => { setBrief(event.target.value); touch(); }} placeholder="A café opening in Panvel, a sale in Thane…" autoComplete="off" enterKeyHint="go"/>
          {(suggested.length > 0 || foundBudget != null || foundDuration) && <p className="in-plan-suggest"><span>Found in your words:</span>
            {suggested.map(area => <button key={`${area.kind}:${area.value}`} type="button" onClick={() => { toggleArea(area); keepFocus(); }}><Plus size={14} aria-hidden="true"/>{areaLabel(area)}</button>)}
            {foundBudget != null && <button type="button" onClick={() => { setBudgetTo(foundBudget); keepFocus(); }} aria-label={`Use ${money(foundBudget)} a month as the budget`}><Plus size={14} aria-hidden="true"/>{budgetShort(foundBudget)} a month</button>}
            {foundDuration && <button type="button" onClick={() => { setDurationTo(foundDuration); keepFocus(); }} aria-label={`Plan for ${durationLabel(foundDuration)}`}><Plus size={14} aria-hidden="true"/>For {durationLabel(foundDuration)}</button>}
          </p>}
        </div>

        <fieldset className="in-plan-field">
          <legend className="in-plan-label">Goal</legend>
          <div className="in-chips in-chips-small">{GOALS.map(item => <label key={item.id}><input type="radio" name={`${id}-goal`} value={item.id} checked={goal === item.id} onChange={() => { setGoal(item.id); touch(); }}/><span>{item.label}</span></label>)}</div>
        </fieldset>

        <fieldset className="in-plan-field">
          <legend className="in-plan-label">Where</legend>
          {sites ? <>
            <div className="in-chips in-chips-small" role="group" aria-label="Regions">{regions.map(region => <label key={region.value}><input type="checkbox" checked={areas.some(area => area.kind === 'region' && area.value === region.value)} onChange={() => toggleArea({ kind: 'region', value: region.value })}/><span>{region.label} <small>{region.count}</small></span></label>)}</div>
            <div className="in-plan-where">
              <label className="in-sr" htmlFor={`${id}-station`}>A railway station</label>
              <select id={`${id}-station`} className="in-plan-select" value={stationPick} onChange={event => setStationPick(event.target.value)} onKeyDown={event => { if (event.key === 'Enter' && stationPick) { event.preventDefault(); addStation(); } }}>
                <option value="">Choose a station…</option>
                {stations.filter(station => !chosenStations.some(area => area.value === station.value)).map(station => <option key={station.value} value={station.value}>{station.label} ({station.count})</option>)}
              </select>
              <button type="button" className="in-plan-add" onClick={addStation} disabled={!stationPick} title="Add this station"><Plus size={17} aria-hidden="true"/><span className="in-sr">Add this station</span></button>
              <button type="button" className="in-plan-near" aria-pressed={Boolean(near)} onClick={locate} disabled={locating === 'asking'}><LocateFixed size={16} aria-hidden="true"/>{near ? `Near me, ${NEAR_KM} km` : locating === 'asking' ? 'Finding you…' : 'Near me'}</button>
            </div>
            {chosenStations.length > 0 && <ul className="in-plan-picked" aria-label="Stations chosen">{chosenStations.map(area => <li key={area.value}><span>{area.value} station</span><button type="button" onClick={() => toggleArea(area)} aria-label={`Remove ${area.value} station`}><X size={14} aria-hidden="true"/></button></li>)}</ul>}
            <p className="in-plan-hint" role={locating === 'denied' || locating === 'unavailable' ? 'alert' : undefined}>
              {locating === 'denied' ? 'Location is blocked in your browser. Choose a region or a station.'
                : locating === 'unavailable' ? 'Your browser could not give a position. Choose a region or a station.'
                : near ? `Pinned listings within ${NEAR_KM} km. Your position is not saved or sent.` : null}
            </p>
          </> : <p className="in-loading" role="status">{error ? 'The catalogue could not be loaded.' : 'Loading areas…'}</p>}
        </fieldset>

        <div className="in-plan-field in-plan-slider">
          <div className="in-plan-label-row"><label className="in-plan-label" htmlFor={`${id}-budget`}>Monthly budget</label><output className="in-plan-figure" htmlFor={`${id}-budget`}>{money(budget)}</output></div>
          <input ref={budgetRange} id={`${id}-budget`} className="in-plan-range" type="range" min={0} max={stops.length - 1} step={1} value={budgetIndex} onChange={event => setBudgetTo(stops[Number(event.target.value)])} aria-valuetext={`${money(budget)} a month`}/>
          <div className="in-plan-scale" aria-hidden="true"><span>{budgetShort(stops[0])}</span><span>{budgetShort(stops[stops.length - 1])}</span></div>
        </div>

        <div className="in-plan-field in-plan-slider">
          <div className="in-plan-label-row"><label className="in-plan-label" htmlFor={`${id}-duration`}>How long</label><output className="in-plan-figure" htmlFor={`${id}-duration`}>{durationLabel(duration)}</output></div>
          <input id={`${id}-duration`} className="in-plan-range" type="range" min={0} max={lengths.length - 1} step={1} value={durationIndex} onChange={event => { setDuration(lengths[Number(event.target.value)]); touch(); }} aria-valuetext={`${durationLabel(duration)}${duration.unit === 'week' ? `, counted as ${plural(months, 'month')}` : ''}`}/>
          <div className="in-plan-scale" aria-hidden="true"><span>{durationLabel(lengths[0])}</span>{duration.unit === 'week' && <span className="in-plan-scale-note">counted as {plural(months, 'month')}</span>}<span>{durationLabel(lengths[lengths.length - 1])}</span></div>
        </div>

        <fieldset className="in-plan-field">
          <legend className="in-plan-label">Media</legend>
          <div className="in-plan-media">
            <button type="button" aria-pressed={formats.length === 0} onClick={() => { setFormats([]); touch(); }}>Instant chooses</button>
            {PLAN_FORMATS.map(format => <button key={format} type="button" aria-pressed={formats.includes(format)} onClick={() => toggleFormat(format)}><i style={{ background: MEDIA_HUES[format] }} aria-hidden="true"/>{FORMAT_PLURAL[format]}</button>)}
          </div>
        </fieldset>

        <button type="submit" className="nx-button in-plan-done">Show the plan<ArrowUpRight size={18} aria-hidden="true"/></button>
      </form>

      {/* Dimmed while the answers have changed and the new plan is not drawn yet (on the wrapper, so the plan itself is
          not redrawn for it). */}
      <div className="in-plan-result" data-stale={settled ? undefined : ''}>
        <p className="in-sr" aria-live="polite">{announce}</p>
        {error && !sites ? <div className="in-plan-empty" role="alert"><p>The catalogue could not be loaded, so Instant cannot plan yet.</p><button type="button" className="nx-button nx-button-ghost" onClick={retry}>Try again</button></div>
          : !plan || !sites ? <div className="in-plan-loading" role="status"><p className="in-plan-kicker">Planning…</p></div>
          : <PlanView plan={plan} input={planned} touched={shownTouched} knowledge={knowledge} coast={coast} summaryRef={summary} open={open} setOpen={setOpen}
              onSwap={onSwap} onRemove={onRemove} onFill={onFill} stretch={stretch} onStretch={onStretch} onBudget={onBudget} onEditBudget={onEditBudget} assumed={assumed}
              onAllAreas={onAllAreas} onAnyMedia={onAnyMedia} onReset={onReset} mediaPlan={mediaPlan.ids} whatsapp={whatsapp} onPrint={onPrint} quoting={quoting} setQuoting={setQuoting}/>}
      </div>
    </div>

    {/* Hidden while the quote form is open: the form has its own button, and the bar would cover its lower part. */}
    <div ref={bar} className="in-plan-bar" data-shown={barShown && plan?.picks.length && !quoting ? '' : undefined} hidden={!plan?.picks.length || quoting}>
      <p className="in-plan-bar-total"><strong>{plan ? money(plan.monthly) : ''}</strong><span> a month · {plural(plan?.picks.length ?? 0, 'listing')}</span></p>
      <button type="button" className="nx-button in-plan-bar-quote" onClick={openQuote}>{SENDS ? 'Request a quote' : 'Send for a quote'}</button>
    </div>
  </div>;
}

type ViewProps = {
  plan: CampaignPlan; input: PlannerInput; touched: boolean; knowledge: AreaKnowledge | null; coast: Ring | null;
  summaryRef: RefObject<HTMLDivElement | null>; open: string | null; setOpen: (id: string | null) => void;
  onSwap: (id: string) => void; onRemove: (id: string) => void; onFill: () => void; stretch: Stretch | null; onStretch: (stretch: Stretch) => void;
  onBudget: (value: number) => void; onEditBudget: () => void; onAllAreas: () => void; onAnyMedia: () => void; onReset: () => void;
  mediaPlan: string[]; whatsapp: string | null; onPrint: () => void; quoting: boolean; setQuoting: (value: boolean) => void;
  /** The words it was planned from named no budget. */
  assumed: boolean;
};

/** The plan. Memoised: it is redrawn for a new plan or a change it shows, not for each key press in the answers. */
const PlanView = memo(function PlanView(props: ViewProps) {
  const { plan, input, touched, knowledge, coast, summaryRef, open, setOpen, onSwap, onRemove, onFill, stretch, onStretch, onBudget, onEditBudget, onAllAreas, onAnyMedia, onReset, mediaPlan, whatsapp, onPrint, quoting, setQuoting, assumed } = props;
  const id = useId();
  const places = useMemo(() => placesOf(plan.picks.map(pick => pick.site), knowledge), [plan.picks, knowledge]);
  const text = useMemo(() => planAsText(plan, input), [plan, input]);
  const steps = planSteps(plan, input);
  const missing = plan.picks.filter(pick => !mediaPlan.includes(pick.site.id));
  const room = Math.max(0, PLAN_LIMIT - mediaPlan.length);
  const sheetDay = plan.picks.find(pick => pick.site.sheet?.asOf)?.site.sheet?.asOf;
  const where = wherePhrase(input);
  const nextStop = plan.cheapest != null ? budgetStops().find(stop => stop >= plan.cheapest!) ?? plan.cheapest : null;
  const roomy = plan.picks.length > 0 && plan.left >= plan.budget * .25 && (input.formats.length > 0 || input.areas.length > 0 || input.near != null);
  const canFill = plan.picks.length < MAX_PICKS && plan.cheapestLeft != null && plan.cheapestLeft <= plan.left;
  const weeks = input.duration.unit === 'week';
  /** A map pin brings its card into view (sideways too, in a phone's row of cards) and gives it the focus. */
  const toCard = (number: number) => {
    const card = document.getElementById(`${id}-pick-${number}`);
    if (!card) return;
    card.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'center', inline: 'start' });
    card.querySelector<HTMLElement>('h3 a')?.focus({ preventScroll: true });
  };

  const status = <p className="in-plan-kicker">{touched
    ? <>Your plan{input.brief.trim() ? <span>: {input.brief.trim()}</span> : null}</>
    : <>Starting plan<span>, from the default answers.<span className="in-plan-follows"> Change anything; the plan follows.</span></span></>}</p>;

  if (!plan.picks.length && plan.excluded.length) return <div className="in-plan-empty" ref={summaryRef} tabIndex={-1}>
    <p className="in-plan-kicker">Empty plan</p>
    <h3>You took every listing out.</h3>
    <div className="in-plan-fixes"><button type="button" className="nx-button" onClick={onReset}>Plan it again</button></div>
  </div>;
  if (!plan.picks.length) return <div className="in-plan-empty" ref={summaryRef} tabIndex={-1}>
    {status}
    <h3>{plan.considered === 0 ? `Nothing ${input.formats.length ? 'of that media ' : ''}is listed ${where || 'there'} right now.`
      : plan.priced === 0 ? `None of the ${plan.considered} listings ${where ? `${where} ` : ''}has a published rate yet.`
      : `Nothing fits ${money(plan.budget)} a month${where ? ` ${where}` : ''}.`}</h3>
    <p>{plan.priced === 0 && plan.considered > 0 ? 'Ask about them below, or widen the area.' : plan.cheapest != null ? `The lowest monthly cost here is ${money(plan.cheapest)}. Widen the area or raise the budget.` : 'Widen the area or let Instant choose the media.'}</p>
    <div className="in-plan-fixes">
      {nextStop != null && nextStop > plan.budget && <button type="button" className="nx-button" onClick={() => onBudget(nextStop)}>Raise the budget to {money(nextStop)}</button>}
      {(input.areas.length > 0 || input.near) && <button type="button" className="nx-button nx-button-ghost" onClick={onAllAreas}>Plan across all areas</button>}
      {input.formats.length > 0 && <button type="button" className="nx-button nx-button-ghost" onClick={onAnyMedia}>Let Instant choose the media</button>}
    </div>
    {plan.ask.length > 0 && <AskList plan={plan}/>}
  </div>;

  return <div className="in-plan-print">
    <p className="in-plan-print-head">AD Media OOH · Campaign plan from Instant, {new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })} · {CONTACT.email} · {CONTACT.phoneLabel}</p>
    <div className="in-plan-summary" ref={summaryRef} tabIndex={-1}>
      {status}
      {assumed && <p className="in-plan-assumed">No budget in your words, so this plan uses {money(plan.budget)} a month. Change it under <button type="button" className="in-inline" onClick={onEditBudget}>Monthly budget</button>.</p>}
      <div className="in-plan-headline">
        <p className="in-plan-total"><strong>{money(plan.monthly)}</strong><span> a month</span></p>
        <dl className="in-plan-stats">
          <div><dt>Listings</dt><dd>{plan.picks.length}</dd></div>
          <div><dt>Places</dt><dd>{places.length}</dd></div>
          {(plan.months > 1 || weeks) && <div><dt>For {durationLabel(input.duration)}</dt><dd>{money(plan.total)}{weeks ? <small> as {plural(plan.months, 'month')}</small> : null}</dd></div>}
        </dl>
      </div>
      <BudgetBar plan={plan}/>
      <p className="in-plan-note">AD Media’s monthly sheet rates{sheetDay ? `, ${new Date(`${sheetDay}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })}` : ''}, before printing, mounting and taxes. Not a booking: AD Media confirms availability and the price.</p>
    </div>
    {plan.notice && <p className="in-plan-notice" role="status">{plan.notice}</p>}

    <h3 className="in-plan-cards-head">Listings</h3>
    <ol className="in-plan-cards">
      {plan.picks.map((pick, index) => {
        const site = pick.site, photo = site.photos[0], status = availabilityFor(site), details = open === site.id;
        return <li key={site.id} id={`${id}-pick-${index + 1}`} className="in-plan-card" data-changed={plan.changed === site.id ? '' : undefined}>
          <a className="in-plan-card-photo" href={sitePath(site)} tabIndex={-1} aria-hidden="true">
            {photo ? <img src={photo.thumb || photo.url} alt="" loading="lazy" decoding="async" width="600" height="400"/> : <span className="in-plan-card-nophoto">Photo awaited</span>}
            <span className="in-plan-card-no">{index + 1}</span>
          </a>
          <div className="in-plan-card-body">
            <p className="in-plan-card-kind"><i style={{ background: MEDIA_HUES[site.format] }} aria-hidden="true"/>{formatLabel(site.format)} · {regionLabel(site.city)}</p>
            <h3><a href={sitePath(site)}><span className="in-sr">{index + 1}. </span>{titleOf(site)}</a></h3>
            <p className="in-plan-card-code">{codeOf(site)}</p>
            <p className="in-plan-cost">{costWords(pick.cost)} <small>{rateSource(site)}</small></p>
            <ul className="in-why">{pick.why.map(reason => <li key={reason}>{reason}</li>)}{status.state !== 'available' && <li className="in-why-warn">{status.label}</li>}</ul>
            {details && <dl className="in-plan-facts">{listingFacts(site, knowledge).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>}
            <div className="in-plan-tools">
              <button type="button" aria-expanded={details} onClick={() => setOpen(details ? null : site.id)}><ChevronDown size={15} aria-hidden="true"/>Details</button>
              <button type="button" onClick={() => onSwap(site.id)}><Shuffle size={15} aria-hidden="true"/>Swap<span className="in-sr"> {titleOf(site)} for the next best</span></button>
              <button type="button" onClick={() => onRemove(site.id)}><Trash2 size={15} aria-hidden="true"/>Remove<span className="in-sr"> {titleOf(site)}</span></button>
            </div>
          </div>
        </li>;
      })}
      {stretch && <StretchCard stretch={stretch} plan={plan} onTake={() => onStretch(stretch)}/>}
    </ol>
    {(canFill || roomy) && <p className="in-plan-more">
      {canFill ? <button type="button" className="in-inline" onClick={onFill}>Fill the {money(plan.left)} left</button> : <>Nothing else {where || 'here'} fits the {money(plan.left)} left.</>}
      {roomy && <>{canFill ? ' or widen' : ' Widen'} the plan: {input.formats.length > 0 && <button type="button" className="in-inline" onClick={onAnyMedia}>let Instant choose the media</button>}{input.formats.length > 0 && (input.areas.length > 0 || input.near) ? ', ' : ''}{(input.areas.length > 0 || input.near) && <button type="button" className="in-inline" onClick={onAllAreas}>all areas</button>}.</>}
    </p>}

    <div className="in-plan-actions">
      <button type="button" className="nx-button" onClick={() => setQuoting(!quoting)} aria-expanded={quoting}>{SENDS ? 'Request a quote' : 'Send for a quote'}<ArrowUpRight size={18} aria-hidden="true"/></button>
      {missing.length > 0
        ? <button type="button" className="nx-button nx-button-ghost" disabled={room === 0} onClick={() => missing.slice(0, room).forEach(pick => planActions.toggle(pick.site.id))}><Plus size={17} aria-hidden="true"/>{room === 0 ? 'Your media plan is full' : `Add ${missing.length === plan.picks.length ? 'all' : 'the other'} ${Math.min(missing.length, room)} to my media plan`}</button>
        : <a className="nx-button nx-button-ghost" href={ROUTES.plan}><Check size={17} aria-hidden="true"/>In your media plan: check dates</a>}
      <div className="in-plan-links">
        {whatsapp && <a className="nx-link" href={whatsappHref(whatsapp, text)} target="_blank" rel="noopener noreferrer"><MessageCircle size={16} aria-hidden="true"/>Send on WhatsApp</a>}
        <button type="button" className="nx-link in-plan-linkbutton" onClick={onPrint}><Printer size={16} aria-hidden="true"/>Print the plan</button>
        <a className="nx-link" href={exploreSelection(plan.picks.map(pick => pick.site))}><MapIcon size={16} aria-hidden="true"/>See these places on the map</a>
      </div>
    </div>
    {quoting && <QuoteForm plan={plan} input={input} whatsapp={whatsapp} onClose={() => setQuoting(false)}/>}

    {/* v37 (minimal): the map, the places with their public figures, what to ask about and how Instant picked, one tap away. */}
    <details className="in-plan-extra">
      <summary>Map, places and how it picks</summary>
      <div className="in-plan-where-grid">
        <PlanMap plan={plan} near={input.near} coast={coast} onPin={toCard}/>
        <PlacesList places={places} plan={plan} knowledge={knowledge}/>
      </div>
      {plan.ask.length > 0 && <AskList plan={plan}/>}
      <section className="in-plan-how" aria-labelledby={`${id}-how`}><h3 id={`${id}-how`}>How it picks</h3><ol>{steps.map(step => <li key={step}>{step}</li>)}</ol></section>
    </details>
  </div>;
});

/** The monthly budget split by media type: one tall bar (a block per type, the unspent rest as its track) and a legend
 *  with the names and amounts in block order. Hovering a block or a legend row marks both. */
function BudgetBar({ plan }: { plan: CampaignPlan }) {
  const split = useMemo(() => budgetSplit(plan), [plan]);
  const barRef = useRef<HTMLDivElement>(null), [width, setWidth] = useState(0), [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    const element = barRef.current;
    if (!element) return;
    setWidth(element.getBoundingClientRect().width);
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const words = [...split.parts.map(part => `${part.label} ${money(part.monthly)} (${pct(part.share)})`), ...(split.left > 0 ? [`left ${money(split.left)} (${pct(split.leftShare)})`] : [])].join('; ');
  return <figure className="in-plan-split">
    <figcaption className="in-plan-split-title">Budget by media</figcaption>
    <div ref={barRef} className="in-plan-split-bar" role="img" aria-label={`Monthly budget ${money(plan.budget)}: ${words}.`}>
      {split.parts.map(part => <span key={part.format} className="in-plan-split-part" style={{ flexGrow: part.monthly, background: MEDIA_HUES[part.format] }} data-active={active === part.format ? '' : undefined}
        onPointerEnter={() => setActive(part.format)} onPointerLeave={() => setActive(null)} title={`${part.label}: ${money(part.monthly)} a month, ${pct(part.share)} of the budget, ${plural(part.count, 'listing')}`}>
        {width > 0 && part.share * width >= 46 ? pct(part.share) : ''}
      </span>)}
      {split.left > 0 && <span className="in-plan-split-left" style={{ flexGrow: split.left }} title={`Left: ${money(split.left)} a month`}>{width > 0 && split.leftShare * width >= 92 ? `${pct(split.leftShare)} left` : ''}</span>}
    </div>
    <ul className="in-plan-split-legend">
      {split.parts.map(part => <li key={part.format} data-active={active === part.format ? '' : undefined} onPointerEnter={() => setActive(part.format)} onPointerLeave={() => setActive(null)}>
        <i style={{ background: MEDIA_HUES[part.format] }} aria-hidden="true"/><span>{part.label}</span><b>{money(part.monthly)}</b>
      </li>)}
      {split.left > 0 && <li className="is-left"><i aria-hidden="true"/><span>Left</span><b>{money(split.left)}</b></li>}
    </ul>
  </figure>;
}

const MAP_W = 640, MAP_H = 400;
type Pin = { x: number; y: number; points: MapPoint[] };
/** Pins closer than `radius` units are drawn as one, labelled with every number they hold. */
function clusterPins(points: Array<MapPoint & { x: number; y: number }>, radius: number): Pin[] {
  const pins: Pin[] = [];
  for (const point of points) {
    const pin = pins.find(item => Math.hypot(item.x - point.x, item.y - point.y) < radius);
    if (pin) pin.points.push(point); else pins.push({ x: point.x, y: point.y, points: [point] });
  }
  return pins;
}
const pinLabel = (pin: Pin) => { const numbers = pin.points.map(point => point.number); return numbers.length <= 3 ? numbers.join('·') : `${numbers[0]}·${numbers[1]}+${numbers.length - 2}`; };
const pinHalf = (pin: Pin) => (16 + pinLabel(pin).length * 7.4) / 2;
type Box = [number, number, number, number];
/** A place name beside each pin, right of it or else left; a name that would overlap a pin, the scale bar or a name
 *  already placed is left out (the list beside the map names every place). */
function placeLabels(pins: Pin[], width: number, height: number, avoid: Box[]) {
  const overlaps = (a: Box, b: Box) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
  const taken: Box[] = [...avoid, ...pins.map(pin => [pin.x - pinHalf(pin), pin.y - 12, pin.x + pinHalf(pin), pin.y + 12] as Box)];
  const placed: Array<{ key: string; x: number; y: number; text: string; anchor: 'start' | 'end'; box: Box }> = [];
  for (const pin of pins) {
    const names = [...new Set(pin.points.map(point => point.label))];
    const text = names.length > 1 ? `${names[0]} +${names.length - 1}` : names[0], wide = text.length * 6.7, gap = pinHalf(pin) + 5;
    for (const anchor of ['start', 'end'] as const) {
      const x = anchor === 'start' ? pin.x + gap : pin.x - gap;
      const box: Box = anchor === 'start' ? [x, pin.y - 9, x + wide, pin.y + 7] : [x - wide, pin.y - 9, x, pin.y + 7];
      if (box[0] < 4 || box[2] > width - 4 || box[1] < 4 || box[3] > height - 4 || taken.some(other => overlaps(other, box)) || placed.some(item => overlaps(item.box, box))) continue;
      placed.push({ key: `${pin.points[0].number}`, x, y: pin.y + 4, text, anchor, box });
      break;
    }
  }
  return placed;
}

/** A small map of the picks, drawn in SVG on Natural Earth's coast: one amber pin per place, numbered as in the list.
 *  Only listings with a usable pin are drawn. The drawing is made at the size it is shown, so pins and names stay 12 px
 *  on a phone as on a desktop. */
function PlanMap({ plan, near, coast, onPin }: { plan: CampaignPlan; near: Spot | null; coast: Ring | null; onPin: (number: number) => void }) {
  const { points, missing } = useMemo(() => mapPoints(plan), [plan]);
  const figureRef = useRef<HTMLElement>(null), [size, setSize] = useState({ width: MAP_W, height: MAP_H });
  useEffect(() => {
    const element = figureRef.current;
    if (!element) return;
    const measure = (shown: number) => {
      if (!(shown > 0)) return;
      const width = Math.round(Math.min(760, Math.max(280, shown)));
      setSize(old => old.width === width ? old : { width, height: Math.round(Math.min(420, Math.max(250, width * .64))) });
    };
    measure(element.getBoundingClientRect().width);
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => measure(entry.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const { width, height } = size;
  // At least 18 km across, so the coast around the pins is there to read them by.
  const view = useMemo(() => points.length ? fitView([...points, ...(near ? [near] : [])], width, height, width < 420 ? 40 : 54, 18) : null, [points, near, width, height]);
  const land = useMemo(() => view && coast?.length ? `M${coast.map(([lng, lat]) => view.project(lat, lng).map(value => value.toFixed(1)).join(' ')).join('L')}Z` : '', [view, coast]);
  const pins = useMemo(() => view ? clusterPins(points.map(point => { const [x, y] = view.project(point.lat, point.lng); return { ...point, x, y }; }), 26) : [], [points, view]);
  if (!view) return <figure ref={figureRef} className="in-plan-map is-empty">
    <p className="in-plan-map-title">On the map</p>
    <p>{plan.picks.every(pick => pick.site.format === 'transit') ? 'Train media run along the lines: no fixed place to pin.' : 'None of these has a usable map pin yet.'}</p>
  </figure>;
  const km = scaleBarKm(view.kmPerUnit, width), barWidth = km / view.kmPerUnit, you = near ? view.project(near.lat, near.lng) : null;
  const scale: Box = [width - 22 - barWidth - 6, height - 40, width - 16, height - 12];
  const stations = points.some(point => point.station);
  return <figure ref={figureRef} className="in-plan-map">
    <p className="in-plan-map-title">On the map{missing ? <span>{points.length} of {plan.picks.length} pinned</span> : null}</p>
    <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Map of ${points.length} of the ${plural(plan.picks.length, 'listing')}: ${pins.map(pin => pin.points.map(point => point.title).join(', ')).join('; ')}.`}>
      <rect className="in-map-sea" width={width} height={height}/>
      {land && <path className="in-map-land" d={land}/>}
      {you && <g className="in-map-you" transform={`translate(${you[0].toFixed(1)} ${you[1].toFixed(1)})`}><circle r="7"/><text y="-13">You</text></g>}
      {placeLabels(pins, width, height, [scale, ...(you ? [[you[0] - 18, you[1] - 26, you[0] + 18, you[1] + 9] as Box] : [])]).map(item => <text key={item.key} className="in-map-label" x={item.x.toFixed(1)} y={item.y.toFixed(1)} textAnchor={item.anchor} aria-hidden="true">{item.text}</text>)}
      {pins.map(pin => { const label = pinLabel(pin), wide = pinHalf(pin) * 2; return <g key={label} className="in-map-pin" transform={`translate(${pin.x.toFixed(1)} ${pin.y.toFixed(1)})`} onClick={() => onPin(pin.points[0].number)}>
        <title>{pin.points.map(point => point.title).join('\n')}</title>
        <rect x={-wide / 2} y={-12} width={wide} height={24} rx={12}/><text dy="4.4">{label}</text>
      </g>; })}
      <g className="in-map-scale" transform={`translate(${(width - 22 - barWidth).toFixed(1)} ${height - 20})`}><path d={`M0 0H${barWidth.toFixed(1)}`}/><text x={(barWidth / 2).toFixed(1)} y="-8">{km} km</text></g>
    </svg>
    <figcaption>{pinsNote(points)}{stations ? ' Station media are pinned at their station.' : ''}{missing ? ` ${missing} without a usable pin ${missing === 1 ? 'is' : 'are'} not shown.` : ''} Coast: Natural Earth.</figcaption>
  </figure>;
}

/** The places in the plan, with the listings at each (by number) and the published daily figure, with its source.
 *  Beside the map, inside the plan's one disclosure (v37). */
function PlacesList({ places, plan, knowledge }: { places: PlaceFact[]; plan: CampaignPlan; knowledge: AreaKnowledge | null }) {
  const numberOf = (code: string) => plan.picks.findIndex(pick => codeOf(pick.site) === code) + 1;
  return <section className="in-plan-places" aria-label="Places, with public daily figures">
    <h3>Places <small>public daily figures</small></h3>
    <ul>{places.map(place => <li key={place.key ?? place.name}>
      <span className="in-plan-place"><span className="in-plan-place-nos" aria-label={`Listings ${place.codes.map(numberOf).join(', ')}`}>{place.codes.map(numberOf).join(' · ')}</span>{place.name}</span>
      {place.figure ? <span className="in-plan-place-figure"><strong>{place.figure.value}</strong> {place.figure.what}{place.figure.corridor ? ' (the wider road or line)' : ''}. <cite>{place.figure.url ? <a href={place.figure.url} target="_blank" rel="noreferrer">{figureSource(place.figure)}</a> : figureSource(place.figure)}</cite></span>
        : <span className="in-plan-place-figure is-none">{knowledge ? 'No published daily figure.' : 'Loading…'}</span>}
    </li>)}</ul>
  </section>;
}

/** One honest stretch: a real listing that does not fit what is left, and exactly how much more a month it needs. */
function StretchCard({ stretch, plan, onTake }: { stretch: Stretch; plan: CampaignPlan; onTake: () => void }) {
  const site = stretch.site, photo = site.photos[0];
  return <li className="in-plan-stretch">
    <p className="in-plan-stretch-head">With <strong>{money(stretch.extra)}</strong> more a month</p>
    <div className="in-plan-stretch-body">
      <a className="in-plan-stretch-photo" href={sitePath(site)} tabIndex={-1} aria-hidden="true">{photo ? <img src={photo.thumb || photo.url} alt="" loading="lazy" decoding="async" width="600" height="400"/> : <span>Photo awaited</span>}</a>
      <div>
        <p className="in-plan-card-kind"><i style={{ background: MEDIA_HUES[site.format] }} aria-hidden="true"/>{formatLabel(site.format)} · {regionLabel(site.city)}</p>
        <h3><a href={sitePath(site)}>{titleOf(site)}</a></h3>
        <p className="in-plan-card-code">{codeOf(site)}</p>
        <p className="in-plan-cost">{costWords(stretch.cost)} <small>{rateSource(site)}</small></p>
        <ul className="in-why">{stretch.why.map(reason => <li key={reason}>{reason}</li>)}</ul>
      </div>
    </div>
    <button type="button" className="nx-button nx-button-ghost in-plan-stretch-add" onClick={onTake}><Plus size={17} aria-hidden="true"/>Add it: {money(plan.budget + stretch.extra)} a month</button>
  </li>;
}

function AskList({ plan }: { plan: CampaignPlan }) {
  return <section className="in-plan-ask" aria-labelledby="in-plan-ask-title">
    <h3 id="in-plan-ask-title">Ask about <small>not in the totals</small></h3>
    <ul>{plan.ask.map(pick => <li key={pick.site.id}>
      <a href={sitePath(pick.site)}>{titleOf(pick.site)}</a> <span className="in-plan-code">{codeOf(pick.site)}</span>
      <span>{pick.note}</span>
    </li>)}</ul>
  </section>;
}

/** Sends the plan to AD Media for a quote (the deployed site), or hands it to WhatsApp (the static copy). */
function QuoteForm({ plan, input, whatsapp, onClose }: { plan: CampaignPlan; input: PlannerInput; whatsapp: string | null; onClose: () => void }) {
  const id = useId();
  const [busy, setBusy] = useState(false), [problem, setProblem] = useState(''), [sent, setSent] = useState<Sent | null>(null);
  const submitting = useRef(false), status = useRef<HTMLDivElement>(null), first = useRef<HTMLInputElement>(null), form = useRef<HTMLFormElement>(null);
  // The form comes into view below the header (not under the phone's sticky bar) and its first field takes the focus.
  useEffect(() => { scrollBelowHeader(form.current); first.current?.focus({ preventScroll: true }); }, []);
  useEffect(() => { if (problem || sent) status.current?.focus(); }, [problem, sent]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const element = event.currentTarget, values = new FormData(element), value = (name: string) => String(values.get(name) || '').trim();
    if (!element.reportValidity()) return;
    const contact: QuoteContact = { name: value('name'), phone: value('phone'), email: value('email'), company: value('company') };
    if (!validPhone(contact.phone)) { setProblem('Please enter a phone number the team can call, with 7 to 15 digits.'); return; }
    setProblem('');
    if (!SENDS) {
      // No server here: WhatsApp opens with the plan and the details, and nothing leaves the page until the visitor sends it.
      const text = planAsText(plan, input, contact), opened = whatsapp ? window.open(whatsappHref(whatsapp, text), '_blank') : null;
      if (opened) opened.opener = null;
      setSent({ text, opened: Boolean(opened) });
      return;
    }
    submitting.current = true; setBusy(true);
    try {
      const response = await fetch('/api/enquiries', {
        method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(quoteRequest(plan, input, contact, { privacyConsent: values.get('privacyConsent') === 'on', website: String(values.get('website') || '') })),
      });
      const data = await response.json().catch(() => null) as { error?: string; enquiry?: { id?: string }; fields?: { fieldErrors?: Record<string, string[] | undefined> } } | null;
      if (!response.ok) {
        const fieldMessage = data?.fields?.fieldErrors ? Object.values(data.fields.fieldErrors).find(errors => errors?.length)?.[0] : null;
        throw new Error(fieldMessage || data?.error || 'Your request could not be saved. Please try again.');
      }
      if (!data?.enquiry?.id) throw new Error('We could not confirm that your request was saved. Please try again.');
      setSent({ text: planAsText(plan, input, contact), reference: data.enquiry.id });
    } catch (cause) {
      setProblem(cause instanceof TypeError ? 'We could not connect. Your details are still here; please check your connection and try again.' : cause instanceof Error ? cause.message : 'Your request could not be saved. Please try again.');
    } finally { submitting.current = false; setBusy(false); }
  }

  if (sent) return <div ref={status} className="p-feedback success in-plan-sent" role="status" tabIndex={-1}>
    <p><strong>{SENDS ? 'Request sent.' : sent.opened ? 'One step left: send it on WhatsApp.' : 'Send your plan on WhatsApp.'}</strong> {SENDS
      ? 'AD Media replies with availability and the price. Nothing is booked or charged.'
      : 'This copy of the website sends nothing itself: your plan reaches AD Media when you press send in WhatsApp. Nothing is booked or charged.'}</p>
    {sent.reference && <p>Reference: <strong>{sent.reference}</strong></p>}
    <p className="nx-callback-handoff">
      {whatsapp && <a className="nx-button" href={whatsappHref(whatsapp, sent.text)} target="_blank" rel="noopener noreferrer"><MessageCircle size={17} aria-hidden="true"/>{SENDS ? 'Also send on WhatsApp' : sent.opened ? 'Open WhatsApp again' : 'Send on WhatsApp'}</a>}
      {!SENDS && <a className="nx-link" href={`mailto:${CONTACT.email}?subject=${encodeURIComponent('Campaign plan from the website')}&body=${encodeURIComponent(sent.text)}`}><Mail size={16} aria-hidden="true"/>Email it instead</a>}
    </p>
  </div>;

  return <form ref={form} className="p-form nx-callback-form in-plan-quote" onSubmit={submit} aria-busy={busy} aria-labelledby={`${id}-title`}>
    <div className="in-plan-quote-head"><h3 id={`${id}-title`}>Request a quote</h3><button type="button" className="in-plan-close" onClick={onClose} aria-label="Close the quote form"><X size={18} aria-hidden="true"/></button></div>
    <p className="in-plan-quote-lead">{plural(plan.picks.length, 'listing')}{plan.ask.length ? ` and ${plan.ask.length} to ask about` : ''}. AD Media replies with availability and the price.</p>
    <div className="nx-callback-fields">
      <label htmlFor={`${id}-name`}><span className="nx-label">Your name <span aria-hidden="true">*</span></span><input ref={first} id={`${id}-name`} name="name" type="text" autoComplete="name" required minLength={2} maxLength={100} disabled={busy}/></label>
      <label htmlFor={`${id}-phone`}><span className="nx-label">Phone <span aria-hidden="true">*</span></span><input id={`${id}-phone`} name="phone" type="tel" autoComplete="tel" inputMode="tel" required maxLength={30} placeholder="+91" disabled={busy}/></label>
      <label htmlFor={`${id}-email`}><span className="nx-label">Email {SENDS ? <span aria-hidden="true">*</span> : <span className="nx-optional">(optional)</span>}</span><input id={`${id}-email`} name="email" type="email" autoComplete="email" required={SENDS} maxLength={254} placeholder="you@company.com" disabled={busy}/></label>
      <label htmlFor={`${id}-company`}><span className="nx-label">Company <span className="nx-optional">(optional)</span></span><input id={`${id}-company`} name="company" type="text" autoComplete="organization" maxLength={150} disabled={busy}/></label>
    </div>
    <div className="p-honey" aria-hidden="true"><label htmlFor={`${id}-website`}>Leave this field empty<input id={`${id}-website`} name="website" type="text" tabIndex={-1} autoComplete="off" defaultValue=""/></label></div>
    {SENDS && <label className="p-consent" htmlFor={`${id}-consent`}><input id={`${id}-consent`} name="privacyConsent" type="checkbox" required disabled={busy}/><span>I have read the <a href={ROUTES.privacy} target="_blank" rel="noreferrer">privacy notice</a> and agree that my details may be stored and used to send me a quote.</span></label>}
    {problem && <div ref={status} className="p-feedback error" role="alert" tabIndex={-1}><p>{problem}</p></div>}
    <button type="submit" className="nx-button nx-callback-send" disabled={busy}>{busy ? 'Sending your request…' : SENDS ? 'Send the request' : 'Send on WhatsApp'}{SENDS ? <ArrowUpRight size={18} aria-hidden="true"/> : <MessageCircle size={18} aria-hidden="true"/>}</button>
    {!SENDS && <p className="p-form-note">Opens WhatsApp with the plan and your details; nothing is sent from this page.</p>}
  </form>;
}
