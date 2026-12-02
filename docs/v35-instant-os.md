# v35: Instant OS. Campaign first, AD Media's logo, a light opening, a smarter Instant

The owner's feedback on v34 (1 December 2026, 04:04, from his phone, with screenshots of the deployed v34 and his
reference recording again):

- the opening animation should be much better, in the spirit of the reference;
- AD Media's logo top left instead of the Instant lock-up;
- a much better "Book a Campaign" section, because campaigns are the main business;
- "Book by Location" should open the marketplace;
- a Marketplace button in the top bar;
- smoother camera moves, a light page that loads without stutter;
- five agents to review and build it; more features in Instant.

## How it was built

Five agents worked in parallel, each owning its own files (brief: `docs/v35-brief.md`):

| Agent | Part | Report |
| --- | --- | --- |
| A1 hero | The "Instant OS" opening: boot, glitch, a light glyph film, the campaign/moment bar | `docs/v35-hero.md` |
| A2 instant-ai | The campaign planner and the Instant panel's new features | `docs/v35-instant-ai.md` |
| A3 home | Header, the campaign-first home page, the location path, the WhatsApp button | `docs/v35-home.md` |
| A4 agent-api | Instant's AI agent (Claude), built and switched off | `docs/v35-agent-api.md`, `docs/v35-instant-agent.md` |
| A5 review | Budgets, a punch list before the build, a second full pass on the static copy | `docs/v35-review-1.md`, `docs/v35-review-2.md` |

The main session integrated the parts, wrote the privacy notice and terms changes outside the agent's section, the
static copy and the packages.

## What changed

| Area | v34 | v35 |
| --- | --- | --- |
| Top left | Instant lock-up | AD Media OOH's logo (a 9.8 KB copy for the header); Instant stays as "Ask Instant" and in the footer |
| Top bar | Ask Instant, Explore 3D world, My media plan, Menu | **Marketplace**, Ask Instant, My media plan, Menu, on phones too |
| Opening | Facts, then a dive from space into the realistic 3D night city (three.js, about 1.9 MB) | **Instant OS**: a typed amber boot with true counts and sourced facts, one glitch, then a glyph film (Earth at night to Mumbai, one eased flight to the giant screen) in plain WebGL2, about 33 KB of code gzipped |
| The bar | "What should Mumbai see tonight?" (moments) | **Campaign** by default ("What are you promoting, and where?" fills the planner); Moment keeps the v34 flow |
| Home order | Three ways to book (moment first), screens, steps, work, call-back | **Plan a campaign**, **Book by location**, Book a moment, screens, steps, work, call-back |
| Campaigns | Three starters that opened Instant | **The campaign planner**: goal, places (regions, stations, near me), monthly budget, duration, media; it picks real listings within the budget, explains each pick, swap/remove/fill, add all to the media plan, print, map, request a quote |
| Book by location | "Pick a station" | "Open the marketplace map" (`/explore?view=map`), station boards with sourced footfall, "Media near me" |
| Marketplace | List or map in the page only | Reads and keeps `?view=map` and `?near=1`; sort "Nearest to me" |
| Instant | Search mode, one answer at a time | Follow-ups that keep the last request, chips (Cheaper, Bigger, Only digital, Add stations, Near me, Show on map, Plan this as a campaign), media codes, Details and Compare, sourced figures for the places, voice input, a link to each search; asks the AI agent first wherever it is switched on |
| AI agent | Not there | Built and off: Claude answers with catalogue codes only; on until `ANTHROPIC_API_KEY` is set on the server |
| WhatsApp button | Could cover chips and links | Steps aside while reading; never stays on top of anything tappable |

## Honest by construction (unchanged rules, new places)

- Every listing, photograph, rate and count is the catalogue's. Plans use AD Media's **monthly sheet rates** (19 Nov
  2026) and say so; a listing without a rate is never counted as free ("Ask about"); totals never exceed the budget.
- Every public figure (boot, planner, panel, station boards) comes from `app/data/area-knowledge.json` with its
  publisher and date; figures are never added up into "reach", and there are no impression or audience numbers.
- Nothing is booked or charged: a plan is a request for a quote; AD Media confirms availability and the price.
- The opening's sea front, towers and giant screen are illustrative and labelled so.
- Near me: the position is asked only on a tap, used in the browser, never sent (also not to the AI agent).
- The AI agent can only name listing codes; the server and the page both drop any code that is not a bookable listing,
  and the server removes invented prices, day prices, audience figures, links and phone numbers from its words.

## The static copy and the two Netlify packages

The static copy (no server) turns every sending switch off: the planner's quote, a moment and a call-back open
WhatsApp with the request for the visitor to send; Instant stays in search mode.

- **Drag-and-drop package** (`AD-Media-OOH-v35-Netlify.zip`): unzip and drop the folder on Netlify, as before.
  Instant never asks the server (its address line is blank).
- **AI-ready package** (`AD-Media-OOH-v35-Netlify-AI-ready.zip`): the same site in `site/`, plus
  `netlify/functions/instant.mjs` and `netlify.toml`. Netlify does not run functions for a dropped folder, so this one
  is deployed from Git or with the Netlify CLI, with `ANTHROPIC_API_KEY` set in Netlify's environment variables
  (steps in `SWITCH-ON-INSTANT-AI.txt`). Without the key it behaves like the drag-and-drop copy.

On the full site (Cloudflare Workers), the agent is switched on by adding `ANTHROPIC_API_KEY` as a runtime secret.

## Privacy notice and terms

Notice version `2026-12-01-r2`: the AI agent section (what is sent, when, to whom, retention as Anthropic states it);
the planner's quote request; voice input (the browser may send audio to its maker; the site never receives it);
"Near me" (asked on a tap, used in the browser, a rounded position in the tab's session storage on the marketplace,
never sent). The terms add the planner (a plan, not a quote) and the agent.

## Speed (phone 390x844, 4G, CPU slowed 4x, cold load of the static copy, gzip as on Netlify)

| | v34 as deployed | v35 |
| --- | --- | --- |
| Requests until the opening is ready | 47 | 23 |
| Transferred | 1,864 KB | 625 KB cold (about 491 KB on Netlify, where the frame's second font fetches are cache hits) |
| City modules, textures, three.js on the home page | all | none |
| First thing on screen | "Loading the website…" | the amber boot, about 0.45 s after the HTML |
| Instant bar usable | 19.2 s after navigation | about 8.6 s after navigation (7.9 s after the first boot line; capped at 10 s) |
| Long tasks over 200 ms after start-up | many (one frame 2.7 s) | none |
| Reduced motion, Save-Data, 2g/3g | 1.1 MB of 3D for a still | no 3D code; a 3.8 KB still; bar usable 0.55 s after first paint |

Frame smoothness can only be judged on a real phone: the workspace renders WebGL in software. The film's own work is
about 0.3 ms a frame (median) at normal CPU speed.

## Checks

- `tsc --noEmit` clean; `npm test` runs nine files: 146 tests, 145 pass, 1 skipped (needs the supplied workbook).
- Production build: ok.
- Static copy at 1440x900 and 390x844 (Chromium, software WebGL, local server; `scratch/v35/netlify-check.py`):
  first boot line, the bar usable at about 8 s, 23 requests and none of the city's 3D files, the screen clear of the
  heading, a brief from the opening planned within its budget, "50,000 a month" read as the budget, the note when a
  brief has no budget, the quote handed to WhatsApp, Instant in search mode, Book by Location opening the map (kept in
  the address across a reload), a repeat visit skipping the opening, no console errors.
- AI-ready package on a local stand-in for Netlify with its function: one `GET` (`{"available":false}` without a key),
  Instant in search mode, no `POST`, no console errors.
- A5's two passes: `docs/v35-review-1.md`, `docs/v35-review-2.md` (no blockers; both should-fixes fixed).

## Known limits

- Frame rates are judged from the film's JS time per frame and the size of its GPU work; there was no physical phone
  in the workspace. Not tested in Safari.
- Voice input was not tested with a real microphone; "near me" only with a test position.
- "See these places on the map" shows the plan's regions on the marketplace map, not only its listings.
- The quote request carries the listing codes in its message text (the brief has no field for them).
- The Earth moment is skipped on a first visit whose 12 KB texture has not arrived by the end of the boot.
- In the static copy only the marketplace keeps its query in the address; other pages keep theirs in the page.

## Fixed after the review

- A budget written "50,000 a month" was ignored by the planner; it is read now, and a brief with no budget says which
  budget the plan used.
- The Earth-to-Mumbai part of the film was too dark on a phone; it is lit for glyphs now (brightest glyphs near the
  boot text's level) and the typing on the giant screen redraws at most 10 times a second.
- The ₹ sign no longer loads a whole Latin Extended font file (one-glyph files instead, pixel-identical).
