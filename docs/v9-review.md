# V9 independent visual and interaction review

Reviewed source and rendered media on 18 November 2026. Browser observations below were supplied by the root agent's direct browser QA. This review is not a survey of a real advertising site.

## Reference and provenance

The supplied `415358.mp4` is an 11.55-second, 720 × 1280 phone recording of a laptop showing an Emons-branded logistics presentation. The visible scenes use coherent isometric architecture, structural depth, occlusion and camera transitions. The recording does not establish its rendering engine or whether its presentation is rendered in real time.

The AD Media brief retains its warm, atmospheric advertising scenes. The useful reference qualities are consistent scale, convincing contact and depth, and deliberate transitions. They do not require replacing the current visual direction with a white miniature scene.

The AD Media cinematic films remain illustrative Blender/compositing work with supplied AI city imagery. They are not captured location footage, measured digital twins, verified inventory, or freely navigable road reconstructions. The separate interactive studio and virtual drive provide different interactions. Existing public credits and gallery labels distinguish these sources.

## Baseline observations

All three V8 deliverables decode as 1280 × 720, 24 fps, 144-frame, six-second H.264 videos with no audio stream. Their combined payload is 1,854,636 bytes: OOH 210,214; train 1,188,100; street 456,322. Delivery frame rate alone does not establish native render frame rate: the V8 train/street sources document four rendered samples per second followed by interpolation.

- OOH: smooth, uniform road and pavement, cylindrical palm trunks, and a very clean board against a hazy image background reduce material coherence. Its poster shows a centered car while the film begins with an empty road, creating a loading transition discontinuity.
- Train: flat repeated windows, simple wheel disks, coarse rail/ballast detail and moving signage softness are the largest visible weaknesses.
- Street: the photographic-style surroundings are strong, but the clean car material and its lighting/contact distinguish it from the static plate. Nearby people and other traffic remain frozen; this limitation must stay explicit.

These findings were sent directly to the relevant scene artists. More surface noise alone is not a substitute for fixing depth, scale, contact and movement.

## V9 review findings and changes

- Street: warmer, less distracting rear reflections and a more attached road shadow improve integration. Final nine-frame review, plus enlarged first/middle/final car and bird crops, found no visible crop rectangle or occlusion break. The car recedes forward; birds traverse a clear sky opening; other people and traffic remain static.
- OOH: the added shoreline anchors the modeled skyline; aerial perspective, water reflections, paving and bark variation improve coherence. The final composition retains an illustrative CG appearance. Final nine-frame review found consistent car contact, stable advertising and no visible composite seam. The vehicle is outside the frame at both loop endpoints.
- Train: alternating open/dark window interiors, wheel-to-rail alignment and a continuous ballast base improve depth and scale. The final render also removes oversized platform tactile details. Final nine-frame review plus three consecutive interpolated-frame crops found stable stationary wires/gantry and no obvious tearing in carriage edges. Near-carriage lettering remains softened by motion.
- Cinematic UI source: actual media time drives progress; delayed play promises, hidden-page pause, reduced-motion/data-saver opt-in, retry and street replay are handled explicitly. No source-level retry/replay regression found.
- OOH atmosphere source: decorative, inaccessible-to-pointer SVG; OOH only; hidden under reduced motion; time is preserved during pause/buffering/hidden-page changes. The centered source-plane crop matches the OOH media. Browser confirmation remains separate.
- Studio performance: reported continuous offscreen WebGL rendering. Root added parent visibility messages and rendering on dirty state, camera movement or video playback. Review confirms updates still mark the scene dirty for textures, lighting, resize, movement and campaign changes. Root also corrected back/forward-cache teardown by retaining resources for persisted pages and restoring playback state on return.

## Browser checks reported by root

At an actual 305 px phone viewport and an 829 × 390 landscape viewport, root found no horizontal overflow. The elapsed clock fits the controls. Pause stops the film; street reaches six seconds and Replay restarts it. Escape closes the mobile menu. The contact call to action scrolls the contact section to 79 px below the header. The studio Auto movie plays when visible and pauses after returning to the journey.

Root additionally observed the new OOH video playing, then verified that Pause freezes both the actual video time and the bird SVG transform across separate checks; Play resumes motion. No app runtime errors were observed; reported browser errors were extension metadata errors.

After the final replacements arrived, root also observed the updated train's open panes and track detail with the six-second video playing and looping. The final street video played forward without looping and reached its Replay state with the clock at 00:06. Both reported fully ready media state (`readyState = 4`).

Reduced-motion, data-saver and media-error paths were reviewed in source only; they were not browser-emulated during this turn.

## Final media verification

| Asset | Independently decoded delivery | Bytes | Poster and boundary checks |
| --- | --- | ---: | --- |
| OOH | H.264/yuv420p, 1280 × 720, 24 fps, 144 frames, 6.000 s | 213,433 | First-frame poster; empty, continuous loop endpoints; first/last mean RGB difference 0.063/255 |
| Street | H.264/yuv420p, 1280 × 720, 24 fps, 144 frames, 6.000 s | 453,828 | First-frame poster; forward-only scene; last native frame to hold-end mean RGB difference 0.0094/255 |
| Train | H.264/yuv420p, 1280 × 720, 24 fps, 144 frames, 6.000 s | 1,238,525 | First-frame poster; forward repeating geometry; loop boundary difference comparable to adjacent moving frames |

All three verified MP4 files place their `moov` metadata before `mdat` for progressive playback. Their combined size is 1,905,786 bytes, approximately 2.8% above V8. Small JPEG-poster/video differences are expected from independent image and video compression; no different vehicle pose remains at startup. Native production counts remain distinct from delivery counts: OOH uses 144 native car/shadow samples; street uses 132 native samples plus 12 held delivery frames; train uses 48 native frames at 8 fps with motion-compensated interpolation to 24 fps. The train's first/last mean RGB difference was 3.956/255, compared with 3.795/255 between its final adjacent frames, consistent with continuing movement rather than an anomalous reset.

## Scope and limitations

The final files were independently decoded and sampled at their beginning, middle and end, with extra crops for street car/bird compositing and train interpolated edges. This establishes delivery integrity and the visual findings above; it is not a claim that every pixel of every frame is artifact-free. Train interpolation can still soften thin moving detail. The street's surrounding people/traffic remain part of a static AI concept image. OOH remains an authored, stylized environment. None of these films validates a real site's geometry, inventory availability or campaign visibility.

Production notes now distinguish the modeled OOH skyline/shore/sky from its AI-derived vehicle reflection environment, and retain the AI-backplate disclosure for train/street. Public gallery and credit disclosures remain appropriate. All reported scene and playback issues were addressed; no additional blocking defect was identified in the reviewed output.

No backend tests or backend source changes were part of this V9 review.
