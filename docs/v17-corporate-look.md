# v17: a corporate look

AD Media found the v13 "Phygital Pop" look too playful ("looks very kiddish, make it like a corporate website", 19 November 2026). v17 replaces it with a calm, corporate design across the public site: home page, marketplace, site pages, plan page, policy pages, the 3D billboard studio and the 3D tour controls. Content, sections, features, the 3D city and the v15 scroll motion are unchanged.

## The look

- **Colour.** White and light-grey (`#f5f6fa`) sections, with two deep navy bands (`#131834`): "Stations and trains" and "On the ground", plus a navy footer. One accent, the red-orange of the AD MEDIA wordmark (`#e2462a`, hover `#c2381f`), used for headline emphasis, eyebrows and primary buttons. The logo's indigo (`#393185`) marks keyboard focus and form focus. Text is near-black navy (`#12162e`) with grey secondary text (`#5b6377`).
- **Type.** Manrope (800) for headings, DM Sans for text. Bricolage Grotesque and Baloo 2 are no longer loaded, so the page downloads two font families instead of four. Text sizes are raised to readable levels (body copy 15–16 px, small labels at least 11 px; several labels were 7–10 px).
- **Shapes.** Cards are white with a 1 px border, 12–16 px corners and soft shadows; buttons have 8 px corners; no black outlines, offset shadows, tilted badges, wavy section edges, doodles or animated train and taxi drawings.
- **Eyebrows.** Small capitals in the accent with a short rule before them, instead of yellow pills.
- **Product tags** on the "What we offer" photos stay large and readable (requested in v15): white capitals on a dark navy label with an accent edge. Listing status ("33 LISTED") is a soft accent chip.
- **Forms.** Fields are 16 px, which also stops iPhones zooming in when a field is tapped.
- **Wide screens.** The grey and navy bands now run edge to edge on screens wider than 1800 px (the v13 colour bands stopped short at the sides there, because a `border` reset cancelled the full-width background).

## Where it lives

- `app/corporate.css` (new): the whole look, one layer over the existing styles, every rule scoped to `html.corp`. The colours and fonts are tokens at the top of the file (`--c-accent`, `--c-navy`, `--c-ink`, …), so a brand adjustment is a one-line change.
- `app/layout.tsx`: imports `corporate.css` and sets `<html class="corp">`.
- `app/globals.css`: loads only DM Sans and Manrope.
- `app/motion.css`: the v15 scroll motion (blur-in headings, stacking offer cards on phones, sliding promise cards) restyled for the corporate cards and tags.
- Sections carry `tone-white`, `tone-soft` or `tone-navy` instead of the old colour and wave classes (`Landing.tsx`, `StationNetwork.tsx`, `RealInventory.tsx`, `JourneySteps.tsx`).
- `public/studio/index.html`: hotspots, labels and the reset button use thin borders and soft shadows.
- `public/tour/tour.css` (now loaded as `tour.css?v=17`): the 3D tour's controls lose their black outlines and offset shadows.
- Removed: `app/pop.css` and `app/components/PopDoodles.tsx` (the doodles and the running train/taxi). The v13 look is preserved in the v16 package if it is ever wanted again.

## Checked

TypeScript; 74 tests (including the supplied workbook); production build; scripted browser runs at desktop (14 steps) and phone (15 steps) sizes; no sideways scrolling at 360 and 390 px on the home page and marketplace; no console errors; screenshots of every home-page section at phone and desktop sizes, the hero over the 3D city, the 3D studio, and the marketplace, site, plan and policy pages. The signed-in client workspace keeps its own design.
