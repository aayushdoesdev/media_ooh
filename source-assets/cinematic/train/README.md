# Warm Mumbai railway cinematic

This is a hybrid CGI concept, not footage of a surveyed or operating advertising site.

- Train, wheels, rails, platform, canopy, catenary, advertising gantry and AD MEDIA carriage panels are actual 3D geometry. The v9 refinement adds cut-through window openings, partially open sliding glazing and visible interior poles/benches, profiled rotating metal wheels aligned with the rail crown, finer ballast, oxidized rail webs, enamel grime variation, platform wear and restrained practical lights.
- The train translates 12.35 m over 6 seconds. Repeating carriages keep the architectural pattern continuous across the loop.
- The distant architecture is a static set extension using the supplied AI-generated visual 03, “Charni Road · City in Layers.” Only its left 50% and upper 48% are sampled. The source’s baked train and baked billboard are excluded.
- The gantry uses the existing AD MEDIA campaign artwork. Both image inputs are included under `inputs/` and packed into `train.blend`.
- The camera uses a low platform viewpoint (0.94 m above the modelled platform surface). Its position and the fixed perspective are intentionally maintained; the set extension is not suitable for free orbit.

## Rebuild

From the project root:

```sh
python source-assets/cinematic/tools/install_oidn.py
blender -b -t 4 --python source-assets/cinematic/train/render_train.py
python source-assets/cinematic/tools/denoise_frames.py /tmp/cinematic-train-v9-draft.png /tmp/cinematic-train-v9-draft-denoised.png --threads 4 --overwrite
blender -b -t 4 --python source-assets/cinematic/train/render_train.py -- --frames
python source-assets/cinematic/tools/denoise_frames.py /tmp/cinematic-train-v9-frames /tmp/cinematic-train-v9-denoised --threads 4 --overwrite
bash source-assets/cinematic/train/make_video.sh
```

The draft render writes `/tmp/cinematic-train-v9-draft.png` and the packed blend. The animation render produces 48 genuine animation frames at 8 fps to `/tmp/cinematic-train-v9-frames`, using Cycles CPU 12 samples (24 for the standalone draft; the delivered poster uses the first 12-sample native frame) and 4 threads by default. The delivered sequence resumed at frame 16 using 6 threads after other rendering jobs finished. After OIDN denoising, the last command closes the loop with three look-ahead frames and uses FFmpeg motion-compensated interpolation to produce a 6-second, 24 fps H.264 MP4. Intermediate frames are not stored in the repository.

The final clip is therefore **48 rendered frames interpolated to 24 fps**, not 144 independently rendered frames. Fine wires and passing carriage edges can retain interpolation artifacts; the camera and static occluders themselves do not move.

`station-meshes.json` is the geometry input, exported from the project’s original station model. `export_station.mjs` is retained as provenance/optional regeneration; it requires the project’s Three.js and station modules. The Blender render script only needs the bundled JSON and image inputs.

Render frames are lossless sRGB PNG. Denoise them with the version-pinned OIDN tools under `source-assets/cinematic/tools` before running `make_video.sh`; cleaned PNGs belong in `/tmp/cinematic-train-v9-denoised`. The video script performs no additional blur filter and writes the first denoised native frame as the JPEG poster. The OOH screen uses a restrained 0.26–0.30 emission cycle over the six-second loop.

`detail_v9.py` is the material and geometry refinement module loaded by the render script. A small platform sign swings by less than half a degree and wheel rotation follows the train travel distance. The world, camera and lighting stay fixed for projection consistency.

To resume an interrupted sequence without rebuilding the scene or overwriting the completed frames, use the first missing frame number:

```sh
blender -b source-assets/cinematic/train/train.blend --python source-assets/cinematic/train/resume_train.py -- --start 16 --threads 6
```

`--start 16` above describes this render run; choose the first missing frame for a later run.
