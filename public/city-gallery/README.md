# City perspectives

Standalone photographic spatial gallery at `/city-gallery/index.html`. Twelve supplied AI concept images are curated in `data.js`; source media remains under `/visuals/full`.

- WebGL: gently curved photographic planes, camera travel between frames.
- No GPU: CSS 3D coverflow with the same images and interactions.
- Drag/swipe, arrow keys, Home/End, click/Enter to open the complete image, Escape to close.
- No automatic image changes. Playing only enables restrained camera/photo drift.
- Parent input: `{type:'ad-city-state',progress:0..1,playing:boolean}`. Progress is optional; playing alone never resets selection.
- Outputs: `ad-city-ready`, `ad-city-selection` (index, number, progress), and `ad-city-progress` on manual navigation.
- AI labelling is always visible; these are concepts, not surveyed or available inventory.
