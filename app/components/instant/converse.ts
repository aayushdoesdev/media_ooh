// v35: one turn of the conversation with Instant. Instant's AI agent (agent.ts, the only door to it) is asked first;
// when it does not answer (switched off, too slow, an error), search mode answers from the catalogue in the browser.
// The agent names listings by media code only: codes that are not in the catalogue, or are booked, are dropped, so it
// can never show a listing, rate or photograph that the catalogue does not have. "Near me" is always answered here:
// the visitor's position is never sent to the agent or anyone else.
import type { AgentReply, AgentTurn } from './agent';
import { codeOf, type PublicSite } from '../market/model';
import { answerFor, asksNear, followUp, refine, refinementIn, type InstantAnswer, type InstantPick, type InstantQuery, type Refinement, type Spot } from './search';

export type TurnResult = {
  /** Who answered: the AI agent, or search mode. */
  by: 'agent' | 'search';
  /** Whether the agent was asked at all ("near me" never is: the position stays in the page). */
  asked: boolean;
  said: string; picks: InstantPick[];
  /** The request as understood (for the next follow-up), and search mode's answer when it answered. */
  query: InstantQuery; answer: InstantAnswer | null;
  /** The agent's suggested follow-ups; agent picks that were dropped (unknown or booked codes). */
  followUps: string[]; dropped: number;
};
export type Exchange = { text: string; result: TurnResult };
/** How long the agent may take, in all, before search mode answers instead (agent.ts has its own, shorter limits). */
export const AGENT_WAIT_MS = 18000;
export const AGENT_PICKS_MAX = 8;

/** The agent's picks as catalogue listings. Unknown and booked codes are dropped and counted. */
export function agentPicks(reply: AgentReply, sites: readonly PublicSite[]): { picks: InstantPick[]; dropped: number } {
  const byCode = new Map(sites.map(site => [codeOf(site).toLowerCase(), site]));
  const picks: InstantPick[] = [];
  let dropped = 0;
  for (const item of Array.isArray(reply.picks) ? reply.picks : []) {
    const site = typeof item?.code === 'string' ? byCode.get(item.code.trim().toLowerCase()) : undefined;
    if (!site || site.status === 'booked' || picks.some(pick => pick.site.id === site.id) || picks.length >= AGENT_PICKS_MAX) { dropped++; continue; }
    const why = (Array.isArray(item.why) ? item.why : []).filter((reason): reason is string => typeof reason === 'string').map(reason => reason.trim().slice(0, 120)).filter(Boolean).slice(0, 4);
    picks.push({ site, score: 0, why });
  }
  return { picks, dropped };
}

/** Runs `start` with a signal that is aborted after `ms`; a late or failed answer is null. */
function withTimeout<T>(start: (signal: AbortSignal) => Promise<T>, ms: number): Promise<T | null> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<null>(done => { timer = setTimeout(() => { controller.abort(); done(null); }, ms); });
  const answer = Promise.resolve().then(() => start(controller.signal)).catch(() => null);
  return Promise.race([answer, late]).finally(() => clearTimeout(timer));
}
/** An earlier turn as a search answer, so a chip can refine an answer the agent gave. */
const asAnswer = (result: TurnResult): InstantAnswer => result.answer ?? { query: result.query, picks: result.picks, said: result.said, understood: [], considered: 0 };

export type Ask = (turns: AgentTurn[], options?: { signal?: AbortSignal }) => Promise<AgentReply | null>;
/** The conversation so far as the agent reads it: each answer with the codes of the listings it showed, in order. */
export function agentHistory(history: readonly Exchange[], text: string): AgentTurn[] {
  return [...history.flatMap(exchange => [
    { role: 'user' as const, text: exchange.text },
    { role: 'assistant' as const, text: exchange.result.said, ...(exchange.result.picks.length ? { codes: exchange.result.picks.map(pick => codeOf(pick.site)) } : {}) },
  ]), { role: 'user', text }];
}
/** What a message asks for: a chip, a typed refinement of the last answer ("cheaper"), "near me", or a request. */
export function intentOf(text: string, chip: Refinement | null | undefined, hasPrevious: boolean): Refinement | null {
  if (chip) return chip;
  const typed = hasPrevious ? refinementIn(text) : null;
  return typed ?? (asksNear(text) ? 'near' : null);
}
/** Answers one message (or one chip) in the conversation so far. `near` is the visitor's position when they asked
 *  for "near me" and allowed it; it is used here only. */
export async function respond(options: { text: string; chip?: Refinement | null; history: readonly Exchange[]; sites: readonly PublicSite[]; ask: Ask; near?: Spot | null; wait?: number }): Promise<TurnResult> {
  const { text, history, sites, ask, near = null, wait = AGENT_WAIT_MS } = options;
  const previous = history.at(-1)?.result ?? null;
  const how = intentOf(text, options.chip, previous != null);
  const asked = how !== 'near';
  if (asked) {
    const reply = await withTimeout(signal => ask(agentHistory(history, text), { signal }), wait);
    if (reply && typeof reply.said === 'string' && reply.said.trim()) {
      const { picks, dropped } = agentPicks(reply, sites);
      const followUps = (Array.isArray(reply.followUps) ? reply.followUps : []).filter((item): item is string => typeof item === 'string').map(item => item.trim().slice(0, 60)).filter(Boolean).slice(0, 4);
      return { by: 'agent', asked, said: reply.said.trim().slice(0, 1200), picks, query: followUp(previous?.query ?? null, text, sites), answer: null, followUps, dropped };
    }
  }
  let query: InstantQuery;
  if (how === 'near') {
    // "Near me" on its own refines the last answer; "hoardings near me" is a request of its own, sorted by distance.
    const base = previous && (options.chip || refinementIn(text) === 'near') ? refine(asAnswer(previous), 'near', near) : followUp(previous?.query ?? null, text, sites);
    query = { ...base, near, wantsNear: !near, places: near ? [] : base.places, sort: near ? 'near' : base.sort === 'near' ? 'best' : base.sort };
  } else query = how && previous ? refine(asAnswer(previous), how, near) : followUp(previous?.query ?? null, text, sites);
  const answer = answerFor(query, sites);
  return { by: 'search', asked, said: answer.said, picks: answer.picks, query, answer, followUps: [], dropped: 0 };
}
