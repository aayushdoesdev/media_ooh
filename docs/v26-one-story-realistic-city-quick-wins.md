# AD Media OOH v26 — one story on every board, a city that tells it, and the review's quick wins

Date: 20 November 2026. Built on v25 after a three-part review of the site (animation, design, content) and this
request: "Do and update. Do not change hoarding in all chapters, make it same story telling view. And make website look
realistic."

Read as: every board keeps AD Media's own story in all five chapters (no switching to the demo campaigns, and none of the
new chapter moments changes an ad); the city and the page should look more like a real Mumbai street, especially in the
close train and station shots. AD Media's approved headline and support line (18 Nov 2026) are unchanged.

## The opening 3D city

### One story on every board
- The boards no longer switch to the three demo campaigns (daybreak, aster, tideline) as the chapters change. Every
  hoarding, both bridge panels, the bus shelter and the platform panels keep AD Media's own lines in all five chapters.
  The sea-front digital screen still cycles its three AD Media lines every 6 seconds (a screen does that).
- The demo stills and films load only if something asks for them (`demoMedia()` in `world.js`); the home page no longer
  downloads them.

### Five shots, one subject each
| Chapter | Shot | Lens | Moment (no ad changes) |
|---|---|---|---|
| 0 The city | Unchanged opening view from the sea (the still matches it) | 42° | — |
| 1 Hoardings | Three-quarter view from over the coastal road; "MUMBAI LOOKS UP" fills about 40% of the frame width (it was about 2%) | 34° | — |
| 2 Local trains | From beside the line, looking along the platform | 40° | The local pulls in, braking from out of sight, and stops; its wraps read as it passes |
| 3 Stations | On the platform under the canopy, at eye level | 46° | The platform panels light up one after another |
| 4 The bigger picture | High over the whole district | 40° | Nightfall: the windows, street lamps and the sea-front necklace come up and the boards glow |

Longer lenses from further back look like photography rather than a game camera, and keep low-detail surfaces at a
distance. Moves between shots arc through set points (`via` in `world.js`) to clear the foot-over-bridge, the train and the
canopies. Shots and lenses live in `views` in `world.js`; `scene.js` eases between them.

### The train
- Five coaches (about 61 m; it was three, 36.5 m), with the three wrap designs repeated. It used to creep 16 m back and
  forth at walking pace; now the page drives it: it arrives as the camera reaches the platform, stands while you are on
  the platform, and pulls away south as the camera rises (`setStory` in `station.js`).

### Night as a level
- Night is now a level from 0 (the early evening) to 1 (after dark) instead of a switch, through the sky shader, the haze,
  the lights, the windows, the lamps (with their glows and reflections), the boats, the airship and the boards. The Night
  view button eases the city into night over about a second and a half instead of cutting; the last chapter uses the same
  path for its nightfall, and the chapter card turns to its night glass with it.

### Pacing, the card and the rail (`CityJourney.tsx`)
- A story timeline: each chapter holds (the camera rests, the card can be read), then moves on; the last chapter holds
  longest while the lights come on. The section is a little longer: 5.4 screen heights (was 5) and 5 on phones (was 4.7).
- The card fades out and back in at the middle of each camera move (it used to cut, with the camera at full speed).
- A five-step chapter rail at the top of the card fills as you scroll; each step jumps to its chapter. A "Skip the tour"
  link goes straight to what follows the city (bottom right; top right on phones).
- Reduced motion: the camera cuts between shots, with a brief dim across the cut, instead of flying with the scroll; the
  moments show their end state.
- Phones load the live city once the page has settled (or at the first touch or scroll); the opening still shows until
  then. The illustrated fallback loads only when it is needed.
- A soft vignette, and on larger screens a light film grain, over the city (plain alpha, no blend mode).
- The honesty line and its controls are 12 px (were 10 px, and 8.5 px on phones) with 44 px tap targets.
- Copy. Chapter 0 keeps the approved headline and support line; its eyebrow reads "OUTDOOR MEDIA · MUMBAI & MMR"; the
  support line now shows on phones too; its buttons read "Explore 275 sites" (a live count) and "Share a brief".
  Chapter 1 no longer says "Change the creative"; chapter 2 links to train media in the marketplace; chapter 3 names the
  live number of stations; chapter 4 reads "Day or night. One plan, every format."
- The v13 chapter tones, no longer painted anywhere but still recalculated on every scroll frame, are gone.

### Fixed
- After a lost WebGL context the city never showed its illustrated fallback: `world.dispose()` still referred to the
  site-photograph list removed in v25 (`siteMaps`).

## The home page (`Landing.tsx` and friends)
- **Proof strip** under the city: 275 listed media · 63 stations with media · 256 with a published rate · 201 with a site
  photograph, live from the marketplace (two new totals, `rated` and `photographed`, in `/api/marketplace/stations`),
  then the client logos in one tone. These are counts of AD Media's own listings, not audience figures.
- **Offer cards:** real site photographs for bus shelters (Thane station, `bqs-s03`) and ATL & BTL (a run of event banners
  on a station platform, `station-s120`) replace the two AI concept images. The number badge and the provenance pill
  left the photo; provenance is a caption under it, and the listing count reads as a link.
- **Copy:** train and street media are listed now, so the services intro, FAQ 2 and 6 and the About text say so; the
  second promise reads "Know the rate and the dates"; the camera-dashboard question left the home-page FAQ; the "no
  live train information" lines are gone; the contact block leads with "Tell us who you want to reach. We'll find where."
- **How it works:** four steps as things stand today (two you take on the site, two the team takes with you) instead of
  seven, four of which were partly or wholly planned.
- **Stations and trains:** each rail line folds; the first opens by itself on larger screens. The "Planned" line under the
  train panel is gone.
- "On the ground" (its photographs repeated the offer cards) and the client-workspace teaser left the home page; Client
  login stays in the header and the footer.
- Navigation: Explore sites · What we offer · Stations and trains · How it works · Try your ad.
- Page title and description in the words buyers search for: "Hoardings, Station & Train Ads in Mumbai | AD Media OOH".
- Section headings rise in once as they scroll into view (the two v15 headings keep their word-by-word blur).
- Length (measured): about 16.5 screens on a 1440 × 900 desktop and 25 on a 390 × 844 phone, from about 19 and 30.

## Look and accessibility (`app/v26.css`)
- Buttons and small red text use the darker red already in the palette (`#c2381f`): white on it is 5.4:1, while the brand
  red `#e2462a` was 4.1:1 and failed WCAG AA for small text. Large headings keep the brand red. Faint grey text is
  `#666e82` (5.1:1, was 3.3:1); form fields have a visible border (3.1:1, was 1.5:1); one focus colour everywhere.
- No label under 12 px (the logo-strip label was 6–8 px); studio controls are 44 px on phones.
- Photographs: burnt-in camera date stamps were painted out of 31 site photographs and a phone-camera watermark was
  cropped off the first marketplace photograph (its mockup corner marks were rescaled). Stamps over people, vehicles or
  signs were left as supplied. Details: `public/inventory/photos/SOURCES.txt`.

## Campaign studio
- The driver's view (step 4) keeps the hoarding in sight for the whole drive: the near verge is clear of trees from
  x = −118 (was −64), and the drive holds 4 s on the hoarding before it starts again (was 2.2 s).
- The step tabs lost their ↗ icons (they change the view; they do not open pages); the copy fades in with each step.

## Marketplace
- Phones: the rate, size, lighting and "Check dates & get a quote" come straight after the photographs (they were at the
  foot of a page about 7,400 px long). The side card still follows further down.
- "Book / request a quote" now reads "Check dates & get a quote" ("Get a quote" in the sticky bar): nothing books online.
  The plan page's enquiry heading reads the same.
- The sheet's traffic code is hidden until AD Media supplies its legend; "to be supplied by AD Media" became "Not measured
  yet. Ask the team for any count or audit for this site."

## Files
- City: `public/journey/scene.js`, `world.js`, `station.js`, `realism.js`, `life.js`, `index.html` (cache tags v26),
  `README.md`. The opening stills are unchanged: the opening view is the same (only their cache tag moved to v26).
- Page: `app/components/CityJourney.tsx`, `Landing.tsx`, `JourneySteps.tsx`, `StationNetwork.tsx`, `Motion.tsx`,
  `app/v26.css` (new, loaded in `app/layout.tsx`), `app/page.tsx` and `app/layout.tsx` (metadata).
- Data: `app/lib/marketplace.ts` (two totals), `app/data/photo-quads.json` (one photograph's marks),
  `public/inventory/photos/*` (31 cleaned, 1 cropped; their 600 and 800 px copies).
- Marketplace: `app/components/market/SitePage.tsx`, `AreaKnowledge.tsx`. Studio: `public/studio/studio.js`.
- Tests: `tests/tour.test.mjs` (the board test now checks the single story; a new test covers the train, the panels and
  the nightfall), `tests/backend.test.mjs` (the two new totals).

## Checks run
- TypeScript; 84 automated tests (83 pass; 1 is skipped as before, because the original workbook is not in the package);
  the production build.
- Scripted renders in headless Chrome (software WebGL) of all five shots, the nightfall and the page around them at
  1440 × 900 and 390 × 844, every home-page section and a listing page on a phone.

## Not tested
- Physical phones and real graphics chips. The 3D frame is same-origin and shares the page's main thread; on a mid-range
  Android, check that the chapter card keeps up with the scroll.
- Deployment.

## After deploying
- Nothing to import. The city's files carry the v26 cache tag.

## For AD Media to decide or supply
- The approved headline and support line are unchanged. The support line still promises "Understand the audience
  potential", which the site cannot show yet (no audience data); the About section now says "Know the rate and the dates".
- Case studies (three), client quotes, company facts (year founded, campaigns run), and confirmation of every logo.
- A photo shoot of the top 12–15 sites (eye level, golden and blue hour) would lift the site more than any other change.
- The AD Media airship is the one element of the city that is not realistic; it stays because it was asked for in v24.
