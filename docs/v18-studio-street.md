# v18: the campaign studio on a Mumbai road

Requested by AD Media on 19 November 2026 (15:40 IST): make the campaign studio section relatable, remove the "Honest by design" section, and make the 3D more realistic. Everything else from v17 is unchanged.

## The campaign studio section

**Copy that speaks to an advertiser.** The heading is now "See your ad on the road. Before you book it.", with the line "Try your own artwork on a hoarding beside a busy Mumbai road, by day and lit up at night, then plan where it should run." The four steps read:

| Step | Title | What it does |
|---|---|---|
| 01 Location — Pick the road | Choose where it is seen. | Wide view of the road and the hoarding; links to the media map. |
| 02 Creative — Try your artwork | Put your ad on the hoarding. | Face-on view; the link opens a file picker for the visitor's own artwork. |
| 03 Campaign — Plan it | Plan the whole campaign. | Eye-level view from the far footpath; links to the plan. |
| 04 Traffic — The view from the road | See it the way drivers do. | A driver's view rolling towards the hoarding; links to traffic insights (counts are context, not verified impressions). |

**"Your ad".** A new button beside the sample creatives (AD Media, Auto, Living) lets a visitor choose a PNG, JPG or WebP image (up to 25 MB). It is cropped to the 2:1 face and shown on the hoarding by day and lit up at night. The image is drawn in the visitor's browser only; nothing is uploaded or stored.

**Labels.** The stamp over the 3D view reads "ILLUSTRATIVE STREET · 3D PREVIEW", and the note under the copy says the street, traffic and structure are illustrative and that real sites differ.

## The 3D: from a studio floor to a street

`public/studio/studio.js` now builds a street around the same engineered hoarding, using the city's realism layer (`public/journey/realism.js`):

- sky with clouds and haze, sun and soft shadows, reflections from the sky;
- a six-lane road with lane markings, a median with painted black-and-yellow kerbs, shrubs and double-arm street lamps, footpaths with pavers, and a pipe railing along the hoarding's plot;
- Mumbai housing blocks behind the hoarding and across the road, and the city fading into the haze beyond;
- photo trees, palms and people (the cut-outs from v16), with some people walking;
- traffic in both directions (cars, kaali-peeli taxis, autos, buses and tempos), driving on the left;
- at night: lit windows, street lamps, the face lit up and its floodlights on.

The hoarding model is merged by material (a few draw calls instead of hundreds). Phones get fewer cars, people and blocks and a smaller shadow map, with ambient motion at about 30 frames a second. The hotspot for step 02 sits on the frame's corner so it never covers the artwork, and hotspots are smaller on phones.

`public/journey/realism.js` gains `addBlocks(root, lots)`, the block builder the city already used, now shared with the studio (the city is built exactly as before).

## Removed

The "Honest by design" section (how each figure is labelled). The labels themselves still appear wherever a figure is shown (for example "unconfirmed" in the marketplace).

## Versions

`studio.js?v=17` in `public/studio/index.html`; the city frame is now `index.html?v=17` / `scene.js?v=17` / `realism.js?v=17` / `world.js?v=17`.

## Checked

TypeScript; 74 tests (including the supplied workbook); production build; scripted browser runs at desktop (14 steps) and phone (15 steps) sizes; renders of the four studio views by day and night, with a test artwork uploaded through the page; the demo's home-page test (12 steps) and the demo studio frame. Frame rates on real phones were not measured (the browser here draws WebGL in software).
