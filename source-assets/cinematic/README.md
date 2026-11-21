# AD Media cinematic concept scenes

Three original Blender scenes illustrate a coastal hoarding, rail advertising and a street display. They are design concepts, not measured replicas or records of real inventory. The coastal scene uses physical/procedural sky, water, shoreline and architectural geometry. Train and street surroundings use cropped images from the supplied AI concept collection. Foreground advertising structures and selected transport are physical, animated Blender geometry.

- `ooh/`: an engineered billboard on a coastal promenade; a detailed licensed CarConcept vehicle and actual native 24 fps contact-shadow animation. Sky, water, shoreline and distant buildings are authored in Blender. A supplied AI coast image remains only in the vehicle reflection environment.
- `train/`: a moving modelled local train, track, platform, catenary and advertising surfaces. Distant architecture is an AI image set extension.
- `street/`: an AI street backplate with a detailed licensed CarConcept vehicle, matched shadow surface and an advertising face fitted into the photographed-style frame.
- `tools/`: pinned official Intel Open Image Denoise installer and lossless float-image wrapper. This is used because this environment's Blender build does not include its denoiser.

`ad-media-campaign.png` is original typography/layout using the provided AD Media logo. It is used consistently across the rendered advertising surfaces. The existing supplied concept images remain labelled as AI visuals in the website.

Final MP4 and JPEG assets live in `public/cinematic/media/`. The OOH vehicle is rendered at native 24 fps (144 frames), composited over a locked-camera environment. The train uses 48 native frames at 8 fps, denoised and motion-interpolated to 24 fps. Street uses 132 native frames at 24 fps followed by a 12-frame hold, with no optical-flow interpolation. These are six-second films rather than freely navigable or geographically accurate 3D reconstructions. Street plays forward once and holds its final frame; the other two clips loop. Individual scene READMEs give exact reconstruction commands and per-scene limitations.

Packed `.blend` files contain used textures so they can be opened independently. Build scripts expect the rest of this repository for the original reusable assets. Rendered temporal intermediate PNG sequences and cache files are deliberately kept outside the repository.
