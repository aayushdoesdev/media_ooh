# v38: the opening film is back, a better logo entry, a clean hero and a fully animated page (1 December 2026)

The owner's note on the live v36 (12:14): **"Add this animation which u have removed and logo entry animation more
better. Give me best version. Fully animated"**, then the choice **"Animation wapas, hero clean"**: bring back v36's
opening (boot, card, glitch, the glyph film), make AD Media's logo build itself better, and once the film ends keep the
hero as clean as v37's. The 3D world page stays removed; every other v37 feature is kept. Nothing is invented; the film
is labelled "Illustrative"; nothing is booked online.

## What changed

**The opening (v36's film, restored and tightened)**
- `public/instant/` is back (`index.html`, `film.js`, `mark.js`, `stills/`), addressed `?v=38`. The contract between the
  page and the frame is v36's (`docs/v36-hero.md`): `ad-hero` actions (creative, start, skip, pause, resume, view,
  scroll) and `ad-hero-state` phases (loading, intro, ready, fallback). Same origin only.
- The boot (2.6 s, "INSTANT OS v38") has one more true line: `OPENING FILM (ILLUSTRATIVE)`, which blinks while the film
  loads and says OK only once it is ready (OFF if WebGL2 is missing). Then the broadcast card (0.9 s; AD Media's eight
  colours, the catalogue's own counts), the glitch (0.32 s) and the film (6 s).

**The logo's entry ("more better")**
- AD Media's "AD" mark (2,300 cells sampled from `public/brand/admedia-logo.png`) now **builds itself** in the first
  1.55 s while the camera hardly moves: a dark imprint of the mark stands against the lit city from the first frame;
  cells appear near the edges of the picture in turn, A before D with a little scatter, and spiral in as small, dim
  amber sparks that tumble and brighten as they near their place; each **flashes white as it locks**, then shows its
  own colour. One glitch pulse marks the finished logo, a band of light sweeps across it, and the camera flies through
  the D's counter into the glyph city (v36's path: towers, hoardings, the promenade, the sea wall, the giant screen).
- A skip glides to the end within a second with the logo whole.

**The hero after the film ("hero clean")**
- When the camera has landed on the giant screen (held 0.65 s), the page takes over: the flat preview screen starts
  exactly where the giant screen is in the picture (measured from the corners the frame reports) and settles into its
  place over 0.9 s while the city fades out. Then the frame is **removed from the page** (no WebGL left running): the
  hero is v37's clean one, the heading, one line, Campaign / Moment, the bar, two examples, one honesty line and the
  flat screen showing the visitor's words.
- The bar is usable from 72% of the film (about 8.3 s after the page starts on a fast connection) and always within
  10 s; Skip is there from the first paint.
- A repeat visit in the same session, reduced motion, Save-Data, 2g/3g, a link to a section or no WebGL2 get the clean
  hero at once, and **no 3D code is fetched**; the flat screen powers on like a tube instead.
- The header's logo lights up (bright, then its own colours) as the hero opens.

**The rest of the page, animated once**
- Each section comes in once as it reaches the screen: the heading rises out of a mask, the kicker's line draws, the
  side text and the content rise in; station boards and past-work photographs arrive one after another.
  Transforms, opacity and clip-path only (nothing changes size, so nothing shifts).
- Figures decode as they come on screen (the catalogue counts and the station figures): the digits run for 0.76 s and
  settle on the true value; screen readers get the true value only.
- The "Book a moment" design types its message once when it reaches the screen.
- The glyph motif is back in the sections: decoration only, stopped off screen.
- Reduced motion: no entrances, no decoding, no typing, no glyphs; everything is simply there.

## Files

- `public/instant/film.js` (logo build: `TIME.build`, `buildAt`, `arrival`, `uBuild`/`uGhost`/`uFrom` in the mark
  shader, the ghost pass, the lock flash), `public/instant/index.html` (`?v=38`).
- `app/components/instant/InstantHero.tsx` (film, then handoff `wait` / `go` / `done`; `data-entry` film or plain),
  `app/instant-hero.css` (the frame block, the handoff and the plain power-on).
- `app/components/site/Decode.tsx` (new), `app/components/Landing.tsx` (entrances, typing, glyphs, decoding),
  `app/instant.css` (entrance block, logo light-up, glyphs).
- Tests: `tests/instant-hero.test.mjs`, `tests/home-v35.test.mjs`, `tests/instant.test.mjs`.

## Measured (static copy, local server)

- End-to-end check (`scratch/v38/netlify-check.py`): 41/41 at 390 x 844 and at 1440 x 900: the boot names the film as
  illustrative; card, film (labelled), bar, header logo light-up; after the film the frame is removed; only the film's
  own three files are fetched (no 3D city, no library); sections come in as they reach the screen and the station
  figures settle on their true values; brief to plan within budget; quote handed to WhatsApp; Instant in search mode;
  the map from Book by location; `#world` opens the map; a return visit opens on the bar and loads no film; reduced
  motion gets the clean hero at once, no film, no entrances; no console errors.
- Phone, Fast 4G, CPU x4, gzip, browser cache off (`scratch/v35/review/measure_home.py`): 26 requests and 873 KB in the
  first 22 s (with the cache off the frame's three fonts and the drawing module are fetched a second time, about
  140 KB; on a real visit they come from the browser's cache). The first boot line about 0.5 s after the HTML; the
  film starts at 4.6 s; the bar is usable at 9.4 s (10.0 s before the bar was moved to 72% of the film). One long task
  over 200 ms, at start-up (app.js and the first render, 438 ms at CPU x4); after it the largest is 153 ms.
- The film's frame: 34 KB gzipped (film.js 27.6 KB, index.html 5.2 KB, mark.js 0.8 KB), fetched only when the film
  plays.
- Netlify folder: 944 files, 84 MB (v37: 938). AI-ready package: 947 files; with no key Instant says it is in search
  mode and answers from the catalogue.
- `tsc` clean; 157 tests (156 pass, 1 skipped); production build passes. ESLint: one finding on the hero (the state
  set in the layout effect that decides the opening before the first paint), as in v36 and v37.

## Static (Netlify) build notes

`demo38/build-frames.mjs` copies `instant/` again (messages to `'*'`, checked by their source window), `build.mjs`
re-points the hero's frame address (`instant/index.html?v=38`) and its messages, `src/index.html` (pre-paint
"INSTANT OS v38"), `make-netlify.py` (cache header for `/instant/stills/*`), `src/main.tsx` (About sheet), licences
section 12. Build: `node build-frames.mjs && node build-tour.mjs && node build.mjs && cp src/index.html
dist/index.html && python3 make-netlify.py <out>`.

## Not done or not checked

- Not tested on physical phones or in Safari (the tube curve stays off on WebKit, as in v36).
- The 3D world page is not back (the owner kept it removed); it is in the v36 source package.
