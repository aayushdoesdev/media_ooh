# v35 review, pass 2 (A5): the static copy against the punch list

Written 1 Dec 2026 by A5 (review), against `/home/claude/scratch/v35/netlify` (the copy the owner will drag and drop)
and the dev server for the server-only parts. Pass 1's list is in docs/v35-review-1.md. Scripts and raw results are in
`/home/claude/scratch/v35/review/`:
- `measure_home.py` and `summarize.py`: requests, bytes and timings.
- `trace_home.py`: long-task attribution.
- `layout_check.py`: the seven sizes.
- `behave_check.py` and `near_moment_check.py`: behaviour.
- `routes_check.py`: every page.
- `out/*.json` and `out/*.jpg`: raw results and screenshots.

## Verdict
There are no blockers, and 20 of the 22 punch-list items pass. Two should-fix items remain, both quick:
1. **The planner ignores a budget written as "50,000 a month".** It plans against its ₹3,00,000 default and gives no
   sign that it did.
2. **The Earth-to-Mumbai part of the film is almost black on a phone.**

Everything the owner asked for is in place and works on the static copy:
- AD Media logo top left, and a Marketplace button visible at 360 px.
- Campaign first, with a strong planner.
- Book by Location opens the marketplace map.
- The screen no longer sits behind the heading.
- An amber "Instant OS" boot in the reference's spirit.
- A home page about a third the size of v34's, ready on time.
- More in Instant: voice input with a notice before audio is sent, Near me, and a mode line.

## How it was measured
- Chromium with SwiftShader, phone 390x844 at dpr 2 with touch, cold loads (cache off; the server sends no-store).
- CPU slowed 4x with CDP. Network is DevTools' Fast 4G (9 Mbps, 165 ms) or Fast 3G (1.6 Mbps, 562.5 ms).
- Byte counts come from port 8796, which serves the same folder gzipped, as Netlify serves text.
- Each figure below is from one unperturbed run with no screenshots. Screenshot and trace runs were used only for
  pictures and attribution.

## Budgets (v34 as deployed → v35 static copy; phone, 4G, CPU x4)

| Check | Budget | v34 | v35 | Result |
| --- | --- | --- | --- | --- |
| Requests until the opening is ready | ≤ 35 | 47 | **22** | pass |
| Transferred | ≤ 900 KB | 1,864 KB | **623 KB** cold (≈ 485 KB on Netlify: the frame's second font fetch is a 7-day cache hit there) | pass |
| City modules or textures (world, realism, life, station, scene, hero.js, /journey/textures, three.js) | none | all of them, 953 KB of textures | **none** | pass |
| Opening code and images | ≤ 60 KB gz code; ≤ 150 KB images | 272 KB gz; 953 KB | film.js 19.5 + earth.js 3.4 + creative.js 5.5 KB gz; one 12 KB texture | pass |
| First amber boot line after the HTML | ≤ 0.5 s | "Loading the website…" first | **0.43 s** (FCP 0.60 s; HTML done at 0.18 s). Desktop: FCP 0.55 s | pass |
| Instant bar usable after the first boot line | ≤ 9.5 s | 19.2 s after navigation | **8.0 s** (8.67 s after navigation; capped at 10 s) | pass |
| Long tasks over 200 ms after start-up | 0 | many; one frame took 2.7 s | **0** (largest after start-up: 97 ms) | pass |
| Long tasks during the opening | ≤ 600 ms total | 15 tasks, 4.3 s | 375 ms after start-up (5 tasks), plus the start-up task | pass |
| 3D requests in the still case (Fast 3G, reduced motion) | 0 | 1.1 MB of 3D for a still | **0**: the still frame loads creative.js, stills.json and one 3.8 KB map | pass |
| Reduced motion: bar usable after first paint | ≤ 1.5 s | (n/a) | **0.55 s** | pass |
| Fast 3G (opening skipped by design) | (n/a) | bar 3.7 s | bar 3.1 s; 20 requests, 592 KB | pass |

## Software GL versus code delays (Chrome trace, 4G, CPU x4)
- **Start-up, at 0.73 s: one 436 ms task (code).** React's first render takes 184 ms. Style and layout of the whole
  home page take 234 ms; app.css holds every page's CSS (305 KB raw). This is the only task over 200 ms, and it comes
  before the boot needs the thread. It is still worth reducing (P2 below).
- **1.4 to 2.3 s: promise callbacks of 84 to 109 ms (code).** These are catalogue and overview processing, and stay
  under 200 ms.
- **During the film, 3.6 to 7 s: tasks of 50 to 90 ms (software GL).** About 70 % of each is the main thread waiting on
  SwiftShader, plus compositing. film.js's own JS is 3 to 5 ms per task. On a phone GPU these waits are a few
  milliseconds.
- **After the film settles, 7.8 to 11 s: tasks of 70 to 130 ms (code).** film.js's own JS is 24 to 66 ms of each.
  These frames come from the brand line typing onto the giant screen: each letter redraws and re-uploads the design
  (film.js line 353 confirms the upload happens only when the words change). A1's in-frame stats agree: film JS median
  1.5 ms, p95 46 ms, max 66 ms per frame at CPU x4, 182 frames.
- **Off screen, the frame stops drawing.** The frame count stayed at 83 over 2 s while scrolled away, and drawing
  resumed when the hero came back.

## Punch list status

| # | Item | Result | Evidence |
| --- | --- | --- | --- |
| 1 | Home loads no city | pass | Request log at all runs and sizes. |
| 2 | Byte budget | pass | See the table. creative.js now downloads under one address; the frame's second fetch of it on the same address only revalidates on Netlify. |
| 3 | Boot is the first paint | pass | The pre-paint boot lines are in index.html (Doto preloaded, font-display swap, mono fallback). First visit: no "Loading the website…". |
| 4 | Opening on time, never waits for 3D | pass | Bar usable 8.0 s after the first boot line; Skip brings it in at once; hard cap 10 s; still fallback. Skip only appears at 1.2 s (P2). |
| 5 | No freezing | pass | See the trace section. |
| 6 | No 3D for a still | pass | Fast 3G and reduced motion: the frame is `?still`, with no film.js, earth.js or three.js. |
| 7 | Screen never overlaps the heading or header | pass | All seven sizes, first and repeat visit, checked by box intersection and on screenshots. Gap from screen to H1: 360x780 23 px; 390x700 21; 390x844 31; 412x700 21; 412x915 58. Header to screen 19 to 56 px. Desktops: the screen sits right of the H1 (x 628+ vs H1 ≤ 499). No sideways overflow. |
| 8 | Header | pass | AD Media OOH logo (webp 237x96, 9.8 KB, alt set, link "AD Media OOH, home"), Marketplace (visible at 360), Ask Instant, My media plan, Menu. All ≥ 44x44, no overlaps, visible focus on every one. |
| 9 | Book by Location opens the marketplace map | pass | "Open the marketplace map" opens `data-view=map` with the map visible. Near me: no request on load (home or a fresh `/explore?near=1`); a tap asks once; a refusal is explained in a live region; when granted, nearest first ("Closest: Thane, under 1 km away"). Station chips open the marketplace filtered by station. |
| 10 | Campaign first; planner within budget | pass, with **should-fix 1** | Campaign is the default mode. Order: hero, #campaign, #location, #moment, #screens, #after, #work, #callback. Five briefs (plan / budget): 2,55,000 / 3,00,000; 10,00,000 / 10,00,000; 1,50,000 / 2,00,000; 95,000 / 1,00,000. All codes are in the catalogue, with the label "Monthly rates from AD Media's sheet of 19 Nov 2026". The quote in the static copy opens WhatsApp, sends no POST, and says "Nothing is booked or charged". A brief with "20,000 a month" or "50,000 a month" was planned against ₹3,00,000. |
| 11 | `inert` in both builds | pass | During the boot, Tab goes Skip intro, then the planner; it never reaches the hidden hero bar. Chip radios are hidden by design and show a focus ring on the chip (instant.css line 33). |
| 12 | Honest boot lines | pass | Live counts: 275 media, 32 digital screens, 63 stations, each "OK" only once known. Facts carry publisher and date (Mumbai Live, Citizen Matters, Swarajya, Free Press Journal citing MSRDC, AD Media's sheet). "EST." on the toll. "3D CITY (ILLUSTRATIVE)". The same facts for screen readers. |
| 13 | Camera | can't judge here | Software GL can't show smoothness. The code drives the camera from elapsed time (smootherstep path). Judge on a real phone. |
| 14 | Flashing | pass | One 320 ms glitch per visit. Overlay at most 16 % alpha on near-black: a luminance change of about 0.05, under the 0.1 threshold. None with reduced motion. |
| 15 | Glyph look | partial, **should-fix 2** | One amber glyph language: the boot in Doto with glow, a glyph Earth and city, and only the giant screen in colour. But see should-fix 2. |
| 16 | Static critical path | pass | app.js preloaded (fetched at 0.21 s alongside React), Doto preloaded, 9.8 KB logo. |
| 17 | Carousels and the WhatsApp button | pass | Real-screens cards and their text sit 20 px from the edge at 360, 390 and 412. The WhatsApp button covered nothing at 360x780, 390x700 or 412x915 (about 90 scroll positions). |
| 18 | More in Instant | pass | Search mode works and says so ("Its AI agent is not switched on yet"). Codes are real and rates match the catalogue. Voice notice: every step passes (below). |
| 19 | Agent safety | pass | No key or provider name in the static bundle (the one "anthropic" hit is the privacy link). The static copy never calls the agent. Dev server: GET 200 `{"available":false}`; POST with no key 503 before any model call; cross-origin 403; no IP header read anywhere. The size and type limits (400/413/415) need a key to run live; A4's 21 tests cover them. |
| 20 | No regressions | pass | Every page of the static copy loads with its heading and no console errors or failed requests: marketplace, listing, moment, requests, plan, stations, 3D world, Try your ad, work, about, contact, privacy, terms, credits, admin. Section links land on their sections. tsc clean. 145 tests: 144 pass, 1 skipped, 0 fail. |
| 21 | Shareable map views (P2) | open | In the static copy only, the address keeps just `#explore`. A typed or shared `#explore?view=map` or `#explore?near=1` opens home, and a reload after "Open the marketplace map" shows the list. The dev site uses real paths and works. |
| 22 | Frame pauses off screen (P2) | pass | 83 → 83 frames while away; resumes on return. |

**Voice notice (A2), every step passed** (fake SpeechRecognition, static copy):
- The mic is labelled "Speak your request", and `aria-describedby` points at the disclosure.
- The first tap shows the notice ("may send the audio to its maker (Google in Chrome, Apple in Safari) … This website
  does not receive the audio"), with focus on "Start listening". Nothing starts before consent.
- "Not now" closes it without starting, and the next tap asks again.
- "Start listening" starts it, with a status note.
- Escape stops it and closes the panel. A hidden page stops it too.
- The second listen in the same page view starts at once.
- not-allowed gives "The microphone is blocked for this site in your browser. Type your request instead."
- The mic is hidden when the API is missing.

## Should-fix (for main to apply or hand back)

1. **The planner misreads a budget written with Indian digit grouping or without ₹** (A2's files).
   - **What happens:** "Cafe opening in Thane, 50,000 a month" is planned at ₹3,00,000 a month: a ₹2,55,000 plan of five
     listings, five times the stated budget. "₹50,000 a month" and "50k a month" work. The only clue is the step 4 field,
     which shows ₹3,00,000. The summary says "₹45,000 of ₹3,00,000 left a month" with no hint that the visitor's figure
     was ignored.
   - **Cause:** `budgetIn()` in app/components/instant/search.ts, lines 71 to 77. The `unit` regex (line 74) needs a unit
     after the number. The `marked` regex (line 76) needs ₹ or a word such as "under" before 4 to 9 plain digits. So
     "50,000" (grouped) and a bare amount followed by "a month" are not budgets.
   - **Fix:**
     - Accept grouped digits (`\d{1,3}(?:,\d{2,3})+`) wherever plain digits are accepted.
     - Treat an amount of 1,000 or more followed by `a month | per month | /month | pm | monthly` as a monthly budget.
     - In app/components/instant/CampaignPlanner.tsx, near line 281 (the "left a month" line), say when the budget was not
       in the visitor's words: "No budget in your words, so this plan uses ₹3,00,000 a month. Change it in step 4."
     - Add cases to tests/instant-ai.test.mjs: "50,000 a month", "₹1,50,000", "1.5 lakh", "50k", "Rs 75,000 per month".
2. **The Earth-to-Mumbai part of the film is almost black on a phone** (A1's file).
   - **What happens:** between the glitch (about 3.9 s) and the city powering on (about 7.5 s), the hero averages 9 to 10
     out of 255 brightness, and its brightest glyphs reach only 23 to 29. Once the city is up the figures are 30 to 35
     and 178 to 210 (`out/pair-film-dark.jpg`, `out/sheet-v35-4g-cpu4.jpg`). For about 3.5 s a phone shows a near-black
     screen with faint characters. The reference's glyph scenes are bright amber, so this is the stretch most likely to
     read as "not better" to the owner.
   - **Fix:** in public/instant/film.js, raise the glyph brightness during the earth and flight phases (`TIME` at line 22:
     earth 1.6 s, flight 3.9 s; glyph shaders around lines 185 to 250). The brightest glyphs should reach the boot text's
     level (about 200/255), with a visible Mumbai coastline. Check on a real phone at normal brightness.

## Should-consider (P2, none blocks shipping)
- **Start-up task (436 ms at CPU x4).** Add `content-visibility:auto` (with a size hint) to the home sections below the
  hero in app/instant.css, and/or split per-page CSS out of app.css in the static build. This cuts the 234 ms of style
  and layout.
- **Typing frames.** Each typed letter redraws and re-uploads the design (40 to 60 ms at CPU x4). Draw the design at a
  smaller size while typing, or type whole words.
- **Skip from the first line.** Skip appears about 0.6 s after the first boot line. A plain `<a class="in-skip"
  href="#campaign">Skip intro</a>` in the pre-paint markup of demo35/src/index.html would work before the script.
- **Skip-case first paint.** On a repeat visit, with reduced motion or on 3G, the first paint is "Loading the
  website…" for about 0.5 to 0.9 s. A static H1 ("Book media. Instantly.") would look better.
- **Static deep links (item 21).** Let demo35/src/env.ts `fromHash` accept `explore?view=map` and `explore?near=1`, and
  write `search` into the hash; the index.html pre-paint regex needs the same.
- **Fonts are 45 % of the transfer** (279 KB of 623 KB, 7 files). The latin-ext subsets of Archivo (86 KB) and DM Sans
  (18 KB) load because of the ₹ sign. Moving ₹ into the latin files would save about 100 KB.

## Main's own changes, checked
- **Privacy, version 2026-12-01-r2. Near me** is accurate against the code:
  - Location is asked for only from a tap: app/lib/routes.ts `locate()`, plus the Instant and planner handlers.
  - It is rounded to 0.001° (about 105 to 111 m in Mumbai).
  - It is kept in sessionStorage `admedia.near` by the marketplace only; Instant and the planner keep it in memory.
  - It is never sent. The map frames all filtered results and is never centred on the visitor, so tile requests don't
    reveal the position.
- **Privacy, the planner quote paragraph** matches what the planner sends: name, phone, email, company, the plan as the
  message, a budget band, consent and a hidden spam-trap field.
- **Privacy, the voice paragraph** matches the panel.
- **Terms, the planner paragraph** is accurate: "Its totals are a plan, not a quote…", and AD Media confirms
  availability and price.
- **Home title and description** are campaign-first and honest.
- **CreativeCanvas** loads creative.js?v=35, which is the same address as the frame's.

## Earlier follow-ups (from pass 1), confirmed in this pass
- The privacy wording on Anthropic's retention and training, fixed by A4: retention credited to the privacy center
  (1 July 2026), training to the commercial terms (17 June 2025). It's in the static copy.
- The rate limit has no IP addresses: no IP header read anywhere.
- A1's earth.js uses parallel shader compile.
- A2's voice notice: see above.

## Applied after pass 2 (main session, 1 Dec 2026)
- **Should-fix 1, fixed.** `budgetIn()` (app/components/instant/search.ts) now also reads an amount said to be a
  month's ("50,000 a month", "75000 per month", "60000/month", "80000 pm", "monthly 90,000"); grouped digits were
  already read once commas are dropped. The planner says "No budget in your words, so this plan uses ₹X a month.
  Change it in step 4." when a brief from elsewhere names no budget (CampaignPlanner.tsx, `assumed`). New test in
  tests/instant-ai.test.mjs. On the static copy, "Cafe opening in Thane, 50,000 a month" plans ₹40,000 of ₹50,000.
- **Should-fix 2, fixed by A1.** The Earth and the start of the flight are lit for glyphs (see docs/v35-hero.md, "Review
  fix"): at 4.5 / 5.5 / 6.5 s the 95th-percentile brightness went from 46 / 20 / 20 to 109 / 86 / 63 (99th: 176 / 191 /
  142); the settled view is unchanged. A1 also limited the typing redraws (10 a second on a smaller canvas, then one at
  full size): 396 ms of redraws for 23 letters at CPU x4 instead of 1,150 ms.
- **P2, done:** the ₹ sign has one-glyph font files (Archivo, DM Sans, Manrope; 1 to 1.7 KB, variation axes kept), so a
  price no longer loads a Latin Extended file (up to 119 KB); rendering is pixel-identical. The static copy keeps the
  marketplace's query in the address (`#explore?view=map`, filters), so a map link can be shared and survives a reload,
  and the Netlify 404 page carries `/explore?...` through.
- **Re-measured** (same script, phone, 4G, CPU x4, cold, gzip): 23 requests (coast.json added by A1's fix), 625 KB
  (about 491 KB on Netlify, where the frame's second font fetches are cache hits); first boot line about 0.45 s after
  the HTML; bar usable 7.9 s after it; no long task over 200 ms after start-up.
- **Not done (P2):** splitting app.css per page or content-visibility for the start-up task; a pre-script Skip link; a
  static heading instead of "Loading the website…" in the skip case.
