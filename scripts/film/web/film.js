// Film harness: the site's own 3D city (public/journey), driven frame by frame with a film camera.
import * as THREE from 'three';
import {SHOTS, LEN, FPS, spec} from '/__film/shots.js';
const q = new URLSearchParams(location.search);
const W = +q.get('w') || 1280, H = +q.get('h') || 720, low = q.get('tier') !== 'high', SHADOWS = q.get('shadows') !== '0';
const canvas = document.createElement('canvas'); document.body.appendChild(canvas);
const renderer = new THREE.WebGLRenderer({canvas, antialias: true, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance'});
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1;
renderer.shadowMap.enabled = SHADOWS; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;
const scene = new THREE.Scene(); scene.userData.invalidate = () => {};
const camera = new THREE.PerspectiveCamera(42, W / H, .5, 6000);
const SUN = new THREE.Vector3(100, 48, 130), SUN_TARGET = new THREE.Vector3(10, 0, -2), LIGHT = {sky: .42, sun: 3.6, fill: .34};
const sky = new THREE.HemisphereLight('#b3c6ea', '#6b5948', LIGHT.sky); scene.add(sky);
const sun = new THREE.DirectionalLight('#ffc890', LIGHT.sun); sun.position.copy(SUN_TARGET).add(SUN); sun.target.position.copy(SUN_TARGET); sun.castShadow = SHADOWS; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, {left: -118, right: 118, top: 118, bottom: -118, near: 1, far: 460}); sun.shadow.bias = -.00025; sun.shadow.normalBias = .07; scene.add(sun); scene.add(sun.target);
const fill = new THREE.DirectionalLight('#a9bde6', LIGHT.fill); fill.position.set(-80, 60, -90); scene.add(fill);
const t0 = performance.now();
const [{createLook}, {createWorld}, {createLife}] = await Promise.all([import('/journey/realism.js?v=27'), import('/journey/world.js?v=27'), import('/journey/life.js?v=27')]);
const look = createLook(THREE, scene, renderer, {low, sun: SUN, warm: true, evening: true, envIntensity: .5, liteSky: q.get('sky') === 'lite'});
const world = createWorld(THREE, scene, look); look.applyCityShadows?.(scene);
let life = null; try { life = createLife(THREE, scene, look, {low}); } catch (error) { console.warn('life unavailable', error); }
function night(n) {
  const L = (a, b) => a + (b - a) * n;
  sky.intensity = L(LIGHT.sky, .25); sun.intensity = L(LIGHT.sun, .35); fill.intensity = L(LIGHT.fill, .5);
  sun.color.set('#ffc890').lerp(new THREE.Color('#9abbd2'), n); renderer.toneMappingExposure = L(1, 1.12); world.setNight(n); life?.setNight(n);
}
night(1);
// the three sample campaigns' stills are fetched on first use: ask for them now and wait, so no board is ever blank
world.setPlaying(false); for (const c of ['launch', 'living', 'daybreak', 'brand']) world.setCampaign(c);
await new Promise(done => { const m = THREE.DefaultLoadingManager, prev = m.onLoad; let finished = false; const end = () => { if (!finished) { finished = true; done(); } }; m.onLoad = () => { prev?.(); end(); }; setTimeout(end, 6000); });
try { await Promise.all([renderer.compileAsync?.(scene, camera), look.spritesReady()]); } catch { /* compiled on first draw */ }
// ---- Wet ground: a planar reflection of the city laid over the road and footpath surfaces (film only) ----
const WET_Y = .2, M = look.M;
const mirror = new THREE.WebGLRenderTarget(Math.round(W / 2), Math.round(H / 2), {type: THREE.HalfFloatType, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, depthBuffer: true});
const mirrorCam = new THREE.PerspectiveCamera(), mirrorVP = new THREE.Matrix4();
const wet = new THREE.ShaderMaterial({
  uniforms: {tMirror: {value: mirror.texture}, uMirrorVP: {value: mirrorVP}, uCam: {value: new THREE.Vector3()}, uWet: {value: 1}, uFog: {value: .0035}, uPuddle: {value: .5}, uY: {value: WET_Y}},
  vertexShader: `varying vec3 vWorld; varying float vUp;
    void main(){ vec4 p = vec4(position, 1.0); vec3 n = normal;
      #ifdef USE_INSTANCING
        p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
      #endif
      vec4 wp = modelMatrix * p; vWorld = wp.xyz; vUp = normalize(mat3(modelMatrix) * n).y; gl_Position = projectionMatrix * viewMatrix * wp; }`,
  fragmentShader: `uniform sampler2D tMirror; uniform mat4 uMirrorVP; uniform vec3 uCam; uniform float uWet, uFog, uPuddle, uY; varying vec3 vWorld; varying float vUp;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
    float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * noise(p); p *= 2.03; a *= .5; } return s; }
    void main(){
      if (vUp < .6) discard;
      vec3 toCam = uCam - vWorld; float dist = length(toCam); vec3 V = toCam / dist; float nv = clamp(V.y, 0., 1.);
      float puddle = smoothstep(uPuddle - .06, uPuddle + .06, fbm(vWorld.xz * .11 + 11.3));
      float rough = mix(.62, .1, puddle);
      // fine grain of the asphalt breaks the mirror up; puddles stay smooth
      vec2 g = (vec2(noise(vWorld.xz * 9.0 + 3.1), noise(vWorld.xz * 9.0 + 17.7)) - .5) * mix(.22, .02, puddle);
      vec4 clip = uMirrorVP * vec4(vWorld.x + g.x, uY, vWorld.z + g.y, 1.);
      vec2 uv = clip.xy / clip.w * .5 + .5;
      vec3 acc = vec3(0.); float wsum = 0.;
      for (int i = 0; i < 9; i++) { float k = float(i) / 8.; float off = (k - .1) * rough * .34; float lod = .5 + rough * 7. * k + (1. - puddle) * 1.6; float w = 1. - k * .7;
        vec2 q = clamp(uv + vec2(0., off), vec2(.002), vec2(.998)); acc += textureLod(tMirror, q, lod).rgb * w; wsum += w; }
      vec3 refl = acc / wsum;
      // bright sources carry the reflection; the dim sky hardly shows
      float lum = dot(refl, vec3(.3, .55, .15)); refl *= mix(.45, 1.5, smoothstep(.03, .45, lum)) * (1. + 2.6 * smoothstep(.55, 1.7, lum));
      float F = .04 + .9 * pow(1. - nv, 4.2);
      F *= mix(.7, 1.2, puddle);
      float fog = exp(-uFog * uFog * dist * dist);
      gl_FragColor = vec4(refl * F * uWet * fog, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, depthTest: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, toneMapped: true,
});
const overlays = [], hideInMirror = [];
scene.updateMatrixWorld(true);
scene.traverse(o => {
  if (!(o.isMesh || o.isSprite || o.isPoints)) return;
  const m = Array.isArray(o.material) ? o.material[0] : o.material, name = o.name || '';
  if (m === M.asphalt || m === M.pavers) {
    const over = o.isInstancedMesh ? new THREE.InstancedMesh(o.geometry, wet, o.count) : new THREE.Mesh(o.geometry, wet);
    if (o.isInstancedMesh) { over.instanceMatrix = o.instanceMatrix; over.count = o.count; }
    over.name = 'Film: wet ' + name; over.matrixAutoUpdate = false; over.frustumCulled = false; over.renderOrder = 1; over.userData.source = o; overlays.push(over);
  }
  if (name === 'Land' || name === 'Sea' || name === 'Mudflat' || name === 'Ground, merged' || name === 'Streets' || m === M.asphalt || m === M.pavers || /contact shadow|Lamp light on the road|Night glow: streak|^Reflections:|^Wake$/i.test(name)) hideInMirror.push(o);
});
for (const over of overlays) { const src = over.userData.source; src.parent.add(over); over.matrix.copy(src.matrix); over.matrixWorld.copy(src.matrixWorld); }
// wet surfaces are darker and smoother
M.asphalt.color.multiplyScalar(.36); M.asphalt.roughness = .5; M.pavers.color.multiplyScalar(.62); M.pavers.roughness = .65;
const tune = {wet: 1, fog: .0035, puddle: .5, exposure: 1.12};
const mirrorTarget = new THREE.Vector3(), clearColour = new THREE.Color();
function drawMirror(at) {
  mirrorCam.fov = camera.fov; mirrorCam.aspect = camera.aspect; mirrorCam.near = camera.near; mirrorCam.far = camera.far; mirrorCam.updateProjectionMatrix();
  mirrorCam.position.copy(camera.position); mirrorCam.position.y = 2 * WET_Y - camera.position.y;
  mirrorTarget.copy(at); mirrorTarget.y = 2 * WET_Y - at.y; mirrorCam.up.set(0, -1, 0); mirrorCam.lookAt(mirrorTarget); mirrorCam.updateMatrixWorld(true);
  mirrorVP.multiplyMatrices(mirrorCam.projectionMatrix, mirrorCam.matrixWorldInverse);
  const was = hideInMirror.map(o => o.visible); hideInMirror.forEach(o => { o.visible = false; }); overlays.forEach(o => { o.visible = false; });
  renderer.setRenderTarget(mirror); renderer.render(scene, mirrorCam); renderer.setRenderTarget(null);
  hideInMirror.forEach((o, i) => { o.visible = was[i]; }); overlays.forEach(o => { o.visible = tune.wet > 0; });
}
// ---- Film-only story marks: map pins over the formats, and the plan's lines between them ----
world.setPlaying(false); // boards keep stills (no video textures), so every frame is repeatable
const tagAt = label => { const tag = world.tags.find(x => x.label === label); const a = typeof tag.at === 'function' ? tag.at() : tag.at; return new THREE.Vector3(...a); };
const SITES = [
  {key: 'screen', at: tagAt('Digital screen').add(new THREE.Vector3(0, 1.4, 0))},
  {key: 'hoarding', at: tagAt('Hoarding').add(new THREE.Vector3(0, 1.2, 0))},
  {key: 'bridge', at: tagAt('Foot-over-bridge').add(new THREE.Vector3(0, 1.4, 0))},
  {key: 'shelter', at: tagAt('Bus shelter').add(new THREE.Vector3(0, 1.6, 0))},
  {key: 'canvas', at: new THREE.Vector3(10, 17.2, -40)},
  {key: 'station', at: tagAt('Station & trains').add(new THREE.Vector3(0, 2.2, 0))},
];
const marks = new THREE.Group(); marks.name = 'Film: story marks'; scene.add(marks);
const PIN = new THREE.Color('#ff6a3d'), pinMat = new THREE.MeshBasicMaterial({color: PIN, toneMapped: false, fog: false}), coreMat = new THREE.MeshBasicMaterial({color: '#fff4e8', toneMapped: false, fog: false});
const beamMat = new THREE.ShaderMaterial({uniforms: {uColour: {value: PIN}, uFade: {value: 1}}, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: 'uniform vec3 uColour; uniform float uFade; varying vec2 vUv; void main(){ float across = 1. - abs(vUv.x - .5) * 2.; float a = pow(across, 2.2) * (1. - vUv.y) * .55 * uFade; gl_FragColor = vec4(uColour * a, a); }'});
const ringMat = new THREE.ShaderMaterial({uniforms: {uColour: {value: PIN}, uPhase: {value: 0}, uFade: {value: 1}}, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: 'uniform vec3 uColour; uniform float uPhase, uFade; varying vec2 vUv; void main(){ float r = length(vUv - .5) * 2.; float ring = smoothstep(.06, 0., abs(r - uPhase)) * (1. - uPhase); float disc = smoothstep(1., .0, r) * .12; float a = (ring + disc) * uFade * step(r, 1.); gl_FragColor = vec4(uColour * a, a); }'});
const headGeo = new THREE.SphereGeometry(1, 24, 16), tipGeo = new THREE.ConeGeometry(.62, 1.5, 20).rotateX(Math.PI).translate(0, -1.45, 0), coreGeo = new THREE.SphereGeometry(.42, 16, 12);
const pins = SITES.map((site, i) => {
  const g = new THREE.Group(); g.position.copy(site.at);
  const head = new THREE.Group(); head.add(new THREE.Mesh(headGeo, pinMat), new THREE.Mesh(tipGeo, pinMat), new THREE.Mesh(coreGeo, coreMat)); head.children[2].position.z = .78; /* the pin's white eye, on the side facing the camera */ head.position.y = 2.2; g.add(head);
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, .5, 0), beamMat.clone()); g.add(beam);
  const ring = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), ringMat.clone()); ring.position.y = .3 - site.at.y; g.add(ring);
  g.visible = false; marks.add(g); return {...site, g, head, beam, ring, i};
});
// a glowing arc from one pin to the next, drawn in as the plan forms
const arcMat = new THREE.MeshBasicMaterial({color: '#ffb48f', toneMapped: false, fog: false, transparent: true, opacity: .95, depthWrite: false, blending: THREE.AdditiveBlending});
const arcs = []; for (let i = 0; i < SITES.length - 1; i++) {
  const a = SITES[i].at.clone().add(new THREE.Vector3(0, 2.2, 0)), b = SITES[i + 1].at.clone().add(new THREE.Vector3(0, 2.2, 0)), mid = a.clone().lerp(b, .5); mid.y += 10 + a.distanceTo(b) * .16;
  const curve = new THREE.QuadraticBezierCurve3(a, mid, b), mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, .34, 6, false), arcMat); mesh.visible = false; mesh.userData.total = mesh.geometry.index.count; marks.add(mesh); arcs.push(mesh);
}
const back = u => { const c = 1.70158; u = Math.min(1, Math.max(0, u)); return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); }, sat = u => Math.min(1, Math.max(0, u)), smooth = u => { u = sat(u); return u * u * (3 - 2 * u); };
const tmpV = new THREE.Vector3();
// pinsAt: seconds since the first pin starts to land (negative: none shown). planAt: seconds since the lines start to draw.
function setMarks({pinsAt = -1, planAt = -1, t = 0, size = 1, gap = .32} = {}) {
  for (const pin of pins) {
    const u = (pinsAt - pin.i * gap) / .55; pin.g.visible = pinsAt >= 0 && u > 0; if (!pin.g.visible) continue;
    const dist = camera.position.distanceTo(pin.g.position), k = dist * Math.tan(camera.fov * Math.PI / 360) * .042 * size, grow = back(u);
    pin.head.scale.setScalar(k * grow); pin.head.position.y = k * 2.6 + (1 - smooth(u)) * k * 6 + Math.sin(t * 2.2 + pin.i) * k * .12;
    pin.head.quaternion.copy(camera.quaternion);
    const h = Math.max(1, pin.g.position.y - .3); pin.beam.scale.set(k * 1.5, h + k * 1.2, 1); pin.beam.position.y = -h; pin.beam.quaternion.setFromAxisAngle(tmpV.set(0, 1, 0), Math.atan2(camera.position.x - pin.g.position.x, camera.position.z - pin.g.position.z)); pin.beam.material.uniforms.uFade.value = smooth(u);
    pin.ring.scale.setScalar(k * 9); pin.ring.material.uniforms.uPhase.value = ((t * .5 + pin.i * .21) % 1); pin.ring.material.uniforms.uFade.value = smooth(u);
  }
  arcs.forEach((arc, i) => { const u = sat((planAt - i * .42) / .6); arc.visible = planAt >= 0 && u > 0; if (arc.visible) arc.geometry.setDrawRange(0, Math.floor(arc.userData.total * smooth(u) / 3) * 3); });
}
const target = new THREE.Vector3();
function draw({t = 0, pos, look: at, fov = 40, train = 0, panels = 0, campaign = 'brand', pinsAt = -1, planAt = -1, markSize = 1, exposure = 1.12, fog = .0035, wetness = 1}) {
  tune.exposure = exposure; tune.fog = fog; tune.wet = wetness;
  camera.position.fromArray(pos); target.fromArray(at); camera.fov = fov; camera.aspect = W / H; camera.updateProjectionMatrix(); camera.lookAt(target);
  world.setCampaign(campaign); world.setStory({train, panels}); world.update(t, camera); life?.update(t); setMarks({pinsAt, planAt, t, size: markSize});
  M.headlight.emissiveIntensity = 7; M.taillight.emissiveIntensity = 6;
  scene.fog.density = tune.fog; renderer.toneMappingExposure = tune.exposure;
  wet.uniforms.uWet.value = tune.wet; wet.uniforms.uFog.value = tune.fog; wet.uniforms.uPuddle.value = tune.puddle; wet.uniforms.uCam.value.copy(camera.position);
  if (tune.wet > 0) drawMirror(target);
  renderer.render(scene, camera);
}
const trafficMeshes = []; scene.traverse(o => { if (o.isInstancedMesh && /^Traffic: /.test(o.name)) trafficMeshes.push(o); });
function traffic(t) { world.update(t, camera); const seen = new Map(), m = new THREE.Matrix4(), v = new THREE.Vector3(); for (const im of trafficMeshes) for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, m); v.setFromMatrixPosition(m); const sc = m.elements[0] * m.elements[0] + m.elements[2] * m.elements[2]; if (sc < .25) continue; seen.set(im.name + i, [v.x, v.z]); } return [...seen.values()]; }
// the nearest a vehicle comes to the camera, in front of it, over a shot that starts at world time t0
function nearest(shot, t0, step = 5) { let best = 1e9, mid = 0; for (let f = 0; f < LEN; f += step) { const sp = spec(shot, f), cx = sp.pos[0], cz = sp.pos[2], dx = sp.look[0] - cx, dz = sp.look[2] - cz, dl = Math.hypot(dx, dz); for (const [x, z] of traffic(t0 + f / FPS)) { const ax = x - cx, az = z - cz, along = (ax * dx + az * dz) / dl, d = Math.hypot(ax, az); if (along > -2 && d < best) best = d; if (along > 14 && along < 70 && Math.abs((ax * dz - az * dx) / dl) < 14) mid++; } } return [Math.round(best * 10) / 10, mid]; }
window.film = {traffic, nearest, SHOTS, LEN, FPS, spec, frame: (shot, f) => draw(spec(shot, f)), THREE, renderer, scene, camera, look, world, life, sky, sun, fill, night, draw, tune, wet, mirror, overlays, W, H, built: Math.round(performance.now() - t0),
  grab: (quality = .95) => canvas.toDataURL('image/jpeg', quality)};
document.documentElement.dataset.ready = '1';
