# v23 — flamingos, boats and a night view in the opening city (20 November 2026)

Request (03:33 IST): "150 credit u can and give me best version add bird beautiful falimingo bird / Add more eliment make it realistic lighting and all add day night features".

## Higgsfield

Twelve images were generated with Higgsfield (`gpt_image_2_6`), under the 150-credit budget: **26.75 credits used** (balance 437 before, 410.25 after).

| Images | Used for |
| --- | --- |
| 4 facades, 2048 px: older housing society, ribbon-glazed tower, glass office tower, balcony block | the facade atlas (day) and, drawn from it by script, the night layer of lit windows and the glass mask |
| 5 ground and roof textures: asphalt, I-shaped footpath pavers, lawn, concrete roof, tidal mudflat | the road, footpath, lawn, roof and mudflat materials |
| 3 greater flamingo cut-outs: standing, feeding, resting on one leg | the flamingos wading on the mudflat |

All of them were made for this illustrative city. **They are not photographs of real buildings or places**, and `public/journey/textures/CREDITS.txt`, `public/journey/README.md` and the demo's `licenses.txt` say so.

How they were prepared (scripts kept with the working files, not shipped): each facade was cut into whole floors and bays at the calmest line of its window grid and re-joined with a short feather, so the 4 x 4 tile repeats without a seam; the window frames were measured per style for the glass mask; the night layer lights about 45 % of homes in warm or cool light (offices by whole floors), keeping grilles and frames dark. The stochastic ground textures were wrapped with an offset blend under a noisy mask; the pavers were cut to a whole number of pattern repeats (572 x 666 px of the source). Files: `public/journey/textures/*.webp`, each in a desktop size and a `-lo` size for phones.

| Download | Desktop | Phones |
| --- | --- | --- |
| Facade atlas, day + night | 141 + 27 KB (2048 x 512) | 42 + 11 KB (1024 x 256) |
| Asphalt, pavers, lawn, roof, mud | 66 + 56 + 94 + 33 + 55 KB (512 px) | 10 + 11 + 19 + 5 + 11 KB (256 px) |
| Flamingo cut-outs (384 px tall) | 62 KB | 62 KB |

Each texture replaces its painted stand-in only once it has loaded; the first frame waits for them (as for the photo trees, at most 4 s). If one fails, the painted texture stays.

## The opening city

- **Photographic surfaces.** Facades use the photo atlas (building tints at half strength, the painted room tints and rain streaks toned down, as the photos carry their own); roofs use the concrete roof photo, offset per building; asphalt is now 5 m per tile, pavers at their true size (1.05 m per tile), lawns 5 m per tile with a muted tint.
- **A tidal mudflat** lies in front of the sea wall (z 10 to 130). It is a low height field that dips under the flat sea, so the water shows through as pools and channels; it is darker and shinier near the water line.
- **Wading flamingos**: 28 on desktop, 16 on phones, feeding, some standing tall or resting on one leg, in the shallows at the edge of the mudflat. They are drawn half as tall again as life (about 2 m) so the colony reads from the opening view some 125 m away. Each has a reflection, turned upside down and laid on the water along the view rays.
- **A flock of flamingos** (17 desktop, 11 phones) wheels in a long loop over the bay, rising as it passes in front of the opening view, so they are seen side on: neck stretched forward, legs trailing, pink coverts and black flight feathers. They are low-poly birds whose wings beat in the vertex shader. The opening still and reduced-motion visitors see the flock at the front of its loop.
- **Black kites** (9 desktop, 5 phones) circle over the city on the warm air, gliding, with a few wing beats now and then.
- **Koli fishing boats** (6 desktop, 4 phones): painted wooden hulls in six colour schemes, a wheelhouse aft, a mast strung with flags, two bigger flags; they bob and swing at anchor, and one sails along the coast with a wake.
- **Promenade lamps**: slim posts along the sea wall every 18 m (24 m on phones), dark by day.

## Night view

The hero has a **Night view** button beside "Pause motion" (it reads "Day view" while the night is on; `aria-pressed` follows). It sends `night` to the city frame, which the frame already understood. The night look is new:

- the night sky: deep blue overhead, the city's sodium glow low on the horizon and under the clouds, a few faint twinkling stars, and a moon placed to show above the skyline in the opening view (phones and desktop);
- the lamps along the median and the promenade glow (a world size, but never smaller than a few pixels, so the curve reads as a necklace from afar), and each median lamp throws a pool of light on the road;
- the promenade lamps and the boats' lights are reflected in the water as shimmering columns running up to the shore;
- the window lights come from the facade photos' night layer; hoardings, the station and traffic lights were already lit;
- the flamingo flock and the kites are not shown at night; exposure is a little higher at night (1.12, day 0.95).

The standalone frame also accepts `?night` (and `?settled` for the settled opening view) for checks.

## Weight and speed

Draw calls in the opening view: desktop 198 → 224 (1440 x 824, high), phones 202 → 216. Software-rendered frame time, for comparison only: +4 % desktop, +6 % phones.

## Checks

- `npm test` (77 tests, one new: the photo textures exist in both sizes and are credited; the cache-tag test now covers `life.js` and the texture tags); tsc.
- End-to-end: desktop 14/14, phone 15/15.
- The Night view button was pressed on the home page at 1440 px and 360 px: the label, `aria-pressed` and the frame's night state change; the controls stay on one line at 360 px.
- Demo: home 12/12 (phone), real-site photos chapter, the city frame and the studio frame load every texture (200).
- Netlify folder served at the root: home checks pass, no off-site requests, Night view works.
- Cache tags are `?v=23` (city, stills, studio, textures).

## Not done / to know

- The city is illustrative and the "Queen's Necklace" lamps are a nod to Mumbai's sea front, not a survey. Nothing here claims real locations, availability or prices.
- The flamingos are drawn larger than life on purpose (see above).
- The Netlify package is still the static version: briefs and booking enquiries are kept in the visitor's browser, not sent.
