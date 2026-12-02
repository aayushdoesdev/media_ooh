'use client';
// v34: Instant, the booking assistant, as a panel every public page can open (the header's "Ask Instant" button, the
// home page's links). Nothing is booked from here: picks go into the visitor's media plan or to the team.
// v35: a conversation. Instant's AI agent (agent.ts) is asked first and search mode (search.ts) answers when it does
// not (converse.ts); the panel says which one answered, every time. Under the latest answer: Cheaper, Bigger, Only
// digital, Add stations, Near me (the browser's position, asked for on a tap and kept in this page only), Show on
// map and Plan this as a campaign. Each pick has its details and can be compared with up to two others; the places
// in a shortlist get the published figures from the area research, with their sources. Voice input where the browser
// offers it. A shortlist has a link of its own (?ask=…) that opens the panel with the same request.
import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { ArrowUpRight, Check, ChevronDown, Columns3, Link2, MapPin, MessageCircle, Mic, Plus, Square, X } from 'lucide-react';
import { ROUTES } from '../../lib/routes';
import { whatsappHref } from '../../lib/whatsapp';
import { codeOf, formatLabel, regionLabel, sitePath, titleOf, type AreaKnowledge, type PublicSite } from '../market/model';
import { planActions, useCatalogue, usePlan } from '../market/store';
import { useWhatsapp } from '../site/WhatsApp';
import { agentAvailable, askAgent } from './agent';
import { intentOf, respond, type Exchange, type TurnResult } from './converse';
import { momentHref } from './moments';
import { mapAddress, openPlanner } from './plan-link';
import { figureSource, listingFacts, loadKnowledge, placesOf } from './places';
import { REFINEMENTS, picksAsText, queryAsText, understand, type Refinement, type Spot } from './search';

const OPEN = 'ad-instant-open';
/** Opens the Instant panel from anywhere on a public page, optionally with a request already asked. */
export function openInstant(text?: string) { window.dispatchEvent(new CustomEvent<{ text?: string }>(OPEN, { detail: { text } })); }

/** The colours of the AD Media OOH logo, left to right (sampled from public/brand/admedia-logo.png). */
export const OOH_COLOURS = ['#22A93A', '#DBDB00', '#F06A00', '#E01B24', '#DF1482', '#6D2683', '#2B3A9B', '#07B2F2'], OOH_STOPS = [0, .17, .34, .48, .62, .76, .88, 1];
/** The Instant mark: the "i" whose dot is a screen in AD Media's colours. Its stem takes the text colour around it. */
export function InstantMark({ size = 18 }: { size?: number }) {
  return <svg className="in-mark" viewBox="150 90 212 332" width={size * 212 / 332} height={size} aria-hidden="true" focusable="false">
    <defs><linearGradient id="in-mark-led" x1="0" y1="0" x2="1" y2="0">{OOH_COLOURS.map((colour, index) => <stop key={colour} offset={OOH_STOPS[index]} stopColor={colour}/>)}</linearGradient></defs>
    <rect x="226" y="256" width="60" height="152" rx="30" fill="currentColor"/><rect x="182" y="104" width="148" height="96" rx="27" fill="url(#in-mark-led)"/>
  </svg>;
}

const STARTERS = ['Hoardings in Navi Mumbai under ₹1 lakh', 'Station media at Thane', 'Digital screens in Mumbai up to ₹2 lakh', 'A birthday wish on a screen near Kalyan'];
const COMPARE_MAX = 3;
type Turn = Exchange & { id: number };
type First = { text: string; fromLink: boolean };

// ---------------------------------------------------------------------------
// Voice input: the browser's own speech recognition, where it has one (the button is hidden where it is not). The
// browser may send the audio to its maker to turn it into text (Google in Chrome, Apple in Safari), so the first tap in
// a page view shows that notice with "Start listening"; later taps listen at once. It listens only on a tap, never
// restarts by itself, and stops when the panel closes or the page is hidden. The words land in the box, where the
// visitor reads them and sends them like typed words. Nothing is stored.
// ---------------------------------------------------------------------------
type SpeechResultList = ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
type Recognition = { lang: string; interimResults: boolean; maxAlternatives: number; start(): void; stop(): void; abort(): void;
  onresult: ((event: { results: SpeechResultList }) => void) | null; onerror: ((event: { error: string }) => void) | null; onend: (() => void) | null };
type RecognitionConstructor = new () => Recognition;
const speechConstructor = (): RecognitionConstructor | null => {
  if (typeof window === 'undefined') return null;
  const scope = window as unknown as { SpeechRecognition?: RecognitionConstructor; webkitSpeechRecognition?: RecognitionConstructor };
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition ?? null;
};
/** Shown once per page view, before the first listen. Kept in memory only. */
let voiceNoticeSeen = false;
/** Plain words for each way listening can end badly. "aborted" is Instant stopping it, so it says nothing. */
export function voiceProblem(error: string): string {
  if (error === 'aborted') return '';
  if (error === 'not-allowed' || error === 'service-not-allowed') return 'The microphone is blocked for this site in your browser. Type your request instead.';
  if (error === 'no-speech') return 'I did not hear anything. Try again, or type your request.';
  if (error === 'network') return 'Your browser could not connect to its speech service. Type your request instead.';
  if (error === 'audio-capture') return 'No microphone was found. Type your request instead.';
  return 'Voice input stopped. Type your request instead.';
}
function useVoice(onText: (text: string) => void) {
  const [supported, setSupported] = useState(false), [listening, setListening] = useState(false), [problem, setProblem] = useState(''), [asking, setAsking] = useState(false);
  const recognition = useRef<Recognition | null>(null);
  /** Stops listening (and closes the notice) at once: the panel closed, or the page was hidden. */
  const halt = useCallback(() => { const current = recognition.current; recognition.current = null; current?.abort(); setListening(false); setAsking(false); }, []);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- whether the browser can listen is known only in the browser
  useEffect(() => { setSupported(Boolean(speechConstructor())); return () => recognition.current?.abort(); }, []);
  useEffect(() => { const hidden = () => { if (document.hidden) halt(); }; document.addEventListener('visibilitychange', hidden); return () => document.removeEventListener('visibilitychange', hidden); }, [halt]);
  const listen = () => {
    const Speech = speechConstructor();
    if (!Speech) return;
    const listener = new Speech();
    listener.lang = 'en-IN'; listener.interimResults = true; listener.maxAlternatives = 1;
    listener.onresult = event => onText(Array.from(event.results).map(result => result[0]?.transcript ?? '').join('').slice(0, 300));
    listener.onerror = event => setProblem(voiceProblem(event.error));
    listener.onend = () => { if (recognition.current === listener) recognition.current = null; setListening(false); };
    recognition.current = listener; setProblem(''); setListening(true);
    try { listener.start(); } catch { recognition.current = null; setListening(false); setProblem(voiceProblem('')); }
  };
  return {
    supported, listening, problem, asking, halt,
    /** The microphone button: the first time in a page view it shows the notice; after that it listens at once. */
    start: () => { if (voiceNoticeSeen) listen(); else { setProblem(''); setAsking(true); } },
    confirm: () => { voiceNoticeSeen = true; setAsking(false); listen(); },
    cancel: () => setAsking(false),
    stop: () => recognition.current?.stop(),
  };
}

/** The visitor's position, asked for on a tap only. It is kept in this panel and never stored or sent. */
function askPosition(): Promise<{ spot: Spot | null; problem: string }> {
  return new Promise(done => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) { done({ spot: null, problem: 'This browser cannot give a position' }); return; }
    navigator.geolocation.getCurrentPosition(
      position => done({ spot: { lat: position.coords.latitude, lng: position.coords.longitude }, problem: '' }),
      error => done({ spot: null, problem: error.code === error.PERMISSION_DENIED ? 'Location is blocked for this site in your browser' : 'Your browser could not give a position' }),
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 300000 },
    );
  });
}

/** One answer: what Instant understood and who answered, the picks, the places' published figures, and actions. */
function Shortlist({ turn, latest, knowledge, compare, onCompare, onChip, onAsk, onClose }: {
  turn: Turn; latest: boolean; knowledge: AreaKnowledge | null; compare: string[];
  onCompare: (id: string) => void; onChip: (chip: Refinement) => void; onAsk: (text: string) => void; onClose: () => void;
}) {
  const plan = usePlan(), whatsapp = useWhatsapp(), result = turn.result;
  const [open, setOpen] = useState<string | null>(null), [shared, setShared] = useState('');
  const missing = result.picks.filter(pick => !plan.ids.includes(pick.site.id));
  const places = useMemo(() => placesOf(result.picks.map(pick => pick.site), knowledge).filter(place => place.figure).slice(0, 3), [result.picks, knowledge]);
  const query = result.query, onlyDigital = query.intent === 'moment' || (query.formats.length === 1 && query.formats[0] === 'digital');
  const geolocation = typeof navigator !== 'undefined' && 'geolocation' in navigator;
  const chips: Refinement[] = [
    ...(result.picks.some(pick => pick.site.rate != null) ? ['cheaper' as const] : []),
    ...(result.picks.some(pick => pick.site.width != null && pick.site.height != null) ? ['bigger' as const] : []),
    ...(onlyDigital ? [] : ['digital' as const]),
    ...(query.formats.includes('station') ? [] : ['stations' as const]),
    ...(geolocation && !query.near ? ['near' as const] : []),
  ];
  async function share() {
    const link = `${location.origin}${location.pathname}?ask=${encodeURIComponent(queryAsText(query))}`;
    try {
      if (typeof navigator.share === 'function' && matchMedia('(pointer: coarse)').matches) { await navigator.share({ title: 'Instant by AD Media', url: link }); setShared('Shared.'); return; }
      await navigator.clipboard.writeText(link); setShared('Link copied.');
    } catch { setShared(`Copy this link: ${link}`); }
  }
  return <div className="in-answer">
    <p className="in-by" data-by={result.by}>{result.by === 'agent' ? 'AI agent' : 'Search mode'}</p>
    <p className="in-said">{result.said}</p>
    {result.dropped > 0 && <p className="in-said-more">{result.dropped === 1 ? 'One suggestion was' : `${result.dropped} suggestions were`} left out: not in AD Media’s catalogue, or booked.</p>}
    {query.intent === 'moment' && <p className="in-said-more">This reads like a one-time message. <a href={momentHref(ROUTES.moment, { template: query.template ?? undefined })}>Book it as a moment</a> and see your design before you send it.</p>}
    {query.wantsNear && !query.near && <p className="in-said-more">Tap “Near me” below to sort listings by their distance from you.</p>}
    {result.picks.length > 0 && <>
      <ul className="in-picks">{result.picks.map(({ site, why, distance }) => {
        const added = plan.ids.includes(site.id), compared = compare.includes(site.id), photo = site.photos[0], details = open === site.id;
        return <li key={site.id}>
          <a className="in-pick-photo" href={sitePath(site)} tabIndex={-1} aria-hidden="true">{photo ? <img src={photo.thumb || photo.url} alt="" loading="lazy" decoding="async"/> : <span>Photo awaited</span>}</a>
          <div className="in-pick-body">
            <a className="in-pick-title" href={sitePath(site)}>{titleOf(site)}</a>
            <span className="in-pick-meta">{formatLabel(site.format)}, {regionLabel(site.city)} <span className="in-pick-code">{codeOf(site)}</span></span>
            <ul className="in-why">{why.map(reason => <li key={reason}>{reason}</li>)}{distance != null && !why.some(reason => reason.endsWith('from you')) && <li>{distance.toFixed(1)} km from you</li>}</ul>
            {details && <dl className="in-pick-facts">{listingFacts(site, knowledge).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>}
          </div>
          <div className="in-pick-actions">
            <button type="button" className="in-pick-add" aria-pressed={added} onClick={() => planActions.toggle(site.id)}>{added ? <Check size={15} aria-hidden="true"/> : <Plus size={15} aria-hidden="true"/>}{added ? 'In your plan' : 'Add to plan'}</button>
            <button type="button" className="in-pick-tool" aria-pressed={compared} disabled={!compared && compare.length >= COMPARE_MAX} onClick={() => onCompare(site.id)}><Columns3 size={15} aria-hidden="true"/>{compared ? 'Comparing' : 'Compare'}</button>
            <button type="button" className="in-pick-tool" aria-expanded={details} onClick={() => setOpen(details ? null : site.id)}><ChevronDown size={15} aria-hidden="true"/>Details</button>
            {site.format === 'digital' && <a className="in-pick-moment" href={momentHref(ROUTES.moment, { template: query.template ?? undefined, screen: site.mediaCode ?? site.id })}>Book a moment here</a>}
          </div>
        </li>;
      })}</ul>
      {places.length > 0 && <div className="in-insight"><p className="in-insight-title">About these places</p><ul>{places.map(place => <li key={place.key ?? place.name}>
        <strong>{place.name}:</strong> {place.figure!.value} {place.figure!.what}{place.figure!.corridor ? ' (the wider road or line)' : ''}. <cite>{place.figure!.url ? <a href={place.figure!.url} target="_blank" rel="noreferrer">{figureSource(place.figure!)}</a> : figureSource(place.figure!)}</cite>
      </li>)}</ul><p>Public estimates, not AD Media’s measurements.</p></div>}
      <div className="in-answer-actions">
        {missing.length > 1 && <button type="button" className="nx-button nx-button-ghost" onClick={() => missing.forEach(pick => planActions.toggle(pick.site.id))}><Plus size={16} aria-hidden="true"/>Add all {missing.length} to my plan</button>}
        {plan.ids.length > 0 && <a className="nx-button" href={ROUTES.plan}>Check dates and get a quote<ArrowUpRight size={17} aria-hidden="true"/></a>}
        {whatsapp && <a className="nx-link" href={whatsappHref(whatsapp, picksAsText(turn.text, result.picks))} target="_blank" rel="noopener noreferrer"><MessageCircle size={16} aria-hidden="true"/>Send this list on WhatsApp</a>}
        <button type="button" className="nx-link in-linkbutton" onClick={share}><Link2 size={16} aria-hidden="true"/>Link to this search</button>
        {shared && <span className="in-shared" role="status">{shared}</span>}
      </div>
      <p className="nx-fine">Rates are monthly, from AD Media’s sheet. The team confirms availability and the rate; nothing is booked here.</p>
    </>}
    {latest && <div className="in-chips-row" role="group" aria-label="Change this shortlist">
      {chips.map(chip => <button key={chip} type="button" className="in-chip" onClick={() => onChip(chip)}>{chip === 'near' ? <MapPin size={14} aria-hidden="true"/> : null}{REFINEMENTS[chip]}</button>)}
      {result.followUps.map(text => <button key={text} type="button" className="in-chip" onClick={() => onAsk(text)}>{text}</button>)}
      {result.picks.length > 0 && <a className="in-chip" href={mapAddress(result.picks.map(pick => pick.site))}>Show on map</a>}
      <button type="button" className="in-chip in-chip-strong" onClick={() => { onClose(); openPlanner(queryAsText(query)); }}>Plan this as a campaign</button>
    </div>}
  </div>;
}

/** Up to three listings side by side: size, media, lighting, rate, slot, availability and the place's figure. */
function Compare({ sites, knowledge, onRemove, onClear }: { sites: PublicSite[]; knowledge: AreaKnowledge | null; onRemove: (id: string) => void; onClear: () => void }) {
  const [shown, setShown] = useState(true);
  const rows = sites.map(site => listingFacts(site, knowledge));
  return <section className="in-compare" aria-label="Compare listings">
    <div className="in-compare-bar">
      <button type="button" className="in-compare-toggle" aria-expanded={shown} onClick={() => setShown(!shown)}><Columns3 size={16} aria-hidden="true"/>Compare {sites.length} of {COMPARE_MAX}</button>
      <button type="button" className="in-compare-clear" onClick={onClear}>Clear</button>
    </div>
    {shown && (sites.length < 2 ? <p className="in-compare-hint">Choose “Compare” on another listing to see them side by side.</p>
      : <div className="in-compare-scroll"><table className="in-compare-table">
        <thead><tr><td className="in-compare-corner"/>{sites.map(site => <th key={site.id} scope="col"><a href={sitePath(site)}>{titleOf(site)}</a><span>{codeOf(site)}</span><button type="button" onClick={() => onRemove(site.id)} aria-label={`Stop comparing ${titleOf(site)}`}><X size={14} aria-hidden="true"/></button></th>)}</tr></thead>
        {/* On a phone the label sits above its values (the caption row), so the values get the full width. CSS shows one of the two labels. */}
        <tbody>{rows[0].map(([label], index) => <Fragment key={label}>
          <tr className="in-compare-cap"><th colSpan={sites.length} scope="colgroup">{label}</th></tr>
          <tr><th scope="row" className="in-compare-label">{label}</th>{rows.map((row, column) => <td key={sites[column].id}>{row[index][1]}</td>)}</tr>
        </Fragment>)}</tbody>
      </table></div>)}
  </section>;
}

type Mode = { by: TurnResult['by'] | null; asked: boolean; agentOn: boolean | null };
function Conversation({ first, onClose, onMode }: { first: First | null; onClose: () => void; onMode: (mode: Mode) => void }) {
  const { sites, error, retry } = useCatalogue();
  const [turns, setTurns] = useState<Turn[]>([]), [draft, setDraft] = useState(''), [pending, setPending] = useState<First | null>(first);
  const [thinking, setThinking] = useState(false), [agentOn, setAgentOn] = useState<boolean | null>(null);
  const [knowledge, setKnowledge] = useState<AreaKnowledge | null>(null), [compare, setCompare] = useState<string[]>([]);
  const latest = useRef<HTMLElement>(null), talk = useRef<HTMLDivElement>(null), box = useRef<HTMLTextAreaElement>(null), counter = useRef(0), busy = useRef(false), history = useRef<Turn[]>([]), position = useRef<Spot | null>(null);
  const voice = useVoice(text => setDraft(text)), haltVoice = voice.halt, mic = useRef<HTMLButtonElement>(null), startListening = useRef<HTMLButtonElement>(null);
  // Listening stops when the panel closes: its Close button, Escape or a tap outside it all close the dialog.
  useEffect(() => { const dialog = talk.current?.closest('dialog'); if (!dialog) return; dialog.addEventListener('close', haltVoice); return () => dialog.removeEventListener('close', haltVoice); }, [haltVoice]);
  // The notice takes the focus, so it is read before anything is heard.
  useEffect(() => { if (voice.asking) startListening.current?.focus(); }, [voice.asking]);

  useEffect(() => { let live = true; agentAvailable().then(on => { if (live) setAgentOn(on); }).catch(() => { if (live) setAgentOn(false); }); return () => { live = false; }; }, []);
  useEffect(() => { const last = turns.at(-1)?.result; onMode({ by: last?.by ?? null, asked: last?.asked ?? false, agentOn }); }, [turns, agentOn, onMode]);
  // The area research is fetched with the first shortlist, not with the page.
  useEffect(() => { if (turns.length && !knowledge) loadKnowledge().then(setKnowledge).catch(() => { /* the figures simply stay out */ }); }, [turns.length, knowledge]);

  const push = (text: string, result: TurnResult) => { const turn = { id: ++counter.current, text, result }; history.current = [...history.current, turn]; setTurns(history.current); };
  const ask = useCallback(async (text: string, options: { chip?: Refinement; fromLink?: boolean } = {}) => {
    const clean = text.trim().slice(0, 300);
    if (!clean || busy.current) return;
    if (!sites) { setPending({ text: clean, fromLink: Boolean(options.fromLink) }); return; }
    busy.current = true; setDraft('');
    const slow = setTimeout(() => setThinking(true), 350);
    try {
      let near = position.current;
      // "Near me" asks the browser for the position when the visitor asked for it (a tap, or their own words), never
      // for a request that arrived in a link.
      if (intentOf(clean, options.chip, history.current.length > 0) === 'near' && !near && !options.fromLink) {
        const { spot, problem } = await askPosition();
        if (!spot) {
          const query = understand(clean, sites);
          push(clean, { by: 'search', asked: false, said: `${problem}, so I cannot sort by distance. Name a station or an area instead, for example “screens near Thane station”.`, picks: [], query: { ...query, wantsNear: false }, answer: null, followUps: [], dropped: 0 });
          return;
        }
        position.current = near = spot;
      }
      const result = await respond({ text: clean, chip: options.chip, history: history.current, sites, ask: askAgent, near });
      push(clean, result);
    } finally { clearTimeout(slow); setThinking(false); busy.current = false; }
  }, [sites]);
  // A request that arrived before the catalogue did is answered as soon as it loads.
  // eslint-disable-next-line react-hooks/set-state-in-effect -- answering a queued request once the catalogue has arrived
  useEffect(() => { if (sites && pending) { const queued = pending; setPending(null); void ask(queued.text, { fromLink: queued.fromLink }); } }, [sites, pending, ask]);
  // A new answer is read from its top: the request, what Instant understood, then the picks. Only the conversation
  // scrolls (scrollIntoView would also scroll the drawer itself).
  useEffect(() => { const list = talk.current, turn = latest.current; if (turns.length && list && turn) list.scrollTop += turn.getBoundingClientRect().top - list.getBoundingClientRect().top - 8; }, [turns.length]);
  const submit = (event: FormEvent) => { event.preventDefault(); void ask(draft); };
  const keys = (event: KeyboardEvent<HTMLTextAreaElement>) => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); void ask(draft); } };
  const toggleCompare = (id: string) => setCompare(list => list.includes(id) ? list.filter(item => item !== id) : list.length >= COMPARE_MAX ? list : [...list, id]);
  const compared = compare.map(id => sites?.find(site => site.id === id)).filter((site): site is PublicSite => Boolean(site));

  return <>
    <div className="in-talk" ref={talk}>
      {turns.length === 0 && !pending && <div className="in-hello">
        <p className="in-hello-line">Tell me what you want to say or sell, where, and what you can spend a month.</p>
        <p>I shortlist AD Media’s screens, hoardings, station and train media for it. Ask about a listing by its code, too.</p>
        <ul className="in-starters">{STARTERS.map(text => <li key={text}><button type="button" onClick={() => void ask(text)}>{text}</button></li>)}</ul>
      </div>}
      <div className="in-turns" aria-live="polite">
        {turns.map((turn, index) => <article className="in-turn" key={turn.id} ref={index === turns.length - 1 ? latest : undefined}>
          <p className="in-asked"><span className="in-sr">You asked: </span>{turn.text}</p>
          <Shortlist turn={turn} latest={index === turns.length - 1 && !thinking} knowledge={knowledge} compare={compare} onCompare={toggleCompare}
            onChip={chip => void ask(REFINEMENTS[chip], { chip })} onAsk={text => void ask(text)} onClose={onClose}/>
        </article>)}
        {pending && (error
          ? <div className="in-answer" role="alert"><p className="in-said">The catalogue could not be loaded, so I cannot shortlist yet.</p><button type="button" className="nx-button nx-button-ghost" onClick={retry}>Try again</button></div>
          : <p className="in-said" role="status">Reading the catalogue…</p>)}
        {thinking && <p className="in-said in-thinking" role="status">{agentOn ? 'Asking Instant’s AI agent…' : 'Searching the catalogue…'}</p>}
      </div>
    </div>
    {compared.length > 0 && <Compare sites={compared} knowledge={knowledge} onRemove={toggleCompare} onClear={() => setCompare([])}/>}
    <form className="in-ask" onSubmit={submit}>
      <label className="in-sr" htmlFor="in-ask-box">Ask Instant</label>
      <textarea id="in-ask-box" ref={box} rows={2} maxLength={300} value={draft} onChange={event => setDraft(event.target.value)} onKeyDown={keys} placeholder={voice.listening ? 'Listening…' : 'A place, a media type, a budget…'} enterKeyHint="send"/>
      {voice.supported && <button type="button" ref={mic} className="in-ask-voice" aria-pressed={voice.listening} aria-describedby={voice.asking || voice.listening || voice.problem ? 'in-voice-note' : 'in-voice-desc'}
        onClick={() => voice.listening ? voice.stop() : voice.asking ? voice.cancel() : voice.start()} title={voice.listening ? 'Stop listening' : 'Speak your request'}>
        {voice.listening ? <Square size={16} aria-hidden="true"/> : <Mic size={18} aria-hidden="true"/>}<span className="in-sr">{voice.listening ? 'Stop listening' : 'Speak your request'}</span>
      </button>}
      {voice.supported && <span id="in-voice-desc" className="in-sr">Voice input uses your browser’s speech recognition, which may send the audio to its maker (Google in Chrome, Apple in Safari).</span>}
      <button type="submit" className="in-ask-send" disabled={!draft.trim() || thinking}>Shortlist<ArrowUpRight size={17} aria-hidden="true"/></button>
    </form>
    {voice.asking
      ? <div className="in-voice-ask" id="in-voice-note">
        <p><strong>Before you speak:</strong> voice input uses your browser’s speech recognition. To turn speech into text, your browser may send the audio to its maker (Google in Chrome, Apple in Safari). This website does not receive the audio; Instant gets only the text, which you can read and change before you send it.</p>
        <div className="in-voice-ask-actions">
          <button type="button" ref={startListening} className="nx-button" onClick={voice.confirm}><Mic size={16} aria-hidden="true"/>Start listening</button>
          <button type="button" className="nx-link in-linkbutton" onClick={() => { voice.cancel(); mic.current?.focus(); }}>Not now</button>
        </div>
      </div>
      : (voice.listening || voice.problem) && <p className="in-voice-note" id="in-voice-note" role="status">{voice.problem || 'Listening. Your browser turns speech into text and may send the audio to its maker to do it. Press the square to stop, then check the words and send them.'}</p>}
  </>;
}

/** Read once per page load: a shared link (?ask=…) opens the panel with its request. */
let askRead = false;

/** The panel itself. One per page, in the site header. */
export default function InstantPanel() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false), [first, setFirst] = useState<First | null>(null), [session, setSession] = useState(0);
  const [mode, setMode] = useState<Mode>({ by: null, asked: false, agentOn: null });
  const onMode = useCallback((next: Mode) => setMode(current => current.by === next.by && current.asked === next.asked && current.agentOn === next.agentOn ? current : next), []);
  useEffect(() => {
    const show = (text: string | null, fromLink = false) => {
      // A new request starts a fresh conversation; opening without one keeps the last.
      if (text) { setFirst({ text, fromLink }); setSession(value => value + 1); }
      setOpen(true);
      const panel = dialog.current; if (panel && !panel.open) panel.showModal();
    };
    const onOpen = (event: Event) => show((event as CustomEvent<{ text?: string }>).detail?.text?.trim() || null);
    addEventListener(OPEN, onOpen);
    if (!askRead) {
      askRead = true;
      const asked = new URLSearchParams(location.search).get('ask')?.trim().slice(0, 300);
      if (asked) {
        try { const address = new URL(location.href); address.searchParams.delete('ask'); history.replaceState(history.state, '', `${address.pathname}${address.search}${address.hash}`); } catch { /* the address keeps it */ }
        show(asked, true);
      }
    }
    return () => removeEventListener(OPEN, onOpen);
  }, []);
  const close = () => dialog.current?.close();
  return <dialog ref={dialog} className="nx-drawer in-panel" aria-labelledby="in-panel-title" onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
    <div className="nx-drawer-panel">
      <div className="nx-drawer-top">
        <h2 id="in-panel-title" className="in-panel-title"><InstantMark size={20}/>Instant</h2>
        <button type="button" className="nx-close" onClick={close}><span>Close</span><X size={20} aria-hidden="true"/></button>
      </div>
      <p className="in-mode">{mode.by === 'agent'
        ? <><strong>AI agent.</strong> This answer is from Instant’s AI agent. Every listing in it is checked against AD Media’s catalogue.</>
        : mode.by === 'search' && mode.agentOn && !mode.asked
          ? <><strong>Search mode.</strong> “Near me” is answered in this page, so your position is not sent anywhere.</>
        : mode.by === 'search' && mode.agentOn
          ? <><strong>Search mode.</strong> The AI agent did not answer, so Instant searched AD Media’s catalogue itself.</>
          : mode.agentOn
            ? <><strong>AI agent on.</strong> Instant asks its AI agent first; if it does not answer, Instant searches AD Media’s catalogue itself.</>
          : mode.agentOn === false
            ? <><strong>Search mode.</strong> Instant matches your words against AD Media’s catalogue. Its AI agent is not switched on yet.</>
            : <><strong>Search mode.</strong> Instant matches your words against AD Media’s catalogue.</>}</p>
      {open && <Conversation key={session} first={first} onClose={close} onMode={onMode}/>}
    </div>
  </dialog>;
}
