# v35: Instant, the campaign planner and the conversation (agent A2, "instant-ai")

Owner, 1 Dec 2026: "Main business campaign hi hai", "make book campaign section more better", "add more features in
instant ai". This part gives the home page a campaign planner (the `#campaign` section; A3 places it and owns the
section's heading) and makes the Instant panel a real conversation. Everything works without a server (search mode);
Instant's AI agent (agent.ts, A4) is asked first wherever it is switched on.

## 1. The campaign planner (`CampaignPlanner.tsx`, logic in `planner.ts`)

**Inputs.** What is promoted, and where (free text); the goal (Launch, Awareness, Footfall, An offer, An event); where
(the catalogue's regions with their counts, any of its 63 stations, and "Near me"); a monthly budget (a slider with
stops from ₹25,000 to ₹50 lakh); how long (1 week to 12 months); the media ("Instant chooses" or any of six).
A brief typed elsewhere fills these in: places, a budget ("1.5 lakh"), media words, the goal ("offer", "opening") and
a duration ("for 3 months", "6 weeks"; "a month" after a rate is not a duration). An amount or a duration off the
slider's stops is added to the slider.

**How it picks** (the page explains it under "How Instant picked these"):
1. Listings that are not booked or under maintenance, in the chosen areas and media.
2. A listing's monthly cost is its rate on AD Media's sheet. A rate "per board, per month" counts every board the sheet
   lists (rate × boards, shown as "₹48,000 a month: 8 boards × ₹6,000"); a package rate is the package's. A listing
   with no rate, or priced per board with no board count, is never counted as free: it goes under "Ask about", not in
   the totals. So does a set of boards that costs more than the whole budget ("Ask whether fewer boards can be booked").
3. Photographed listings first, then those marked available, those at the places asked for (a station counts more than
   a region; a place word in the brief counts too) and those at places with a published daily figure. When Instant
   chooses the media, the goal sets their order (launch: hoardings, digital screens, station media…).
4. One at a time, the best listing that still fits what is left of the budget, preferring a kind of media and a place the
   plan does not have yet, up to 12. A listing using a fair share of the budget ranks higher; one taking more than half
   of it lower, so the plan spreads.
Campaigns are counted in whole months at monthly rates (2 weeks = 1 month, 6 weeks = 2), and the page says so.

**Output.** The monthly total (never above the budget), listings and places, the total for the duration, what is
left; each pick with its photograph, code, sheet cost and source ("AD Media's sheet, 19 Nov 2026", or "Rate not
verified"), its reasons, an availability warning when it is not marked available, and "Details" (media, size, lighting,
rate, slot, availability, map pin, the place's daily figure). "Ask about" listings. "Places in this plan" with the
published figure for each place and its publisher and date (linked), or "No published daily figure found". When
nothing fits: what is missing ("Nothing fits ₹25,000 a month at Thane station", the lowest monthly cost there) and one
tap to raise the budget, plan across all areas, or let Instant choose the media. When money is left that nothing fits,
it says so and offers to widen the plan.

**Actions.** Swap a pick for the next best that fits in its place; Remove (it stays out); Fill what is left;
Add all to my media plan (`planActions`, up to the plan's limit of 30); Request a quote; Send on WhatsApp; Print the
plan (a print stylesheet shows only the plan, black on white, with a header line and the method); See these places on
the map (`/explore?region=…&view=map`, plus `&type=` when the plan has one media type).

**Request a quote.** Name, phone, email (required where the site sends), company; privacy consent; the honeypot; the
same validation and errors as `CallbackForm.tsx`/`MomentPage.tsx`. POST `/api/enquiries` with service from the plan's
media (`hoardings`, `digital`, `station`, `train`, `street`, `atl-btl`, or `several`), the message = the plan as text
(every code with its sheet cost, the subtotal and the total), and the brief's objective (the goal), areas (the places),
formats and budget band (the visitor's monthly budget × months). The enquiry schema is strict, so the codes travel in
the message. Behind `const SENDS = true;` (once): the static copy turns it off and hands the same text to WhatsApp, with
"Email it instead". The button and every note say it is a request: AD Media confirms availability and the price.

**Opening it from anywhere** (contract in docs/v35-brief.md). `openPlanner(text?)` (exported from
`CampaignPlanner.tsx`, defined in the tiny `plan-link.ts` so the panel can use it without loading the planner): on a
page with the planner it dispatches `ad-plan-campaign` with `{ text }`; elsewhere it goes to `/?plan=<text>#campaign`,
which the planner reads once and removes from the address. The planner fills itself in, plans, scrolls the plan's
summary to just below the header and moves the focus there (so it is announced). With no text it brings the form into
view and focuses the first field.

## 2. The Instant panel (`InstantPanel.tsx`, `converse.ts`, `search.ts`)

- **Agent first.** `respond()` asks `askAgent(turns)` (A4) with the conversation, each answer carrying the codes it
  showed (so "the second one" can be followed), and a signal it aborts after 18 s. A reply is used only if it has
  words; its codes are looked up in the catalogue, and unknown or booked codes are dropped and counted ("2 suggestions
  were left out"). Otherwise search mode answers. The mode line says what actually happened: "AI agent." only when the
  agent answered; "Search mode. The AI agent did not answer…" when it was on and did not; "Search mode. Its AI agent is
  not switched on yet." only after the site said so. Each answer carries a small "AI agent" or "Search mode" badge.
- **Follow-ups.** A short message that names only a place, a media type or a budget changes the last request and says
  what it kept ("Kept from your last request: Navi Mumbai, up to ₹1,00,000 a month"); "add Thane too" adds a place.
- **Chips under the latest answer.** Cheaper (below the middle rate shown, as a round figure, cheapest first), Bigger
  (faces larger than the middle face shown), Only digital, Add stations, Near me, Show on map, Plan this as a campaign
  (closes the panel and opens the planner with the request), plus the agent's own follow-ups when it gives some.
- **Near me.** The browser's position, asked for on a tap or when the visitor types "near me" (never for a request that
  arrived in a link), kept in the panel only: not stored, not sent, and never sent to the agent (search mode answers
  "near me" itself, and the mode line says so). Listings with a usable pin only (supplied or at their station, not under
  review), nearest first, straight-line distance ("850 m", "2.4 km").
- **A media code** ("ADM-TH-001") explains that listing. **Details** on any pick; **Compare** up to three side by side
  (media, size, lighting, rate with its source, slot, availability, map pin, the place's daily figure; on a phone each
  label sits above its values). **About these places**: up to three published figures for the picks' places, with
  publisher and date.
- **Voice input** where the browser has speech recognition (hidden otherwise). The first tap in a page view shows a
  notice (the browser may send the audio to its maker, Google in Chrome or Apple in Safari; this website does not receive
  it; Instant gets only the text) with "Start listening" and "Not now", and takes the focus; later taps listen at once.
  It listens only on a tap, never restarts by itself, stops when the panel closes (Close, Escape, a tap outside) or the
  page is hidden, and says plainly when the microphone is blocked, nothing was heard, the speech service could not be
  reached or there is no microphone. The words land in the box and are sent like typed words. Nothing is stored. The
  button's description (`aria-describedby`) is the visible note, or a hidden one with the same words.
- **A link to this search** (`?ask=…`): opens the panel on any page with the same request; copied, or shared on phones.
- **Search mode changes.** Listings under maintenance are no longer offered; a shortlist shows one listing per place
  before a second; "near Thane station" is a place, not a request for station media ("Thane station media" is both);
  Mumbai no longer matches Navi Mumbai; a per-board or package rate says so ("₹6,000 a month per board (25 listed)").

## 3. Honest by construction

Every listing, photograph, rate and count is the catalogue's, or a sum or product of its values. Every public figure is
the area research's (app/data/area-knowledge.json, 20 Nov 2026) with its publisher and date; figures are never added up,
and there are no reach, impressions or audience numbers (a test reads the source without its comments for them).
Rates are monthly sheet rates and the page says so; nothing is booked or charged; unverified rates and availability are
labelled. The area research (40 KB, 9.9 KB gz) is loaded when the planner or a shortlist needs it, not with the page.

## 4. Files

- New: `app/components/instant/planner.ts`, `CampaignPlanner.tsx`, `converse.ts`, `places.ts`, `plan-link.ts`;
  `tests/instant-ai.test.mjs`; this file.
- Changed: `app/components/instant/InstantPanel.tsx`, `search.ts`; `app/instant-ai.css` (sections 8 to 10: panel,
  planner, print); `tests/instant.test.mjs` (the panel's mode-line assertion only).
- `tests/instant-ai.test.mjs` is not in package.json's "test" script yet (the main session decides).

## 5. How it was checked

- `tsc --noEmit`: clean. Tests: every file passes except two assertions in tests/instant.test.mjs about A1's files
  (creative.js now has a `campaign` design; InstantHero.tsx is the new v35 opening), A1's to update. `instant-ai.test.mjs`:
  10 of 10 (over 1,000 plans across 13 budgets, 4 area sets, 4 media sets and 5 goals stay within budget, use
  catalogue listings with reasons and sheet costs; per-board, package and on-request costs; nothing fits; swap, remove
  and fill; the plan text and the quote request pass the server's own `enquiryInput`; near-me ordering and that the
  position is never stored or sent; follow-ups and chips; agent first, slow, failing and invented codes; one SENDS).
- Screenshots (Chromium, 1440×900 and 390×844 phone with touch and dpr 2), all looked at: planner empty, filled, plan,
  swap and details, quote form, nothing fits; panel answer, compare, cheaper; the planner inside A3's home section at
  both sizes; the print layout; the station row. Fixed from them: chip text alignment, codes wrapping, the compare
  table cut off on a phone, two picks from one place, "in Thane station" wording, and a brief that ignored
  "for 3 months".
- Voice notice flow in Chromium at 390×844: notice first with focus on "Start listening", "Not now" returns the focus
  to the microphone, Escape closes the panel and stops listening, no notice on the second listen of the page view.
- 24 flow checks on a lab page (deleted): openPlanner and the event fill the form, plan, focus and scroll the plan into
  view; `?plan=` and `?ask=` are read and removed; near me with a granted test position, with no request carrying it
  and nothing posted while planning; print hides everything but the plan; a follow-up, Near me, a code; Tab stays in
  the open panel; Escape closes it; no console errors.
- A plan takes about 3 ms on the 275 listings (Node, this machine). Own code, minified and gzipped: planner 15.3 KB,
  panel 13.3 KB; no 3D, nothing in the opening's path.

## 6. Lines the static build must rewrite (exact)

1. `app/components/instant/CampaignPlanner.tsx`: `const SENDS = true;` → `const SENDS = false;`
2. `app/components/instant/CampaignPlanner.tsx`: `    const given = new URLSearchParams(location.search).get('plan');`
   → `    const given = new URLSearchParams(demoEnv.search()).get('plan');`
3. `app/components/instant/plan-link.ts`: `  location.assign(plannerAddress(clean));` → `  demoEnv.go(plannerAddress(clean));`

No other address: `fetch('/api/enquiries'` runs only when SENDS is true; the agent's address is A4's line in agent.ts.
`InstantPanel.tsx` reads `?ask=` from `location.search` and builds the link from `location.origin` and
`location.pathname`; both work as they are on a fresh load of the static copy. The area research is a dynamic
`import()` of a JSON file, which esbuild's IIFE bundle inlines.

## 7. Known issues

- "See these places on the map" shows the plan's regions (and its one media type) on the marketplace map, not only the
  plan's listings: the marketplace has no filter by code (Explore.tsx is not this part's). The exact listings are one
  tap away: "Add all to my media plan", then the media plan page.
- Voice input may send audio to the browser's maker; the panel says so before the first listen, and the privacy
  notice's Instant section (A4) covers it. Speech itself was not tested (no microphone in headless Chromium): the notice,
  focus, "Not now", "Start listening", Escape stopping it and no notice on the second listen were. Geolocation was tested
  only with a test position.
- Not tested on physical phones or in Safari.
- The hero (A1) does not dispatch `ad-plan-campaign` yet; the planner was tested with the same event.
