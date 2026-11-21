# v25 — Area knowledge on every listing, an evening city, campaign-only boards and a bug sweep (20 November 2026)

Request (08:27 IST): "Do not add real photo in chapter live it for market place let campaign creative has only placed / Want to update day section make it evening little dark blue sky make atmosphere build quality and all more realistic add atmosphere check shadow make it better / Find bug in entire website and give all before ending credit. / Add a every location resurch of hording area to get knowledge to clint / Tg daily avg tafic daily avg visibly / Near by area most croud resurch from web and place in short in every hording making one sec / Area - knowledge"

No Higgsfield credits were used in v25. The research used free web search and page reads only.

## 1. The 3D city shows campaign creatives only

- No real site photograph is placed on any board in any chapter. The boards carry the AD Media brand artwork and the three sample campaigns: "daybreak" (the hoardings chapter), "launch" and "living". Each is a still with a short film.
- The site photographs (and the AD Media portfolio photographs) stay in the marketplace. There, each listing shows its own photos with their source.
- Removed: `public/journey/site-photos.json`, the photo code in `world.js` and `fallback.js`, and the "sites" campaign.
- The chapters now run `brand → daybreak → launch → living → brand`.
- A test checks that the city has no site photographs and that the campaign files exist.
- Cache tags are bumped to `?v=25`.

## 2. Evening instead of day

- **Sun.** About 16° up (it was 28°) and warmer (`#ffc890`). Faces glow gold and shadows run long.
- **Fill and exposure.** A blue fill light (`#a9bde6`) tints the shade. Sky light is 0.42; exposure is 1.0.
- **Sky** (`evening` option in `realism.js`):
  - deeper blue overhead (`#163d80`);
  - the horizon is warm towards the sun and blue-grey away from it, with a faint pink band opposite the sun;
  - clouds have grey-blue bellies and gold edges on the sun's side.
- **Atmosphere.** The distance fades into a blue-grey evening haze (`#b3b5bf`, slightly denser).
- **Life in the scene.** A few rooms are already lit, and vehicle head and tail lights are on.
- **Shadows.** The sun's shadow map is 4096 px on the full tier; the lighter tier stays at 1024 px, drawn once. The bias is retuned for the lower sun.
- **Reflections.** These are lit from a lighter version of the sky, so surfaces keep their colour while the visible sky is evening.
- **Night.** The night view is unchanged.
- **Posters.** The two poster stills (wide and portrait) were re-rendered in the evening light.

## 3. Area knowledge on every listing

Every listing page has a new **Area knowledge** section after "The details". It covers:

- **Profile:** one line on the place.
- **Audience (TG):** who passes.
- **Daily traffic:** published figures. Each one shows its value, its own definition (passengers boarding, station footfall, or vehicles), its date, and a link to its source.
  - A figure for the wider road or line is marked "wider road or line, not this exact spot".
  - Where no figure is published, the card says so.
- **Daily visibility:** "Not measured". The card then lists the facts from the sheet (format, size, lighting, the sheet's traffic code) and says that measured impressions or dwell time are to be supplied by AD Media.
- **Crowd pullers nearby:** well-known public places. Those taken from AD Media's own site addresses are marked "per AD Media sheet".
- **Fine print:** researched on 20 Nov 2026; public estimates, not AD Media measurements; check distances on the map.

### Coverage and data

- **77 places** cover all **275 listings**:
  - trains by their line;
  - station media by their station;
  - roadside media by their area, with aliases such as "Chunnabhati" → Chunabhatti and "Vasai West Manikpur" → Vasai Road.
- Data: `app/data/area-knowledge.json`, built by `python3 scripts/make-area-knowledge.py app/data/area-knowledge.json`. It holds 31 sources, each with publisher, date and link.
- Lookup: `areaKeyFor()` in `app/components/market/model.ts`. Card: `AreaKnowledge.tsx`.
- Tests check that:
  - every bundled listing maps to a place;
  - every figure has a source with a link, a definition and a scope;
  - unknown places show no card.

### Main sources

- **Central Railway**
  - 38.4 lakh passengers a day across the suburban network, Apr–Dec 2024 (Mumbai Live).
  - Station footfall for 2017 (Mumbai Live).
  - Boarding per station from an RTI reply, Jan 2016 (Free Press Journal).
- **Western Railway**
  - 31 lakh commuters a day (Citizen Matters, Sep 2026).
  - Andheri 4,17,242, Borivali 4,54,412 and Bandra Terminus 40,023 average daily footfall (FPJ, May 2025).
  - Boarding per station from an RTI reply, Jan 2016 (published by RTI activist Anil Galgali).
- **Busiest stations**
  - CSMT 5.69 lakh and Churchgate 4.32 lakh daily footfall in Aug 2024 (Storyboard18).
  - Thane 6 lakh+ a day (Swarajya, May 2026).
  - Mulund 1.31 lakh a day (FPJ, Sep 2023).
  - Dombivli ~2.75 lakh daily footfall (FPJ, Jan 2023).
- **Mira Road and Bhayandar:** monthly station footfall before and after Metro Line 9 (FPJ, 2026).
- **Navi Mumbai**
  - Port line daily riders (FPJ, 2025).
  - Airoli and Vashi–Panvel figures (DNA, 2019).
  - Vashi station (DNA, 2014).
- **Roads**
  - Dahisar toll ~4 lakh vehicles a day, both ways (MSRDC via FPJ, Dec 2021).
  - Vashi toll 1–1.2 lakh a day (HT, Jun 2016).
  - Sion–Panvel Highway 1 lakh+ a day (HT, Aug 2016).
  - 28% of the ~6 lakh vehicles entering Mumbai come via Dahisar and 28% via Vashi (Together V Can, Dec 2018).
  - Mumbai–Nashik highway, Thane–Wadape segment, ~1.5 lakh vehicles a day (India Sea Trade News, Aug 2024).
  - Eastern Express Highway ~50,000 cars a day (Wikipedia, undated).
- **Without a count**
  - Kalyan–Shil Road: heavy vehicles were restricted as the jams grew (FPJ).
  - Rajnoli Naka on the Kalyan bypass: one of the area's major congestion points (FPJ).

### Limits, stated on the card

- Figures come from different years (2013–2026) and definitions. Boarding counts are lower than footfall. Monthly totals are shown as monthly totals.
- About 40 stations have no published station-level figure, and the card says so. Examples: Currey Road, Matunga, Vikhroli, Kharghar, Goregaon, Vile Parle.
- **Visibility is not measured anywhere in the catalogue, and no number was invented.** The card names what AD Media must supply.
- The meaning of the sheet's traffic codes (MT, ET) was not supplied, so they are shown as given.
- To update or add a place, edit `scripts/make-area-knowledge.py` (or the JSON directly) and rebuild. Keep the source id, date and link for each figure.

## 4. Bugs found and fixed

1. **Listing page on phones.** The view tabs (Photos, 3D tour, Photo mockup, Map, Street View) ran off the screen.
   - "Map" and "Street View" were hidden, and a chosen tab could sit out of sight.
   - Now all five fit on a phone, with short names (Photos, 3D, Mockup, Map, Street) and no icons.
   - The chosen tab scrolls into view, and each tab keeps its full accessible name.
2. **Listing view tabs and the keyboard.** The tabs did not follow the tab pattern.
   - Arrow keys now move between views, and Home and End jump to the first and last.
   - Only the chosen tab is in the Tab order.
3. **Evening water stripe.** With the lower sun, the city's baked long shadows (v21) reached across the sea as a hard-edged dark stripe in the near water.
   - Found with step-by-step render tests: fog, environment, sky light and shadow map each ruled out; the sun traced as the cause.
   - The baked shadows are now kept off the water.
4. **robots.txt was missing.** `/robots.txt` returned the 404 page.
   - Added. It keeps `/workspace`, `/login`, `/api/` and `/drive` out of search engines.
5. **Demo build.** The demo's frame build expected the removed photo paths (`/brand/*.webp`, `site-photos.json`). It was updated so the demo builds.
   - The demo checks now expect the daybreak creative and no site photos in the city.

### Checked and found clean

- **Pages crawled** on desktop (1366×900) and phone (390×844):
  - home, explore, plan, credits, privacy, terms, login, model;
  - one listing of each format (hoarding, digital, station, train, promotion space, street, new listing);
  - the admin workspace tabs (inventory, bookings, marketplace, cameras, enquiries) and the client workspace views.
- **What the crawl looked for:**
  - console errors and uncaught errors;
  - failed or 4xx/5xx requests and broken images;
  - sideways overflow;
  - buttons and links without a name, and images without alt;
  - duplicate ids, and the number of h1 headings.
- **Listing views.** All five listing views and the plan flow worked.
- **APIs.** Public APIs answer malformed JSON with 400 and unauthorised calls with 401.
- **Unknown codes.** An unknown listing code shows a clear "not listed" page.

### Messages that come from this test environment, not the site

- Google Fonts and map styles are blocked here: `ERR_TUNNEL_CONNECTION_FAILED`, and "The detailed map style could not be loaded".
- The browser stops the campaign films after reading their metadata (`ERR_ABORTED`, by design with `preload="metadata"`).

## 5. Files

### Site

- `app/components/market/AreaKnowledge.tsx` (new)
- `app/components/market/model.ts`
- `app/components/market/SitePage.tsx`
- `app/components/market/marketplace.css`
- `app/data/area-knowledge.json` (new)
- `public/robots.txt` (new)

### City

- `public/journey/world.js`, `fallback.js`, `scene.js`, `realism.js`
- `public/journey/index.html`
- `public/journey/poster-*.webp`
- `public/journey/README.md`
- `site-photos.json` (removed)
- `app/components/CityJourney.tsx`
- `public/studio/*` (tags only)

### Tests

- `tests/tour.test.mjs`
- `tests/market.test.mjs` (83 tests in all)

### Demo

- `build.mjs`, `build-frames.mjs`
- `sites-mode.mjs`, `home.mjs`, `area-check.mjs` (new)
- `dist/licenses.txt` (section 7, Area knowledge sources)

## 6. Checks run

- Type check: passed.
- Unit tests: 83 of 83 passed.
- Production build: passed.
- End-to-end, desktop: 14 of 14 passed.
- End-to-end, phone: 15 of 15 passed.
- Demo checks: sites mode, home on a phone, frame textures, studio frame, and Area knowledge on four listings.
- Evening stills: five chapters on desktop, plus phone and night views.
