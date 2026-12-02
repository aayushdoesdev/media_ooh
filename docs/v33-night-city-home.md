# v33 — the home page opens with the 3D city at night, and stays short

30 November 2026. Follows v32 (the format counts, the regions, the call-back form and WhatsApp).

## What was asked

After v32, the owner asked for the home page to work like the live link (add-media-ooh.netlify.app, which still
runs v29: the scroll-driven 3D city on the home page), with a better and more minimal landing page:

- remove the six-scene story ("scene 1 to 6");
- at the home page, place the 3D city so that scrolling goes down into it, **at night only**;
- have five agents review the animation and the content, research what works best and the best skill for it, and
  make it very impressive;
- keep the landing page minimal, with to-the-point direction.

The v32 dark site stayed the base (the v29 light site was only used as a reference for the scroll journey).

## The five reviews

Five agents reviewed the work in parallel on 30 November. What each found, and what was done with it:

1. **Animation review.** The opening view works; after it the camera went down and then climbed back to a high
   view that repeated the opening. 57% of the scroll was holds where the camera stood still. Some shots were badly
   framed (empty sky, a bus shelter off the frame, a platform panel cut off). The loading stills were daylight, so
   a day city flashed before the night one. **Done:** a new flight forward and down that never climbs back (below),
   shorter holds with a slow drift, night stills and posters, a fade into the next section.
2. **Night look review.** It found a bug: when the city opened after dark, a frame drawn while the city was still
   being built marked night as applied, and the city then stayed in evening light. It also proposed a night grade.
   **Done:** the bug fix, denser night haze, a narrower warm horizon and a moon with a halo, varied window lights,
   cars no longer lit from inside, stronger head and tail lights, a glow round each lit board, and on larger
   screens bloom with a film-like grade and vignette.
3. **Skills research.** Keep the page's own scroll with a sticky stage and the city in its frame (no smooth-scroll
   library); cut the holds and keep the camera moving in them; start the city at night from its first frame. Best
   skill: scroll-3d-world (with cinematic-scroll and threejs-webgl). **Done**, as above.
4. **Landing content review.** After the city, only four short sections: what is real, formats, areas, call-back.
   Drop the second block of numbers, the per-tile and per-card quote buttons and the footnote; use the marketplace's
   own family counts so the six add up to the total. **Done.**
5. **Performance and accessibility review.** **Done:** night posters; module preloads in the city frame; phones
   draw without MSAA on 2x screens, with plain PCF shadows and at most 1.5 device pixels; data saving or a slow
   connection keeps the city from loading on larger screens too (the opening still stays); "Skip the tour" is the
   first stop in the city and jumps at once; the chapter buttons keep their names on phones; one stable top
   heading; arrow keys no longer pull the page back to the city after scrolling past it; the city frame is hidden
   from screen readers and takes no pointer input on the home page; a denser night card for AA contrast; a shorter
   tour (about 3.3 screens of scrolling, was 4). In the Netlify copy: a cache rule for vendor/ and a preload of the
   night still before the page's script. **Not done** (left for later): phones showing stills by default and the
   live city only on capable phones (the current rule stays: the live city loads at the first touch or after a
   pause, and gives way to the stills if the phone cannot keep up); yielding inside the city's build steps; smaller
   textures; drawing the shadow map once at night (moving traffic would leave its shadows behind).

## The home page now, in order

1. **The 3D city at night** (`CityJourney nightOnly`). It opens on a night still and the city takes over when it has
   drawn its first frame. Scrolling flies through five views, each with its card:
   - **The city** from the sea: the approved headline and line; "Explore 275 sites" and "Get a quote" (to the
     call-back form).
   - **01 / Hoardings & screens**: "Big canvas. Bigger presence." 33 hoardings and 32 digital screens, listed today.
     "Explore hoardings", "Try your ad".
   - **02 / Bus shelters & street**: "Every wait is a view." (the bus shelter board's own line). 24 bus shelters and
     street media, at eye level. "See 24 street media".
   - **03 / Local trains**: "The city moves. Move with it." "See 8 train media".
   - **04 / Station media**: "Next stop. Your brand." Boards, screens and promotion spaces at 63 stations.
     "Find your station", "Get a quote".

   At the end of the last view the city fades to black while the next section rises over it.
2. **"That city is an illustration. These sites are real."** Four live counts (275 media listed, 63 railway stations
   with media, 256 with a published monthly rate, 201 with a site photograph), the client logos and
   "Explore 275 sites". This is where "Skip the tour" lands.
3. **"Find media by format."** Six tiles, one link each, with the marketplace's family counts: hoardings 33,
   digital screens 32, station media 136, train media 8, bus shelters & street 24, promotion spaces 42 (they add up
   to 275). Each opens the marketplace on that family. The station tile's photograph is now one without a camera
   date stamp.
4. **"Find media by area."** A card for each region with 10 or more listings (Mumbai 121, Thane – Kalyan 84,
   Navi Mumbai 53), with photographs of listed sites (one on phones), the count, the places with the most listings
   and "View N sites". Smaller regions are listed under "Also listed".
5. **The call-back form** beside the phone, WhatsApp and email, with "Share the full brief" one link away.

The WhatsApp button stays on every public page; it keeps out of the way while the city is on screen.

All counts above are from 30 November and come live from the marketplace when the page loads.

## The flight (public/journey/world.js)

Five shots, one flight forward and down. Positions and targets in metres:

| View | Camera | Looks at | Lens | Notes |
|---|---|---|---|---|
| 0 the city from the sea | -170, 40, 172 | 2, 16, -6 | 42° | lower and level than before; airship and moon in frame on phones |
| 1 the hoarding | -50, 14, 52 | -24, 12, 12 | 36° | arcs on through 12, 5, 40, under the foot-over-bridge |
| 2 the bus shelter | 8.6, 1.8, 9.5 | 5.5, 3.2, -12 | 44° | eye level |
| 3 the local pulls in | 19, 4.5, 6 | 31, 2.6, -20 | 40° | arcs through 30, 9, 18 onto the platform |
| 4 the platform | 38.4, 2.9, 13.5 | 44.6, 2, -8 | 46° | the panels light; the train leaves |

While a view holds, the camera drifts slowly closer and a little round its subject (`drift` in world.js, `dwell`
sent by the page, applied in scene.js), and the drift fades out along the next move, so every bit of scrolling
moves the picture. The timeline (CityJourney.tsx): holds .30/.35/.35/.40/.65 and moves .80/.75/.55/.45 of the 4.6
shares. The train arrives between the street and the platform views, the platform panels light as the camera steps
onto the platform, the train leaves early in the last hold, then the city fades out (`--city-out`). On the 3D
world page, which still starts by day and keeps its Night view button, the city's lights come on in the last hold.

Format tags while a view holds: Hoarding, Digital screen, Foot-over-bridge and Station & trains over the city;
Hoarding at the hoarding; Bus shelter; Train wrap; Platform panel.

## The night look

- `scene.js`: night counts as applied only once it has reached the city (the bug above); the frame's page is dark
  before the first picture (`index.html`, `?night`).
- `realism.js`: night haze .0028 (the far city becomes silhouettes against the warm horizon); a narrower warm band
  and a larger moon with a halo; each building lights its own share of rooms (30 to 75%) in warm, neutral or cool
  light; window panes lit one by one; vehicle cabins no longer glow; head lights 7 and tail lights 6 at night.
- `world.js`: a soft glow round each lit board, in the board's own colours, fading with distance and into the haze
  (one quad per board, night only, on phones too).
- `scene.js`, larger screens only: the city is drawn into an HDR target, its bright parts are blurred at half and an
  eighth of the size and added back, then one pass tone-maps it with the same Neutral curve, grades it (a little
  contrast and colour, blue shadows, warm highlights) and darkens the corners. Every part scales with the night
  level. If the machine cannot keep up (the resolution governor steps down), the bloom is switched off first.
  `?nopost` turns it off for checks.

## Pictures

- `public/journey/poster-wide-n.webp` (1600 × 916, 64 KB): the night opening view with bloom, shown on larger
  screens while the city loads.
- `still-0n` … `still-4n` (721 × 1346): the five night views for phones (the opening still on phones is
  `still-0n`).
- Re-rendered for the new flight, for the 3D world page: `poster-wide.webp`, `poster-portrait.webp` (the same as
  `still-0.webp`), `still-0` … `still-4`.
- Renderers, against a running site: `scripts/city-stills.py <base> <out> 412x769 1.75` (the phone stills, day and
  night) and `scripts/city-poster.py <base> <out.webp> 1600x916 high 1` (the night poster; `0` for the day one).

## Removed

- `app/components/site/FilmHero.tsx` and `StoryScroll.tsx`.
- `public/film/story-1600.mp4`, `story-720.mp4`, `story-poster.webp`, `story-poster-sq.webp` and the six scene clips
  with their stills (`scene-1` … `scene-6`, wide and square). The brand film stays on the About page;
  `story-og.jpg` stays as the picture for shared links.
- The second block of numbers on the home page, the quote buttons on the format tiles and region cards, the format
  footnote, and the region cards' format mix and photo notes.
- The "#journey" redirect (the home page has the city again).

## Release tag

Every city and campaign studio file now carries `?v=33` (the frame, its modules, its textures and stills, the studio
frame and studio.js, which shares realism.js), so a release never mixes new pages with old cached city scripts.

## Checked

- `npx tsc --noEmit`; `npm test`: 92 tests, 91 pass and 1 is skipped (it runs only when AD_MEDIA_TEST_WORKBOOK
  points to AD Media's original inventory workbook); `npm run build`. The same three were run again on the unpacked source ZIP.
- Browser check of the site (`v33-e2e.mjs`): 22 of 22 steps on desktop and on a phone-sized screen.
- The static copy: 15 of 15 steps on the strict local stand-in host and 16 of 16 on the Netlify folder, on desktop
  and phone sizes.
- Screens of every view, the hand-off and the sections, on desktop (1440 × 900) and phone (390 × 844).

## Limits

- The city is illustrative. It is not a map of AD Media sites, and its boards carry AD Media's own lines.
- This machine has no GPU and two cores, so here the live city ran at its lighter tier (no bloom). The bloom and
  grade were seen in the rendered poster; a desktop with more than four cores and more than 4 GB of memory gets
  them live. On a weaker desktop the live city draws without bloom, so it looks slightly flatter than its opening
  still when it takes over.
- Not tested on physical phones or in Safari.

## For AD Media

- One listing's region reads "VASAI" while six read "VASAI - VIRAR"; if they are the same region, correcting it in
  the catalogue merges them on the home page.
- 74 listings still wait for a photograph.
- There are still no testimonials or case studies on the site; the client logos are a listing, not an endorsement.
