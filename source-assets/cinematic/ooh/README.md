# Coastal OOH cinema

This is an architectural concept: a physically modelled Blender billboard, promenade, seawall, palms, distant city and coastal land. A physical Nishita sky and reflective sea replace the previous photographic-style background extensions. It is not a scanned road, real location footage, or verified advertising inventory.

The final film uses **144 genuinely rendered vehicle frames at 24fps** over a clean, locked-camera environment render. It does not use optical-flow interpolation, blended cars or a loop dissolve. The single vehicle travels forward, entering and leaving outside the frame. Its contact shadow and modest shutter blur are rendered by Cycles. A cropped transparent render covers the lower 35% of the frame; the upper environment remains the same clean render. The result is a six-second looping concept film.

The detailed vehicle is **CarConcept**, ©2024 Darmstadt Graphics Group GmbH, model and textures by Eric Chadwick, licensed CC BY 4.0. Shared original asset, attribution and license are in `../assets/`. The supplied default materials are switched to the author's graphite variant. The model's position, animation and lighting are adapted for this scene. No endorsement is implied.

The engineered billboard comes from `source-assets/studio-scene.blend`, with the original AD Media artwork at `../ad-media-campaign.png`. Palm geometry is reused from the existing experience; bark, road and paving use new procedural materials. `environment_detail.py` builds the individual pavers, kerbs, grates, service covers, repairs, benches, lights and distant architecture. The supplied AI concept `51-worli-seaface-promenade.webp` remains only as a reflected environment in the unchanged approved vehicle pass. All used image textures are packed into the Blender sources.

The v9 environment uses 32 Cycles samples; the native moving foreground uses eight. Official Intel Open Image Denoise 2.5.1 cleans the background once and the composited foreground crop per frame. A twelve-pixel static feather at the crop boundary avoids a processing seam. This feather never intersects the vehicle or its shadow. FFmpeg encodes the final frames without temporal synthesis.

From the repository root:

```sh
python source-assets/cinematic/tools/install_oidn.py
blender -b -t 3 -P source-assets/cinematic/ooh/build_ooh.py
blender -b -t 6 -P source-assets/cinematic/ooh/render_native.py -- --frames
python source-assets/cinematic/ooh/encode_ooh.py --oidn ~/.cache/ad-media-render/oidn-2.5.1.x86_64.linux/bin/oidnDenoise
```

For a one-frame proof, omit `--frames`, then run `encode_ooh.py --draft`. The encoder may also run with `--wait` while native frames render. Environment and foreground source projects are `environment.blend` and `ooh.blend`; `background.png` is the necessary clean environment input. Temporary native, denoised and composited image sequences stay outside the repository in `/tmp`.

The v9 static setting is re-composited with the original approved 144 native vehicle/shadow frames; these frames are not re-rendered merely for a background revision. The encoder fingerprints `background.png` to invalidate stale denoised background caches. The JPEG poster is the first composited frame, matching playback start.

Final outputs: `public/cinematic/media/ooh.mp4` and `ooh.jpg`.
