# public/journey: shared drawing code (v37)

Since v37 the 3D city is gone from the website (owner, 1 Dec 2026: "More better minimalist content remove 3d city"):
the home page's glyph city (public/instant) and the "Explore 3D world" page (the city in this folder: scene.js,
world.js, station.js, life.js, hero.js, fallback.js and their stills) were removed. Old /world links land on the
marketplace map. What stays here is shared by other parts of the site:

- `creative.js`: draws a design (the campaign design and the four moment designs) on a flat canvas. Used by the home
  page's preview screen, the moment booking page, the home page's "Book a moment" band and the request tracker
  (app/components/instant/CreativeCanvas.tsx). No 3D code.
- `realism.js` and `textures/`: the realism layer (sky, haze, buildings, trees, people, traffic) used by the
  "Try your ad" studio (public/studio/studio.js). The textures were made with an image generator (Higgsfield) for an
  illustrative scene: they are not photos of real places (textures/CREDITS.txt).
- `data/coast.json`: the coastline (Natural Earth, public domain) drawn by the campaign planner's small map.

The city's history is in docs/v14 to docs/v36.
