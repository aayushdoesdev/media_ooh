# Billboard studio

Embed `/studio/index.html` from the same origin. The viewer uses a real Three.js model when WebGL is available and a matched Blender render otherwise. The fallback preserves image/video creative switching, day/night, pause and the four workflow hotspots; its camera remains fixed.

Parent → iframe:

```js
iframe.contentWindow.postMessage({
  type: 'ad-studio-state',
  step: 0, // 0 location, 1 creative, 2 proposal, 3 traffic context
  creative: 'brand', // brand | auto | living
  night: false,
  playing: true,
}, location.origin);
```

Iframe → parent: `{type:'ad-studio-step',step:0..3}` and `{type:'ad-studio-ready'}`. Both sides validate origin; the viewer also validates the message source.

The structure is illustrative, not an engineering certification or a surveyed advertising site. The camera sensor is a workflow hotspot, not a live analytics feed.

## Rebuild renders

```sh
blender -b -t 6 --python source-assets/render_billboard.py -- --night
```

Outputs: `public/studio/billboard-day.jpg`, `billboard-night.jpg`, `billboard-foreground.png`. The transparent foreground restores the catwalk/rail/floodlight occlusion above the browser video overlay. The camera and face projection metadata live beside this file.

Camera in Three coordinates: `[24,16,28]`, target `[0,6.7,0]`, vertical field of view 42°, original render ratio 4:3 at 1200×900. Face corners: x ±8, y 5..13, z .42. Browser crops neutral margins uniformly; the image, video homography and hotspots share that transform.

The default creative uses AD Media typography and the supplied logo. Auto and Living retain the existing sample campaign images/videos under `public/experience/assets/campaigns`. Video starts only when permitted; a poster remains available when playback is blocked. Pausing and hidden-tab handling stop actual media, and asynchronous play results cannot stop a subsequently selected creative.
