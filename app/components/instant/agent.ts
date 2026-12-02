// v35: the only door to Instant's AI agent (docs/v35-instant-agent.md). The panel calls `askAgent` first and falls back to
// search mode (search.ts) when it returns null, so AD Media switches the agent on or off on the server alone.
// Contract (docs/v35-brief.md): a reply names catalogue listings by their media code only; the panel looks them up in the
// catalogue it already has, so the agent can never show a listing, rate or photograph that is not in it. The server checks
// every reply too (netlify/functions/instant.mjs); this file trims what it sends to the server's limits and reads the reply
// defensively. The model provider's key stays on the server: nothing here knows it.
export type AgentTurn = {
  role: 'user' | 'assistant'; text: string;
  /** With an assistant turn: the codes of the listings shown with it, in order, so the agent can follow "the second one". */
  codes?: string[];
};
export type AgentReply = {
  /** What Instant says, in plain sentences. */
  said: string;
  /** Listings it picked, by media code, each with short reasons. Codes not in the catalogue are dropped by the panel. */
  picks: Array<{ code: string; why: string[] }>;
  /** Short follow-up suggestions the visitor can tap ("Cheaper", "Only digital screens"). */
  followUps?: string[];
};

/** The agent's address. The static copy rewrites this one line: to '/.netlify/functions/instant' for a Netlify deploy that
 * includes the function (Git or CLI deploy), or to '' for a drag-and-drop deploy, which then asks nothing (search mode). */
const AGENT_ADDRESS = '/api/instant';
/** The server gives the model about 12 seconds; the page waits a little longer for the server's own answer. */
const ASK_TIMEOUT_MS = 15000, CHECK_TIMEOUT_MS = 5000;
/** The server's limits (LIMITS in netlify/functions/instant.mjs): the page sends the latest turns that fit. */
const MAX_TURNS = 12, MAX_TURN_CHARS = 800, MAX_TOTAL_CHARS = 6000, MAX_CODES = 6;
const CODE = /^[A-Za-z0-9][A-Za-z0-9-]{1,39}$/;

let availability: Promise<boolean> | null = null;
let pageView = '';
/** A random number for this page view, sent with each question so the server can count requests without knowing who asks. */
function pageNumber(): string {
  if (!pageView) {
    const random = globalThis.crypto;
    pageView = typeof random?.randomUUID === 'function' ? random.randomUUID() : Array.from({ length: 4 }, () => Math.random().toString(36).slice(2, 10)).join('');
  }
  return pageView;
}
/** One request with a time limit (and the caller's own signal); the JSON body is read within the same limit. */
async function fetchJson(init: RequestInit, ms: number, outer?: AbortSignal): Promise<{ status: number; body: unknown }> {
  const controller = new AbortController(), stop = () => controller.abort();
  const timer = setTimeout(stop, ms);
  outer?.addEventListener('abort', stop, { once: true });
  try {
    const response = await fetch(AGENT_ADDRESS, { ...init, signal: controller.signal, credentials: 'same-origin', cache: 'no-store' });
    let body: unknown = null;
    try { body = await response.json(); } catch { body = null; }
    return { status: response.status, body };
  } finally { clearTimeout(timer); outer?.removeEventListener('abort', stop); }
}

/** True once the site has said an agent is switched on. Asked once per page view; false on any failure or without a server. */
export function agentAvailable(): Promise<boolean> {
  if (!AGENT_ADDRESS || typeof window === 'undefined' || typeof fetch !== 'function') return Promise.resolve(false);
  availability ??= fetchJson({ headers: { accept: 'application/json' } }, CHECK_TIMEOUT_MS)
    .then(({ status, body }) => status === 200 && typeof body === 'object' && body !== null && (body as { available?: unknown }).available === true)
    .catch(() => false);
  return availability;
}

/** The conversation as the server accepts it: the latest turns that fit its limits, starting and ending with the visitor.
 * Null when there is no visitor message to answer. */
export function agentTurns(turns: readonly AgentTurn[]): AgentTurn[] | null {
  const clean: AgentTurn[] = [];
  for (const turn of turns) {
    if (!turn || (turn.role !== 'user' && turn.role !== 'assistant') || typeof turn.text !== 'string') continue;
    const text = turn.text.trim().slice(0, MAX_TURN_CHARS).trim();
    if (!text) continue;
    const codes = turn.role === 'assistant' && Array.isArray(turn.codes) ? turn.codes.filter(code => typeof code === 'string' && CODE.test(code)).slice(0, MAX_CODES) : [];
    clean.push({ role: turn.role, text, ...(codes.length ? { codes } : {}) });
  }
  const kept: AgentTurn[] = [];
  let total = 0;
  for (let i = clean.length - 1; i >= 0 && kept.length < MAX_TURNS && total + clean[i].text.length <= MAX_TOTAL_CHARS; i--) { total += clean[i].text.length; kept.unshift(clean[i]); }
  while (kept.length && kept[0].role === 'assistant') kept.shift();
  return kept.length && kept[kept.length - 1].role === 'user' ? kept : null;
}

/** The reply as the panel may use it, or null when it is not one. */
function readReply(value: unknown): AgentReply | null {
  if (typeof value !== 'object' || value === null) return null;
  const body = value as Record<string, unknown>;
  const said = typeof body.said === 'string' ? body.said.trim().slice(0, 600) : '';
  if (!said) return null;
  const strings = (list: unknown, max: number, count: number) => (Array.isArray(list) ? list : [])
    .filter((item): item is string => typeof item === 'string' && item.trim() !== '').map(item => item.trim().slice(0, max)).slice(0, count);
  const picks = (Array.isArray(body.picks) ? body.picks : []).flatMap(entry => {
    const pick = (typeof entry === 'object' && entry !== null ? entry : {}) as { code?: unknown; why?: unknown };
    return typeof pick.code === 'string' && CODE.test(pick.code) ? [{ code: pick.code, why: strings(pick.why, 90, 2) }] : [];
  }).slice(0, 6);
  return { said, picks, followUps: strings(body.followUps, 40, 3) };
}

/** Asks the agent. Null when no agent is switched on, it did not answer in time, or anything failed: use search mode. */
export async function askAgent(turns: AgentTurn[], options: { signal?: AbortSignal } = {}): Promise<AgentReply | null> {
  if (!(await agentAvailable())) return null;
  const sendable = agentTurns(turns);
  if (!sendable || options.signal?.aborted) return null;
  try {
    const { status, body } = await fetchJson({
      method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json', 'x-instant-session': pageNumber() },
      body: JSON.stringify({ turns: sendable }),
    }, ASK_TIMEOUT_MS, options.signal);
    // Switched off (or paused after an error) on the server: stay in search mode for the rest of this page view.
    if (status === 503) { availability = Promise.resolve(false); return null; }
    return status === 200 ? readReply(body) : null;
  } catch { return null; }
}
