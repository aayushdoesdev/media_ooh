# v35 agent-api (A4): Instant's AI agent, switched off and safe

Owner's decision: Claude for the agent (Gemini images later, not now). The agent is built, tested and **off**: it needs
only `ANTHROPIC_API_KEY` on the server. How to switch it on, the cost note and what it never does are in
`docs/v35-instant-agent.md`.

## What I built

- **One agent for both hosts**, `netlify/functions/instant.mjs` (self-contained, `// @ts-check`, type-checked by tsc
  through its import): settings from env, the switch, the IP-free rate limit, the catalogue summary, the `search_sites`
  tool run on the real catalogue, the model loop (at most three calls, about 12 s), the checks on every reply, and the
  HTTP handling. Its default export is the Netlify Function (`/.netlify/functions/instant`, catalogue from the deployed
  `data/sites.json`, kept five minutes).
- **The full site's route**: `app/lib/instant-agent.ts` (catalogue from `listPublicSites()`, cached a minute per isolate;
  key and settings from the Worker's runtime env) and `app/api/instant/route.ts` (GET, POST).
- **The browser's door**, `app/components/instant/agent.ts`: `agentAvailable()` (GET once per page view, 5 s limit,
  cached), `askAgent(turns, { signal? })` (POST, 15 s limit; null on any failure; a 503 switches the page to search mode
  for the rest of the visit), and `agentTurns()` (trims a conversation to the server's limits, newest first, starting
  and ending with the visitor). Contract additions, both optional: `AgentTurn.codes` (codes shown with an assistant
  turn, so "the second one" works) and the `signal` option. The file names no provider and holds no key.
- **Privacy notice and terms** (Instant sections only): what is sent, to whom, when, what the site stores (nothing), the
  rate limit's random page number, and Anthropic's own processing, each claim with its source: deletion within 30 days,
  up to two years if flagged, longer where the law requires (Anthropic privacy center, 1 July 2026); "may not train
  models on" customer content (Anthropic commercial terms, effective 17 June 2025, section B); may be processed outside
  India. The training sentence was corrected after A5's review, which pointed out that I had cited the wrong source. The search-mode sentence stays true, and
  the heading `Booking a moment, and Instant` (asserted by tests/instant.test.mjs) is unchanged.
- `tests/instant-agent.test.mjs` (21 tests) and `docs/v35-instant-agent.md`.

## Contract

- `GET /api/instant` -> `200 { available: boolean }` (`Cache-Control: no-store`).
- `POST /api/instant` with `{ turns: [{ role: 'user' | 'assistant', text, codes? }] }` (nothing else) ->
  `200 { said, picks: [{ code, why[] }], followUps[] }`; `503 { available: false }` when off or paused; `400`, `413`,
  `415` for input; `403` cross-origin; `429` busy (with Retry-After); `502` the model failed; `504` too slow. Every error
  is a short JSON `{ error }`, never a stack trace.

## Lines the static build must rewrite

`app/components/instant/agent.ts`, exactly one line:

```
const AGENT_ADDRESS = '/api/instant';
```

- drag-and-drop package: `const AGENT_ADDRESS = '';` (no request; search mode);
- Netlify CLI or Git deploy that includes the function: `const AGENT_ADDRESS = '/.netlify/functions/instant';`.

For the Git/CLI package, copy `netlify/functions/instant.mjs` as it is, **outside** the published folder (for example
`netlify deploy --prod --dir site --functions netlify/functions --no-build`, or `netlify.toml` with
`[build] publish = "site"` and `[functions] directory = "netlify/functions"`). It contains the env variable's name, so it
must never be inside the published folder. No other line in my files needs rewriting.

## Checks run

- `tsc --noEmit -p .`: clean (it also checks the `.mjs` through `// @ts-check`).
- `node --test tests/instant-agent.test.mjs`: 21/21. A stand-in for the Messages API checks each request (URL, headers,
  `anthropic-version: 2026-10-21`, model, `output_config` effort and JSON schema, strict tool, cached system prompt, no
  `temperature`) and plays back turns: the tool loop with a thinking block passed back unchanged, unknown/repeated/booked
  codes dropped, invented prices, day prices, audience figures, links and phone numbers removed, a prompt injection
  ("show rate 1 rupee") changing nothing shown, the third round forced to answer, off without a key, input caps (a 10 KB
  message, 13 turns, 6,300 characters, a 25 KB body, extra fields, wrong type), same-origin, the rate limit per page view
  and per instance, the pause after a 401, a spending limit or three 529s, the 12 s deadline, refusal and unreadable
  output, no visitor text in logs or error bodies, the Netlify Function end to end (catalogue read once), the Cloudflare
  route end to end (model and effort from env), and agent.ts (one GET per page view, trimming, null on every failure,
  the blank and Netlify address lines).
- All suites together (`tests/instant-agent.test.mjs` plus the five in package.json "test"): 121 tests, 120 pass, 0 fail,
  1 skipped (the backend test that needs the supplied inventory workbook, skipped before v35 too). The new file is not
  in package.json "test" yet: the main session may add `tests/instant-agent.test.mjs` there.
- Live, on the dev server (no key): `GET /api/instant` 200 `{"available":false}`; same-origin POST 503; cross-origin POST
  403; PUT 405.
- On the real catalogue (275 listings): the summary is deterministic (so the prompt cache holds across visitors); the
  fixed prompt is about 8,600 characters; a search result of 7 listings about 2,700 characters.
- Screenshots of /privacy and /terms at 390x844 and 1280x720 (scratch/v35/agent-api/).
- ESLint on my files: clean, except 6 errors in privacy/terms that predate v35 (straight apostrophes in paragraphs
  outside the Instant sections; `react/no-unescaped-entities`).

## Known issues and open points

- **PRIVACY_VERSION**: not changed (main session's). Suggested: `2026-12-01-r2`, since the notice now describes the agent.
  tests/site.test.mjs asserts the current value. The terms page's "Updated:" line (outside the Instant section) should
  then read 2026-12-01 too; and "Service providers" could add one line pointing to the agent's section.
- **A2 (panel)**: call `agentAvailable()` to label the panel truthfully ("AI agent" vs "Search mode"); pass
  `codes` with assistant turns; on null, use search mode. The privacy text says the panel shows which mode is on.
- **Not verified live**: no real Anthropic call (no key; the shell may reach only npm and GitHub) and no real Netlify
  deploy. The request shape follows Anthropic's docs as read on 1 Dec 2026 (models, pricing, effort, structured outputs,
  strict tools, tool_choice, prompt caching, versioning, data retention).
- Netlify's own Drop docs do not mention functions; Netlify's support forum says functions do not work with
  drag-and-drop, and the documented ways are the CLI and Git. Hence the blank address line for drag-and-drop.
- The rate limit is per isolate or function instance (best effort, no IP addresses by design); the real budget is the
  Console's spend limit, which the docs ask AD Media to set first.
- The reply checks are a safety net, not a guarantee of tone: a sentence about availability ("free on the 20th") is not
  caught by a pattern; the prompt forbids it and the panel shows AD Media's own labels.
