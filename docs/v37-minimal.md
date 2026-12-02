# v37: no 3D city, minimal content (1 December 2026)

The owner's note on v36 (11:26): **"More better minimalist content remove 3d city"**. Reading taken: remove the 3D city
everywhere a visitor meets it (the home page's glyph city and the "Explore 3D world" page), keep the short Instant OS
boot, cut the home page's content to the point, and keep every other feature. Nothing is invented; rates keep their
source and date; nothing is booked online.

## What changed

**The opening, without the city**
- The 3D frame is gone (`public/instant/`: `film.js`, `mark.js`, `index.html`, stills). The home page loads no WebGL and
  no 3D code at all.
- The boot is shorter: five true lines (media listed, photographed on site, digital screens, railway stations, each
  with OK only once the catalogue has answered; then SYSTEM READY). The four public figures left the boot (they stay on
  the station boards under "Book by location", with their sources). Boot 2.6 s, card 1 s, glitch 0.32 s: the bar is
  usable at about 4 s (v36: about 9.4 s). Skippable; once per visit; reduced motion, Save-Data, 2g/3g and section links
  get the hero at once.
- The hero: the heading, one line, Campaign / Moment, the bar, two examples and one honesty line, beside a **flat
  preview screen** (on phones, above the words). The screen powers on like a tube, types the example once, then shows
  what the visitor types: the campaign design (the brand's words without the budget) or the chosen moment design. It
  is drawn by `public/journey/creative.js` (plain 2D canvas, the same module as the moment page), so the live preview
  of the old giant screen is kept without any 3D. A blinking caret follows the text (not with reduced motion).
- No "Illustrative 3D city" label, no drifting glyphs, no scroll pull-back.

**The 3D world page**
- "Explore 3D world" left the menu, the Try your ad page and the static copy. `/world` (and the static copy's
  `#world`) now opens the marketplace map. Removed: `app/components/site/WorldPage.tsx`, `app/components/CityJourney.tsx`,
  `app/components/site/HomeInventory.tsx` (the format and region cards only that page used; the marketplace filters
  cover both), and the city's files in `public/journey/` (scene, world, station, life, hero, fallback, stills, posters,
  site points, the Earth textures).
- Kept in `public/journey/`: `creative.js`, `realism.js` and `textures/` (the campaign studio's street uses them) and
  `data/coast.json` (the planner's map). The per-listing 3D tour, the campaign studio and the Metaverse Studio are
  unchanged.
- Unused share pictures that were frames of the city (`brand/instant-og.jpg`, `film/story-og.jpg`) were removed. The
  home page's share picture (`brand/admedia-og.jpg`) is a new frame of the v37 hero.

**Minimal content**
- No decorative glyphs in the sections (`site/Glyphs.tsx` keeps only the shared observer the client-logo row uses).
- Section sentences shortened (one sentence each). Past work now says "AD Media's own sites, photographed; not case
  studies."
- **Book a moment** is one band: the sample design large, "Book a moment", one line ("AD Media confirms the screen, the
  slot and the price.") and "All 32 digital screens". The three detailed screen cards left (the marketplace and the
  moment page list every screen).
- **The campaign planner** shows the total, the budget bar, the listings and the two actions; the map, the places with
  their public figures, "Ask about" and "How it picks" share one disclosure under the actions ("Map, places and how it
  picks"), opened for printing. Above phone width each listing is one compact row with its photo on the left. The
  sticky bar's button now says the same as the main action in the static copy ("Send for a quote").
- Page height (static copy): phone 7,780 px to 6,614 px; desktop 7,956 px to 7,003 px.

**Words elsewhere**: Credits (the opening; the station figures' sources only; the campaign studio), Terms (the 3D city
paragraphs; Updated line), the login page ("Back to the website"), page metadata, the static copy's About sheet and
licences (section 12).

## Measured (static copy, local server)

- End-to-end check (`scratch/v37/netlify-check.py`): 28/28 at 390 x 844 and at 1440 x 900: no 3D file and no frame on
  the home page; the preview shows the brand's words, not the budget; brief to plan within budget; the plan's
  disclosure opens the map and places; quote handed to WhatsApp; Instant in search mode; map from Book by location;
  `#world` opens the map; no 3D world in the menu; a return visit opens on the bar; no console errors.
- Phone, Fast 4G, CPU x4, gzip (`scratch/v35/review/measure_home.py`): 19 requests and 694 KB in the first 20 to 25 s
  (planner data and thumbnails included; v36: about 723 KB and 23); the first boot line about 0.5 s after the HTML;
  the bar usable at 4.2 s (4.8 s in a run that took screenshots). One long task over 200 ms, at start-up (app.js and the
  first render: 334 ms at CPU x4); after it the largest is 174 ms (the planner's first plan, after the opening). A run
  that took screenshots during the boot showed a 378 ms task at a capture; without captures there is none.
- Netlify folder: 938 files, 84 MB (v36: 975, 84.7 MB). Most of it is the catalogue's photographs (66 MB) and the
  brand film (12 MB).
- `tsc` clean; 153 tests (152 pass, 1 skipped); production build passes. ESLint: one finding on the hero (a state set
  in the layout effect that decides the opening before the first paint), the same pattern as v36.

## Static (Netlify) build notes

`demo37/build.mjs` (hero redirects without the frame; CityJourney entry removed), `build-frames.mjs` (rebuilds
`journey/` with the drawing module, the realism layer, textures and coast only; deletes `instant/`), `src/env.ts`
(`#world` and `/world` open the map, and the address is tidied to `#explore?view=map`), `src/main.tsx` (no WorldPage),
`src/index.html` (pre-paint "INSTANT OS v37"), `make-netlify.py` (no city frame, no instant headers, 404 sends `/world`
to the map). Build: `node build-frames.mjs && node build-tour.mjs && node build.mjs && cp src/index.html dist/index.html
&& python3 make-netlify.py <out>`.

## Not done or not checked

- Not tested on physical phones or in Safari (the tube curve is off on WebKit, as in v36).
- If the owner wants the 3D world back as an optional page, it is in the v36 source package.
