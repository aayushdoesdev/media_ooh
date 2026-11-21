# v19 — smoother on phones, a better opening city, finer look and feel (19 November 2026)

Request (16:29 IST): "Phone can be more smooth, more better 3d world at start, more better in website look and feel, what we can."

## Smoother on phones

**3D city (home page) and campaign studio**
- The drawing resolution follows the device. `governor()` in `public/journey/realism.js` compares how long drawn frames take with the pace they were meant to keep. About twenty slow frames lower the resolution by one small step (to 65 % of device pixels on phones at most); several seconds of easy frames raise it again. A device that is still slow at the lowest step is marked *strained*, and the scene then draws ambient motion (traffic, people) less often. The first frames, which compile shaders and upload textures, are ignored.
- Lighter tier (phones, and devices with 4 GB or 4 cores or less): the sun's shadow map is drawn once and kept, instead of every other frame. Traffic and the train carry a soft contact shadow (one shared soft-edged texture, one draw call for all traffic) instead of a live shadow, and the photo people cast none. A phone now draws the city once per frame instead of twice. Desktop keeps live shadows.
- The opening view appears at once: `public/journey/poster-portrait.webp` (phones, 62 KB) and `poster-wide.webp` (143 KB) are stills of the first frame of the 3D city, rendered from the city itself (`?poster`). The page shows the still until the city has drawn its first frame, then fades it out. The city tells the page with an `ad-journey-painted` message, and the ready handshake carries `painted` too, so a page that starts listening late still learns of it.
- The vendored three.js (`public/experience/vendor/three.module.js`) is now the minified r170 build (692 KB instead of 1.3 MB, same exports), so phones parse half as much script.
- The studio's photographed fallback (about 0.7 MB) loads only when it is shown, not behind the 3D street.

**Page**
- No live blur behind the sticky header, the phone menu or the photo tags (they were almost opaque already, and the blur over the moving 3D city had to be redrawn every frame).
- Heading words still rise and fade in on phones and touch screens, but without the blur.
- Photographs are lighter: the home page's catalogue and concept photographs now offer a 600-pixel thumbnail, an 800-pixel copy (new: `public/inventory/photos/w800/`, `public/visuals/w800/`) and the original through `srcset` (`app/components/responsive.ts`); `/brand/hoarding.png` (2 MB) is replaced by `hoarding.webp` (140 KB), and the brand photographs have WebP copies. On a phone the home page's photographs fall from about 5.4 MB to about 2 MB.

## A better opening city
- Late-afternoon light: a lower, warmer sun (about 28° up, from the same side), warm haze at the horizon, a clear light-blue sky above it and a brighter glow around the sun (`warm` option of `createLook`). Longer shadows and warm building faces; the coast fades into the haze.
- An opening glide: once the first frame is on screen the camera starts a little further out and higher and settles into the first view over about three seconds. Scrolling away first, or reduced motion, ends it at once.

## Look and feel
- The hero's sticky offset matches the real header (76 px, 64 px on phones) before the page script measures it, so the opening still sits right under the header from the first paint.
- On wide screens the contact details stay in view beside the longer brief form.
- Touch screens: buttons and cards answer a press with a short, small squeeze; photo frames show a soft tone while their photograph arrives.

## Checked
tsc; 74/74 tests (with the supplied workbook); build; e2e desktop 14/14, phone 15/15; the home page's first seconds on a phone and on a desktop (still, then the live city); the city's chapters on both tiers; the studio on the lighter tier; the demo's home page journey on a phone, sites mode, city and studio frames.

Note added in v20: an edit to `public/journey/world.js` made after these checks stopped the 3D city script from loading, so the v19 package showed the illustrated city. Fixed in v20 (see docs/v20-all-media-inventory.md).

## Not checked
Frame rates on physical phones (the checks here use a software renderer, where every frame is slow, so the governor's steps were not exercised). The governor is built to respond on real devices; please try the demo on a mid-range Android phone and an iPhone.
