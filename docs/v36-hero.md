# v36 hero: the opening, closer to the reference (A1)

The owner asked for "More better", chose **opening animation: closer to the reference, richer 3D, glitch, camera
moves**, then added (09:11) **"remove unneeded extra content, make it minimalist, to the point"**. This is the hand-over
for the home page's opening. v35's notes (`docs/v35-hero.md`) still hold where nothing below replaces them.

## What changed

- **A heavier CRT boot.** Bigger Doto type on desktop (17 px, the heading 30 px) with a thick five-layer orange bloom,
  heavy scanlines, a rounded bezel, a strong vignette and a slight flicker. New: a **slight barrel curve**, an SVG
  displacement filter over the whole boot layer (`#in-barrel`), so the text and its scanlines bow together like a tube's.
  It is applied only where the browser draws SVG filters on the GPU (Chromium, Firefox): WebKit (Safari, and every
  browser on iOS) redraws SVG filters on the CPU at each repaint, so it keeps straight lines there
  (`html[data-in-curve]`, set before the first paint). The boot's lines are unchanged and still all true.
- **A broadcast card after SYSTEM READY** (`.in-tc`): a full-screen red-to-amber card with AD Media's eight colours as
  bars, `AD MEDIA OOH`, a big glyph button `[ ENTER ]` and the catalogue's own counts (`275 MEDIA · 63 STATIONS ·
  MUMBAI`, only once known; otherwise `OUTDOOR MEDIA · MUMBAI`). It continues by itself after 1.1 s; a tap continues at
  once. No alerts of any kind, nothing from the reference's words, character or logo. The glitch then tears the card
  (RGB split) and the film cuts in behind it.
- **One big hero object: AD Media's own mark as a glyph sculpture.** `public/instant/mark.js` is AD Media OOH's "AD"
  mark sampled from `public/brand/admedia-logo.png` into a 96 x 48 grid (`scripts/instant-mark.py`). The film extrudes
  its 2,300 cells into a 64 m sculpture whose ribbons are **rounded** (a bevel from each cell's distance to the ribbon's
  edge gives every cell a height and a normal), lit by a key light with a glint, a lit rim like a sign's and a band of
  light sweeping across, all in AD Media's eight colours (the colour travels in the picture's blue channel to the glyph
  pass). It stands over an open plaza at the head of an avenue, central and filling 80% of the width (98% on phones),
  and turns to face the camera.
- **One continuous camera path** (centripetal Catmull-Rom, walked by distance, eased speed): a slow push towards the
  mark while it turns (0 to 1.4 s), then it accelerates **through the counter of the D** (one deliberate glitch pulse
  marks the pass) straight into the avenue, **swoops low between glyph towers past five glyph hoardings that carry AD
  Media's colours** (a slanted sash beside two lines of "copy"), leaves the avenue along the promenade's road with its
  lamps rushing past, banks right, rises over the sea wall with the giant screen in standby as its beacon, and settles
  on the screen as it powers on (5 s in all). Once settled: a slow orbit (±3°). As the visitor scrolls away: the camera
  pulls back and up, glyph columns drift up and thin out in the picture, and glyphs drift out of the hero's foot
  (`.in-drift`, none for reduced motion). The earlier dark moments (the high dive over unlit roofs, the look out to sea)
  are gone: every moment has lit facades, hoardings, lamps or the screen in view.
- **Minimalist hero copy.** The heading "Book media. Instantly.", one short line ("Hoardings, stations, trains and
  screens across Mumbai." / "A one-time message on a city screen."), the Campaign/Moment bar unchanged, **two** example
  chips, and one honesty line: "Nothing is booked online; AD Media confirms availability and price." The long note
  became a short label on the 3D view itself: **"Illustrative 3D city"** (top right, under the header, shown whenever
  the 3D view is). Removed from the hero: the second sentence, the third example, "Open the map" and "ask Instant" (the
  header has Ask Instant and the marketplace).
- The Earth moment is gone (so are `earth.js`, its texture and the fetches of `coast.json` and `site-points.json`): the
  mark is the opening's hero object.
- Not done: the optional sound toggle. The 09:11 minimalism note argues against another control in the hero, and it
  would only matter during the 9-second opening.

## What the visitor sees (first visit, about 9 s, skippable)

1. **Boot** (to 3.2 s after the page starts loading, at least 1.8 s once shown): the true lines, typed, on the tube.
2. **Card** (1.1 s, or a tap): `[ ENTER ]`.
3. **Glitch** (0.32 s): the card tears; the frame cuts in.
4. **Film** (5 s): the mark → through the D → the canyon and its hoardings → the promenade → the screen powers on.
5. **The bar** opens at 80% of the film (unchanged), within 10 s whatever happens. Skip from the first line, once per
   visit (`admedia.instant.intro`).

## Files

| File | What |
| --- | --- |
| `app/components/instant/InstantHero.tsx` | Boot (+ the curve's filter and its WebKit test), the card, the glitch, the frame, the minimal bar, the scroll messages, the drifting glyphs |
| `app/instant-hero.css` | The tube (bloom, scanlines, bezel, vignette, flicker, `html[data-in-curve]` filter), the card, the drift, the label, the minimal layout |
| `public/instant/index.html` | Film or still (unchanged logic); fetches `mark.js` beside `film.js`, on the film branch only |
| `public/instant/film.js` | The film: the mark (bevel, light), the plaza, the coloured hoardings, the new path, the scroll pull-back and drift, flicker and chromatic split |
| `public/instant/mark.js` | AD Media's mark as a 96 x 48 grid (5.2 KB), made by `scripts/instant-mark.py` |
| `public/instant/stills/` | Regenerated by `scripts/instant-stills.py` from the new held view (14.8 KB desktop, 4.4 KB phone, `stills.json`) |
| `scripts/instant-mark.py`, `scripts/instant-barrel.py` | Make `mark.js` from the logo; print the curve's displacement map (the `BARREL` constant) |
| `tests/instant-hero.test.mjs` | Contract, budgets, true boot lines and card, the mark (bevel, plaza, colours), the hoardings, minimal copy, the tube, still path, camera |
| `tests/instant.test.mjs` | Only the hero note assertion (now the short label and the honesty line) |
| Removed | `public/instant/earth.js`, `public/instant/textures/earth-night-1024.webp` |

## The contract (page and frame, same origin only; backward compatible)

As in v35 (`docs/v35-hero.md`), with these changes:

- Page to frame: `{ type: 'ad-hero', action, ... }` with `creative`, `start`, `skip`, `pause` / `resume`, `view` (as
  before) and new **`scroll`** `{ p }`: the share (0..1) of the hero scrolled away; the frame pulls back and drifts.
- Frame to page: `{ type: 'ad-hero-state', phase }` with `loading` (`armed: true` once built, drawn and the GPU has
  finished the warm-up), `intro` (`seconds`, `duration` 5, `t`, `part`: `mark` or `city`), `ready` (`box`, `corners`)
  and `fallback` (the still), as before.
- A skip before the camera has passed through the mark is a glitch cut to the settled view; after it, a 0.7 s glide.
- Test switches: `debug` (`window.__instant.stats()`, `.marks`, `.worst()`, and settable `.hold` and `.scroll`),
  `fixed`, `hold=<s>`, `auto`, `glyphs=mono`, `capture=desktop|phone`. (`noearth` is gone.)
- The still (`?still`, Save-Data, 2g/3g, no WebGL2, a lost context) is unchanged; its maps come from
  `stills/stills.json`. It fetches neither `film.js` nor `mark.js`.

## Screenshots looked at (`/home/claude/scratch/v36/hero/look/`)

- **1440 x 900:** boot `hd2-boot-b.jpg`, `F-d-boot-end.jpg`; card `F-d-card.jpg`; the mark `f-d-0.5.jpg`, `f-d-1.0.jpg`;
  through the D `f-d-1.3.jpg`; flight `f-d-2.0.jpg`, `f-d-2.8.jpg`, `f-d-3.3.jpg`, `f-d-4.1.jpg` (and `d2-*`, `d3-*`);
  settled `F-d-ready.jpg`; typed campaign `F-d-typed.jpg`; scrolling away `ds-scroll0/0.3/0.6.jpg`; reduced motion
  `dr-ready.jpg`.
- **390 x 844, dpr 2:** boot `C-p-boot-end.jpg`; card `C2-p-card.jpg`; the mark `f-p-0.5.jpg`, `f-p-1.0.jpg` and, on the
  page as the film cuts in, `F-p-card.jpg`; flight `f-p-1.3/2.0/2.8/3.3/4.1.jpg` (and `p3-*`); settled `F-p-ready.jpg`;
  typed `F-p-typed.jpg`; still path (3g) `ps-ready.jpg`; reduced motion `pr-ready.jpg`.
- **360 x 780, dpr 2:** boot `C-s-boot-end.jpg`; card `C2-s-card.jpg`; the mark `s3-0.5.jpg`, `s3-1.0.jpg`; flight
  `s3-1.35/2.0/2.9/3.4/4.4.jpg`; settled `s3-held.jpg`, `F-s-ready.jpg`; typed `F-s-typed.jpg`.
- Baselines before this work: `sheet-d-before.jpg`, `sheet-hd0.jpg`.

## Measured

- **Bytes** (the brief: opening code and data at most 150 KB raw): 103.0 KB raw, 35.9 KB gzipped: `film.js` 70.7
  (25.5 gz), `index.html` 11.7, `mark.js` 5.2, `creative.js` 14.6 (shared with the page's CreativeCanvas, one address),
  `stills.json` 0.8. Pictures: still maps 14.8 / 4.4 KB (still path only). The film path no longer fetches `earth.js`
  (11.0 KB), the Earth texture (12.1 KB), `coast.json` (4.4 KB) or `site-points.json` (1.4 KB): four requests fewer.
- **The film's own JS per frame** (`stats().js`), phone 390 x 844 at dpr 2 (drawn at 1.5), whole film plus 4 s
  settled: CPU x1 median 0.4 ms, p95 2.2 ms, max 2.8 ms; CPU x4 (CDP) median 1.3 ms, p95 5.2 ms, max 14.5 ms (v35: 1.2 /
  5.4). On this shared machine under load, other x4 runs gave median 2.0 to 3.8 ms and p95 6.2 to 22.6 ms; their worst
  frames (`__instant.worst()`) were 8 to 24 ms, none of them a design paint (with software GL, `gl` calls can wait on
  the software GPU, so these include waits). Desktop 1440 x 900 at x4 (loaded): median 2.3 ms, p95 9.7 ms.
- **Start-up** at CPU x4, phone (`marks`, ms after `film.js` starts): shaders sent 5, city and mark built 90 (the mark's
  bevel is a two-pass distance transform; about 30 ms of that when cold), shaders linked 145, atlas 265, first design
  334, warm-up drawn 384, GPU done (fence) 902: armed about 0.9 s after `film.js` starts, each step in its own task.
- **Frame gaps** under SwiftShader (which runs the GPU's work on the main thread): 67 to 133 ms median. Not a phone
  figure; the GPU work per frame is the same shape as v35's (a small scene picture of 118 x 150 on a phone, one cell
  pass, one glyph pass), plus the mark's 2,300 instanced cells until the camera has passed through it.
- **The curve's cost** (headless Chrome, software raster): main-thread frames during the boot unchanged at phone size
  (median 16.7 ms between frames); the compositor slowed with software raster on desktop, which is why WebKit (CPU
  filters) is excluded. Browsers with GPU raster draw it as one shader pass over the boot layer.
- **Layout, settled** (CSS px): 1440 x 900 screen box x 643 to 1357, y 263 to 685, heading x 63 to 499; 390 x 844 screen
  y 140 to 340, heading from y 420; 360 x 780 screen y 119 to 303, heading from y 362. The label sits at y 66 to 91,
  above the brackets. No sideways overflow at 360, 390 or 1440.
- **Not measurable here:** the home page's bytes and requests and the first amber line's time need the static copy
  (the dev server serves unbundled modules; React wakes late there). The opening's own share went down (see Bytes).

## For the static (Netlify) build (main session)

**Lines to rewrite or check** (`app/components/instant/InstantHero.tsx` unless named):

1. Line 25, the frame's address: `const FRAME = '/instant/index.html?v=36';`
2. `location.*` uses: line 103 `postMessage({ type: 'ad-hero', ...data }, location.origin)`; line 125
   `location.hash.length <= 1`; line 128 `if (location.hash === SKIP_HASH) history.replaceState(history.state, '',
   location.pathname + location.search);`; line 130 `/[?&]debug\b/.test(location.search)`; line 270
   `location.assign(momentHref(ROUTES.moment, ...))`; line 282 the inline script's `location.hash.length>1`.
3. postMessage origins and checks (same as v35): `public/instant/film.js` line 414
   `parent.postMessage({ type: 'ad-hero-state', phase, live: true, ...extra }, location.origin)` and line 422
   `if (event.origin !== location.origin || event.source !== parent || event.data?.type !== 'ad-hero') return;`;
   `public/instant/index.html` line 22 (the same `postMessage(..., location.origin)` with `live: false`) and line 33 (the
   same check). film.js line 18 reads `G.location?.search` for its switches; index.html line 21 `location.search`.
4. Files: copy `public/instant/` as it is (`index.html`, `film.js`, `mark.js`, `stills/`); **drop** `earth.js` and
   `textures/`. Cache tags: `film.js?v=36`, `mark.js?v=36`, `stills/*?v=36`; the design module stays
   `../journey/creative.js?v=35`, in step with `CreativeCanvas.tsx`'s `'/journey/creative.js?v=35'`. Every address in
   `public/instant` is relative.
5. **The pre-paint** (first two boot lines before React; they changed): replace v35's snippet with this one. It has the
   new text, the new desktop sizes, the thicker bloom, and the same curve on a box the size of the hero (so nothing
   jumps when React takes over; without it the heading would shift about 8 px where the curve applies):

```html
<div class="in-boot-pre" aria-hidden="true"><p class="h">INSTANT OS v36</p><p>(C) 2026 AD MEDIA OOH · MUMBAI</p></div>
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="in-barrel-pre" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB"><feImage href="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAeCAIAAADlxgqWAAAD9klEQVR42rWX3XLcNgyFD364K9uZ5JX72E1WBHpBgAS1atNeVIOhZa9n9ekcEATo4+uPz4YPxUfDoXhmPARN8BCooAmUI4QhlCuBkSvAgHis4hCLVTNah3Y8OlrHo+N5RhwnPl74OPH5gh4/cLSEyGgSoYLGUAkUZjDFSiMAEOblDgfcYQ5ykIEc3YARHTBQBzpoxBnBY31Bn9/xqDQS2kwg4T0SiAmEYCIKjqAB4CAHDPCgoQwkUMXiE3xCTujzW9JIaLM8KuuwaaH8TqEh0sKaZCkSGaiDJ1APJn18LZQqTCSNFFXGDW1MwUNBQ1iWoQQNkZIp1EqFuAeQdOjjc0OZGaMMKTTCV5RpVr0cgOdaRXLA0C3gqDJZAEmHdGg7UpKiipaMkUIzOKo82IFQgMzBvquVOs18og42iEE6XgNIjyJJUWVxTG3GDTZ5gocKSggVTPGrhVRk6AnEDjb0jnMwGc4O1eeqMRdhNhratnr1i4pflK5NrFCIE6gwDaBTUiTDaVB5bGLcosykqfKAbhzzKVYRicu+IwcxyGGG7mCD5H03dINK24rvuyrDJr7YdDHrLYeI4KmYI9MIKZLDGDZRBo2jG5TbVl2uvrxxoNDQHdA0juJHkNUStUooh3IRA2g+lS/WXHJl3GNX6P2iZPLyAg4fTElm5ZCpB46SXp8dX0Lr2UsIwt8ZdaNTyXZPgYMpna0HzlgL0HrDey+WPP/6cmwW11fxWSNqSXcoGtYnN1/2v118b7e6LrlQlNz4y7GA/yJSiEr7n0pKTP1mwiTQvgXquT23LvkmOP0Opf4H0fXZuN3IBLUGt1W45g3XLZrbZJZgyq1042wpCjeb9K3GboWXodZgFjUgmKygFPEGxywtVOryxrP3JJsSVZIkoFqNGdpb1OxRKEchH3yzqo604jzGQyG/34zAmyN4K/2FYHXoDGFofwSQGczQDWzgCZRYy8rp2jwl3lO25MrmyB1KtH4Zej5x9jhsefRKBp4tSzKNFqKKNLEi34tZ9C7P3sPUnkLLSKMCPQ+c2a3JUKiDbQeyrR9lvzJt+7zQ3NhU3JntV6CMeB1J0yEDZe8vUbp0qsb5P+0y2jvMiyqyd6eak0UT6K9PSIec0djOxnsyreY8vRuNKbJiLSxalfCikFRtCs3WziseAv31BRljUQefO1BfQ8KcHKpxsfl960amPIGyO1VHqwvKGAz157cYiMbsSLtOY4yqMdSiUp+uClWmksJb5soaACfKmJ7153fIqwCdoHNNluglmcq8RznfzM6BsW31lTd7CldhJsocnZ8N+ucP8CvmaipM1DesbRzOWuC+H8N38nCRp8mWN5Xm2XAojoa/ACt6xKYLz1rXAAAAAElFTkSuQmCC" preserveAspectRatio="none" result="map"/><feDisplacementMap in="SourceGraphic" in2="map" scale="26" xChannelSelector="R" yChannelSelector="G"/></filter></svg>
<style>.in-boot-pre{position:fixed;z-index:2;left:0;right:0;top:var(--nx-top,0px);height:max(600px,calc(100svh - var(--nx-top,0px)));box-sizing:border-box;padding:98px clamp(20px,4.4vw,72px) 0;color:#FFB547;font:800 15px/1.55 'Doto',ui-monospace,'SF Mono',Menlo,Consolas,'DejaVu Sans Mono',monospace;letter-spacing:.02em;text-shadow:0 0 1px #FFF0D2,0 0 3px rgba(255,185,90,1),0 0 9px rgba(255,135,45,.95),0 0 20px rgba(255,100,25,.78),0 0 44px rgba(255,75,15,.52);pointer-events:none}.in-boot-pre p{margin:0}.in-boot-pre .h{font-weight:900;font-size:25px;line-height:1.2;letter-spacing:.04em}@media (min-width:900px) and (min-height:720px){.in-boot-pre{font-size:17px}.in-boot-pre .h{font-size:30px}}@media (max-width:899px){.in-boot-pre{padding-top:80px;font-size:12.5px;line-height:1.5}.in-boot-pre .h{font-size:18px}}@media (max-width:899px) and (max-height:760px){.in-boot-pre{font-size:11.5px;line-height:1.45}.in-boot-pre .h{font-size:16px}}html[data-in-curve] .in-boot-pre{filter:url(#in-barrel-pre)}html[data-in-skip] .in-boot-pre{display:none}</style>
<script>try{var c=navigator.connection||{};if(sessionStorage.getItem('admedia.instant.intro')==='1'||matchMedia('(prefers-reduced-motion: reduce)').matches||location.hash.length>1||c.saveData||/(^|-)(2g|3g)$/.test(c.effectiveType||''))document.documentElement.setAttribute('data-in-skip','')}catch(e){}try{var u=navigator.userAgent;if(!(/AppleWebKit/.test(u)&&!/Chrome|Chromium|Android/.test(u)))document.documentElement.setAttribute('data-in-curve','')}catch(e){}</script>
```

   The data address is the same string as `BARREL` in InstantHero.tsx (or the output of `python3
   scripts/instant-barrel.py`). Keep the page background `#0B0907` and the Doto preload, as in v35. The hero's own
   inline script sets the same two attributes when the server renders the page; the component also sets
   `data-in-curve` on a client render.
6. React 18 (the static copy): `inert` is still set with `toggleAttribute` from a ref. The new SVG uses only plain
   attributes (`href`, `colorInterpolationFilters`, `preserveAspectRatio`, `xChannelSelector`, `yChannelSelector`),
   which React 18 passes through.

## Accessibility and honesty

- The boot, the card and the frame are `aria-hidden`; the facts and counts are in the page under "Did you know?". The
  card's `[ ENTER ]` is decoration for assistive technology (`tabIndex={-1}`); it continues by itself. Skip is a real
  link-button, first during the opening.
- One flash per transition, blinks at 2 Hz at most, a flicker of a few per cent. Reduced motion: no opening, the still,
  no drifting glyphs, no camera move.
- The 3D view is labelled "Illustrative 3D city"; no real photographs in the scene; the hoardings and the mark are
  drawn, not photographs; no reach, impressions or availability claims. The one honesty line under the bar says that
  nothing is booked online and AD Media confirms availability and price.

## Known issues

- No phone in this workspace: smoothness is judged from the film's JS per frame and the size of the GPU work.
- The barrel curve is left out on WebKit (Safari, every browser on iOS): straight lines there; the rest of the tube
  (bloom, scanlines, bezel, vignette, flicker, the split on the glitch) is the same.
- If the static pre-paint is not updated, the first two lines change text (v35 to v36) and, where the curve applies,
  shift by about 8 px when React takes over.
- On a phone the mark (2:1) is a band across the middle of the tall picture, the plaza and the canyon above and below it.
- `InstantHero.tsx` has the same five `react-hooks` lint findings as v35 (refs and a state update read in render and
  effects); none were added.
- While loading the home page for these tests, the page asked for map tiles from `tiles.openfreemap.org` (refused by
  this sandbox's proxy). That is not from the hero's files (likely the location map); flagged for main.
- The optional sound toggle was not built (see What changed).
