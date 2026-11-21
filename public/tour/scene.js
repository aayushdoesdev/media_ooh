// Scene construction for the AD Media site tour.
//
// What is drawn from data: the display at its catalogue size, and roads, building
// footprints, rail lines, water and parks from OpenStreetMap when context is loaded.
// What is generic: surfaces, building facades, vehicles, street lamps, sky and weather.
// The interface states this next to the canvas; nothing here claims survey accuracy.
import * as THREE from 'three';
import { mergeGeometries } from '/experience/vendor/BufferGeometryUtils.js';
import { FT, pathLength, pointAlong, bearingToVector } from './geo.js';

const UP = new THREE.Vector3(0, 1, 0), FORWARD = new THREE.Vector3(0, 0, 1);
/** Local map frame (metres east, metres north) to three.js (x east, y up, z south). */
export const toWorld = (x, n, y = 0, target = new THREE.Vector3()) => target.set(x, y, -n);

function seeded(seed) {
  let state = seed >>> 0 || 1;
  return () => { state ^= state << 13; state >>>= 0; state ^= state >> 17; state ^= state << 5; state >>>= 0; return state / 4294967296; };
}
const smooth = (edge0, edge1, value) => { const t = Math.max(0, Math.min(1, (value - edge0) / (edge1 - edge0))); return t * t * (3 - 2 * t); };
const mixColor = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t);

// ---------------------------------------------------------------------------
// Flat geometry builders
// ---------------------------------------------------------------------------
class MeshBuilder {
  constructor() { this.positions = []; this.normals = []; this.uvs = []; this.colors = []; this.indices = []; }
  get count() { return this.positions.length / 3; }
  vertex(x, y, z, nx, ny, nz, u = 0, v = 0, color) {
    this.positions.push(x, y, z); this.normals.push(nx, ny, nz); this.uvs.push(u, v);
    if (color) this.colors.push(color.r, color.g, color.b);
    return this.count - 1;
  }
  triangle(a, b, c) { this.indices.push(a, b, c); }
  build() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(this.normals, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(this.uvs, 2));
    if (this.colors.length) geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
    geometry.setIndex(this.indices);
    return geometry;
  }
}

/** A flat strip of constant width along a path (local map frame), lying at height y. */
function ribbon(builder, points, width, y, color, lateral = 0) {
  const count = points.length / 2;
  if (count < 2) return;
  const half = width / 2;
  let previousLeft = -1, previousRight = -1;
  for (let i = 0; i < count; i++) {
    const x = points[i * 2], n = points[i * 2 + 1];
    const ax = i > 0 ? x - points[i * 2 - 2] : points[2] - x, an = i > 0 ? n - points[i * 2 - 1] : points[3] - n;
    const bx = i < count - 1 ? points[i * 2 + 2] - x : ax, bn = i < count - 1 ? points[i * 2 + 3] - n : an;
    const al = Math.hypot(ax, an) || 1, bl = Math.hypot(bx, bn) || 1;
    let tx = ax / al + bx / bl, tn = an / al + bn / bl;
    const tl = Math.hypot(tx, tn);
    if (tl < 1e-6) { tx = bx / bl; tn = bn / bl; } else { tx /= tl; tn /= tl; }
    // Left of the direction of travel; widen a little at corners so the strip keeps its width.
    const lx = -tn, ln = tx;
    const miter = Math.min(2, 1 / Math.max(0.5, tx * (bx / bl) + tn * (bn / bl)));
    const cx = x + lx * lateral, cn = n + ln * lateral;
    const left = builder.vertex(cx + lx * half * miter, y, -(cn + ln * half * miter), 0, 1, 0, 0, i, color);
    const right = builder.vertex(cx - lx * half * miter, y, -(cn - ln * half * miter), 0, 1, 0, 1, i, color);
    if (previousLeft >= 0) { builder.triangle(previousLeft, previousRight, left); builder.triangle(previousRight, right, left); }
    previousLeft = left; previousRight = right;
  }
}

function dashes(builder, points, y, color, dash = 3, gap = 6, width = 0.16) {
  const total = pathLength(points);
  for (let start = gap; start + dash < total; start += dash + gap) {
    const a = pointAlong(points, start), b = pointAlong(points, start + dash);
    ribbon(builder, [a.x, a.n, b.x, b.n], width, y, color);
  }
}

function polygonShape(points) {
  const contour = [];
  for (let i = 0; i < points.length; i += 2) contour.push(new THREE.Vector2(points[i], points[i + 1]));
  if (THREE.ShapeUtils.isClockWise(contour)) contour.reverse();
  return contour;
}

function flatPolygon(builder, points, y, color) {
  const contour = polygonShape(points);
  if (contour.length < 3) return;
  const base = builder.count;
  for (const point of contour) builder.vertex(point.x, y, -point.y, 0, 1, 0, point.x / 20, point.y / 20, color);
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(contour, [])) builder.triangle(base + a, base + b, base + c);
}

// ---------------------------------------------------------------------------
// Procedural textures (generic surfaces)
// ---------------------------------------------------------------------------
function canvasTexture(size, draw, repeat = true) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  draw(canvas.getContext('2d'), size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  if (repeat) texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

function facadeTextures() {
  const random = seeded(7), bays = 8, floors = 8, size = 256, cell = size / bays;
  const windows = [];
  for (let floor = 0; floor < floors; floor++) for (let bay = 0; bay < bays; bay++) windows.push({ floor, bay, lit: random() < 0.34, tone: random() });
  const paint = (context, lit) => {
    context.fillStyle = lit ? '#000' : '#ffffff'; context.fillRect(0, 0, size, size);
    for (const window of windows) {
      const x = window.bay * cell + cell * 0.2, y = window.floor * cell + cell * 0.22;
      if (lit) { if (!window.lit) continue; context.fillStyle = window.tone > 0.5 ? '#ffd9a1' : '#fff1cf'; }
      else context.fillStyle = `rgb(${88 + window.tone * 34}, ${104 + window.tone * 34}, ${122 + window.tone * 30})`;
      context.fillRect(x, y, cell * 0.6, cell * 0.5);
    }
    if (!lit) { context.fillStyle = 'rgba(0,0,0,.07)'; for (let floor = 0; floor < floors; floor++) context.fillRect(0, floor * cell + cell - 2, size, 2); }
  };
  return { day: canvasTexture(size, context => paint(context, false)), night: canvasTexture(size, context => paint(context, true)) };
}

function radialTexture(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)') {
  return canvasTexture(128, (context, size) => {
    const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gradient.addColorStop(0, inner); gradient.addColorStop(1, outer);
    context.fillStyle = gradient; context.fillRect(0, 0, size, size);
  }, false);
}

// ---------------------------------------------------------------------------
// Sky
// ---------------------------------------------------------------------------
const SKY_VERTEX = `varying vec3 vDirection; void main() { vDirection = position; vec4 clip = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = clip.xyww; }`;
const SKY_FRAGMENT = `
uniform vec3 uZenith, uHorizon, uGround, uSunColor, uSunDirection;
uniform float uCloud, uTime, uStars, uSunGlow;
varying vec3 vDirection;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
float fbm(vec2 p) { float value = 0.0, amplitude = 0.5; for (int i = 0; i < 4; i++) { value += amplitude * noise(p); p *= 2.03; amplitude *= 0.5; } return value; }
void main() {
  vec3 d = normalize(vDirection);
  vec3 color = mix(uHorizon, uZenith, pow(max(d.y, 0.0), 0.55));
  if (d.y < 0.0) color = mix(uHorizon, uGround, min(1.0, -d.y * 6.0));
  float sun = max(dot(d, uSunDirection), 0.0);
  color += uSunColor * (pow(sun, 1100.0) * 7.0 + pow(sun, 14.0) * 0.32) * uSunGlow;
  if (d.y > 0.015) {
    vec2 uv = d.xz / (d.y + 0.14) * 0.6 + vec2(uTime * 0.004, uTime * 0.0015);
    float cover = smoothstep(0.66 - uCloud * 0.52, 0.98 - uCloud * 0.4, fbm(uv));
    vec3 cloud = mix(uHorizon, vec3(1.0), 0.4) * (0.55 + 0.45 * (1.0 - uCloud));
    color = mix(color, cloud, cover * smoothstep(0.015, 0.22, d.y) * min(1.0, 0.3 + uCloud));
  }
  if (uStars > 0.0 && d.y > 0.0) { vec2 cell = floor(d.xz / (d.y + 0.3) * 240.0); color += vec3(step(0.9978, hash(cell))) * uStars * d.y; }
  gl_FragColor = vec4(color, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/** Colours and light levels for a sun altitude (degrees) and weather. Generic atmosphere, real sun angle. */
export function atmosphere(altitude, weather) {
  const night = 1 - smooth(-9, 3, altitude);          // 0 by day, 1 at night
  const low = 1 - smooth(1, 13, altitude);             // 1 near the horizon
  const glow = low * (1 - night);                      // warm light around sunrise and sunset
  let zenith = mixColor('#2f73c9', '#4b6dab', low).lerp(new THREE.Color('#060913'), night);
  let horizon = mixColor('#bcd8ef', '#f1b47c', glow).lerp(new THREE.Color('#231f2e'), night);
  let sunColor = mixColor('#fff6e6', '#ff9d4f', glow);
  let sunIntensity = Math.max(0, Math.sin(Math.max(0, altitude) * Math.PI / 180)) ** 0.5 * 3.4;
  let ambient = 1.75 - 1.6 * night, cloud = 0.12, fogDensity = 0.00075, wet = 0, rain = 0, sunGlow = 1 - night;
  const grey = (color, target, amount) => color.lerp(new THREE.Color(target).multiplyScalar(1 - night * 0.86), amount);
  if (weather === 'haze') { horizon = grey(horizon, '#d9d5c8', 0.62); zenith = grey(zenith, '#9fb1bf', 0.42); sunIntensity *= 0.7; fogDensity = 0.0042; cloud = 0.2; sunGlow *= 0.7; }
  if (weather === 'overcast') { horizon = grey(horizon, '#c2c7c9', 0.86); zenith = grey(zenith, '#8a949c', 0.86); sunIntensity *= 0.24; ambient *= 0.92; fogDensity = 0.0017; cloud = 0.92; sunGlow *= 0.12; }
  if (weather === 'rain') { horizon = grey(horizon, '#a5acb0', 0.9); zenith = grey(zenith, '#646e77', 0.9); sunIntensity *= 0.12; ambient *= 0.72; fogDensity = 0.0048; cloud = 1; wet = 1; rain = 1; sunGlow *= 0.04; }
  const ground = horizon.clone().multiplyScalar(0.55);
  return { night, glow, zenith, horizon, ground, sunColor, sunIntensity, ambient, cloud, fogDensity, wet, rain, sunGlow, stars: night * (1 - cloud) * 0.9, exposure: 1 + night * 0.18 - (weather === 'rain' ? 0.06 : 0) };
}

// ---------------------------------------------------------------------------
// The display structure
// ---------------------------------------------------------------------------
export function displayKind(site) {
  const lighting = String(site.lighting || '').toLowerCase();
  if (site.format === 'digital' || lighting === 'led') return 'led';
  if (lighting.includes('front') || lighting.includes('back')) return 'lit';
  return 'unlit';
}

function buildHoarding(site, clearance, quality) {
  const width = Math.max(1, (site.width ?? 20) * FT), height = Math.max(1, (site.height ?? 10) * FT);
  const kind = displayKind(site);
  const group = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: 0x4b5258, roughness: 0.62, metalness: 0.55 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1b1f23, roughness: 0.7, metalness: 0.3 });
  const centreY = clearance + height / 2, depth = kind === 'led' ? 0.7 : 0.45;
  const add = (geometry, material, x, y, z, shadow = true) => { const mesh = new THREE.Mesh(geometry, material); mesh.position.set(x, y, z); mesh.castShadow = shadow && quality.shadows; mesh.receiveShadow = false; group.add(mesh); return mesh; };

  // Cabinet and frame
  add(new THREE.BoxGeometry(width + 0.5, height + 0.5, depth), dark, 0, centreY, -depth / 2 - 0.02);
  const faceMaterial = new THREE.MeshStandardMaterial({ color: kind === 'led' ? 0x000000 : 0xffffff, roughness: kind === 'led' ? 0.35 : 0.72, metalness: 0, emissive: 0xffffff, emissiveIntensity: kind === 'led' ? 1 : 0 });
  const backing = add(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ color: 0x050607 }), 0, centreY, 0.012, false);
  const face = add(new THREE.PlaneGeometry(width, height), faceMaterial, 0, centreY, 0.03, false);
  backing.renderOrder = 1; face.renderOrder = 2;

  // Supports: lattice legs for large static faces, column(s) for LED cabinets
  const legs = kind === 'led' ? (width > 9 ? 2 : 1) : Math.max(2, Math.min(4, Math.round(width / 5)));
  const legRadius = kind === 'led' ? Math.min(0.75, 0.3 + width * 0.03) : 0.26;
  for (let i = 0; i < legs; i++) {
    const x = legs === 1 ? 0 : -width * 0.36 + (width * 0.72) * (i / (legs - 1));
    const top = kind === 'led' ? clearance + 0.2 : clearance + height;
    add(new THREE.CylinderGeometry(legRadius, legRadius * 1.15, top, 12), steel, x, top / 2, -depth - legRadius - 0.1);
    if (kind !== 'led') {
      // Raking brace behind each leg
      const brace = add(new THREE.CylinderGeometry(0.12, 0.12, Math.hypot(top * 0.82, top * 0.34), 8), steel, x, top * 0.41, -depth - legRadius - 0.1 - top * 0.17);
      brace.rotation.x = Math.atan2(top * 0.34, top * 0.82);
    }
  }
  if (kind !== 'led') {
    for (let row = 0; row <= 3; row++) add(new THREE.BoxGeometry(width + 0.3, 0.16, 0.16), steel, 0, clearance + (height * row) / 3, -depth - 0.2);
    add(new THREE.BoxGeometry(width + 0.6, 0.08, 0.9), steel, 0, clearance - 0.35, 0.25); // maintenance walkway
  }

  // Lamps on arms over a front-lit face. Their heads glow at night; the face is lit by its own emissive wash.
  const lampMaterial = new THREE.MeshStandardMaterial({ color: 0x23272b, emissive: 0xfff1cf, emissiveIntensity: 0, roughness: 0.4 });
  if (kind === 'lit') {
    const lamps = Math.max(2, Math.round(width / 3.2));
    for (let i = 0; i < lamps; i++) {
      const x = -width / 2 + (width / lamps) * (i + 0.5);
      add(new THREE.CylinderGeometry(0.035, 0.035, 1.7, 6), steel, x, centreY + height / 2 + 0.55, 0.75, false).rotation.x = Math.PI / 2.9;
      add(new THREE.BoxGeometry(0.42, 0.14, 0.3), lampMaterial, x, centreY + height / 2 + 0.3, 1.5, false);
    }
  }
  // Soft halo around an LED face at night
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTexture('rgba(255,255,255,.55)', 'rgba(255,255,255,0)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, fog: false }));
  halo.scale.set(width * 2.1, height * 2.1, 1); halo.position.set(0, centreY, -0.5); halo.visible = kind === 'led'; group.add(halo);

  return { group, face, faceMaterial, backing, halo, lampMaterial, width, height, clearance, centreY, kind };
}

// ---------------------------------------------------------------------------
// Vehicles (generic)
// ---------------------------------------------------------------------------
const CAR_COLOURS = ['#f4f4f1', '#d9dbdc', '#8d949a', '#2b2f33', '#101214', '#a3282b', '#2d4f7c', '#c9b18a', '#f2c230'];
function buildTraffic(roads, count, quality) {
  const lanes = [];
  for (const road of roads) {
    if (road.k === 'service' || road.k === 'living_street') continue;
    const length = pathLength(road.p);
    if (length < 45) continue;
    const weight = length * ({ motorway: 3, trunk: 3, primary: 2.4, secondary: 1.8, tertiary: 1.2 }[road.k] ?? 0.6);
    const speed = { motorway: 19, trunk: 16, primary: 12, secondary: 10, tertiary: 9 }[road.k] ?? 6.5;
    if (road.o) lanes.push({ points: road.p, length, direction: 1, offset: road.w > 9 ? road.w / 4 : 0, weight, speed }, ...(road.w > 9 ? [{ points: road.p, length, direction: 1, offset: -road.w / 4, weight, speed }] : []));
    else lanes.push({ points: road.p, length, direction: 1, offset: road.w / 4, weight, speed }, { points: road.p, length, direction: -1, offset: road.w / 4, weight, speed });
  }
  if (!lanes.length || !count) return null;
  const random = seeded(31), totalWeight = lanes.reduce((sum, lane) => sum + lane.weight, 0);
  const pick = () => { let target = random() * totalWeight; for (const lane of lanes) { target -= lane.weight; if (target <= 0) return lane; } return lanes[0]; };
  const body = new THREE.BoxGeometry(1.75, 0.72, 4.2); body.translate(0, 0.62, 0);
  const cabin = new THREE.BoxGeometry(1.55, 0.6, 2.2); cabin.translate(0, 1.28, -0.2);
  const cars = new THREE.InstancedMesh(mergeGeometries([body, cabin]), new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0.35 }), count);
  cars.castShadow = false; cars.frustumCulled = false;
  const lampGeometry = new THREE.PlaneGeometry(1.5, 0.16);
  const heads = new THREE.InstancedMesh(lampGeometry, new THREE.MeshBasicMaterial({ color: 0xfff3d2, transparent: true, opacity: 0.3, fog: false }), count);
  const tails = new THREE.InstancedMesh(lampGeometry, new THREE.MeshBasicMaterial({ color: 0xff2a1f, transparent: true, opacity: 0.3, fog: false }), count);
  heads.frustumCulled = tails.frustumCulled = false;
  const vehicles = [], colour = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const lane = pick();
    vehicles.push({ lane, s: random() * lane.length, speed: lane.speed * (0.75 + random() * 0.5) });
    cars.setColorAt(i, colour.set(CAR_COLOURS[Math.floor(random() * CAR_COLOURS.length)]));
  }
  const group = new THREE.Group(); group.add(cars, heads, tails);
  const matrix = new THREE.Matrix4(), position = new THREE.Vector3(), quaternion = new THREE.Quaternion(), scale = new THREE.Vector3(1, 1, 1), hidden = new THREE.Vector3(0, 0, 0);
  const forward = new THREE.Vector3(), lampOffset = new THREE.Vector3(), flip = new THREE.Quaternion().setFromAxisAngle(UP, Math.PI), lampQuaternion = new THREE.Quaternion();
  return {
    group,
    update(dt, avoid) {
      for (let i = 0; i < vehicles.length; i++) {
        const vehicle = vehicles[i], lane = vehicle.lane;
        vehicle.s += vehicle.speed * dt;
        if (vehicle.s > lane.length) vehicle.s -= lane.length;
        const at = pointAlong(lane.points, lane.direction > 0 ? vehicle.s : lane.length - vehicle.s);
        const tx = at.tx * lane.direction, tn = at.tn * lane.direction;
        // Keep left: the lane is offset to the left of the direction of travel.
        position.set(at.x + -tn * lane.offset, 0.04, -(at.n + tx * lane.offset));
        forward.set(tx, 0, -tn);
        quaternion.setFromUnitVectors(FORWARD, forward);
        const near = avoid && position.distanceToSquared(avoid) < 110;
        matrix.compose(position, quaternion, near ? hidden : scale); cars.setMatrixAt(i, matrix);
        lampOffset.copy(forward).multiplyScalar(2.12).add(position).setY(0.72);
        matrix.compose(lampOffset, quaternion, near ? hidden : scale); heads.setMatrixAt(i, matrix);
        lampOffset.copy(forward).multiplyScalar(-2.12).add(position).setY(0.78);
        lampQuaternion.copy(quaternion).multiply(flip);
        matrix.compose(lampOffset, lampQuaternion, near ? hidden : scale); tails.setMatrixAt(i, matrix);
      }
      cars.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = tails.instanceMatrix.needsUpdate = true;
    },
    setNight(night) { heads.material.opacity = 0.25 + night * 0.75; tails.material.opacity = 0.3 + night * 0.7; },
    count,
  };
}

// ---------------------------------------------------------------------------
// World
// ---------------------------------------------------------------------------
export function createWorld({ renderer, context, placement, site, clearance, quality }) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xbcd8ef, 0.0008);
  const disposables = [];
  const track = object => { disposables.push(object); return object; };
  const random = seeded(Math.abs(Math.round((context.origin?.lat ?? 19) * 1e5)) + 17);

  // Ground and mapped areas
  const groundMaterial = track(new THREE.MeshStandardMaterial({ color: 0xd3cec2, roughness: 0.97 }));
  const ground = new THREE.Mesh(track(new THREE.CircleGeometry(1500, 48)), groundMaterial);
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = quality.shadows; scene.add(ground);
  const areaBuilder = new MeshBuilder();
  for (const area of context.areas ?? []) flatPolygon(areaBuilder, area.p, 0.012, new THREE.Color(area.k === 'water' ? '#6f97a8' : '#8fa878'));
  if (areaBuilder.count) { const mesh = new THREE.Mesh(track(areaBuilder.build()), track(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }))); mesh.receiveShadow = quality.shadows; scene.add(mesh); }

  // Roads: kerb strip, carriageway and lane dashes
  const kerbBuilder = new MeshBuilder(), roadBuilder = new MeshBuilder(), paintBuilder = new MeshBuilder();
  const asphalt = new THREE.Color('#5d6267'), kerb = new THREE.Color('#bdb9b0'), paint = new THREE.Color('#f3f0e6');
  for (const road of context.roads ?? []) {
    const shade = asphalt.clone().multiplyScalar(road.k === 'service' ? 1.18 : 0.94 + random() * 0.1);
    if (road.k !== 'service') ribbon(kerbBuilder, road.p, road.w + 3.4, 0.02, kerb);
    ribbon(roadBuilder, road.p, road.w, 0.035, shade);
    if (road.w >= 7) dashes(paintBuilder, road.p, 0.05, paint);
  }
  const roadMaterial = track(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }));
  for (const [builder, material] of [[kerbBuilder, track(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }))], [roadBuilder, roadMaterial], [paintBuilder, track(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.8 }))]]) {
    if (!builder.count) continue;
    const mesh = new THREE.Mesh(track(builder.build()), material); mesh.receiveShadow = quality.shadows; scene.add(mesh);
  }

  // Rail lines
  const railBuilder = new MeshBuilder();
  for (const rail of context.rails ?? []) {
    ribbon(railBuilder, rail.p, 3.4, 0.03, new THREE.Color('#7b766c'));
    ribbon(railBuilder, rail.p, 0.12, 0.09, new THREE.Color('#2b2d30'), 0.838); ribbon(railBuilder, rail.p, 0.12, 0.09, new THREE.Color('#2b2d30'), -0.838);
  }
  if (railBuilder.count) scene.add(new THREE.Mesh(track(railBuilder.build()), track(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }))));

  // Buildings: mapped footprints extruded to their tagged height, or an assumed one where untagged
  const palette = ['#efe9dc', '#e4dfd4', '#f3ead9', '#dfe5e6', '#ecd9c9', '#d5dde2', '#f1e3cf', '#e6d2bd', '#e2e9e3', '#f0d9d2', '#d9e4ee'];
  const wallBuilder = new MeshBuilder(), roofBuilder = new MeshBuilder();
  for (const building of context.buildings ?? []) {
    const contour = polygonShape(building.p);
    if (contour.length < 3) continue;
    const tone = new THREE.Color(palette[Math.floor(random() * palette.length)]).multiplyScalar(0.92 + random() * 0.1);
    let perimeter = 0;
    for (let i = 0; i < contour.length; i++) {
      const a = contour[i], b = contour[(i + 1) % contour.length], length = a.distanceTo(b);
      if (length < 0.05) continue;
      // Outward normal of a counter-clockwise ring in the map frame, converted to world space.
      const nx = (b.y - a.y) / length, nz = (b.x - a.x) / length;
      const u0 = perimeter / 25.6, u1 = (perimeter + length) / 25.6, v1 = building.h / 25.6;
      const v00 = wallBuilder.vertex(a.x, 0, -a.y, nx, 0, nz, u0, 0, tone), v10 = wallBuilder.vertex(b.x, 0, -b.y, nx, 0, nz, u1, 0, tone);
      const v11 = wallBuilder.vertex(b.x, building.h, -b.y, nx, 0, nz, u1, v1, tone), v01 = wallBuilder.vertex(a.x, building.h, -a.y, nx, 0, nz, u0, v1, tone);
      wallBuilder.triangle(v00, v10, v11); wallBuilder.triangle(v00, v11, v01);
      perimeter += length;
    }
    const base = roofBuilder.count, roofTone = tone.clone().multiplyScalar(0.7).lerp(new THREE.Color('#8f8a82'), 0.35);
    for (const point of contour) roofBuilder.vertex(point.x, building.h, -point.y, 0, 1, 0, 0, 0, roofTone);
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(contour, [])) roofBuilder.triangle(base + a, base + b, base + c);
  }
  const facade = facadeTextures(); track(facade.day); track(facade.night);
  const wallMaterial = track(new THREE.MeshStandardMaterial({ vertexColors: true, map: facade.day, emissiveMap: facade.night, emissive: 0xffe0b0, emissiveIntensity: 0, roughness: 0.88 }));
  const buildings = new THREE.Group();
  let wallMesh = null;
  if (wallBuilder.count) {
    wallMesh = new THREE.Mesh(track(wallBuilder.build()), wallMaterial);
    const roofMesh = new THREE.Mesh(track(roofBuilder.build()), track(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })));
    for (const mesh of [wallMesh, roofMesh]) { mesh.castShadow = mesh.receiveShadow = quality.shadows; buildings.add(mesh); }
  }
  scene.add(buildings);

  // The display
  const hoarding = buildHoarding(site, clearance, quality);
  const [fx, fn] = bearingToVector(placement.bearing);
  hoarding.group.position.copy(toWorld(placement.x, placement.n));
  hoarding.group.rotation.y = Math.atan2(fx, -fn);
  scene.add(hoarding.group);
  const normal = new THREE.Vector3(fx, 0, -fn), centre = toWorld(placement.x, placement.n, hoarding.centreY);

  // Generic street lamps along the approach
  const lampSpots = [];
  const approachLength = pathLength(placement.approach);
  for (let s = 18; s < approachLength; s += 34) { const at = pointAlong(placement.approach, s); lampSpots.push({ x: at.x + -at.tn * (placement.roadWidth / 2 + 1.3), n: at.n + at.tx * (placement.roadWidth / 2 + 1.3), tx: at.tx, tn: at.tn }); }
  const lampHeadMaterial = track(new THREE.MeshStandardMaterial({ color: 0x2c3034, emissive: 0xffe7b8, emissiveIntensity: 0 }));
  const poolMaterial = track(new THREE.MeshBasicMaterial({ map: track(radialTexture('rgba(255,224,170,.5)', 'rgba(255,224,170,0)')), blending: THREE.AdditiveBlending, transparent: true, opacity: 0, depthWrite: false }));
  if (lampSpots.length) {
    const poles = new THREE.InstancedMesh(track(new THREE.CylinderGeometry(0.09, 0.12, 8.5, 8)), track(new THREE.MeshStandardMaterial({ color: 0x6b7278, roughness: 0.5, metalness: 0.6 })), lampSpots.length);
    const heads = new THREE.InstancedMesh(track(new THREE.BoxGeometry(0.5, 0.14, 1.5)), lampHeadMaterial, lampSpots.length);
    const pools = new THREE.InstancedMesh(track(new THREE.CircleGeometry(11, 20)), poolMaterial, lampSpots.length);
    const matrix = new THREE.Matrix4(), quaternion = new THREE.Quaternion(), flat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2), one = new THREE.Vector3(1, 1, 1);
    lampSpots.forEach((spot, i) => {
      matrix.compose(toWorld(spot.x, spot.n, 4.25), quaternion.identity(), one); poles.setMatrixAt(i, matrix);
      const towardsRoad = new THREE.Vector3(spot.tn, 0, spot.tx); // right of travel, i.e. back over the carriageway from the left kerb
      quaternion.setFromUnitVectors(FORWARD, towardsRoad);
      matrix.compose(toWorld(spot.x, spot.n, 8.4).addScaledVector(towardsRoad, 0.9), quaternion, one); heads.setMatrixAt(i, matrix);
      matrix.compose(toWorld(spot.x, spot.n, 0.06).addScaledVector(towardsRoad, 2.4), flat, one); pools.setMatrixAt(i, matrix);
    });
    scene.add(poles, heads, pools);
  }

  const traffic = buildTraffic(context.roads ?? [], quality.vehicles, quality);
  if (traffic) scene.add(traffic.group);

  // Sky, sun and ambient light
  const skyMaterial = track(new THREE.ShaderMaterial({ vertexShader: SKY_VERTEX, fragmentShader: SKY_FRAGMENT, side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uZenith: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() }, uGround: { value: new THREE.Color() }, uSunColor: { value: new THREE.Color() }, uSunDirection: { value: new THREE.Vector3(0, 1, 0) }, uCloud: { value: 0 }, uTime: { value: 0 }, uStars: { value: 0 }, uSunGlow: { value: 1 } } }));
  const sky = new THREE.Mesh(track(new THREE.SphereGeometry(50, 32, 16)), skyMaterial); sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);
  const sun = new THREE.DirectionalLight(0xffffff, 3);
  sun.castShadow = quality.shadows;
  if (quality.shadows) {
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -230, right: 230, top: 230, bottom: -230, near: 10, far: 1500 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.7;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
  }
  sun.target.position.copy(centre).setY(0); scene.add(sun, sun.target);
  const hemisphere = new THREE.HemisphereLight(0xbcd8ef, 0x6f6a5f, 1); scene.add(hemisphere);

  // Rain: streaks in a box that follows the camera, animated on the GPU
  const drops = quality.rain;
  const rainGeometry = track(new THREE.BufferGeometry());
  const rainPositions = new Float32Array(drops * 6), rainSeeds = new Float32Array(drops * 2);
  for (let i = 0; i < drops; i++) {
    const x = (random() - 0.5) * 70, y = random() * 42, z = (random() - 0.5) * 70, seed = random();
    rainPositions.set([x, y, z, x, y, z], i * 6); rainSeeds.set([seed, seed + 2], i * 2); // second vertex is the streak's tail
  }
  rainGeometry.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  rainGeometry.setAttribute('aSeed', new THREE.BufferAttribute(rainSeeds, 1));
  const rainMaterial = track(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { uTime: { value: 0 }, uOpacity: { value: 0 }, uCentre: { value: new THREE.Vector3() } },
    vertexShader: `attribute float aSeed; uniform float uTime; uniform vec3 uCentre; varying float vTail;
      void main() { float seed = fract(aSeed); vTail = step(1.5, aSeed);
        vec3 p = position; p.y = mod(position.y - uTime * (26.0 + seed * 10.0), 42.0);
        p.xz = mod(p.xz - uCentre.xz + 35.0, 70.0) - 35.0 + uCentre.xz; p.y += uCentre.y - 8.0;
        p += vec3(0.25, 1.15, 0.1) * vTail; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `uniform float uOpacity; varying float vTail; void main() { gl_FragColor = vec4(0.86, 0.9, 0.95, uOpacity * (0.25 + 0.75 * vTail)); }` }));
  const rain = new THREE.LineSegments(rainGeometry, rainMaterial); rain.frustumCulled = false; rain.visible = false; rain.renderOrder = 5; scene.add(rain);

  let environment = null;
  const sunDirection = new THREE.Vector3(0, 1, 0);
  function setEnvironment({ altitude, azimuth, weather }) {
    // altitude and azimuth in radians; azimuth clockwise from north
    const air = atmosphere(altitude * 180 / Math.PI, weather);
    environment = { ...air, weather };
    const horizontal = Math.cos(altitude);
    sunDirection.set(Math.sin(azimuth) * horizontal, Math.sin(altitude), -Math.cos(azimuth) * horizontal).normalize();
    const lightDirection = air.night > 0.5 ? new THREE.Vector3(0.35, 0.82, 0.45).normalize() : sunDirection.clone().setY(Math.max(0.06, sunDirection.y)).normalize();
    sun.position.copy(sun.target.position).addScaledVector(lightDirection, 700);
    sun.color.copy(air.night > 0.5 ? new THREE.Color('#8fa6d8') : air.sunColor);
    sun.intensity = air.night > 0.5 ? 0.16 * air.night * (1 - air.cloud * 0.6) : air.sunIntensity;
    sun.castShadow = quality.shadows && air.night < 0.5 && air.sunIntensity > 0.25;
    hemisphere.color.copy(air.zenith).lerp(air.horizon, 0.5); hemisphere.groundColor.copy(air.ground); hemisphere.intensity = air.ambient;
    scene.fog.color.copy(air.horizon); scene.fog.density = air.fogDensity;
    const u = skyMaterial.uniforms;
    u.uZenith.value.copy(air.zenith); u.uHorizon.value.copy(air.horizon); u.uGround.value.copy(air.ground); u.uSunColor.value.copy(air.sunColor);
    u.uSunDirection.value.copy(sunDirection); u.uCloud.value = air.cloud; u.uStars.value = air.stars; u.uSunGlow.value = air.sunGlow;
    renderer.toneMappingExposure = air.exposure;
    roadMaterial.roughness = 0.92 - air.wet * 0.55; roadMaterial.color.setScalar(1 - air.wet * 0.28);
    groundMaterial.color.set(0xd3cec2).multiplyScalar(1 - air.wet * 0.22);
    wallMaterial.emissiveIntensity = air.night * 0.9;
    lampHeadMaterial.emissiveIntensity = air.night * 3; poolMaterial.opacity = air.night * 0.55;
    rain.visible = air.rain > 0; rainMaterial.uniforms.uOpacity.value = 0.34 * air.rain;
    traffic?.setNight(Math.max(air.night, air.rain * 0.7));
    // The face: LED emits by itself; a front-lit face is washed by its lamps at night; an unlit face goes dark.
    if (hoarding.kind === 'led') { hoarding.faceMaterial.emissiveIntensity = 1.02 - air.night * 0.12; hoarding.halo.material.opacity = air.night * 0.42 + air.rain * 0.08; }
    else if (hoarding.kind === 'lit') { hoarding.faceMaterial.emissiveIntensity = air.night * 0.5; hoarding.lampMaterial.emissiveIntensity = air.night * 4; }
    else hoarding.faceMaterial.emissiveIntensity = 0;
    if (quality.shadows) renderer.shadowMap.needsUpdate = true;
    return environment;
  }

  function update(dt, elapsed, camera, avoidVehiclesNear) {
    sky.position.copy(camera.position);
    skyMaterial.uniforms.uTime.value = elapsed;
    if (rain.visible) { rainMaterial.uniforms.uTime.value = elapsed; rainMaterial.uniforms.uCentre.value.copy(camera.position); }
    traffic?.update(dt, avoidVehiclesNear);
  }

  /** Does anything mapped block the straight line from an eye position to a point on the face? */
  const raycaster = new THREE.Raycaster();
  function sightlineClear(eye, target) {
    if (!wallMesh) return true;
    const direction = target.clone().sub(eye), distance = direction.length();
    raycaster.set(eye, direction.normalize()); raycaster.far = distance - 0.5;
    return raycaster.intersectObjects(buildings.children, false).length === 0;
  }

  function dispose() {
    for (const item of disposables) item.dispose?.();
    for (const material of [hoarding.faceMaterial, hoarding.lampMaterial]) material.dispose();
    scene.traverse(object => { if (object.isMesh && !disposables.includes(object.geometry)) object.geometry?.dispose?.(); });
  }

  return { scene, hoarding, centre, normal, setEnvironment, update, sightlineClear, dispose, lampCount: lampSpots.length, vehicleCount: traffic?.count ?? 0,
    get environment() { return environment; }, get sunDirection() { return sunDirection; } };
}

// ---------------------------------------------------------------------------
// Creative on the face
// ---------------------------------------------------------------------------
export function placeholderCanvas(site, label = 'YOUR BRAND HERE') {
  const aspect = Math.max(0.2, Math.min(6, (site.width ?? 2) / (site.height ?? 1)));
  const canvas = document.createElement('canvas');
  canvas.width = aspect >= 1 ? 1536 : Math.round(1536 * aspect); canvas.height = aspect >= 1 ? Math.round(1536 / aspect) : 1536;
  const context = canvas.getContext('2d'), w = canvas.width, h = canvas.height, unit = Math.min(w, h);
  const gradient = context.createLinearGradient(0, 0, w, h);
  gradient.addColorStop(0, '#ef562b'); gradient.addColorStop(0.5, '#dd3981'); gradient.addColorStop(1, '#7a45c2');
  context.fillStyle = gradient; context.fillRect(0, 0, w, h);
  context.fillStyle = 'rgba(255,255,255,.14)'; context.beginPath(); context.arc(w * 0.86, h * 0.14, unit * 0.34, 0, Math.PI * 2); context.fill();
  context.fillStyle = '#fff'; context.textAlign = 'center'; context.textBaseline = 'middle';
  let size = unit * 0.15; context.font = `700 ${size}px Manrope, "DM Sans", Arial, sans-serif`;
  while (context.measureText(label).width > w * 0.84 && size > 12) { size *= 0.92; context.font = `700 ${size}px Manrope, "DM Sans", Arial, sans-serif`; }
  context.fillText(label, w / 2, h * 0.46);
  if (site.width != null && site.height != null) { context.font = `500 ${Math.max(14, size * 0.36)}px "DM Sans", Arial, sans-serif`; context.globalAlpha = 0.9; context.fillText(`${site.width} × ${site.height} ft${site.mediaCode ? `  ·  ${site.mediaCode}` : ''}`, w / 2, h * 0.46 + size * 0.95); }
  return canvas;
}

export function slotCanvas(site, index, total) {
  const canvas = placeholderCanvas(site, 'OTHER ADVERTISER'), context = canvas.getContext('2d'), w = canvas.width, h = canvas.height;
  context.globalAlpha = 1; context.fillStyle = ['#22313b', '#2c3e36', '#3a2f42', '#3b3329', '#27364a'][index % 5]; context.fillRect(0, 0, w, h);
  context.fillStyle = 'rgba(255,255,255,.82)'; context.textAlign = 'center'; context.textBaseline = 'middle';
  const size = Math.min(w, h) * 0.085; context.font = `600 ${size}px "DM Sans", Arial, sans-serif`;
  context.fillText('Another advertiser’s slot', w / 2, h * 0.45);
  context.font = `500 ${size * 0.62}px "DM Sans", Arial, sans-serif`; context.fillStyle = 'rgba(255,255,255,.55)';
  context.fillText(`Slot ${index + 1} of ${total} in the loop`, w / 2, h * 0.45 + size * 1.25);
  return canvas;
}

export function canvasToTexture(canvas, renderer) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return texture;
}
