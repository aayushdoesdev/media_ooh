# v35 hero: "Instant OS", the home page's opening (A1)

Owner's feedback of 1 Dec 2026: a much better opening in the spirit of his reference (an amber CRT boot, a glitch, a
3D scene drawn in glyphs), smoother camera, light enough to load fast and run smoothly on phones, and campaigns first.

## What the visitor sees (first visit, about 8 seconds, skippable)

1. **Boot (to 3.4 s after the page starts loading, at least 1.9 s once on screen).** Real DOM text in Doto amber,
   typed line by line with a block caret, dot leaders and right-aligned figures. Every line is true:
   `MEDIA LISTED 275 OK`, `DIGITAL SCREENS 32 OK`, `RAILWAY STATIONS 63 OK` (from the `totals` prop; a line shows no
   count and no OK until the marketplace has answered), the four public figures of `instant/facts.ts` with their
   publisher and date in small type under each, `3D CITY (ILLUSTRATIVE)` with `OK` once the frame has loaded (`STILL`
   if it fell back, blinking dots while it loads), then `SYSTEM READY`. The boot is the loader. It never waits for the
   network: if the 3D city is not loaded 1.2 s after the boot ends, the bar opens without it.
2. **Glitch (0.32 s).** The boot tears in bands with an RGB split and one amber flash; the frame cuts in behind it
   and its picture scans in from the top.
3. **Film (5.5 s).** A glyph Earth at night dives to Mumbai, where AD Media's listings light up at their catalogue
   positions (1.6 s). A glitch cut, then one eased Catmull-Rom flight over an illustrative sea front (a bay, the
   promenade's lamps, towers with lit windows, hoardings) to the giant screen, which powers on (3.9 s). Everything is
   amber glyphs with CRT curvature, scanlines, bloom and vignette, except the screen: the visitor's design in clean
   full colour. Once settled, the camera sways slowly.
4. **The bar** opens at 80% of the film. **Campaign** (default): "What are you promoting, and where?"; the screen
   shows the brand's words (the budget and duration taken out); "Plan my campaign" dispatches `ad-plan-campaign` with
   the text as typed (A2's planner in `#campaign` fills itself in and scrolls into view). Three example briefs.
   **Moment**: the v34 flow (design chips, "Book this moment" to `/moment`).

Once per visit (sessionStorage `admedia.instant.intro`). Skip is visible from the first boot line; after it, the bar
is usable at once and the camera glides to its end in 0.7 s (no jump). Whatever happens, the bar is usable 10 s after
the page opened. No opening for reduced motion, Save-Data, 2g/3g, a repeat visit in the tab, or a link to a section.
Reduced motion, Save-Data and 2g/3g get the **still** (below) and the bar at once, and no 3D code is fetched.

## Files

| File | What |
| --- | --- |
| `app/components/instant/InstantHero.tsx` | The opening: boot, glitch, frame, the two-mode bar, the facts list for screen readers |
| `app/instant-hero.css` | Its styles (phones: words at the foot, the screen above; short phones: smaller type) |
| `public/instant/index.html` | The frame's page: decides film or still before any 3D code is fetched; draws the still |
| `public/instant/film.js` | The film: plain WebGL2, no library (54 KB, 19.5 KB gzipped) |
| `public/instant/earth.js` | The Earth moment, fetched only when the opening plays (about 10 KB); also reads `journey/data/coast.json` (Mumbai's coast, Natural Earth) |
| `public/instant/textures/earth-night-1024.webp` | 12 KB grayscale copy of the 2048 night texture (Solar System Scope, CC BY 4.0) |
| `public/instant/stills/` | `still-desktop.webp` (12.9 KB), `still-phone.webp` (3.8 KB), `stills.json` (corners and boxes) |
| `public/journey/creative.js` | New `campaign` design (the brand's words, AD Media's eight colours as a sash); `drawCreative` now returns the caret's place |
| `scripts/instant-stills.py` | Renders the stills from the film itself and writes the small Earth texture |
| `tests/instant-hero.test.mjs` | Contract, budgets, true boot lines, campaign design, reduced motion, camera path |

From `public/journey` the frame reads only `creative.js` and `data/site-points.json` (AD Media's listing positions, made
by `scripts/hero-points.py`). It loads no three.js, no `world.js`, `realism.js`, `life.js`, `station.js`, `scene.js`,
`hero.js`, nothing under `journey/textures`. Every address inside `public/instant` is relative.

## The contract (page and frame talk by postMessage, same origin only)

Address: `/instant/index.html?v=35` plus `&still` (draw the still: the page adds it for reduced motion and slow or
data-saving connections), `&reduced` (no motion), `&skip` (start settled: repeat visits and links to a section).
For tests: `debug` (`window.__instant.stats()`, `.marks`; the home page passes it on when its own address has `?debug`, in both builds), `fixed` (no adaptive resolution), `hold=<seconds>`,
`auto` (play without the page), `noearth`, `glyphs=mono`, `capture=desktop|phone` (used by the stills script).

Frame to page: `parent.postMessage({ type: 'ad-hero-state', phase, ... }, origin)`

| `phase` | When, and what it carries |
| --- | --- |
| `loading` | From the first moment. `t` 0..1; `armed: true` once everything is built and drawn once (ready to start); `still: true` from the still |
| `intro` | During the film, at 10 Hz or more: `seconds`, `duration`, `t`, `part` (`earth` or `city`) |
| `ready` | Settled on the screen; again whenever the screen's place changes. `box` [x0, y0, x1, y1] round the brackets and `corners` (clockwise from top left), CSS px of the hero |
| `fallback` | The still is drawn (`box`, `corners`, `reason`: `asked`, `connection`, `webgl`, `error`, `lost`) |

Page to frame: `frame.contentWindow.postMessage({ type: 'ad-hero', action, ... }, origin)`

| `action` | Effect |
| --- | --- |
| `creative` | `creative: { template, message, from, caret }`: redraw the screen (`template` one of the four moments or `campaign`) |
| `start` | Play the film (sent at the glitch; queued if the frame is still loading) |
| `skip` | Settle: before the film, at once; during the Earth, a glitch cut; during the flight, a 0.7 s glide to the end |
| `pause` / `resume` | Stop / restart drawing (the hero left / entered the viewport) |
| `view` | `rect: { x, y, w, h }`: where the screen may sit (CSS px of the hero). The frame fits the box round the brackets into 90% of it, and eases there when it changes |

The page sends `view` from the real layout: on wide screens, right of the words and below the header; on phones,
between the header and the top of the words. So **the screen can never sit behind the heading or the header**. The
box is kept on the hero as `data-screen="x0 y0 x1 y1"` for measuring. Messages sent before the frame's script listens
are lost, so the page sends `view` and `creative` again on every `loading`, `ready` and `fallback`.

## The still

`index.html` draws the held view once on a 2D canvas in the same glyphs and palette, from a small brightness map, moved
and scaled so the screen fits the page's `view` rect; the visitor's design is a canvas laid on the screen with a CSS
`matrix3d`; the brackets are drawn round it. It is used for `?still`, Save-Data, 2g/3g, no WebGL2, a failed load or a
lost context. The maps are rendered by the film itself (`python3 scripts/instant-stills.py [BASE]`, default the dev
server): the held view through a lens 1.6 times wider than the window, so the still fits any layout.

## Measured

- **Bytes.** Frame code and data 90.6 KB raw (film 54.0, still page 11.7, Earth 7.7, design 15.0, stills.json 0.8,
  site points 1.4), 33.4 KB gzipped. Pictures: Earth 12.1 KB (opening only), still map 12.9 or 3.8 KB (still only).
- **JS per frame** (the film's own work; `stats().js`), phone 390x844 at dpr 2 (drawn at 1.5): median 0.3 ms, p95 1.0
  ms at CPU x1; median 1.2 ms, p95 5.4 ms at CPU x4 (the 42 ms maximum is the first design paint). The design is
  uploaded only when its words change: the caret blinks in the glyph pass.
- **Start-up** at CPU x4 (`marks`): city built in 52 ms, shaders linked in parallel, atlas 99 ms, first design 69 ms,
  warm-up draw 10 ms, each in its own task; armed about 0.45 s after film.js starts.
- **Frame gaps** with software WebGL (SwiftShader, which also runs the GPU's work on the main thread): median 50 ms
  at phone size. Not a phone figure: the GPU work is one small scene pass into a picture of 118x150 (two samples per
  glyph cell), a per-cell pass and one full-screen glyph pass (about ten texture reads a pixel); judge it on a device.
  A device that cannot hold the frame rate draws fewer pixels (down to two thirds), never fewer glyphs.
- **Layout** (screen box vs. heading, CSS px, settled): 1440x900 screen x 643-1357, heading x 63-499; 1280x720 screen
  x 628-1210, heading x 56-444; 390x844 screen y 113-314, heading from y 367; 360x780 y 92-277 vs 309; 412x915 y
  121-332 vs 393; 390x700 y 83-245 vs 268. Brackets start 21-50 px below the header.
- A5's script on the **dev server** (unbundled modules, React awake only at 11.3 s at 4G and CPU x4) is not a fair
  measure of bytes or page timings; the bar was still usable on time relative to the app waking (the cap and `skip`
  worked). Rerun it on the static copy.

## For the static (Netlify) build (main session)

- The frame's address is one line in `InstantHero.tsx`: `const FRAME = '/instant/index.html?v=35';`
  Everything inside `public/instant/` is relative, so copying the folder as it is works from any base.
- `CreativeCanvas.tsx` already loads `'/journey/creative.js?v=35'`, the same address the frame resolves
  (`../journey/creative.js?v=35`), so the design module is fetched once; keep the two in step if either changes. In the
  dev server the frame's copy shows as a second request only because the server sends `no-cache` (a 304).
- First paint as boot text before React arrives (A5's request): inside the element React renders into, on the home
  page only, the same two lines the hero starts with (React replaces them with its own, at the same place):

```html
<div class="in-boot-pre" aria-hidden="true"><p class="h">INSTANT OS v35</p><p>(C) 2026 AD MEDIA OOH · MUMBAI</p></div>
<style>.in-boot-pre{position:fixed;z-index:2;top:calc(var(--nx-top,0px) + 98px);left:clamp(20px,4.4vw,72px);color:#FFB547;font:800 15px/1.55 'Doto',ui-monospace,'SF Mono',Menlo,Consolas,'DejaVu Sans Mono',monospace;letter-spacing:.02em;text-shadow:0 0 6px rgba(255,140,40,.55),0 0 18px rgba(255,90,31,.3)}.in-boot-pre p{margin:0}.in-boot-pre .h{font-weight:900;font-size:25px;line-height:1.2;letter-spacing:.04em}@media (max-width:899px){.in-boot-pre{top:calc(var(--nx-top,0px) + 80px);font-size:12.5px;line-height:1.5}.in-boot-pre .h{font-size:18px}}@media (max-width:899px) and (max-height:760px){.in-boot-pre{font-size:11.5px}.in-boot-pre .h{font-size:16px}}html[data-in-skip] .in-boot-pre{display:none}</style>
<script>try{var c=navigator.connection||{};if(sessionStorage.getItem('admedia.instant.intro')==='1'||matchMedia('(prefers-reduced-motion: reduce)').matches||location.hash.length>1||c.saveData||/(^|-)(2g|3g)$/.test(c.effectiveType||''))document.documentElement.setAttribute('data-in-skip','')}catch(e){}</script>
```
  With a page background of `#0B0907`, and Doto preloaded (`<link rel="preload" as="font" type="font/woff2" crossorigin href="fonts/doto-latin-full-normal.woff2">`) so the boot does not swap faces.
- `inert` is set with `toggleAttribute` from a ref (React 18 drops `inert={bool}`), and the hidden words are also
  `visibility: hidden` before any script runs.

## Accessibility and honesty

- The boot and the frame are `aria-hidden`; the same facts, with sources, and the catalogue counts are in the page as a
  list under "Did you know?". The Skip button is a real button, first in the tab order during the opening.
- One flash per transition (the glitch), blinks at 2 Hz at most; reduced motion gets no typing, glitch or camera move.
- "Illustrative 3D city, not a real site. What you type is a preview on the screen; AD Media confirms availability
  and price." sits beside the 3D view. No real photographs in the scene; no reach, impressions or availability claims.

## Review fix: the Earth and the high flight were near black on a phone (A5 pass 2, item 2)

- **Earth:** the globe is lit to read in glyphs: a dim disc and near-black sea, a bright atmosphere rim, a soft lit
  crescent, and the cities' lights through a soft knee. The mip level comes from the pixel footprint, and the dimming
  of blurred levels is compensated. Near the ground, Mumbai's coast (bright lines) and AD Media's listing points
  (brighter, larger, from 35% of the dive) take over.
- **Exposure:** the glyph pass has an exposure with a knee (the identity at 1): 1.35 on the Earth, 2.7 at the start of
  the flight, back to 1 by 72% of the flight (`EXPOSURE` in film.js). The held view, and so the stills, are unchanged.
- **Flight framing:** the flight opens looking at the shore, and the lens's centre eases from the middle of the picture
  to the held view's (on phones it sits high), so the lit city fills the picture under the promenade's necklace.
- **Measured** on the static copy (phone 390x844 at dpr 2, 4G, CPU x4, the hero between the header and Skip), at 4.5,
  5.5 and 6.5 s: mean 15.6 / 8.5 / 8.2 → 37.7 / 22.3 / 16.6; p95 46 / 20 / 20 → 109 / 86 / 63; p99 103 / 83 / 71 →
  176 / 191 / 142. Settled view: 24.6 → 24.3 (unchanged). Film frames alone: Earth mean 4.4 to 11.5 → 13 to 32, brightest
  (p99.9) 56 to 72 → 130 to 218; early flight 7.3 to 7.5 → 14.7 to 17.4.
- **Typing:** the design is drawn at most ten times a second while the words change, on a 512 px canvas, then once at
  full size 0.3 s after the last letter. At CPU x4, 23 letters: 1,150 ms of redraws (median 47 ms each) → 396 ms
  (median 12.6 ms).

## Known issues

- Frame rates are judged from the JS budget and the size of the GPU work; there is no phone in this workspace.
- The Earth moment is skipped when its 12 KB texture has not arrived by the time the boot ends (slow first visits).
- When the visitor switches between Campaign and Moment, the screen eases to its new place as the words change height.
