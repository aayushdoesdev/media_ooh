# Cinematic street life

This is a Blender hybrid scene. The supplied AI concept `47-juhu-tara-road.webp` is a static architectural set extension, not captured or surveyed Juhu footage. The detailed moving car, contact shadow, faint rear-light reflection, two small wing-animated coastal birds, and perspective-matched AD MEDIA display are genuine rendered elements. Buildings, foliage, people and other vehicles in the plate remain static. A photographic sky mask places the birds behind the existing palm fronds.

The v9 lighting uses a soft dusk environment, broad warm reflections and closer tyre contact. It removes the previous sharp reflected OOH lettering from the vehicle. The rear light spill is deliberately restrained. The camera remains locked to preserve the perspective of the plate.

## Reproduce

From the repository root, with Blender 4.3.2, FFmpeg, Python, Pillow, NumPy and the shared official OIDN tools installed:

```sh
blender -b -t 2 --python source-assets/cinematic/street/render_street.py -- --frames
python source-assets/cinematic/street/encode_street.py --oidn /path/to/oidnDenoise
```

For a first-frame preview, use `--draft` on both commands. The preview is `/tmp/street-v9-draft.jpg`. The native source passes and composites are kept under `/tmp/cinematic-street-v9`, outside the repository. `scene_builder.py` builds the base geometry/materials; `licensed_car.py` imports the shared vehicle; `render_street.py` adds life and renders the passes. `street.blend` is a packed, inspectable full scene before pass isolation.

The static background/display is rendered once at 1280×720 with 32 samples. The moving car, shadow and reflected light use a 300×260 transparent crop at 12 samples. The birds use a 125×105 crop at 8 samples. Each foreground has **132 native frames at 24fps**, covering 5.5 seconds. The encoder adds a 12-frame final hold for a six-second, 144-frame H.264 delivery. There is **no optical-flow interpolation**. Playback must be once, then hold or replay; it is not a seamless loop.

OIDN denoises car RGB and shadow coverage separately, while leaving the photographic background unchanged. The far shadow coverage is feathered across 24 border pixels of the crop; the car remains fully opaque inside this guard band. The birds need no denoising. The poster uses native frame 1, matching the first video frame. Outputs are `public/cinematic/media/street.jpg` and `street.mp4`.

## Vehicle attribution

**CarConcept**, ©2024 Darmstadt Graphics Group GmbH. Model and textures by Eric Chadwick. Licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [Original source](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept).

Adaptations: axis/ground alignment, neutral graphite paint tint, placement, animation, lighting and rendering. Authored glazing, trim, tyre normals and clearcoat are retained. The shared asset and license files are in `../assets/`. Khronos marks remain part of the source vehicle and are not used as AD MEDIA branding.
