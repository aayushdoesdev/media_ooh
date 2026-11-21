# v27 — smaller card, lighter and sharper city on phones

21 November 2026. Follows v26 (one story, realistic city, quick wins). Asked for after the v26 static copy was
put on Netlify and opened on a phone: the card was too big, there were bugs, and the 3D city lagged.

Unchanged on purpose: the approved opening headline and support line (18 November 2026), and every board's own
AD Media line in all five chapters. No chapter moment changes an ad.

## What changed

### The chapter card (`app/v27.css`, `app/components/CityJourney.tsx`)
- Phones: the card is about 186 px tall on a 412 px wide screen (199 px in the opening chapter). It was about
  248 px, over a third of the stage. Smaller heading, one short line of copy per chapter (`short` in `CHAPTERS`;
  the opening chapter keeps its approved line), 40 px buttons with a 46 px touch area.
- Phones: the card is a solid frosted panel. The live blur of the city behind it is gone there, because the
  browser redrew that blur on every frame of the moving city. Larger screens keep the glass card, slightly
  smaller (33 % wide, was 35 %).
- The card's lines rise in one after another at each chapter change. A small SCROLL cue shows in the first card
  until the visitor scrolls.
- Calls to action from the content review: chapter 3 is "Find your station", chapter 4 is "Start your plan".

### Phone bugs fixed
- A host badge at the bottom right (Netlify's free plan adds "Powered by Netlify") covered Night and Pause and
  the end of the label. Night and Pause are now pills at the top left, Skip the tour is a pill at the top right
  on every screen, and the label sits bottom left in two short lines. Nothing of ours is in that corner. The
  badge itself is Netlify's and is left alone (it is switched off in the project's settings).
- When the browser's address bar slid away, a strip of page showed under the city. The stage is now as tall as
  the screen with the bar hidden (`100lvh`), the card and label ride above the bar (`--city-bar`), and the 3D
  picture is never resized by it.
- Scrolling before the 3D city had loaded left the opening picture under a card that had moved on. Phones now
  have a still of every chapter (below).
- The page and the city scripts carry one cache tag again (`?v=27`), including the studio.

### Stills on phones (`public/journey/still-*.webp`, `tools`: see "Rebuilding the stills")
- Ten stills, 721 × 1346, 35 to 73 KB each: the five chapter shots by day and by night, drawn from the phone
  version of the live city so the swap to live 3D lines up.
- They show at once, cross-fade as the visitor scrolls (with a slight push in), and fade out when the live city
  has drawn its first frame. Only the stills near the chapter in view are loaded.
- Stills only, with a "Live 3D" button to load the city anyway: reduced motion, data saving on, a 2G or 3G
  connection, or under 4 GB of memory. Also when the city reports that the phone cannot hold about 20 frames a
  second at its lowest resolution (`ad-journey-strained`), and when the phone has no 3D at all.

### The city on phones (`public/journey/*.js`)
- Sky light from a formula (`liteSky` in `realism.js`): on phones the sky's light and reflections no longer
  come from a prefiltered sky map read several times per pixel. The formula was fitted to that map at every
  roughness. Mean difference between the two renders: about 0.5 of 255 per channel across the five shots. Clouds
  no longer appear in reflections on phones. `?sky=map` restores the map for comparison.
- Resolution: up to 2× the screen's points where the phone keeps up (was 1.5×), 1.5× to start on stronger
  phones, 28 % coarser only while the camera travels. The governor no longer climbs back to a resolution that
  just proved too much.
- Loading: the city is put together in three steps that each wait for a pause in scrolling; photo textures start
  as flat colour and sharpen as they arrive.
- Detail phones cannot show is not built there (rail fastenings, tactile studs, 3 cm grill bars, half the roof
  rafters): 336,000 triangles in the opening shot became 263,000.
- Sharper where it shows: the facade, asphalt and paver photos load at full size on phones, the train wrap is
  drawn at 2048 px, the sun's shadow map is 2048 px.
- Format tags: small labels (Hoarding, Digital screen, Foot-over-bridge, Station & trains, Bus shelter, Train
  wrap, Platform panel) appear over the picture while a shot holds. The page tells the city where its card and
  buttons are (`clear` in the state message) and tags keep out of those areas.
- The station shot rides higher on phones (`lift` per shot in `world.js`) so the platform panel clears the card.

## Measured (software rendering, phone tier, 412 × 713; only the ratios mean anything)

| Shot | v26 frame | v27 frame | Change |
|---|---|---|---|
| 0 The city | 2007 ms | 1074 ms | −46 % |
| 1 Hoardings | 1127 ms | 643 ms | −43 % |
| 2 Trains | 2487 ms | 1250 ms | −50 % |
| 3 Stations | 3192 ms | 1328 ms | −58 % |
| 4 Plan, night | 2238 ms | 1159 ms | −48 % |

Draw calls are unchanged (150 to 213 by shot). Merging them further is the next saving and is not done here.

## Not tested
- Physical phones. Frame times above are from software rendering on a server; the address-bar fix (`lvh`, `dvh`)
  cannot be exercised in a headless browser and was reasoned from the units' definitions.
- Safari on iOS.

## Rebuilding the stills
With the site's `public` folder served locally (any static server):
`python3 -I stills.py http://127.0.0.1:<port> <out> 412x769 1.75`, then copy `still-*.webp` to
`public/journey/` and `still-0.webp` over `public/journey/poster-portrait.webp`. The script opens
`/journey/index.html?debug&settled&quality=low&still` and sets each chapter through `window.__city.set`.
