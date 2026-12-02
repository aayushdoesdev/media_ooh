# v35 review, pass 1 (A5): what the owner saw in v34, and the bar for v35

Written 1 Dec 2026 by A5 (review). Sources: the v34 static copy the owner deployed (`/home/claude/scratch/v34/netlify`),
measured with Playwright as a phone; the owner's five phone screenshots; the reference frames from 25 s on
(sheet-2, sheet-3, key-*). Scripts and raw results: `/home/claude/scratch/v35/review/` (`measure_home.py`,
`summarize.py`, `serve-gzip.mjs`, `run-v34.sh`, `out/*.json`, `out/*.jpg`). Rerun:
`python3 -I measure_home.py <url> <label> --net 4g|fast3g|none --cpu 4 --vp 390x844`.

## How the owner saw it
His screenshots are of Netlify's "Dropped files" preview inside app.netlify.com, with the static copy's own DEMO bar
on top. The site got a short viewport, about **410-440 x 650-720 CSS px**. Test short phones (390x700, 412x700), not
only 390x844.

## a) v34 home page measured as a phone

Method: Chromium with SwiftShader, phone 390x844 at dpr 2 with touch, cache off. CPU slowed 4x with CDP
`Emulation.setCPUThrottlingRate`. The network uses CDP `Network.emulateNetworkConditions`: "4G" is DevTools' Fast 4G
(9 Mbps, 165 ms) and "Fast 3G" is DevTools' 1.6 Mbps / 562.5 ms preset. Port 8795 is the provided server, which sends
raw bytes. Port 8796 sends the same files gzipped, as Netlify compresses text. Software WebGL inflates frame times
5 to 20 times, so trust the request and byte counts first.

| | 4G, CPU x4 (like his 5G phone) | Fast 3G, CPU x4 | No throttling, raw bytes |
| --- | --- | --- | --- |
| Requests | 47 | 44 | 53 |
| Transferred | **1,864 KB** (gzip) | 1,784 KB | 3,806 KB raw |
| By type | images 22 / 1,068 KB; JS 12 / 444 KB; fonts 6 / 273 KB; CSS 53 KB; data 24 KB | images 989 KB; JS 444 KB; fonts 273 KB | JS 1,520 KB; images 1,369 KB; data 368 KB; fonts 273 KB; CSS 270 KB |
| 3D code | 11 files, 272 KB gz (three.module.min.js alone 172 KB gz / 692 KB raw) | 270 KB | 965 KB raw |
| 3D images | 18 files, 953 KB (earth-night-2048, facade, asphalt, pavers, palm, two trees, people, three flamingos, stills) | 875 KB | 953 KB |
| City modules on the home page | **realism.js, world.js, station.js, life.js all load** | **all load, even though the frame only shows a still** | all load |
| First paint | 0.67 s: the plain text "Loading the website..." | 1.94 s: "Loading the website..." | 0.94 s |
| First meaningful picture | 1.88 s: Earth still with the first fact | 4.38 s: the H1 (intro skipped: effectiveType 3g) | 1.94 s |
| Dive starts (frame `intro`) | 10.9 s | skipped | 8.0 s |
| Opening ready (`data-state=ready`) | **19.2 s** | 3.7 s (no opening at all) | 21.3 s |
| Last byte | 9.4 s | 14.0 s | 6.9 s |
| Page main thread during the opening | 15 long tasks, 4.3 s in total; rAF median 50 ms, p95 300 ms, max 2.7 s | 14 long tasks, 2.9 s | 4 long tasks, 1.2 s; one 8.4 s stall |

What this means:
1. **The page freezes while the 3D city builds.** The frame is same-origin, so it shares the page's main thread. On
   the 4G run, the screenshot requested at 2 s was only taken at 9.7 s, and the one requested at 4 s at 12.2 s. The
   "Did you know?" facts stuck on "69 lakh" for about 10 s. The visitor sees a still photo of the Earth for 10 s or
   more, then a jump to the city (sheet: `out/sheet-v34-4g-cpu4.jpg`).
2. **On 3G, 1.1 MB of 3D downloads for nothing.** The intro is skipped correctly, but `journey/index.html` modulepreloads
   three.js and every city module, then fetches 17 textures for a still.
3. **The critical path is serial.** index.html waits for React (UMD) before it injects app.js (130 KB gz). On Fast 3G,
   app.js starts at 1.96 s and ends at 3.36 s, and the display font (Archivo, 90 KB) only arrives at 4.9 s.
4. **creative.js downloads twice** under two URLs (`/journey/creative.js` and `?v=34`). The fonts and the logo also
   load twice in my runs, but only because my test server sends no-store with the cache off. On Netlify, `max-age`
   makes those cache hits.
5. **The header logo is 56 KB.** `brand/admedia-logo.png` is 768x311 and becomes v35's top-left logo. At 2x header
   size it should be about 5 KB.
6. **`inert` does not work in the static copy.** The static copy runs **React 18.3.1** (UMD), which drops
   `inert={bool}`. During the v34 intro, the hidden hero form (opacity 0) is reachable by keyboard: Tab goes Skip intro,
   an invisible input, then an invisible "Book this moment" (verified). React 19 also treats `inert=""` as false, so no
   single JSX value works in both. Use a ref and `el.toggleAttribute('inert', on)`.

## b) Reference versus v34

What makes the reference feel better:
- **Sequencing:** one story with no dead time. The boot log is the loader. Its first line is on screen at once, lines
  type in with dot leaders and OK flags, then "SYSTEM READY", a red error with a START button, the glyph scene, a green
  ENTER, static noise, a black cut, then the site. Each step ends on an event the visitor sees or presses. v34 shows
  "Loading the website..." first, then a still Earth with facts, then a jump.
- **Typography:** one wide, heavy techno display face for the boot and the headings, and small spaced capitals for
  labels ("> cookies", "8 YEARS ON THE WEB"). The boot is laid out as a table: label, dot leaders, right-aligned flag.
  The palette is orange on black, red only for the error, green only for ENTER. v34 mixes a dot-matrix face with a
  realistic photo city and a rainbow-dot logo.
- **Glyph rendering:** CRT bloom on the text, slight barrel curvature, scanlines, vignette, and chromatic fringing on
  the error. The 3D model is drawn as amber characters, so a simple model looks rich, and glyph particles carry the same
  language into the site. Two colour accents only: the red eyes and the green button.
- **Transitions:** each one is a 150 to 400 ms moment (glitch tear, RGB split, red flash, static noise, black cut),
  never a slow cross-fade.
- **Interactivity:** the visitor presses START and ENTER, so they take part. Buttons are drawn in the same glyphs, and
  even the cookie card belongs to the same language.
- **Speed:** text paints immediately, there are no textures, and one shader carries the look.

What failed on his phone in v34 (from his screenshots, confirmed in my runs):
1. **Hero:** the giant screen sits behind "Book media. Instantly." (edc37c7f; reproduced at 390x700:
   `out/sheet-v34-390x700.jpg`). The screen's yellow corner brackets run into the header's Plan and Menu buttons. The
   opening is slow and freezes (see a).
2. **Campaign is weak:** the hero is moment-first ("What should Mumbai see tonight?" with birthday chips), and a
   campaign is only a small "A campaign, not a message?" link. In "Three ways to book", Moment comes first. Campaign is
   a paragraph, an Ask Instant button and three chips, with no planner, no picture and no shortlist (f7c4d514).
3. **Book by Location:** its button is "Pick a station" and it goes to /stations, not the marketplace map.
4. **Header:** no Marketplace button; the top-left logo is the Instant lock-up, not AD Media's.
5. **Real screens carousel:** the card text touches the left edge of the screen ("Titwala", "Size", "Plays" start at
   x=0; 6fc0e2f3).
6. **WhatsApp button:** it covers card details and the last Campaign chip (6fc0e2f3, f7c4d514).
7. **After scrolling:** the hero backdrop turns into a dark smear behind the bar (67b78a8e).

## c) Punch list for v35 (priority order; each item has an owner and a check A5 will run in pass 2)

### P0: must pass
1. **Home loads no city.** Owner A1. Check: the request log of `/` has none of `journey/world.js`, `realism.js`,
   `life.js`, `station.js`, `scene.js`, nothing under `/journey/textures/`, and no `earth-night-4096`.
2. **Byte budget for the home page,** on a phone at 4G with gzip as on Netlify. Owners A1 and A3, with main for the
   static index.
   - Total ≤ 900 KB transferred and ≤ 35 requests by the time the opening is ready (v34: 1,864 KB, 47 requests).
   - The opening's own code ≤ 60 KB gz, plus three.js only if it is truly needed (172 KB gz). Raw WebGL or 2D canvas is
     preferred for a glyph shader.
   - Opening images and textures ≤ 150 KB in total (v34: 953 KB).
   - No file is downloaded twice under two URLs.
3. **The boot is the first paint.** Owners A1 and main. Check:
   - The first amber boot line is visible ≤ 0.5 s after the HTML response ends, on both the dev server and the static
     copy. "Loading the website..." must not appear on the home page.
   - The first lines live in the HTML (inline CSS, no web font or a 6 KB one such as Doto), and React carries on from
     that same DOM without a jump.
   - The boot does not wait for Archivo (90 KB).
4. **The opening ends on time and never waits for 3D.** Owner A1. Check at 4G and CPU x4:
   - The Instant bar is visible, focusable and typeable ≤ 9.5 s after the first boot line.
   - "Skip" is visible from the first line, and after pressing it the bar is usable within 300 ms.
   - If the 3D is not ready when the boot ends, the bar opens over the still with no frozen frame.
   - The boot and camera timers use elapsed time, so a dropped frame never stalls the text or the camera.
5. **No freezing.** Owner A1. Check: on the page's main thread during the opening at CPU x4, no long task over 200 ms
   after app start, and ≤ 600 ms of long tasks in total (v34: 15 tasks, 4.3 s). Scene building is split into chunks or
   moved off the main thread, and shaders are compiled before the camera moves.
6. **No 3D download for a still.** Owner A1. Check: with reduced motion, Save-Data, 2g/3g (`--net fast3g`) or no
   WebGL, zero requests for three.js or the frame modules, and the bar is usable ≤ 1.5 s after first paint at 4G CPU x4.
7. **The screen never overlaps the heading or the header.** Owners A1 and A3. Check: the giant screen's box (from the
   frame's reported corners or the still's corners mapped to the page) does not intersect the H1 box or the header's
   bottom edge at 360x780, 390x700, 390x844, 412x700, 412x915, 1280x720 or 1440x900. The corner brackets stay below the
   header.
8. **Header.** Owner A3.
   - AD Media OOH logo top left, with alt "AD Media OOH, home" and width/height set.
   - Marketplace button visible at 360 px wide, in the bar itself, not only in the menu.
   - Ask Instant (the Instant mark), My media plan, Menu.
   - Every target ≥ 44x44, no overlap or wrapping at 360 px, focus visible.
9. **Book by Location opens the marketplace map.** Owner A3. Check: its main button goes to `/explore?view=map`, and
   on load `main.mk-explore[data-view=map]` shows the map. "Near me" asks for location only when tapped and explains a
   refusal. The section offers no /stations link as its main action.
10. **Campaign first.** Owners A1 (hero modes), A2 (planner) and A3 (order).
    - The hero starts in Campaign mode ("What are you promoting, and where?"); Moment is the second tab. The first
      section after the hero is `#campaign` with the planner; Location and then Moment follow.
    - Planner check with five test briefs (place, media, monthly budget, months): the total never exceeds the budget.
      Every listing code exists in the catalogue, and every rate is the monthly rate from the 19 Nov 2026 sheet.
      Unverified availability or price is labelled.
    - The button says the plan is a request, not a booking.
    - A brief that nothing fits gets an honest "nothing fits; widen the area or the budget".
    - There are no reach, impression or audience numbers anywhere.
11. **`inert` works in both builds.** Owners A1, A2, A3 and main. No `inert={bool}` in JSX; use a ref and
    `toggleAttribute('inert', on)`, or ship React 19 in the static copy. Check, in the static copy: during the opening,
    Tab from Skip never lands on an invisible control, and the same holds when the planner or panel is closed.
12. **Honest boot lines.** Owner A1. Check:
    - Each boot line states something true: a catalogue count (from `totals`, shown only when known) or a fact from
      facts.ts with its publisher and date, also available in the accessible list.
    - No pretend system checks that suggest live inventory or availability ("AVAILABILITY ... LIVE" is out), and no
      reach.
    - The illustrative-3D notice sits beside the 3D view.

### P1: should pass
13. **Camera.** Owner A1. One eased path with no linear jumps and no cut except a designed glitch. Position comes from
    elapsed time, and there is no jump on `skip` or `ready`. Report the frame-time log (median and p95) from a phone-like
    run alongside the software numbers.
14. **Flashing and motion safety.** Owner A1. Glitches and red flashes stay at or under three flashes in any one second
    (WCAG 2.3.1). With reduced motion: no boot typing, glitch or camera move; the still and bar appear immediately.
15. **Glyph look matches the reference.** Owner A1. One amber glyph language: CRT bloom, scanlines, vignette, slight
    curvature, glyph particles. Only the giant screen and the visitor's design are full colour. The type is consistent
    (one display face, spaced mono labels, a dot-leader table in the boot).
16. **Static critical path.** Owner main. Fetch app.js alongside React (preload or defer) instead of injecting it after
    React loads; this saves about 1.3 s on Fast 3G. Ship a resized logo (WebP or PNG about 200x81, ≤ 8 KB) instead of
    the 56 KB PNG.
17. **Carousels and the WhatsApp button.** Owner A3. Card content keeps ≥ 16 px inset from the screen edge at 360, 390
    and 412. The WhatsApp button never covers a button, link or chip after scrolling to each section (bottom padding or
    a smaller button).
18. **More in Instant.** Owners A2 and A4.
    - New tools work in search mode with the agent off: plan within a budget, compare two listings, near a station or
      "near me", explain a listing, send the plan on WhatsApp or as a request.
    - The agent returns codes only, and the client drops unknown codes.
    - The panel says which mode it is in.
    - In the static copy, nothing typed leaves the browser.
19. **Agent safety.** Owner A4.
    - The key stays on the server (grep the built JS for `sk-ant` and `ANTHROPIC`: no hits).
    - Input is capped (a 10 KB body gets 400/413) and requests are rate limited.
    - Without a key the API returns 503 and the client falls back to search.
    - The privacy and terms Instant sections say what is sent, to whom, and how long it is kept.
    - The static copy makes no request to `/api/instant`, or the page answers it itself.
20. **No regressions.** Owner: all. Marketplace, plan, stations, Try your ad, 3D world (it still loads the realistic
    city there), studio, admin inbox, call-back, WhatsApp, /moment, /requests, privacy/terms/credits. Plus tsc and every
    test.

### Follow-ups after pass 1 (from A4's report)
- **Rate limit:** IP-free by design, matching main's brief and the privacy notice. It counts per page view under a salted
  hash kept in memory for at most 30 min. Pass 2 checks it as IP-free: no IP header is read.
- **Privacy text on Anthropic's retention:** verified 1 Dec 2026 against privacy.claude.com article 7996866 ("How long do
  you store my organization's data?", dated July 1, 2026). It says inputs and outputs are deleted within 30 days, kept
  up to 2 years if flagged, and kept longer where the law requires. The covered-models rule (effective June 9, 2026)
  applies only to zero-data-retention workspaces using Mythos or Fable class models, so it does not apply to
  claude-sonnet-5-5.
- **Training clause (fix requested from A4):** the source is Anthropic's Commercial Terms (effective 17 June 2025),
  section B: "Anthropic may not train models on Customer Content from Services". That text has no permission route, so
  "without AD Media's permission" overstates it, and the clause needs its own source and date. **Fixed by A4, verified by
  A5 on 1 Dec 2026.** app/privacy/page.tsx now gives the privacy center (1 July 2026) for retention and the commercial
  terms (effective 17 June 2025) for training. The old phrase is gone, and tests/instant-agent.test.mjs passes 21/21.
  The old wording came from Anthropic's API data-retention docs ("never used for model training without your express
  permission"), which A4 had wrongly attributed to the July article.

### Follow-ups after pass 1 (from A2's report)
- **Voice input in the Instant panel** uses the browser's speech recognition, which may send audio to Google or Apple.
  The privacy page discloses this correctly (the website never receives the audio; Instant gets only the text), and the
  typed-text search-mode sentence stays true.
- **P1 fix requested from A2:** on phones the button's `title` tooltip is never shown, so the visible notice appears only
  once listening has started. A2 should give notice before the first listen of each visit (a note with "Start
  listening", or a visible line beside the mic) and point aria-describedby at the visible note. **Fixed by A2;
  source-checked by A5 on 1 Dec 2026.**
  - The first tap in a page view shows the notice with "Start listening" / "Not now"; later taps listen at once.
  - aria-describedby points at the notice, and the tooltip-only warning is gone.
  - It stops on visibilitychange.
  - not-allowed, no-speech, network and audio-capture each get a plain message, and nothing restarts by itself.
  - tests/instant-ai.test.mjs passes 10/10. Behaviour in the browser is checked in pass 2.
- **Pass 2 checks for voice:**
  - The mic is hidden when SpeechRecognition is missing.
  - It starts only on a tap and never restarts by itself.
  - It stops when the panel closes, on Escape, and when the page is hidden.
  - Denied permission, "no speech" and network errors each get a plain message.
  - Nothing is stored.
  - Voice text takes the same path as typed text.

### Follow-ups after pass 1 (from A3's report)
Source spot-check by A5 on 1 Dec 2026; behaviour is checked in pass 2. These match A3's report:
- **Header:** logo `/brand/admedia-logo-96.webp`, 237x96 and 9.8 KB (down from 56 KB; near the 8 KB target). Width and
  height are set, and the link is labelled "AD Media OOH, home". The Marketplace button is in the bar.
- **Home order:** hero, #campaign, #location, #moment, #screens, #after, #work, #callback.
- **Book by Location:** goes to `exploreMap()` = `/explore?view=map`. /stations is no longer the main action.
- **`inert`:** none in Landing.tsx, SiteChrome.tsx or Explore.tsx.

Still to check in the browser:
- 44x44 targets and no wrapping at 360 px.
- The map shown on load from `?view=map`.
- `?near=1` asking for location only on a tap.
- The screens-row inset (A3 says x=20).
- The WhatsApp guard (A3's probe says 0 overlaps in about 530 steps).

### Follow-ups after pass 1 (from A1's report)
- **Where to time it:** A1 asks that timing be measured on the static copy, because the dev server serves about 150
  unbundled modules. Agreed: pass 2 times the v35 static copy, as pass 1 did for v34. Main-thread long tasks are split
  into JS and software-GPU waits with a CDP trace, and reported next to A1's `?debug` `__instant.stats()` figures (film
  JS per frame: median 0.3 / p95 1.0 ms at CPU x1, 1.2 / 5.4 ms at x4, by A1's measurement).
- **Spot-check of the dev home request list (A5, 1 Dec 2026, no throttling):**
  - No world, realism, life, station, scene or hero.js, nothing under /journey/textures, and no three.js.
  - The frame loads film.js (19.5 KB gz), earth.js (3.4 KB gz), earth-night-1024.webp (12 KB), creative.js under a
    single URL (the v34 double download is fixed) and site-points.json.
  - Hero states: boot markup at 0.52 s, glitch 3.4 s, film 3.9 s, ready 8.1 s; bar usable 8.3 s (dev server, not
    representative for timing).
- **readPixels:** film.js calls it only in `captureView()` behind `CAPTURE` (making stills), never for a visitor. It
  uses KHR_parallel_shader_compile.
- **Nit:** earth.js reads LINK_STATUS right after linking, which forces one short wait at start-up. **Fixed by A1;
  source-checked by A5.** earth.js now uses KHR_parallel_shader_compile and COMPLETION_STATUS_KHR.
- **Measurement tips for pass 2:**
  - `/?debug` passes `&debug` to the frame (InstantHero.tsx line 104), so `window.__instant.stats()` is available inside
    the iframe in both builds.
  - Under SwiftShader the frame's adaptive resolution can drop to 0.67 scale. For fixed-size frame-time runs, open the
    frame's own address with `&fixed`.
- **Still for pass 2:**
  - Check `data-screen` against the H1 and header boxes at the seven sizes (A1's figures show a gap of at least 23 px
    on phones).
  - On the static copy, check that the still path (reduced motion, fast3g) makes zero film.js, earth.js or three.js
    requests.
  - Main must put the first-paint boot markup in the static index.html (it is in docs/v35-hero.md).

### P2: nice to have
21. **Shareable map views.** Owner A3. `?near=1` deep link. Map state survives back and forward navigation.
22. **Pause the frame off screen.** Owner A1. Once the hero leaves the viewport, the frame stops drawing and its rAF
    count drops to 0.
