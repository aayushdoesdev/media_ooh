# AD Media OOH v14 — a cleaner hero and a realistic 3D city

Date: 19 November 2026. Two changes to the home page hero, asked for together: take every circle, pill and control off the 3D city, and make the city look real (sky, buildings, cars, trees, roads). Everything else from v13 and earlier is kept.

## 1. Nothing over the city but the heading

Removed from the hero:

- the five chapter buttons (01–05) along the bottom;
- the daylight/evening, pause and reset-view buttons;
- the "On the billboards" creative dropdown;
- the "THE WORLD OF AD MEDIA" pill and the "Drag to look around" hint at the top;
- the "SCROLL TO EXPLORE" pill, the "Real sites. In the inventory below." line and the chapter caption card;
- the mustard ticket around the "illustrative" label.

What stays:

- **The heading card** for each chapter (eyebrow, headline, text, buttons). On phones it moves to the bottom of the screen and gets smaller: the paragraph is hidden there (it stays on larger screens and for screen readers), so the city and sky fill the top two-thirds.
- **One plain line** at the foot: "ILLUSTRATIVE 3D CITY · NOT A REAL SITE" and a small text button, "Pause motion" / "Play motion". The button keeps a way to stop the moving traffic and train (needed for accessibility, WCAG 2.2.2); it is plain underlined text, not a circle.
- **Navigation:** scrolling moves through the five chapters as before. Left/right arrow keys and Home/End still work when the scene is focused, Space still pauses, and a horizontal swipe on a phone still changes chapter. Dragging to look around still works on desktop.
- **Creatives on the billboards** now change with the chapter instead of a dropdown: the AD Media brand board, the real site photographs, the automotive film, the living film, then the site photographs again.

Evening mode has no button any more; its code is kept in the 3D frame, unused. Any removed control can be put back if wanted.

## 2. A realistic city

The 3D city is no longer a pale miniature on a plinth against a flat colour. It is the same invented district (coastal road, hoardings, bus shelter, suburban station and train, market, observation gate), rebuilt to look real and extended to the horizon. All of it is generated in the browser from code: no photos, scans, map tiles or AI images are downloaded.

| Part | What it looks like now |
|---|---|
| Sky | A sky shader with a blue gradient, drifting clouds, a sun glow and haze at the horizon. The same sky gives the reflections on glass, paint and water and soft light from above. Distant parts of the city fade into the haze. |
| Light | A warm sun from the side with soft shadows, sky light, filmic tone mapping. |
| Sea and coast | Rippled water with sky reflections, a concrete sea wall armoured with tetrapods, a paved promenade with a steel railing, and a lawn with coconut palms between the promenade and the road, running out of sight both ways. |
| Roads | Textured asphalt, dashed lane lines, edge lines, a raised median painted black and yellow with shrubs, black-and-yellow kerbs, paver footpaths, zebra crossings, twin-arm street lights. The access road and car park have their own kerbs, crossing and parking bays. |
| Buildings | Weathered plaster in varied colours, floor bands, windows with sunshades, window grills, balconies and AC units, ground-floor shutters, roof parapets, stair rooms and black water tanks. The market is a row of two-storey shophouses with glazed fronts, awnings and sign boards (the shop names are invented). |
| Station | Concrete platforms and apron, gravel ballast and concrete sleepers, corrugated canopies, painted-steel coaches. The north end is a terminus with buffer stops; the line runs on south out of sight. |
| Traffic | Cars, black-and-yellow taxis, auto-rickshaws and red city buses, keeping to the left lane by lane at steady speeds (they never pass through each other), plus parked cars and autos. |
| Trees | Leaf-card trees that shade like soft clumps, some flowering, coconut palms with drooping fronds, shrubs on the median and the lawn. |
| The city beyond | A street grid of blocks out to about a kilometre: mid-rise housing societies and newer glass towers (two facade styles), rows of buildings lining the main road, rooftop tanks and stair rooms, a few towers standing back in the haze. |

Every camera view now keeps the horizon in frame, so the sky is part of each chapter (the station chapter is a close side view along the platform and shows little sky). The views follow the same subjects as before: the city, the hoardings, the train, the station, the bigger picture.

## Performance and devices

- **Quality tiers.** Phones (width up to 700 px) and low-powered devices (4 cores or fewer, or 4 GB memory or less) get half-size textures, a 1024 px shadow map, fewer surrounding blocks, trees and vehicles, no clearcoat, and a lower pixel ratio. Desktops get 2048 px shadows and the full city. `?quality=low` or `?quality=high` on `/journey/index.html` forces a tier for checking.
- **Draw calls.** Repeated parts are instanced: one mesh per vehicle kind and material for the whole fleet, one for all surrounding blocks, one per tree part. Measured in the test browser: about 270–280 draw calls and 29 shader programs; about 340,000 triangles on the phone tier and 460,000 on the desktop tier, shadow pass included.
- **Start-up.** Building the city takes about half a second of script time in the test environment; textures are painted in the browser. The first frame then compiles shaders. This was measured only in a software renderer, not on real phones or graphics cards.
- **Fallback.** Devices without WebGL 2, or that lose the WebGL context, still get the illustrated SVG city (unchanged), now on a sky-coloured background.

## What is not claimed

- The city is still invented and still labelled "ILLUSTRATIVE 3D CITY · NOT A REAL SITE". No street, building, station, shop or site in it is a real place, and nothing in it is a statement of inventory, availability, audience or price.
- Photorealism is approached with real-time procedural models and materials, not captured data. A truly real Mumbai in 3D would need Google Photorealistic 3D Tiles (a Google Maps Platform key and its licence terms, not supplied) or a licensed capture; nothing like that is used or implied.
- No Higgsfield or other paid generation was used.

## Files

- `public/journey/realism.js` (new): sky, haze and reflections; painted textures; world-space texturing; land, sea, sea wall and tetrapods; the surrounding city and its facade atlas; trees; vehicles; quality tier.
- `public/journey/world.js`: rebuilt on the new materials; roads, promenade, lawn, buildings, market, billboards, bus shelter, traffic, views. Billboard media logic unchanged.
- `public/journey/station.js`: realistic materials when the new look is present; terminus buffer stops; the line runs on south; a plinth under the station hall.
- `public/journey/scene.js`: new lights, the sky instead of the chapter colour, a wider lens on portrait screens, phone framing for the card at the bottom, quality tiers, `?quality=` override.
- `public/journey/index.html`: version 14, sky-coloured background for the fallback.
- `app/components/CityJourney.tsx`: overlay controls removed; creatives by chapter; plain label and pause line; frame version 14.
- `app/components/city-journey.css`, `app/pop.css`: styles for the removed controls taken out; the plain line, the phone card at the bottom, the stage's sky gradient.

## Checks run

TypeScript, the 74 automated tests and the production build pass, also from the packaged ZIP. The site's browser journeys pass on desktop (14 of 14 steps) and phone (15 of 15), run with reduced motion because the test machine draws WebGL in software. The demo's home-page journey (12 steps) and its site-photo check pass. The city was rendered in headless Chrome (software WebGL) at desktop (1440 × 900) and phone (390 × 844) sizes for all five chapters, frame-only and on the full home page; no console errors. Not tested: physical phones and graphics cards, deployment.
