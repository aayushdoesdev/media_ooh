# v16: photo trees and people, Mumbai buildings, a smoother city

v16 continues from the v15 package (the `AD-Media-OOH-v15-Source.zip` shared on Google Drive on 19 November 2026 is the same file as the v15 delivery, byte size 120,848,084). It uses the ten reference images AD Media supplied the same day, fixes the bugs found while reviewing v15, and makes the home page's 3D city lighter on phones. Nothing from v15 was removed.

## What changed in the 3D city

**Trees, palms and people are now photographs.** The supplied pictures of a neem-like tree, a rain tree and a coconut palm, and of a man in a blue shirt and a woman in a mustard kurta, are cut out and drawn as upright cards that turn to face the camera. Each costs two triangles, is a little darker at its foot and lighter on the sun side, fades into the haze like the rest of the city, and casts a shadow in its own shape. Shadows come from a card turned towards the sun, not towards the camera, so they stay still while the view moves. Street trees, park trees, palms on the promenade, people at the bus shelter and on the promenade, and the commuters on the station platforms all use them. Two commuters still walk up and down the platform.

Files: `public/journey/textures/tree-neem.webp`, `tree-rain.webp`, `palm.webp`, `person-man.webp`, `person-woman.webp` (WebP, 13 to 145 KB each, about 430 KB together). The tree and palm pictures came with transparent backgrounds; the two people were cut out of their photographs with a background-removal model and checked by eye.

**Buildings after the two building photographs.**
- *Housing society* (after the beige mid-rise): beige plaster with terracotta corner bands, sunshades and parapet coping; grills on most windows; a central bay of balconies with black railings; an open stilt floor for parking around a lift and stair core; a stair room and black water tanks on the roof.
- *Tower* (after the white and green high-rise): white with pale green bands, glass balcony fronts, a three-level parking podium (dark inside, white parapets on each deck) and white roof tanks.

Two towers and five housing societies replace plain blocks in the district around the road and station. The surrounding city that fades to the horizon is unchanged.

**A tempo in the traffic.** A small white box truck, after the supplied photograph, now runs in the middle and outer lanes with the cars, taxis, autos and buses.

The supplied photographs of the hatchback and the auto-rickshaw were compared with the existing models, which already match their shapes and colours, so those models were kept.

## Smoother on phones

Measured in the scene itself (`?debug`, one frame): **283 → 195 draw calls** in the main pass, with fewer again in the shadow pass; about 300,000 triangles on the lighter tier.

- *Frame pacing.* The lighter tier (phones and low-memory devices) draws ambient motion at about 30 frames a second and camera moves at up to 90, on whole display refreshes. A 120 Hz phone no longer tries to draw the whole city 120 times a second, which made it stutter.
- *Shadows.* On the lighter tier the sun's shadow map is redrawn every other frame (only traffic and the train move in it), and window glass, shutters, AC units and grills do not cast shadows there. Lamps and trims on vehicles no longer cast shadows on any tier.
- *Fewer meshes.* The road, kerbs, footpaths, lawn and markings were about sixty separate meshes; they are merged into one per material. The station's ten commuters were about forty small meshes; they are photo cards now. Station and train posters no longer cast shadows.
- *Lighter sky and city.* The sky's cloud noise uses three layers instead of five on the lighter tier, the surrounding city reaches 560 m instead of 640 m there, and the pixel ratio is capped at 1.2.
- *No first-frame stall.* Shaders are compiled before the first frame (in parallel where the browser supports it), and the first frame waits up to four seconds for the photo cards, so trees never appear as blank cards.

## Bugs fixed

1. Cars, autos and buses popped in and out of existence at the two ends of their loop; they now shrink away over the last 24 m instead.
2. A street tree stood between the camera and the station in the third view; it is gone from that line of sight.
3. The balcony bay on the new buildings could sit off-centre; it is centred on the middle window column.
4. On phones, the stacking offer cards forced the browser to lay out the page once per card on every scroll frame, and the cards' own shrinking fed back into the measurement. The hook now reads every position first and writes once, uses heights before scaling, writes only values that changed, and does nothing while the list is more than a screen away.
5. `CityJourney.tsx` wrote refs during render (two React lint errors carried since v13); they are now updated in a layout effect, before the effects that send them to the city.
6. three.js swaps a custom shadow material for a plain copy when the main material uses `alphaTest`, which would have cast square or wrongly turned shadows from the photo cards; the cut-out edge is drawn in the shader instead.

## Checked

TypeScript; 74 tests (including the supplied workbook); production build; scripted browser runs at desktop (14 steps) and phone (15 steps) sizes; no sideways scrolling at 360 and 390 px; no console errors on the home page with the 3D frames loaded; renders of all five city views at desktop and phone sizes. The browser here draws WebGL in software, so frame rates on real phones were not measured.

## Not done, and why

- **Higgsfield 3D models.** The nine models generated on 19 November (six vehicles, the train coach, a palm and a rain tree) cannot be downloaded into this build environment: their storage host is blocked here, and the Google Drive connector cannot carry files that large. To use them, add the `.glb` files to the package (for example under `public/journey/models/`) and they can be wired in. No further Higgsfield credits were spent.
- **Flat cards.** The photo trees are flat: seen from high above (the first view) they can read as cut-outs; at street level they read as photographs.
- **Photographs of people.** The man and woman come from the images AD Media supplied. Before the site goes live, confirm AD Media has the right to publish those photographs (or replace the two files with licensed ones of the same name).
