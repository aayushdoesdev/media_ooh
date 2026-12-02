# v36: the campaign planner, live and results first (agent A2, "instant-ai")

Owner, 1 Dec 2026: "More better", choosing "campaign planner: booking flow, design and results stronger", then (09:11)
"remove unneeded extra content, make it minimalist, to the point". This part rebuilds the `#campaign` planner
(`CampaignPlanner.tsx`, logic in `planner.ts`). The section around it (kicker, heading, counts) stays A3's. I took over
the partial work of the stopped agent (after 08:26: live planning, layout, budget bar, map, stretch, presets), kept it,
fixed what it got wrong, and applied the 09:11 minimalism.

## 1. What changed

**It plans live.** There is no button to press first. A starting plan from the default answers is there as soon as the
section comes near the screen. It is labelled "Starting plan, from the default answers. Change anything; the plan follows."
Every change re-plans 160 ms after the last one; while it waits, the plan is dimmed. An example, a brief from the hero
(`ad-plan-campaign`), `?plan=` or the stretch re-plans at once. The new plan is drawn as a React transition (in
interruptible slices), and the plan view is memoised with stable handlers, so typing and dragging a slider never redraw
the plan before it changes. Removed or swapped-out listings stay out; a new duration keeps the picks (rates are monthly).

**Results first.**
- Desktop: the examples run along the top. The answers sit in a compact sticky column beside the result: chip rows, the
  station picker with Near me, and the two sliders. The column fits a 1440×900 screen without scrolling (716 px).
- Phone (under 1000 px): the examples scroll sideways. The answers fold into one line, "₹3 lakh a month · 1 month ·
  All areas · Instant chooses", with an Edit button. Edit opens the controls; "Show the plan" closes them and focuses the
  plan. The plan comes right below.
- Phone: a sticky bar shows the monthly total, the number of listings and "Request a quote". It shows only while the
  planner is on screen and there is a plan, and it hides while the quote form is open. A3's WhatsApp button steps above it.

**The plan is shown, not only listed.**
- The total, with Listings, Places and (for more than a month, or weeks) the total for the duration.
- "Budget by media": one bar split by media type, with one fixed hue per type, the unspent rest as its track, and a
  legend with amounts. Close hues are kept apart where the plan's types allow it.
- A small SVG map on Natural Earth's coast (`public/journey/data/coast.json`, the ring the opening loads). It shows one
  amber pin per place, numbered as in the list; pins that would overlap are merged ("1·2+7").
  - Only listings with a usable pin are drawn: supplied or at their station, `mapMode: 'pin'`, not under review.
  - The caption gives the pin status: "Map pins as supplied by AD Media; not verified." With today's data no pin is
    verified. The brief's wording "…; some are not verified." shows when some are, and "Map pins verified by AD Media."
    when all are.
  - The caption also says "Station media are pinned at their station." and how many listings are not shown, and ends
    "Coast: Natural Earth." Tapping a pin brings its card into view.
- "Places", with each place's published daily figure and its publisher and date (linked). It is open beside the map
  on a desktop and folded on a phone, where it was the longest part of the plan.
- Bigger photo cards (3:2 photo, number badge). Each has the media type and region, the title, the code, the sheet cost
  with its source and date, the reasons, and Details / Swap / Remove. On a phone the cards swipe sideways.

**One honest stretch.** "With ₹X more a month" is followed by a real catalogue listing that does not fit what is left.
X is exactly its sheet cost minus what is left, capped at 35% of the budget or ₹25,000 if that is more. "Add it: ₹Y a
month" raises the budget by exactly X and adds that listing to the same picks, leaving nothing unspent. It is never a
booked listing, one under maintenance or one the visitor removed.

**Examples.** Four chips fill every answer and plan at once:
- Café opening in Panvel (₹1.5 lakh);
- Year-end sale, Thane – Kalyan (₹3 lakh);
- Project launch at Thane station (₹5 lakh, 3 months);
- Awareness on local trains (₹2 lakh, 2 months).

**Minimal text (09:11).**
- Terse labels: Brief, Goal, Where, Monthly budget, How long, Media.
- One line for the rates and "not a booking": "AD Media's monthly sheet rates, 19 Nov 2026, before printing, mounting and
  taxes. Not a booking: AD Media confirms availability and the price."
- "How it picks" is folded away in a `<details>`.
- Gone:
  - the "Your answers / The plan follows…" heading;
  - the long defaults sentence;
  - the "None chosen" hint;
  - the bottom fine-print paragraph;
  - the places disclaimer (the list's heading now says "public daily figures");
  - the repeated "not counted in the totals" in each "Ask about" note (said once in its heading, and the notes are
    shorter);
  - the quote form's second note (it keeps one line: "N listings… AD Media replies with availability and the price.").
- About 890 words became about 750 on a desktop and 710 on a phone.

**Kept from v35:**
- swap, remove and fill, with focus on the changed card;
- add all to my media plan; print (only the plan, black on white; the method and the places are opened for it);
- "See these places on the map"; Near me (position kept in the page, never stored or sent);
- the quote request behind `const SENDS = true;` (POST `/api/enquiries` with the server's `enquiryInput`), WhatsApp,
  and "Email it instead" on the static copy;
- prefill from the hero event, `openPlanner` and `?plan=` (read once, then removed from the address);
- the assumed-budget note, now "No budget in your words, so this plan uses ₹X a month. Change it under Monthly budget.",
  where "Monthly budget" is a button that opens the answers and focuses the budget;
- "Ask about"; per-board costs; sources and dates; the plan never above the budget; no reach, impressions or audience
  numbers; public figures never added up.

**Fixes to the partial work.**
- After taking the stretch, the focus went to the wrong card. It now waits for the settled plan.
- The ESLint errors in the planner are fixed, including one inherited from v35: `set-state-in-effect` on the `?plan=`
  effect and the refocus effect.
- An unused import is removed.
- `placeWords` (search.ts) returns a `ReadonlySet`, since it is now cached per catalogue.

## 2. Files

- Changed: `app/components/instant/CampaignPlanner.tsx`, `app/components/instant/planner.ts`,
  `app/components/instant/search.ts` (the place-word cache), `app/instant-ai.css` (section 9 and the print rules),
  `tests/instant-ai.test.mjs`; this file.
- Unchanged: `InstantPanel.tsx`, `converse.ts`, `places.ts`, `plan-link.ts`. `tests/instant.test.mjs` has no planner
  change; its `v=36` frame line is A1's.

## 3. Checks

- `npx tsc --noEmit -p .`: clean. ESLint on the planner files: no errors; the only warnings are the two `<img>` ones
  v35 also had.
- `node --test tests/instant-ai.test.mjs tests/instant.test.mjs`: 26 of 26 pass. The full test list passes too:
  159 pass and 1 skips (a backend workbook test, not mine).
- New or changed tests in `tests/instant-ai.test.mjs`:
  - **Live planning.** No plan button; the debounce and the transition; examples plan at once. A visitor's run of 18
    answer changes, planned in turn, equals each plan made from scratch, stretch included. I checked that it catches a
    stale score cache by removing each cache-key field in turn on a scratch copy: all 5 removals fail the test.
  - **Stretch.** It is a real listing; X is exact; it fits budget + X and leaves nothing unspent. Never removed, booked
    or under maintenance; within the areas asked for.
  - **Map.** Pins only for usable coordinates, at the catalogue's own position; the pins label is shown.
  - **Budget bar.** It sums to the plan, has one block per type and fixed hues.
  - **Presets.** Each plans within its budget, from catalogue places.
  - **Minimal text.** One line for the rates and "not a booking"; "How it picks" folded; no fine print; terse labels;
    the honesty essentials still there.
- Browser flow checks (Chromium, `scratch/v36/planner/bin/flow.py`; the quote POST is intercepted, so nothing is written
  to the dev database):
  - No plan button. A budget change dims the plan, then it follows and is announced.
  - A typed brief offers "Kalyan station" and "For 3 months". An example plans within about 60 ms with its chip pressed.
  - The stretch: ₹1,50,000 becomes ₹1,64,500, the total ₹1,64,500, the notice shows, and the focus is on the new card.
  - Swap and remove are announced and focus a card. Details shows 8 rows.
  - The quote form takes the focus; the POST body is right; "Request sent… Reference".
  - Nothing fits: "Nothing fits ₹25,000 a month in Navi Mumbai.", the lowest cost and three fixes; the bar is hidden.
  - The hero event focuses the summary and shows the assumed note, whose button focuses the budget. The event with no
    text focuses the brief.
  - `?plan=` is applied and removed from the address.
  - Near me (test position): "200 m from you" in the reasons and "You" on the map, with no request carrying the position.
  - Phone: the answers line, the bar (777–844 px), Edit and Done, examples, the bar's quote. No sideways overflow at 360,
    390, 412 or 1280. No control in the planner under 44 px except inline text links (see §6). No console errors.

## 4. Screenshots looked at

In `/home/claude/scratch/v36/planner/shots/`.

**1440×900:**
- before-desktop-1-load and 1b-section: the stopped agent's state;
- r1-desktop-1-load and 1b-section: after the trim;
- f2-desktop-after-edits, f2-desktop-preset, f2-desktop-quote, f2-desktop-nothing, f2-desktop-near-map;
- final-desktop-1-load, final-desktop-quote-sent.

**390×844, dpr 2, touch:**
- before-phone-1-load, 1c-bar, 2-edit, 4-map, 7-actions;
- r1-phone-1-load, 1b-section, 2a-controls, 6-stretch;
- f2-phone-editing, f2-phone-after-edits, f2-phone-map-places, f2-phone-cards-bar, f2-phone-quote, f2-phone-nothing;
- final-phone-load (summary line and sticky bar), final-phone-1b-section.

**Other sizes:** x-print (print layout, 1280 wide), x-phone360-edit (360×800).

## 5. Measurements

- **Planning time** (Node, the real 275-listing catalogue from the dev API). 180 plans across 5 goals, 4 area sets,
  3 media sets and 3 budgets, each with its stretch, budget split and map points, and a new brief each time so no
  scores are reused: median 0.14 ms, p95 1.25 ms, max 7.3 ms; the first plan took 5.0 ms. The test's ~300-listing
  catalogue averages well under 10 ms.
- **Code size** (the planner's own code, minified and gzipped): 16.0 KB in v35, 21.2 KB in v36. The coast file is
  4.4 KB (1.3 KB gzipped) and is fetched near the section; it is the same file the opening loads.
- **Page size** (from the state I took over to the final state):
  - Desktop planner: 3,030 → 2,901 px.
  - Phone `#campaign` section: 4,665 → 3,748 px (planner 4,112 → 3,317).
  - Words: 893 → 753 on a desktop, 912 → 712 on a phone.
- **Long tasks** on the dev server (React's development build, in a container shared with other agents' browsers; load
  average about 4.8 on 2 cores). These numbers are noisy:
  - Three identical runs of the final code, giving the number of long tasks and the longest one for each action:

    | Action | Desktop, CPU x1 | Phone, CPU x4 |
    |---|---|---|
    | First plan | 2–11 tasks, max 82–151 ms | 4–15 tasks, max 88–348 ms |
    | Example | 2–11 tasks, max 56–215 ms | 6–20 tasks, max 172–551 ms |
    | Typing a brief | 0–3 tasks, max 0–164 ms | 4–8 tasks, max 185–226 ms |
    | Six slider steps | 0–4 tasks, max 0–232 ms | 15–17 tasks, max 171–547 ms |

  - Earlier states of the code, measured the same way, reached 186–446 ms for typing on the phone at x4. The noise is too
    large to call the final runs an improvement on that.
  - Long-animation-frame attribution splits a re-plan frame into React work and a page-wide style and layout pass of
    about 100–170 ms at x4, which happens because the plan's height changes. Other long frames come from the hero frame
    (`instant/index.html`), `SiteChrome.tsx` and Vite's dev client. Removing the planner's one `:has()` rule made no
    difference.
  - Please measure on the static copy (production React) with the usual script. A3's `content-visibility` on the
    sections below `#campaign` would cut the layout share.

## 6. Lines the static build must rewrite (exact)

1. `app/components/instant/CampaignPlanner.tsx`: `const SENDS = true;` → `const SENDS = false;` (as v35).
2. `app/components/instant/CampaignPlanner.tsx`: `    const given = new URLSearchParams(location.search).get('plan');`
   → `    const given = new URLSearchParams(demoEnv.search()).get('plan');` (as v35).
3. `app/components/instant/plan-link.ts`: `  location.assign(plannerAddress(clean));` → `  demoEnv.go(plannerAddress(clean));`
   (as v35).
4. **New:** `app/components/instant/CampaignPlanner.tsx`: `const COAST_DATA = '/journey/data/coast.json';` →
   `const COAST_DATA = 'journey/data/coast.json';`. Adding `ASSET` to the planner's list in demo36/build.mjs does the
   same. `build-frames.mjs` already copies `journey/data/coast.json` into the static copy. If the file is missing, the
   map still draws the pins, without land.

No other address or switch: `fetch('/api/enquiries'` runs only when SENDS is true; photos are the catalogue's own URLs.

## 7. Known issues

- The long-task budget could not be confirmed in this container (see §5). The dev server was also down at 09:16; I told
  main, who restarted it.
- **Map.**
  - The coast is clipped to 72.65–73.8° E and 18.5–20.2° N. A plan spread from Boisar to Raigad could frame land east of
    73.8° E, where the land would end in a straight edge. No example does this, and every pin is inside the clip.
  - Pins respond to mouse and touch only. The map is an image to screen readers; its label, the numbered cards and the
    places list carry the same information.
  - Pins within 26 px are merged ("1·2+7" at Thane station).
- **Phone layout.** At 390 px the answers line wraps to two lines (62 px), in the brief's format. The places list is
  folded on phones.
- **Hero brief.** A brief from the hero fills only what it names (as in v35). An earlier "Hoardings" choice therefore
  stays, and can lead to "nothing fits", which offers the fixes.
- **Small targets.** Inline links (figure citations, card titles) are under 44 px; the card photo above each title links
  to the same listing page. Each "Ask about" row is now a full tap target.
- **Not tested** on physical phones or in Safari. Geolocation was tested only with a test position. The quote POST was
  intercepted in the browser; the request body is tested against the server's `enquiryInput` in the unit tests.
