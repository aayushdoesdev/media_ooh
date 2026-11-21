# v21 — a more realistic opening 3D city (20 November 2026)

Request (00:42 IST): "Make starting 3d model more realistic."

The opening view of the home page (the illustrative 3D city behind "Phygital outdoor. See the place before you book it.") was reviewed at desktop and phone size. What read as artificial: the surrounding buildings were plain boxes with one repeated window grid and no shadows, so the city looked flat; tall towers stood evenly everywhere like a wall; the sea was one saturated blue with a visible ripple pattern; the lawn was a bright game green; and soft, even light flattened everything. v21 works on each of these. It is still an illustrative city: no real place, site or inventory is shown or implied.

## What changed

**Light and colour** (`public/journey/scene.js`)
- A stronger late-afternoon sun (3.9, was 3.25) against less sky fill (hemisphere 0.32, was 0.5; fill light 0.18, was 0.35; sky reflections 0.55, was 0.8), so shade reads as shade.
- Khronos "PBR Neutral" tone mapping (exposure 0.95) instead of ACES: colours, including brand creatives on the hoardings, stay true instead of shifting warmer and more saturated.

**Long shadows across the city** (`public/journey/realism.js`, "long sun shadows")
- The surrounding buildings now cast sun shadows on the streets, on roofs and on the lower floors of their neighbours. Because the buildings are boxes and the sun does not move, the shadows are worked out once at load on the graphics card into a top-down "shadow height" map (about 1.1 m per pixel on desktop, 1.3 m on phones). Every lit material looks it up and takes the sun away below that height. Trees and people standing in a building's shadow are darker too.
- Cost: one small render at load (milliseconds on a graphics card) and one texture lookup per pixel. No extra shadow pass per frame.

**Buildings** (`realism.js`, facade atlas and `addBlocks`)
- Four facade styles instead of two: an older housing society (punched windows, sunshades, grills, AC units), a newer tower (ribbon glazing), a glass office tower and a balcony block (balcony slabs, railings, sliding doors, plants, washing). Taller buildings lean to towers and glass; each building keeps one style.
- Glass is smooth and reflects the sky (office glass more strongly); each window gets its own room (light or warm curtains, blinds, dim rooms); rain streaks and patchy plaster weather the walls; the foot of every wall is darker.
- Taller buildings may step back to a narrower crown; every roof edge has a cornice band 0.3 m below the parapet.
- Roofs vary: bare concrete, white waterproofing, an old brown coating or dark tar. Nearby roofs carry AC units and lift rooms, and some carry solar panels, alongside the black water tanks.
- Towers gather in a few clusters instead of standing evenly everywhere; nearer blocks stay mid-rise, so the skyline steps up with distance.

**Sea** (`realism.js`, `addGround`)
- A wave normal map with a fuller spectrum (64 waves), sampled at three scales running different ways, so no ripple pattern repeats; wind patches leave some stretches ruffled and some calm; the water calms with distance and mirrors the hazy sky towards the horizon.
- Turbid green-grey water near the sea wall and foam breaking on the tetrapods.
- On small screens the broad waves carry the texture where the fine ones would blur away.

**Lawn**: a muted olive after the monsoon, with dry and worn patches.

**Opening stills**: `public/journey/poster-wide.webp` (1600 x 916, 141 KB) and `poster-portrait.webp` (780 x 1560, 64 KB) re-rendered from the new city with `?poster`, so the first thing a visitor sees matches the 3D city that fades in.

**Campaign studio**: the studio's street uses the same buildings, so it gets the new facades and shadows too (`public/studio/studio.js` calls `look.applyCityShadows`). Its own light is unchanged.

**Cache tags**: the city, its stills and the studio move to `?v=21` together; a new test (`tests/tour.test.mjs`) fails if they ever disagree.

## Checked

- tsc; 76/76 tests (with the supplied workbook); build; e2e desktop 14/14 and phone 15/15.
- The five city views on desktop (1200 x 690, high) and the opening and hoardings views on a phone (390 x 780 at 2x, lighter tier); the home page's first seconds on desktop and phone (still, then the live city); the studio's four views. No console errors from the city or the studio.
- Drawing cost, measured with software rendering only (so as a comparison between versions, not a frame rate): about 5 to 10% more per frame than v20 on both tiers; draw calls 195 → 198 (desktop) and 199 → 202 (phone). The resolution governor from v19 still adapts to slower devices.
- The demo: home page journey on a phone (12/12, city renderer webgl, no problems), sites mode, city and studio frames.

## Not checked

Physical phones and graphics cards (frame rate, heat, battery); the page inside the real Claude viewer. Evening mode (still understood by the frame, not offered on the page) was not reviewed.
