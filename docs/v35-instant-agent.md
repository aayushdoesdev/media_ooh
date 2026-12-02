# v35: Instant's AI agent (off until AD Media switches it on)

Instant normally runs in **search mode**: the visitor's words are matched against AD Media's catalogue in the browser and
nothing leaves the device. v35 adds a real AI agent (Claude, by Anthropic, as the owner decided) that AD Media can switch
on by setting one secret. Until then nothing changes for visitors. Whenever the agent is off, busy, slow or fails, Instant
answers in search mode, so the panel never hangs.

## How it works

1. The panel (`InstantPanel.tsx`, A2) calls `askAgent(turns)` in `app/components/instant/agent.ts`. That file is the only
   door to the agent. It asks the server once per page view whether the agent is on (`GET`), and sends the visitor's
   Instant conversation (`POST`) only if it is.
2. The server (`app/api/instant/route.ts` on the full site, or the Netlify Function on the static copy) gives the model
   a short summary of the catalogue (counts per media type, regions, stations, rate ranges, the rate-sheet date) and one
   tool, `search_sites`. The tool runs **on the server, on the real catalogue**: media types, place words (area, station,
   region or railway line), a monthly budget, digital screens only, how many to return. Booked listings are left out.
3. The model answers with listing **codes** and short reasons, in a fixed JSON shape: `{ said, picks: [{ code, why[] }],
   followUps[] }`. The server then checks the reply:
   - a code that is not a bookable listing in the catalogue is dropped (the panel also looks every code up itself, so it
     shows only real listings with the catalogue's own rate and photographs);
   - any sentence or reason that names a price the catalogue does not have, a day or hour price, an audience figure
     (reach, footfall, "6 lakh commuters"), a discount, a link, an email address or a phone number is removed;
   - lengths are capped: at most 6 picks, 2 reasons each, 600 characters said, 3 follow-ups.
4. The reply is in the visitor's language: English, Hinglish (in Latin letters) or simple Hindi.

One file holds the agent for both hosts, `netlify/functions/instant.mjs`, so they cannot drift apart. On the full site,
`app/lib/instant-agent.ts` feeds it the catalogue from the database and the key from the Worker's secrets.

## Switching it on

You need an API key from the Claude Console (platform.claude.com). Use a separate workspace for the website and give it
a monthly spend limit (Console > Settings > Spend limits; workspaces can have their own limits). When a limit is reached
the API refuses requests; the agent then pauses itself for 10 minutes at a time and Instant stays in search mode.

### The full site (Cloudflare Workers, the Sites host)

- On the Sites host: add `ANTHROPIC_API_KEY` with the native runtime-secret controls, the same way as `ADMIN_SETUP_KEY`
  and `CAMERA_INGEST_KEY` (see README). Never put it in source, `.openai/hosting.json` or browser code.
- On a plain Cloudflare Workers deploy: `npx wrangler secret put ANTHROPIC_API_KEY`. Cloudflare's docs say this creates
  and deploys a new version of the Worker immediately.
- For local development: put `ANTHROPIC_API_KEY=...` in `.dev.vars` (never committed) and restart the dev server.

### The static copy on Netlify

- **Drag-and-drop deploys cannot run functions.** A ready-made folder dropped on Netlify is published as files only, so
  there is no server: Instant stays in search mode. The static build should then set the address line in `agent.ts` to
  `''` (see below), so the page asks nothing at all.
- To run the agent on Netlify, deploy with the **Netlify CLI** or from a **Git repository**, with the function in
  `netlify/functions/instant.mjs` **outside the published folder** (Netlify's docs ask for this, so the source is not
  published as a file). With the CLI:
  `netlify deploy --prod --dir <static-site-folder> --functions netlify/functions --no-build`.
  Or in `netlify.toml`: `[build] publish = "<static-site-folder>"` and `[functions] directory = "netlify/functions"`.
- In Netlify: Site configuration > Environment variables, add `ANTHROPIC_API_KEY` (on plans with scopes, include the
  **Functions** scope), then deploy again: Netlify applies variables at deploy time, and variables written in
  `netlify.toml` are not available to functions.
- The function answers at `/.netlify/functions/instant` (Netlify's default address; the file sets no custom path). It
  reads the catalogue from the same site's `data/sites.json` and keeps it for five minutes.

### Optional settings (both hosts)

| Variable | Default | What it does |
| --- | --- | --- |
| `INSTANT_AGENT_MODEL` | `claude-sonnet-5-5` | The model. `claude-haiku-5-5` is much cheaper; try it only after checking its replies. |
| `INSTANT_AGENT_EFFORT` | `low` | `low`, `medium` or `high` (Anthropic recommends `medium` or `low` for chat with Sonnet 5.5); `default` sends none. |

To switch it off, remove `ANTHROPIC_API_KEY` (and redeploy on Netlify). Nothing else needs to change.

## The address line for the static build

`app/components/instant/agent.ts` has one line the static build rewrites (exact text):

```
const AGENT_ADDRESS = '/api/instant';
```

- Drag-and-drop package: `const AGENT_ADDRESS = '';` (no request is made; search mode).
- Netlify CLI or Git deploy with the function: `const AGENT_ADDRESS = '/.netlify/functions/instant';`
  (this address does not start with `/api/`, so the static copy's in-page API stand-in lets it through).

## Limits and safety

- **Same origin only**: the browser's `Origin` must name this site, and a cross-site fetch is refused (403).
- **Size**: at most 12 messages, 800 characters each, 6,000 in all, and a 20 KB body; anything else is refused (400 or
  413) before the model is asked. The page trims long conversations to these limits itself.
- **Rate limit without IP addresses**: each page view sends a random number; the server counts requests under a salted
  one-way code of it, in memory, for at most 30 minutes: 8 a minute and 40 per half hour per page view, and 60 a minute
  per server instance. It is a guard against loops and floods, not a budget: the Console's spend limit is the budget.
- **Time**: the server gives the model about 12 seconds in all (at most three model calls: search, search again,
  answer); the page waits 15 seconds, then uses search mode.
- **Pause after errors**: a wrong key or a spending limit pauses the agent for 10 minutes, a refused request for 2,
  three failures in a row for 1; during a pause the server says the agent is off and the page uses search mode.
- **Nothing is stored**: the site does not store or log visitor messages or replies. Failures are logged by kind only
  ("Instant agent: timeout"), never with the visitor's words or the provider's message.

## What it never does

- It never shows a listing, rate or photograph that is not in AD Media's catalogue.
- It never quotes a day, hour or per-play price, a discount or a price the catalogue does not have.
- It never gives reach, impressions, footfall or audience figures, or promises results.
- It never books, holds or charges anything, or says availability is confirmed: AD Media confirms availability and the
  final price.
- It never asks for a phone number, an email address or other personal details, and never sends links or phone numbers.
- It never sends anything to Anthropic while it is switched off, and the key never reaches the browser.

## Cost (rough estimate)

Prices (Anthropic's pricing page, checked 1 December 2026), per million tokens, for `claude-sonnet-5-5`: input $2,
5-minute cache write $2.50, cache read $0.10, output $10. When tools are given, the API adds 286 tokens of its own tool
instructions. `claude-haiku-5-5` (prompts up to 100,000 tokens): input $0.10, cache write $0.125, cache read $0.01,
output $0.50.

Sizes, measured on v35's real catalogue (275 listings): the fixed part of every request (rules, catalogue summary, tool
and answer shape) is about 8,600 characters; one search result (7 listings) is about 2,700. At about 2.5 characters per
token (Anthropic's figure for the current tokenizer: 1M tokens is roughly 2.5M characters), the fixed part is about
3,700 tokens with the tool instructions, and a search result about 1,100. The fixed part is cached (prompt caching), so
after the first request in any five minutes it costs a twentieth of the input price. Output is a short tool call and a
short answer, plus whatever the model thinks at low effort: assumed 250 to 850 tokens per message in all.

| Per visitor message (search, then answer) | Estimate |
| --- | --- |
| Sonnet 5.5, cache warm | about $0.006 to $0.013 |
| Sonnet 5.5, first message after five quiet minutes (cache written) | about $0.015 to $0.022 |
| Haiku 5.5 | about $0.0003 to $0.0011 |

So a four-message conversation on Sonnet 5.5 costs roughly 3 to 6 US cents, and 1,000 such conversations a month
roughly $30 to $60. These are estimates from character counts, not measured token counts; the real counts are in the
Console's Usage page once the agent is on. Set the spend limit first.

## Files

- `netlify/functions/instant.mjs`: the agent (settings, limits, catalogue summary, `search_sites`, the model loop, the
  checks on replies, HTTP handling) and the Netlify Function. Self-contained, no imports.
- `app/lib/instant-agent.ts`, `app/api/instant/route.ts`: the full site's route.
- `app/components/instant/agent.ts`: the browser's door (`agentAvailable`, `askAgent`, `agentTurns`).
- `app/privacy/page.tsx`, `app/terms/page.tsx`: the agent's paragraphs.
- `tests/instant-agent.test.mjs`: 21 tests with a stand-in for the Anthropic API.

## Not checked here

- A real call to the Anthropic API (no key here, and the session's network allows only npm and GitHub). The request shape
  follows Anthropic's documentation as read on 1 December 2026; the tests check that shape and play back model turns.
- A real Netlify CLI or Git deploy (no Netlify account is connected here).
- Reply quality in Hinglish and Hindi: check a few conversations once the agent is on.
