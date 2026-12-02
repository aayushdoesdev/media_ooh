// Instant OS: the home page's 3D opening (v38; v36's film with a new logo entry). Plain WebGL2, no library.
// One continuous film, drawn small and shown through one glyph pass (characters from an atlas, CRT curvature, heavy
// scanlines and bloom, a slight flicker, a chromatic split on every glitch):
//   1. v38: the logo's entry. AD Media OOH's "AD" mark (mark.js, from AD Media's own logo) builds itself out of glyphs:
//      its 2,300 cells spiral in from a cloud in front of it, A to D, each one an amber streak that locks into place with
//      a flash and takes on its colour from AD Media's eight. A glitch pulse marks the finished mark; a band of light
//      sweeps across it as it turns to face the camera, which then flies through the counter of its D...
//   2. ...straight into the avenue, down between glyph towers and low past hoardings that carry AD Media's colours, out
//      along the promenade's road and its lamps, banking right...
//   3. ...and rises over the sea wall to the giant screen, which powers on with the visitor's design in clean full colour
//      (../journey/creative.js). Once settled: a slow orbit; as the visitor scrolls away, the camera pulls back and the
//      picture drifts off in glyphs.
// The city and everything in it is illustrative; the page says so. Contract with the page: docs/v36-hero.md, with
// v38's additions in docs/v38-animated.md (the page takes over from the settled screen and unloads this frame).
// Started by index.html, which shows the still instead when there is no WebGL2, Save-Data or a slow connection.
import { drawCreative } from '../journey/creative.js?v=35';
import { MARK } from './mark.js?v=39';

// (Browser globals are read through globalThis, so the tests can import the module's pure parts in Node.)
const G = globalThis, Q = new URLSearchParams(G.location?.search ?? ''), DEBUG = Q.has('debug'), CAPTURE = Q.get('capture'), FIXED = Q.has('fixed') || Boolean(CAPTURE);
const REDUCED = Q.has('reduced') || Boolean(G.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
const EMBEDDED = Boolean(G.parent) && G.parent !== G, AUTO = Q.has('auto') || !EMBEDDED;
let HOLD = Q.has('hold') ? Math.max(0, Number(Q.get('hold')) || 0) : null; // (tests: ?hold=s, or __instant.hold = s)
const file = name => new URL(name, import.meta.url).href;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const smoother = t => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };

// ---------- timing (seconds) ----------
/** reveal: the picture scans in; film: the whole flight; power: when the screen comes on (seconds before the end);
 *  hand: a skip glides to the end in this long; build: when the logo builds itself out of glyphs (v38). */
export const TIME = { reveal: .45, film: 5, power: [.95, .35], hand: .7, build: [0, 1.55] };
/** Exposure of the glyph pass at the start of the film (the mark and the high city are lifted); it is back to 1 well
 *  before the camera settles, so the held view and the stills made from it are not changed by it. */
export const EXPOSURE = { high: 1.8 };
/** The camera's speed through the film: a slow push while the logo builds itself and turns to face it, a swoop, then a
 *  long ease into the view. */
export function speed(t) {
  const T = TIME.film; if (t <= 0 || t >= T) return 0;
  return mix(.07, 1, smooth(1.75, 2.45, t)) * (1 - smoother((t - (T - 1.25)) / 1.25));
}
/** v38: the logo's build at film time t, 0 (a cloud of glyphs) to 1 (every cell locked into the mark). */
export const buildAt = t => clamp((t - TIME.build[0]) / (TIME.build[1] - TIME.build[0]));
/** The order each cell of the mark arrives in (0 first, 1 last): left to right, A to D, with a little scatter (the
 *  same hash as the mark's vertex shader, so the tests can check the order the picture follows). */
export function arrival(x, y) {
  const h = v => { const s = Math.sin(v) * 43758.5453; return s - Math.floor(s); };
  return clamp((x / 64 + .5) * .7 + h(x * 12.9898 + y * 78.233) * .3);
}
/** Film time to the share of the path flown (the integral of speed), as a table. */
function progressTable(steps = 400) {
  const out = new Float32Array(steps + 1); let sum = 0;
  for (let i = 1; i <= steps; i++) { const t0 = (i - 1) / steps * TIME.film, t1 = i / steps * TIME.film; sum += (speed(t0) + speed(t1)) / 2; out[i] = sum; }
  for (let i = 0; i <= steps; i++) out[i] /= sum;
  return out;
}
const PROGRESS = progressTable();
export function progress(t) { const k = clamp(t / TIME.film) * (PROGRESS.length - 1), i = Math.floor(k); return i >= PROGRESS.length - 1 ? 1 : mix(PROGRESS[i], PROGRESS[i + 1], k - i); }

// ---------- the illustrative sea front (metres; y up; the bay's centre at the origin) ----------
const R = 380, ARC = [-1.32, 1.22], LAMP = 28;
export const SCREEN = { th: .1, r: R + 3.6, w: 30, h: 15, y: 19.5, margin: 1.7, arm: 4.4, bar: .5 };
/** The avenue the camera swoops down: its bearing, half width, and how far inland it runs. */
export const AVENUE = { th: -.3, half: 11, from: R + 33, to: R + 560 };
const pol = (th, r, y = 0) => [r * Math.sin(th), y, r * Math.cos(th)];
const V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: a => Math.hypot(a[0], a[1], a[2]), norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  lerp: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
  sum: (...terms) => terms.reduce((acc, [v, s]) => [acc[0] + v[0] * s, acc[1] + v[1] * s, acc[2] + v[2] * s], [0, 0, 0]),
  rotY: (v, a) => [v[0] * Math.cos(a) + v[2] * Math.sin(a), v[1], -v[0] * Math.sin(a) + v[2] * Math.cos(a)],
};
const UP = [0, 1, 0], bay = th => [-Math.sin(th), 0, -Math.cos(th)], across = th => [-Math.cos(th), 0, Math.sin(th)];
// The giant screen: its face's centre, the way it faces (towards the bay), its right (as a viewer sees it), its four
// corners and the box round its corner brackets (both clockwise from the top left).
export const S = (() => {
  const n = bay(SCREEN.th), right = across(SCREEN.th), c = pol(SCREEN.th, SCREEN.r, SCREEN.y), w = SCREEN.w / 2, h = SCREEN.h / 2, e = SCREEN.margin + SCREEN.bar / 2;
  const at = (x, y) => V.sum([c, 1], [right, x], [UP, y]);
  return { c, n, right, face: [at(-w, h), at(w, h), at(w, -h), at(-w, -h)], box: [at(-w - e, h + e), at(w + e, h + e), at(w + e, -h - e), at(-w - e, -h - e)] };
})();
// The mark: a sculpture 64 m wide standing over a plaza at the head of the avenue, facing inland (towards where the film
// starts), placed so that the counter of its D (which the camera flies through) is on the avenue's middle line.
// `along`: its distance inland; `cell`: one grid cell in metres; `depth`: the slab; `bevel`: how far a ribbon's middle
// stands out from its edges (the ribbons are rounded, so the light runs across them).
export const MARKED = (() => {
  const cell = 64 / MARK.cols, depth = 3.2, bevel = 2.6, along = R + 380, passY = 34;
  const out = V.mul(bay(AVENUE.th), -1), right = V.mul(across(AVENUE.th), -1);
  let sx = 0, sy = 0, n = 0; // the D's counter: the open cells inside the D's bowl (rows 14 to 35, columns 50 to 82)
  for (let row = 14; row <= 35; row++) for (let col = 50; col <= 82; col++) if (MARK.cells[row * MARK.cols + col] === '.') { sx += col; sy += row; n++; }
  const hx = ((sx / n) - (MARK.cols - 1) / 2) * cell, hy = ((MARK.rows - 1) / 2 - sy / n) * cell;
  const hole = pol(AVENUE.th, along, passY), c = V.sum([hole, 1], [right, -hx], [UP, -hy]);
  return { c, cell, depth, bevel, along, out, right, w: MARK.cols * cell, h: MARK.rows * cell, hole, hx, hy };
})();

// ---------- math ----------
function lookAt(e, t, up = UP) {
  const z = V.norm(V.sub(e, t)), x = V.norm(V.cross(up, z)), y = V.cross(z, x);
  return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -V.dot(x, e), -V.dot(y, e), -V.dot(z, e), 1]);
}
/** A perspective lens whose axis lands on the point (cx, cy) of a W x H picture instead of its centre. */
function lens(fov, W, H, cx, cy, n, f) {
  const t = n * Math.tan(fov * Math.PI / 360), r = t * W / H, sx = -(2 * cx / W - 1) * r, sy = -(1 - 2 * cy / H) * t;
  const l = -r + sx, rr = r + sx, b = -t + sy, tt = t + sy;
  return new Float32Array([2 * n / (rr - l), 0, 0, 0, 0, 2 * n / (tt - b), 0, 0, (rr + l) / (rr - l), (tt + b) / (tt - b), -(f + n) / (f - n), -1, 0, 0, -2 * f * n / (f - n), 0]);
}
function mul4(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; }
function inv4(m) {
  const [a00, a01, a02, a03, a10, a11, a12, a13, a20, a21, a22, a23, a30, a31, a32, a33] = m;
  const b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10, b02 = a00 * a13 - a03 * a10, b03 = a01 * a12 - a02 * a11, b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12;
  const b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30, b08 = a20 * a33 - a23 * a30, b09 = a21 * a32 - a22 * a31, b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32;
  const d = 1 / (b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06);
  return new Float32Array([(a11 * b11 - a12 * b10 + a13 * b09) * d, (a02 * b10 - a01 * b11 - a03 * b09) * d, (a31 * b05 - a32 * b04 + a33 * b03) * d, (a22 * b04 - a21 * b05 - a23 * b03) * d,
    (a12 * b08 - a10 * b11 - a13 * b07) * d, (a00 * b11 - a02 * b08 + a03 * b07) * d, (a32 * b02 - a30 * b05 - a33 * b01) * d, (a20 * b05 - a22 * b02 + a23 * b01) * d,
    (a10 * b10 - a11 * b08 + a13 * b06) * d, (a01 * b08 - a00 * b10 - a03 * b06) * d, (a30 * b04 - a31 * b02 + a33 * b00) * d, (a21 * b02 - a20 * b04 - a23 * b00) * d,
    (a11 * b07 - a10 * b09 - a12 * b06) * d, (a00 * b09 - a01 * b07 + a02 * b06) * d, (a31 * b01 - a30 * b03 - a32 * b00) * d, (a20 * b03 - a21 * b01 + a22 * b00) * d]);
}
function project(m, p) { const w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return [(m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w, (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w, w]; }
/** The 3x3 map from four points of the picture (0..1, y up) to the corners of the design (0..1, y down), column-major. */
export function homography(pts) {
  const to = [[0, 0], [1, 0], [1, 1], [0, 1]], rows = [];
  for (let i = 0; i < 4; i++) { const [x, y] = pts[i], [u, v] = to[i]; rows.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]); }
  for (let c = 0; c < 8; c++) {
    let p = c; for (let r = c + 1; r < 8; r++) if (Math.abs(rows[r][c]) > Math.abs(rows[p][c])) p = r;
    [rows[c], rows[p]] = [rows[p], rows[c]]; if (Math.abs(rows[c][c]) < 1e-12) return null;
    for (let r = 0; r < 8; r++) if (r !== c) { const k = rows[r][c] / rows[c][c]; for (let j = c; j <= 8; j++) rows[r][j] -= k * rows[c][j]; }
  }
  const [a, b, c, d, e, f, g, h] = rows.map((row, i) => row[8] / row[i]);
  return new Float32Array([a, d, g, b, e, h, c, f, 1]);
}
/** One smooth path through the points (centripetal Catmull-Rom), walked by distance: at(0) is the first point, at(1)
 *  the last. `at.u(i)` is the share of the path at the i-th point. */
export function spline(points) {
  const P = [V.sub(V.mul(points[0], 2), points[1]), ...points, V.sub(V.mul(points.at(-1), 2), points.at(-2))];
  const knot = (a, b) => Math.sqrt(Math.max(V.len(V.sub(b, a)), 1e-4));
  const seg = (i, s) => {
    const [p0, p1, p2, p3] = [P[i], P[i + 1], P[i + 2], P[i + 3]], t1 = knot(p0, p1), t2 = t1 + knot(p1, p2), t3 = t2 + knot(p2, p3), u = t1 + (t2 - t1) * s;
    const L = (a, b, ta, tb) => V.lerp(a, b, (u - ta) / (tb - ta));
    const a1 = L(p0, p1, 0, t1), a2 = L(p1, p2, t1, t2), a3 = L(p2, p3, t2, t3);
    return L(L(a1, a2, 0, t2), L(a2, a3, t1, t3), t1, t2);
  };
  const table = [[0, 0, 0]], marks = [0]; let total = 0, last = points[0];
  for (let i = 0; i < points.length - 1; i++) { for (let j = 1; j <= 48; j++) { const p = seg(i, j / 48); total += V.len(V.sub(p, last)); last = p; table.push([total, i, j / 48]); } marks.push(total); }
  const at = u => {
    const want = clamp(u) * total; let lo = 0, hi = table.length - 1;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (table[mid][0] < want) lo = mid; else hi = mid; }
    const [d0, i0, s0] = table[lo], [d1, i1, s1] = table[hi], k = d1 > d0 ? (want - d0) / (d1 - d0) : 0;
    return i0 === i1 ? seg(i0, mix(s0, s1, k)) : seg(i1, s1 * k);
  };
  at.u = i => marks[i] / total; at.total = total;
  return at;
}
function mulberry(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---------- the city, as plain arrays ----------
// Surfaces: x y z, u v, material, value, shade. Materials: 0 plain, 1 road, 2 walkway, 3 hill, 4 the giant screen's
// face (a mask), 5 a hoarding's face, 6 a bright frame. Towers: x base z, w h d, turn, seed. Points: x y z (radius,
// height, angle for a car), size, brightness, warmth, kind (0 still, 1 car, 2 boat, 3 aviation light), speed or phase.
function buildCity() {
  const rand = mulberry(35), surf = [], towers = [], points = [];
  const tri = (a, b, c, ua, ub, uc, mat, val, shade) => { for (const [p, uv] of [[a, ua], [b, ub], [c, uc]]) surf.push(p[0], p[1], p[2], uv[0], uv[1], mat, val, shade); };
  const quad = (a, b, c, d, mat, val, shade, uv = [[0, 0], [1, 0], [1, 1], [0, 1]]) => { tri(a, b, c, uv[0], uv[1], uv[2], mat, val, shade); tri(a, c, d, uv[0], uv[2], uv[3], mat, val, shade); };
  const ring = (r0, r1, y, t0, t1, mat, val) => {
    const n = Math.max(2, Math.ceil(Math.abs(t1 - t0) * 40)), rm = (r0 + r1) / 2;
    for (let i = 0; i < n; i++) { const a = mix(t0, t1, i / n), b = mix(t0, t1, (i + 1) / n); quad(pol(a, r0, y), pol(b, r0, y), pol(b, r1, y), pol(a, r1, y), mat, val, 1, [[a * rm, 0], [b * rm, 0], [b * rm, 1], [a * rm, 1]]); }
  };
  const wall = (r, y0, y1, t0, t1, val) => { const n = Math.max(2, Math.ceil(Math.abs(t1 - t0) * 40)); for (let i = 0; i < n; i++) { const a = mix(t0, t1, i / n), b = mix(t0, t1, (i + 1) / n); quad(pol(a, r, y0), pol(b, r, y0), pol(b, r, y1), pol(a, r, y1), 0, val, 1); } };
  const box = (c, w, h, d, turn, mat, val) => { // c: the centre of its base
    const cs = Math.cos(turn), sn = Math.sin(turn), at = (x, y, z) => [c[0] + cs * x + sn * z, c[1] + y, c[2] - sn * x + cs * z];
    const x = w / 2, z = d / 2, p = [at(-x, 0, -z), at(x, 0, -z), at(x, 0, z), at(-x, 0, z), at(-x, h, -z), at(x, h, -z), at(x, h, z), at(-x, h, z)];
    quad(p[0], p[1], p[5], p[4], mat, val, .85); quad(p[1], p[2], p[6], p[5], mat, val, .95); quad(p[2], p[3], p[7], p[6], mat, val, 1);
    quad(p[3], p[0], p[4], p[7], mat, val, .9); quad(p[4], p[5], p[6], p[7], mat, val, .72);
  };
  const facing = (c, right, w, h, mat, val) => { const r = V.mul(right, w / 2), u = [0, h / 2, 0]; quad(V.add(V.sub(c, r), u), V.add(V.add(c, r), u), V.sub(V.add(c, r), u), V.sub(V.sub(c, r), u), mat, val, 1); };
  // How far a point is from the avenue's middle line, sideways (metres), and how far inland along it.
  const aside = (x, z) => { const t = across(AVENUE.th); return Math.abs(x * t[0] + z * t[2]); }, along = (x, z) => { const o = V.mul(bay(AVENUE.th), -1); return x * o[0] + z * o[2]; };
  const inAvenue = (x, z, w) => along(x, z) > AVENUE.from - 8 && along(x, z) < AVENUE.to + 30 && aside(x, z) < AVENUE.half + 3 + w / 2;
  // The plaza round the mark is kept open, so the mark stands clear and the camera's first view of it is not blocked.
  const inPlaza = (x, z, w) => { const a = along(x, z), t = across(AVENUE.th), s = x * t[0] + z * t[2]; return a > MARKED.along - 50 - w / 2 && a < MARKED.along + 175 + w / 2 && Math.abs(s - MARKED.hx) < 64 + w / 2; };

  // Ground: the bay is the sea (drawn apart); land round it, the walkway, the road, the sea wall and two headlands.
  const L0 = ARC[0] - .36, L1 = ARC[1] + .36, TIP = [R - 150, R - 110];
  ring(R + 33, R + 1500, .55, L0, L1, 0, .045);
  ring(TIP[0], R + 33, .55, L0, ARC[0], 0, .05); ring(TIP[1], R + 33, .55, ARC[1], L1, 0, .05);
  ring(R, R + 9, 1.1, ARC[0], ARC[1], 2, .07); ring(R + 9, R + 33, .6, ARC[0], ARC[1], 1, .045);
  wall(R, 0, 1.1, ARC[0], ARC[1], .3); wall(TIP[0], 0, .55, L0, ARC[0], .1); wall(TIP[1], 0, .55, ARC[1], L1, .1);
  quad(pol(ARC[0], TIP[0], 0), pol(ARC[0], R, 0), pol(ARC[0], R, 1.1), pol(ARC[0], TIP[0], .55), 0, .1, .9);
  quad(pol(ARC[1], TIP[1], 0), pol(ARC[1], R, 0), pol(ARC[1], R, 1.1), pol(ARC[1], TIP[1], .55), 0, .1, .9);
  // The avenue's road: a lit strip from the sea front inland (u: metres along it, for the lamps' pools).
  {
    const o = V.mul(bay(AVENUE.th), -1), t = across(AVENUE.th), w = AVENUE.half;
    for (let s = AVENUE.from; s < AVENUE.to; s += 20) {
      const a = V.mul(o, s), b = V.mul(o, s + 20);
      quad(V.add(V.add(a, V.mul(t, -w)), [0, .62, 0]), V.add(V.add(a, V.mul(t, w)), [0, .62, 0]), V.add(V.add(b, V.mul(t, w)), [0, .62, 0]), V.add(V.add(b, V.mul(t, -w)), [0, .62, 0]), 1, .05, 1, [[s, 0], [s, 1], [s + 20, 1], [s + 20, 0]]);
    }
  }
  // A hill on the right-hand headland, with houses on it.
  const hill = pol(ARC[1] + .2, R + 110), hillR = 300, hillH = 64;
  const hillAt = (x, z) => { const d = Math.hypot(x - hill[0], z - hill[2]) / hillR; return d >= 1 ? 0 : hillH * Math.cos(d * Math.PI / 2) ** 2; };
  const hillPoint = (i, j) => { const rr = hillR * i / 9, a = j / 28 * Math.PI * 2, x = hill[0] + rr * Math.cos(a), z = hill[2] + rr * Math.sin(a); return [x, hillAt(x, z) + .5, z]; };
  for (let i = 0; i < 9; i++) for (let j = 0; j < 28; j++) quad(hillPoint(i, j), hillPoint(i + 1, j), hillPoint(i + 1, j + 1), hillPoint(i, j + 1), 3, .06, 1);
  // (A tower along the avenue has 1 added to its seed: the shader gives it more lit windows and light from the street.)
  const tower = (x, z, w, d, h, turn, base = 0, canyon = false) => { if (inAvenue(x, z, Math.max(w, d)) || inPlaza(x, z, Math.max(w, d))) return; towers.push(x, base, z, w, h, d, turn, rand() + (canyon ? 1 : 0)); if (h > 92) points.push(x, base + h + 1.6, z, 1.7, .9, 1, 3, rand() * 6); };
  // The first row on the promenade: low and close together. Then rings of blocks and towers, taller at the two ends and
  // along the avenue (a canyon for the camera).
  const row1 = [];
  for (let th = ARC[0] + .01; th < ARC[1] - .01;) {
    const w = 18 + rand() * 16, r = R + 50; th += w / 2 / r;
    const h = 17 + rand() * 13, [x, , z] = pol(th, r); if (!inAvenue(x, z, w)) { tower(x, z, w, 19 + rand() * 6, h, th); row1.push([th, h]); }
    th += (w / 2 + 3 + rand() * 7) / r;
  }
  for (let r = R + 86; r < R + 1100; r += 30 + (r - R) * .035) {
    const keep = clamp(1.08 - (r - R) / 1250);
    for (let th = L0 + .02; th < L1 - .02;) {
      const w = 15 + rand() * 18, step = (w + 9 + rand() * 20) / r;
      if (rand() < keep) {
        const end = Math.max(smooth(ARC[0] + .25, ARC[0] - .2, th), smooth(ARC[1] - .3, ARC[1] + .15, th)) * .6;
        let h = 20 + 40 * rand() ** 2 + 40 * end; if (rand() < .13 + end * .3) h = 72 + 130 * rand() ** 1.3;
        const jr = r + (rand() - .5) * 12, jt = th + (rand() - .5) * step * .3, [x, , z] = pol(jt, jr);
        const canyon = aside(x, z) < AVENUE.half + 60 && along(x, z) < AVENUE.to;
        if (canyon) h = Math.max(h, 44 + 66 * rand());
        tower(x, z, w, 14 + rand() * 18, h, jt + (rand() - .5) * .25, hillAt(x, z), canyon);
      }
      th += step;
    }
  }
  for (let i = 0; i < 26; i++) { // the left headland's cluster of tall towers
    const th = mix(L0 + .04, ARC[0] + .02, rand()), r = mix(TIP[0] + 20, R + 70, rand()), [x, , z] = pol(th, r);
    tower(x, z, 20 + rand() * 14, 20 + rand() * 12, 60 + rand() * 110, th + rand() * .3);
  }
  // Hoardings on the first row's roofs, and two on poles along the walkway, all facing the bay.
  for (const want of [-.66, -.36, .38, .7]) {
    if (!row1.length) break;
    const [th, h] = row1.reduce((best, item) => Math.abs(item[0] - want) < Math.abs(best[0] - want) ? item : best), w = 15, hh = 7.5;
    box(pol(th, R + 46.2, h + 1.6), w + 1, hh + 1, 1, th, 6, .3);
    facing(pol(th, R + 45.6, h + 2.1 + hh / 2), across(th), w, hh, 5, rand());
  }
  for (const th of [-.44, .6]) {
    const w = 13, hh = 6.5;
    box(pol(th, R + 6.6, 1.1), 1, 11.6, 1, th, 0, .12); box(pol(th, R + 6.9, 11.8), w + .9, hh + .9, .9, th, 6, .3);
    facing(pol(th, R + 6.4, 15.5), across(th), w, hh, 5, rand());
  }
  // Hoardings along the avenue, on poles at either side, turned towards the camera coming down it from inland.
  {
    const o = V.mul(bay(AVENUE.th), -1), t = across(AVENUE.th);
    [[R + 80, 1], [R + 140, -1], [R + 200, 1], [R + 260, -1], [R + 320, 1]].forEach(([s, side], i) => {
      const base = V.add(V.mul(o, s), V.mul(t, side * (AVENUE.half + 2.5))), turn = AVENUE.th + side * .45, right = V.mul(V.rotY(t, side * .45), -1), w = 12, hh = 6;
      box(base, .9, 10, .9, turn, 0, .12); box(V.add(base, [0, 9.4, 0]), w + .8, hh + .8, .8, turn, 6, .3);
      facing(V.sum([base, 1], [UP, 12.8], [V.rotY(o, side * .45), .46]), right, w, hh, 5, (i + 1) * .19);
    });
    // Street lamps down both kerbs of the avenue.
    for (let s = AVENUE.from + 10; s < AVENUE.to; s += 26) for (const side of [-1, 1]) points.push(...V.add(V.mul(o, s), V.add(V.mul(t, side * (AVENUE.half - .5)), [0, 8, 0])), 3, .95, .1, 0, 0);
  }
  // The giant screen: two legs, a deep frame and its face (the face is a mask; the design is laid on it afterwards).
  {
    const th = SCREEN.th, bottom = SCREEN.y - SCREEN.h / 2;
    for (const side of [-1, 1]) box(V.add(pol(th, SCREEN.r + 1.2, 1.1), V.mul(S.right, side * 9.5)), 1.6, bottom - 1.6, 1.6, th, 0, .14);
    box(pol(th, SCREEN.r + .9, bottom - 1.1), SCREEN.w + 2.2, SCREEN.h + 2.2, 1.6, th, 6, .26);
    facing(S.c, S.right, SCREEN.w, SCREEN.h, 4, 0);
  }
  // Lamps along both kerbs (the necklace), cars in four lanes, a few boats' lights in the bay.
  for (const r of [R + 9.6, R + 32.4]) for (let th = ARC[0] + .008; th < ARC[1]; th += LAMP / r) points.push(...pol(th, r, 9), 3.4, 1, 0, 0, 0);
  for (const [r, dir] of [[R + 13.5, 1], [R + 17.5, 1], [R + 24.5, -1], [R + 28.5, -1]]) for (let i = 0; i < 24; i++) points.push(r, .9, mix(ARC[0], ARC[1], (i + rand() * .8) / 24), 2, dir > 0 ? .8 : .62, dir > 0 ? 0 : .75, 1, dir * (.055 + rand() * .03));
  for (let i = 0; i < 7; i++) points.push(...pol(mix(-.9, .9, rand()), 110 + rand() * 210, 1.6), 1.8, .62, .2, 2, rand() * 6);
  return { surf: new Float32Array(surf), towers: new Float32Array(towers), points: new Float32Array(points) };
}
/** The mark's cells as instances, two vec4s each: x, y (metres, in the mark's own plane), colour (1 to 8), shade (1 lit,
 *  .6 in a fold of the ribbon); then the bevel's normal (x, y), its height (0 at a ribbon's edge, 1 in its middle) and
 *  whether the cell is on the edge (its rim is lit, like a sign's). The bevel comes from each cell's distance to the
 *  nearest open cell, so every ribbon is rounded and the light runs across it as the mark turns. */
export function buildMark() {
  const { cols, rows, cells } = MARK, N = cols * rows, code = new Uint8Array(N);
  for (let k = 0; k < N; k++) code[k] = cells.charCodeAt(k); // 46 is '.', an open cell
  // Two passes of a chamfer distance (1 across, 1.41 diagonally; outside the grid counts as open): linear, no queue.
  const dist = new Float32Array(N), at = (c, r) => (c < 0 || r < 0 || c >= cols || r >= rows) ? 0 : dist[r * cols + c];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const k = r * cols + c; dist[k] = code[k] === 46 ? 0 : Math.min(at(c - 1, r) + 1, at(c, r - 1) + 1, at(c - 1, r - 1) + 1.41, at(c + 1, r - 1) + 1.41);
  }
  for (let r = rows - 1; r >= 0; r--) for (let c = cols - 1; c >= 0; c--) {
    const k = r * cols + c; if (dist[k] > 0) dist[k] = Math.min(dist[k], at(c + 1, r) + 1, at(c, r + 1) + 1, at(c + 1, r + 1) + 1.41, at(c - 1, r + 1) + 1.41);
  }
  const height = new Float32Array(N); for (let k = 0; k < N; k++) height[k] = dist[k] > 0 ? Math.sin(Math.min(1, (dist[k] - 1) / 3.2) * Math.PI / 2) : 0;
  const h = (c, r) => (c < 0 || r < 0 || c >= cols || r >= rows) ? 0 : height[r * cols + c];
  const slope = MARKED.bevel / (2 * MARKED.cell), out = new Float32Array(N * 8); let n = 0;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const k = r * cols + c, ch = code[k]; if (ch === 46) continue;
    const lower = ch >= 97, gx = (h(c + 1, r) - h(c - 1, r)) * slope, gy = (h(c, r - 1) - h(c, r + 1)) * slope, l = Math.sqrt(gx * gx + gy * gy + 1);
    out.set([(c - (cols - 1) / 2) * MARKED.cell, ((rows - 1) / 2 - r) * MARKED.cell, ch - (lower ? 96 : 64), lower ? 1 : .6, -gx / l, -gy / l, height[k], dist[k] <= 1 ? 1 : 0], n * 8); n++;
  }
  return out.slice(0, n * 8);
}

// ---------- shaders (red: brightness; green: warmth; blue: AD Media colour, 0 for none; alpha 0 marks the screen) ----------
const HEAD = '#version 300 es\nprecision highp float;\n';
const HASH = 'float h12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}\nfloat vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h12(i),h12(i+vec2(1,0)),f.x),mix(h12(i+vec2(0,1)),h12(i+vec2(1,1)),f.x),f.y);}\n';
const FOG = 'float fog(float L,float d){return mix(L,.075,1.-exp(-d/1900.));}\n';
export const FULL = HEAD + 'out vec2 vNdc;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));vNdc=p*2.-1.;gl_Position=vec4(vNdc,0.,1.);}';
const SPECTRUM_GLSL = `const vec3 SPEC[8]=vec3[8](${MARK.spectrum.map(hex => `vec3(${[1, 3, 5].map(i => (parseInt(hex.slice(i, i + 2), 16) / 255).toFixed(3)).join(',')})`).join(',')});\n`;
const SHADERS = {
  sky: [FULL, HEAD + HASH + `uniform mat4 uInv;uniform vec3 uEye,uMoon;uniform float uTime;in vec2 vNdc;out vec4 o;
void main(){vec4 w=uInv*vec4(vNdc,1.,1.);vec3 d=normalize(w.xyz/w.w-uEye);float e=d.y,ep=max(e,0.);
 float L=.022+.06*exp(-ep*5.)+.035*exp(-ep*16.)*smoothstep(-.2,.9,d.z);
 vec3 s=d*120.,si=floor(s);float hs=h12(si.xy+si.z*17.13);vec3 sf=fract(s)-.5;
 L+=step(.9945,hs)*smoothstep(.5,.0,length(sf))*.85*smoothstep(.04,.2,e)*(.65+.35*sin(uTime*2.1+hs*60.));
 float m=dot(d,uMoon);L+=smoothstep(.99955,.99972,m)+pow(max(m,0.),900.)*.45+pow(max(m,0.),24.)*.12;
 if(e>.02){vec2 cp=d.xz/(e+.1)*.8+vec2(uTime*.006,0.);float c=vn(cp*1.4)*.62+vn(cp*3.3)*.38;L+=.05*smoothstep(.45,.85,c)*exp(-e*2.2);}
 o=vec4(L,.25,0.,1.);}`],
  sea: [HEAD + 'layout(location=0) in vec2 aP;uniform mat4 uVP;out vec3 vW;void main(){vW=vec3(aP.x,0.,aP.y);gl_Position=uVP*vec4(vW,1.);}',
    HEAD + HASH + FOG + `uniform vec3 uEye,uSc,uSr,uSn,uMoon;uniform vec2 uSs;uniform float uTime,uLamp,uArc0,uArc1;in vec3 vW;out vec4 o;
void main(){vec3 v=normalize(vW-uEye);float dist=length(vW-uEye),t=uTime;vec2 q=vW.xz*.05;
 vec2 g=vec2(vn(q+vec2(t*.35,t*.12))-vn(q+vec2(t*.35+.35,t*.12)),vn(q*1.3+vec2(-t*.2,t*.31))-vn(q*1.3+vec2(-t*.2,t*.31+.35)));
 vec3 n=normalize(vec3(g.x*1.1,1.,g.y*1.1)),r=reflect(v,n);float fr=.3+.7*pow(1.-clamp(-v.y,0.,1.),5.);
 float L=.028+.045*smoothstep(.55,.92,vn(vec2(vW.x*.012,vW.z*.07)+vec2(t*.05,t*.35)))+.6*fr*pow(max(dot(r,uMoon),0.),220.);
 float den=dot(r,uSn);if(den<-1e-3){float k=dot(uSc-vW,uSn)/den;if(k>0.){vec3 h=vW+r*k-uSc;float a=dot(h,uSr),b=h.y;
  L+=.55*fr*(1.-smoothstep(uSs.x*.5-2.,uSs.x*.5+3.,abs(a)))*(1.-smoothstep(uSs.y*.5-1.5,uSs.y*.5+4.,abs(b)));}}
 vec2 P=vW.xz,D=r.xz;float A=dot(D,D),B=2.*dot(P,D),C=dot(P,P)-uLamp*uLamp,disc=B*B-4.*A*C;
 if(disc>0.&&A>1e-5){float k=(-B+sqrt(disc))/(2.*A),y=r.y*k;vec2 hit=P+D*k;float th=atan(hit.x,hit.y);
  if(th>uArc0&&th<uArc1){float pat=pow(.5+.5*cos(6.2832*(th-uArc0-.008)*uLamp/28.),10.);L+=.4*fr*pat*smoothstep(3.,8.,y)*(1.-smoothstep(9.,16.,y));}}
 L+=.12*smoothstep(.82,.97,vn(vW.xz*.55+vec2(t*1.2,-t*.6)))*exp(-dist/520.);
 o=vec4(fog(L,dist),.12,0.,1.);}`],
  surf: [HEAD + 'layout(location=0) in vec3 aP;layout(location=1) in vec2 aU;layout(location=2) in vec3 aM;uniform mat4 uVP;out vec3 vW;out vec2 vU;flat out vec3 vM;void main(){vW=aP;vU=aU;vM=aM;gl_Position=uVP*vec4(aP,1.);}',
    HEAD + HASH + FOG + `uniform vec3 uEye;uniform float uTime;in vec3 vW;in vec2 vU;flat in vec3 vM;out vec4 o;
void main(){float m=vM.x,L=vM.y,a=1.,ci=0.;
 if(m<.5){if(vM.y<.06){vec2 gp=abs(fract(vW.xz/62.)-.5)*62.;L=.035+.05*(1.-smoothstep(1.,2.6,min(gp.x,gp.y)));}}
 else if(m<1.5){float pool=pow(.5+.5*cos(6.2832*vU.x/28.),6.);float dash=step(.55,fract(vU.x/10.))*step(abs(fract(vU.y*6.)-.5),.04);L=.05+.12*pool+.06*dash;}
 else if(m<2.5){L=.08+.12*pow(.5+.5*cos(6.2832*vU.x/28.),6.);}
 else if(m<3.5){float hh=h12(floor(vW.xz/7.));L=.05+.04*hh+.7*step(.972,hh);}
 else if(m<4.5){float y=fract(vU.y*1.2-uTime*.35);L=.3+.25*smoothstep(0.,.06,y)*smoothstep(.3,.06,y)+.08*step(.5,fract(vU.x*24.));a=0.;}
 else if(m<5.5){// a hoarding: AD Media's eight colours as a slanted sash, beside two lines of copy
  float k=vU.x-.5-(1.-vU.y)*.3+.05*sin(L*40.);
  if(k>0.&&k<.42){ci=floor(k/.0525)+1.;L=.8;}
  else L=.07+.62*step(.08,vU.x)*step(vU.x,.44)*(step(.27,vU.y)*step(vU.y,.4)+.7*step(.5,vU.y)*step(vU.y,.58));}
 o=vec4(fog(L*vM.z,length(vW-uEye)),.1,ci/9.,a);}`],
  tower: [HEAD + `layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec3 iC;layout(location=3) in vec3 iS;layout(location=4) in vec2 iR;
uniform mat4 uVP;out vec3 vL;out vec3 vW;flat out vec3 vN;flat out vec3 vS;flat out vec2 vR;
void main(){vec3 p=(aP+vec3(0.,.5,0.))*iS;float c=cos(iR.x),s=sin(iR.x);vec3 w=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z)+iC;vL=p;vW=w;vN=aN;vS=iS;vR=iR;gl_Position=uVP*vec4(w,1.);}`,
    HEAD + HASH + FOG + `uniform vec3 uEye,uMoon;in vec3 vL;in vec3 vW;flat in vec3 vN;flat in vec3 vS;flat in vec2 vR;out vec4 o;
void main(){float canyon=step(1.,vR.y),seed=fract(vR.y),L,lit=.12+.33*h12(vec2(seed*91.,3.))+.22*canyon;vec3 key=normalize(vec3(.42,.45,-.78));
 if(vN.y>.5){L=.12+.05*h12(floor(vL.xz/4.)+seed)+.04*canyon;}
 else{bool sx=abs(vN.x)>.5;float u=sx?vL.z+vS.z*.5:vL.x+vS.x*.5,fw=sx?vS.z:vS.x;vec2 g=vec2(u/3.6,vL.y/3.3),id=floor(g),f=fract(g);
  float c=cos(vR.x),s=sin(vR.x);vec3 nw=vec3(c*vN.x+s*vN.z,0.,-s*vN.x+c*vN.z);float sun=max(0.,dot(nw,key)),face=.05+.24*sun+.03*h12(vec2(seed*7.,1.));
  float on=step(h12(id+seed*17.+vN.xz*5.),lit),win=step(.2,f.x)*step(f.x,.8)*step(.28,f.y)*step(f.y,.78);
  float Lw=face*(1.-.35*win)+win*on*(.5+.45*h12(id*1.7+seed));vec2 dg=fwidth(g);float k=smoothstep(.4,1.,max(dg.x,dg.y));
  L=mix(Lw,face+lit*.16,k)+(.05+.16*sun)*(1.-smoothstep(0.,1.3,min(u,fw-u)))+.07*smoothstep(.85,1.,vL.y/vS.y)+.1*sun*exp(-vL.y/9.)+.06*exp(-vL.y/14.)+canyon*(.09+.14*exp(-vL.y/12.));}
 o=vec4(fog(L,length(vW-uEye)),.06,0.,1.);}`],
  points: [HEAD + `layout(location=0) in vec4 aA;layout(location=1) in vec4 aB;uniform mat4 uVP;uniform vec3 uEye;uniform float uTime,uScale,uArc0,uArc1;out float vL;out float vT;
void main(){vec3 p=aA.xyz;float L=aB.x;
 if(aB.z>.5&&aB.z<1.5){float span=uArc1-uArc0,th=uArc0+mod(aA.z+uTime*aB.w-uArc0,span);p=vec3(aA.x*sin(th),aA.y,aA.x*cos(th));L*=smoothstep(0.,.03,th-uArc0)*smoothstep(0.,.03,uArc1-th);}
 else if(aB.z>1.5&&aB.z<2.5){p.x+=sin(uTime*.15+aB.w)*14.;p.z+=cos(uTime*.11+aB.w)*9.;}
 else if(aB.z>2.5){L*=step(.45,fract(uTime*.7+aB.w*.17));}
 float dist=length(p-uEye);gl_Position=uVP*vec4(p,1.);gl_PointSize=clamp(aA.w*uScale*clamp(60./dist,1.,3.5),1.,24.);vL=L*mix(1.,.45,1.-exp(-dist/1600.));vT=aB.y;}`,
    HEAD + 'in float vL;in float vT;out vec4 o;void main(){vec2 c=gl_PointCoord*2.-1.;float r=dot(c,c);if(r>1.)discard;o=vec4(vL*(1.-r*.55),vT,0.,0.);}'],
  mark: [HEAD + `layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec4 iA;layout(location=3) in vec4 iB;
uniform mat4 uVP;uniform vec3 uC,uX,uY,uZ,uSize,uFrom;uniform float uBuild,uGhost;out vec3 vW;flat out vec3 vN;flat out vec4 vI;out vec2 vM;flat out vec2 vK;
float hs(float v){return fract(sin(v)*43758.5453);}
void main(){float z=aP.z>0.?uSize.y*.5+iB.z*uSize.z:-uSize.y*.5;
 // v38, the logo's entry: each cell appears near the edge of the picture in its turn (A to D, with scatter), spirals
 // in, small and tumbling, and locks into place; before its turn it is not drawn (only the faint imprint is).
 // vK: its progress (0 to 1) and the build time since it locked.
 float hA=hs(iA.x*12.9898+iA.y*78.233),hB=hs(iA.x*39.3468+iA.y*11.135),hC=hs(iA.x*73.156+iA.y*52.235);
 float order=clamp((iA.x/64.+.5)*.7+hA*.3,0.,1.),k=clamp((uBuild-order*.78)/.22,0.,1.),e=1.-pow(1.-k,3.);
 // The ghost pass: the cell in its place, faint, until it has arrived (then it is folded away to nothing).
 if(uGhost>.5){e=1.;if(k>=1.)z=0.;}
 float ang=hB*6.2832+(1.-e)*2.2,rad=mix(uFrom.x*.7,uFrom.x,hC);
 vec3 from=vec3(cos(ang)*rad,sin(ang)*rad*uFrom.y+8.,4.+hA*uFrom.z);
 vec3 q=vec3(aP.xy*uSize.x,z)*mix(.15,1.,e)*(uGhost>.5?(k>=1.?0.:1.):smoothstep(0.,.08,k)),n=aN.z>.5?vec3(iB.xy,sqrt(max(0.,1.-dot(iB.xy,iB.xy)))):aN;
 float a=(1.-e)*(hC-.5)*7.;mat2 r=mat2(cos(a),-sin(a),sin(a),cos(a));q.xz=r*q.xz;n.xz=r*n.xz;
 vec3 p=q+mix(from,vec3(iA.xy,0.),e);
 vW=uC+uX*p.x+uY*p.y+uZ*p.z;vN=uX*n.x+uY*n.y+uZ*n.z;vI=vec4(iA.zw,iB.zw);vM=vec2(aP.xy*uSize.x+iA.xy);vK=vec2(uGhost>.5?-1.:k,uBuild-(order*.78+.22));gl_Position=uVP*vec4(vW,1.);}`,
    HEAD + HASH + `uniform vec3 uEye,uZ,uKey;uniform float uTime,uSweep;in vec3 vW;flat in vec3 vN;flat in vec4 vI;in vec2 vM;flat in vec2 vK;out vec4 o;
void main(){vec3 n=normalize(vN),v=normalize(uEye-vW),l=normalize(uKey);float face=step(.3,dot(n,uZ));
 // Rounded ribbons under a key light (folds darker), a glint where the light catches them, a lit rim like a sign's,
 // and a band of light sweeping across as the mark turns. Red: brightness; blue: which of AD Media's colours.
 float diff=max(dot(n,l),0.),spec=pow(max(dot(reflect(-l,n),v),0.),18.),band=exp(-pow((vM.x*.6-vM.y*.35)-uSweep,2.)/30.);
 vec2 g=floor(vM*1.5);float grain=h12(g)-.5,glint=step(.955,h12(g+floor(uTime*7.)));
 float L=.17+.6*diff*vI.y+face*(.3*spec+.22*vI.w+.3*band+.1*glint)+.06*grain;
 // v38: a cell on its way in is a dim amber spark (no colour yet) that brightens as it nears its place; it flashes
 // white as it locks, then shows its colour.
 if(vK.x<0.){o=vec4(.04+.06*face+.04*band,0.,0.,1.);return;} // the ghost: a faint imprint of the mark, no colour
 float flash=vK.y>0.?exp(-vK.y*10.):0.;
 L=mix(L,.14+.3*vK.x,step(vK.x,.999)*.9);L=max(L,.95*flash);
 o=vec4(clamp(L,0.,1.),0.,vK.y>0.?vI.x/9.:0.,1.);}`],
  cell: [FULL, HEAD + `uniform sampler2D tScene;uniform vec2 uRes,uCell,uGrid;out vec4 o;
void main(){vec2 c=floor(gl_FragCoord.xy);c.y=uGrid.y-1.-c.y;vec2 px=(c+.5)*uCell;float mx=0.,av=0.,tn=0.,ma=1.,hue=0.;
 for(int i=0;i<4;i++){vec2 q=px+vec2(i==0||i==2?-.25:.25,i<2?-.25:.25)*uCell;vec4 s=texture(tScene,vec2(q.x/uRes.x,1.-q.y/uRes.y));if(s.r>=mx){mx=s.r;hue=s.b;}av+=s.r*.25;tn+=s.g*.25;ma=min(ma,s.a);}
 o=vec4(mix(av,mx,.6),tn,hue,ma);}`],
  glyph: [HEAD + 'out vec2 vUv;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));vUv=p;gl_Position=vec4(p*2.-1.,0.,1.);}',
    HEAD + HASH + SPECTRUM_GLSL + `uniform sampler2D tScene,tAtlas,tDesign,tCell;uniform vec2 uRes,uCell,uGrid;uniform float uN,uCurve,uTime,uGlitch,uReveal,uOn,uBrk,uHas,uExp,uFlicker,uScroll;
uniform mat3 uH;uniform vec4 uFace,uCaret;uniform float uCaretOn;in vec2 vUv;out vec4 o;
float expose(float x){return x*uExp/(1.+x*(uExp-1.)*.6);}
vec3 pal(float L,float t){vec3 c=mix(vec3(.75,.2,.04),vec3(1.,.38,.09),smoothstep(0.,.22,L));c=mix(c,vec3(1.,.7,.28),smoothstep(.2,.55,L));c=mix(c,vec3(1.,.94,.8),smoothstep(.78,1.,L));return mix(c,vec3(1.,.22,.07),t*.6);}
// One glyph at a pixel: its colour (with the cell's own AD Media colour, where it has one) and whether the screen is there.
vec3 glyphAt(vec2 px,float shown,float scan,out vec2 cellOut){
 vec2 cell=floor(px/uCell),f=fract(px/uCell);
 // As the visitor scrolls away, columns of glyphs drift up at their own speeds and the picture thins out.
 float lift=uScroll*(.25+.75*h12(vec2(cell.x,3.)))*uGrid.y*.55,src=cell.y+floor(lift);cellOut=cell;
 float gone=step(1.-uScroll*.85,h12(cell+vec2(0.,floor(lift))));
 vec4 s=texelFetch(tCell,ivec2(clamp(vec2(cell.x,src),vec2(0.),uGrid-1.)*vec2(1.,-1.)+vec2(0.,uGrid.y-1.)),0);int ci=int(s.b*9.+.5)-1;
 float L=clamp(ci>=0?s.r:expose(s.r),0.,1.),tint=s.g;
 float gt=floor(uTime*12.);L=mix(L,h12(cell+gt*3.1),step(1.-uGlitch*.22,h12(cell*1.31+gt)));
 float jit=(h12(cell+floor(uTime*(.8+1.6*h12(cell.yx))+h12(cell)*9.))-.5)*1.7;
 float gi=clamp(floor(pow(L,.72)*uN*1.02+jit),0.,uN-1.);vec2 fa=clamp(f,.5/uCell,1.-.5/uCell);
 float ink=texture(tAtlas,vec2((gi+fa.x)/uN,fa.y)).r;
 vec3 tone=pal(L,tint);float lit=.07+1.15*pow(L,.75);
 if(ci>=0&&ci<8){tone=mix(SPEC[ci],vec3(1.,.95,.85),smoothstep(.86,1.,L)*.3);lit=.18+1.05*L;}
 return (tone*ink*lit*shown+tone*ink*scan*.7)*(1.-gone)*(1.-uScroll*.35);
}
void main(){vec2 c=vUv*2.-1.;float asp=uRes.x/uRes.y;vec2 q=c*vec2(asp,1.)/max(asp,1.);vec2 uv=c*(1.+uCurve*dot(q,q))*.5+.5;
 float gt=floor(uTime*12.);
 if(uGlitch>.002){float band=floor(uv.y*26.+h12(vec2(gt,1.))*3.);if(h12(vec2(band,gt))<uGlitch*.5)uv.x+=(h12(vec2(band,gt+7.))-.5)*.18*uGlitch;}
 float inside=step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);
 vec2 px=vec2(uv.x,1.-uv.y)*uRes,cell;
 float row=(floor(px.y/uCell.y)+.5)/uGrid.y,edge=uReveal*1.3-.15,shown=step(row,edge),scan=smoothstep(.07,0.,abs(row-edge))*step(uReveal,.999);
 vec3 col=glyphAt(px,shown,scan,cell);
 // A glitch splits the picture's red and blue sideways (a cheap chromatic aberration), only while it lasts.
 if(uGlitch>.02){vec2 dx=vec2(uGlitch*uCell.x*.9,0.),tmp;col.r=glyphAt(px+dx,shown,scan,tmp).r;col.b=glyphAt(px-dx,shown,scan,tmp).b;}
 vec2 tx=1./vec2(textureSize(tScene,0));float Lb=0.,Lw=0.;for(int i=0;i<4;i++){vec2 o2=vec2(i<2?(i==0?-1.:1.):0.,i>1?(i==2?-1.:1.):0.);Lb+=texture(tScene,uv+o2*tx*2.5).r;Lw+=texture(tScene,uv+o2*tx*6.).r;}
 Lb=clamp(expose((Lb*.25+texture(tScene,uv).r)*.5),0.,1.);Lw=clamp(expose(Lw*.25),0.,1.);
 int hue=int(texelFetch(tCell,ivec2(clamp(cell,vec2(0.),uGrid-1.)*vec2(1.,-1.)+vec2(0.,uGrid.y-1.)),0).b*9.+.5)-1;
 vec3 glow=hue>=0&&hue<8?SPEC[hue]*.8:pal(Lb,0.);
 col+=(glow*Lb*Lb*.62+pal(Lw,0.)*Lw*Lw*.3+vec3(.05,.014,.003))*shown*(1.-uScroll*.6);
 vec3 hq=uH*vec3(uv,1.);
 if(uHas>.5&&hq.z>0.){vec2 d=hq.xy/hq.z,m=d*uFace.xy,a2=min(m,uFace.xy-m),fm=max(fwidth(m),vec2(1e-4));float M=uFace.z,Ar=uFace.w,T=.5;
  float hx=smoothstep(.5,-.5,(abs(a2.y+M)-T*.5)/fm.y)*smoothstep(-.5,.5,(a2.x+M+T*.5)/fm.x)*smoothstep(.5,-.5,(a2.x-(Ar-M))/fm.x);
  float vy=smoothstep(.5,-.5,(abs(a2.x+M)-T*.5)/fm.x)*smoothstep(-.5,.5,(a2.y+M+T*.5)/fm.y)*smoothstep(.5,-.5,(a2.y-(Ar-M))/fm.y);
  col=mix(col,vec3(1.,.74,.32)*1.15,clamp(max(hx,vy),0.,1.)*uBrk*shown);
  if(uOn>.001&&d.x>=0.&&d.x<=1.&&d.y>=0.&&d.y<=1.){vec2 e=min(d,1.-d)/max(fwidth(d),vec2(1e-5));float aa=clamp(min(e.x,e.y),0.,1.);
   float vis=smoothstep(.3,.7,1.-texture(tScene,uv).a),open=smoothstep(0.,.5,uOn),line=smoothstep(.45,.8,uOn),band=smoothstep(.004,0.,abs(d.y-.5)-open*.5);
   vec2 sh=vec2(.006*uGlitch,0.);vec3 dc=vec3(texture(tDesign,d+sh).r,texture(tDesign,d).g,texture(tDesign,d-sh).b);
   vec2 ce=min(d-uCaret.xy,uCaret.xy+uCaret.zw-d)/max(fwidth(d),vec2(1e-5));dc=mix(dc,vec3(1.,.71,.28),uCaretOn*clamp(min(ce.x,ce.y)+.5,0.,1.));
   vec3 sc=mix(vec3(1.,.95,.86)*(1.-.5*open),dc,line);col=mix(col,sc*(.94+.06*sin(px.y*2.0944)),aa*vis*band*shown);}}
 // The CRT: heavy scanlines, a strong vignette, and a slight flicker.
 col*=.8+.2*sin(px.y*2.0944);col*=smoothstep(1.55,.5,length(c*vec2(.92,1.)));col*=uFlicker;
 o=vec4(col*inside,1.);}`],
};

// ---------- the frame ----------
export async function start({ canvas, gl, still }) {
  const marks = [], mark = name => { if (DEBUG) marks.push([name, +performance.now().toFixed(1)]); };
  mark('start');
  const tell = (phase, extra = {}) => { document.documentElement.dataset.hero = phase; if (EMBEDDED) parent.postMessage({ type: 'ad-hero-state', phase, live: true, ...extra }, location.origin); };
  const phone = () => innerWidth <= 700 || innerHeight <= 500;
  const idle = () => new Promise(done => setTimeout(done, 0));
  let phase = 'loading', queued = null, running = true, raf = 0, scroll = 0;
  // The page's messages are listened to from the start; what needs the scene waits until it is built.
  let creative = { template: 'campaign', message: '', from: '', caret: true }, stale = true;
  const view = { W: 1, H: 1, dpr: 1, scale: 1, cell: [8, 13], cols: 1, rows: 1, rt: [2, 2], rect: null };
  addEventListener('message', event => {
    if (event.origin !== location.origin || event.source !== parent || event.data?.type !== 'ad-hero') return;
    const data = event.data;
    if (data.action === 'creative' && data.creative && typeof data.creative === 'object') {
      const c = data.creative, next = { template: String(c.template || 'campaign'), message: String(c.message || '').slice(0, 80), from: String(c.from || '').slice(0, 80), caret: c.caret !== false };
      // The page sends its design again with every `ready`; only a change is drawn again.
      if (JSON.stringify(next) !== JSON.stringify(creative)) { creative = next; if (phase !== 'loading') typedAt = performance.now(); stale = true; wake(); }
    } else if (data.action === 'start' || data.action === 'skip') { if (phase === 'loading') queued = data.action; else if (data.action === 'start') begin(); else settle(); }
    else if (data.action === 'pause') { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }
    else if (data.action === 'resume') { running = true; wake(); }
    else if (data.action === 'scroll' && Number.isFinite(data.p)) { scroll = clamp(Number(data.p)); wake(); }
    else if (data.action === 'view' && data.rect && typeof data.rect === 'object') {
      const r = data.rect, ok = ['x', 'y', 'w', 'h'].every(k => Number.isFinite(r[k])) && r.w > 40 && r.h > 30;
      view.rect = ok ? { x: r.x, y: r.y, w: r.w, h: r.h } : null;
      if (phase !== 'loading') { fit(phase !== 'ready'); if (phase === 'intro' && !hand) buildPath(); wake(); }
    }
  });
  tell('loading', { t: .1 });

  const parallel = gl.getExtension('KHR_parallel_shader_compile'), aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  const programs = {}, U = {};
  for (const [name, [vs, fs]] of Object.entries(SHADERS)) {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); }
    gl.linkProgram(p); programs[name] = p;
  }
  // The city's arrays are made while the shaders compile (in parallel, where the browser can).
  mark('shaders sent'); const city = buildCity(), markCells = buildMark(); mark('city built'); await idle();
  if (parallel) for (let i = 0; i < 300 && !Object.values(programs).every(p => gl.getProgramParameter(p, parallel.COMPLETION_STATUS_KHR)); i++) await new Promise(done => setTimeout(done, 12));
  for (const [name, p] of Object.entries(programs)) {
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`${name}: ${gl.getProgramInfoLog(p)} ${gl.getAttachedShaders(p).map(s => gl.getShaderInfoLog(s)).join(' ')}`);
    U[name] = {}; const count = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < count; i++) { const info = gl.getActiveUniform(p, i); U[name][info.name.replace(/\[0\]$/, '')] = gl.getUniformLocation(p, info.name); }
  }
  mark('shaders linked'); tell('loading', { t: .5 }); await idle();

  // ---- buffers and vertex layouts ----
  const vao = setup => { const v = gl.createVertexArray(); gl.bindVertexArray(v); setup(); gl.bindVertexArray(null); return v; };
  const buffer = data => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return b; };
  const attr = (loc, size, stride, offset, divisor = 0) => { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride * 4, offset * 4); if (divisor) gl.vertexAttribDivisor(loc, divisor); };
  const empty = vao(() => {});
  const seaVao = vao(() => { buffer(new Float32Array([-6000, -6000, 6000, -6000, 6000, 6000, -6000, -6000, 6000, 6000, -6000, 6000])); attr(0, 2, 2, 0); });
  const surfVao = vao(() => { buffer(city.surf); attr(0, 3, 8, 0); attr(1, 2, 8, 3); attr(2, 3, 8, 5); });
  const cube = [], cube6 = [];
  for (const [n, a, b] of [[[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]]]) {
    const at = (s, t) => [n[0] * .5 + a[0] * s + b[0] * t, n[1] * .5 + a[1] * s + b[1] * t, n[2] * .5 + a[2] * s + b[2] * t];
    for (const [s, t] of [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, -.5], [.5, .5], [-.5, .5]]) { const v = [...at(s, t), ...n]; cube6.push(...v); if (n[1] > -.5) cube.push(...v); }
  }
  const towerVao = vao(() => { buffer(new Float32Array(cube)); attr(0, 3, 6, 0); attr(1, 3, 6, 3); buffer(city.towers); attr(2, 3, 8, 0, 1); attr(3, 3, 8, 3, 1); attr(4, 2, 8, 6, 1); });
  const markVao = vao(() => { buffer(new Float32Array(cube6)); attr(0, 3, 6, 0); attr(1, 3, 6, 3); buffer(markCells); attr(2, 4, 8, 0, 1); attr(3, 4, 8, 4, 1); });
  const pointVao = vao(() => { buffer(city.points); attr(0, 4, 8, 0); attr(1, 4, 8, 4); });
  const counts = { surf: city.surf.length / 8, towers: city.towers.length / 8, points: city.points.length / 8, mark: markCells.length / 8 };

  // ---- textures: the small picture (with depth), the glyph atlas and the visitor's design ----
  const texture = (min = gl.LINEAR) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
  const sceneTex = texture(), atlasTex = texture(), designTex = texture(gl.LINEAR_MIPMAP_LINEAR), cellTex = texture(gl.NEAREST), depth = gl.createRenderbuffer(), fbo = gl.createFramebuffer(), cellFbo = gl.createFramebuffer();
  if (aniso) { gl.bindTexture(gl.TEXTURE_2D, designTex); gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(4, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT))); }
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);

  const design = document.createElement('canvas'), pen = design.getContext('2d');
  // While the visitor types, the design is drawn at most ten times a second and on a smaller canvas; 0.3 s after the last
  // letter it is drawn once more at full size (a full redraw per letter cost 24 to 66 ms on a slow phone).
  const paints = []; let paintedAt = -1e9, typedAt = -1e9, quick = false, caretAt = null;
  function paintDesign(now = performance.now()) {
    const began = performance.now(); stale = false; paintedAt = now;
    const full = !phone() && devicePixelRatio >= 1.5 && innerWidth >= 1000 ? 2048 : 1024, typing = now - typedAt < 300, w = typing ? 512 : full; quick = typing;
    if (design.width !== w) { design.width = w; design.height = w / 2; }
    try { caretAt = drawCreative(pen, design.width, design.height, { ...creative, caret: false, chip: true, standby: !creative.message })?.caret ?? null; } catch { /* keep the last picture */ }
    gl.bindTexture(gl.TEXTURE_2D, designTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, design); gl.generateMipmap(gl.TEXTURE_2D);
    if (DEBUG && paints.length < 500) paints.push([+(performance.now() - began).toFixed(1), design.width]);
  }
  const FONTS = [['Archivo', 'archivo-latin-wdth-normal.woff2', { weight: '100 900', stretch: '62% 125%' }], ['DM Sans', 'dm-sans-latin-wght-normal.woff2', { weight: '100 1000' }]];
  Promise.all(FONTS.map(([family, name, more]) => new FontFace(family, `url(${file(`../fonts/${name}`)})`, more).load().then(font => document.fonts.add(font)).catch(() => null))).then(() => { stale = true; wake(); });
  // The caret blinks on the screen in the glyph pass (the design is uploaded again only when its words change).
  const caretShown = now => creative.caret && caretAt && (REDUCED || phase !== 'ready' || Math.floor(now / 560) % 2 === 0);

  // ---- the glyph atlas: characters sorted from the lightest to the densest ----
  const GLYPHS = '.,:;\'-~"=+!*/\\|()<>[]?1i7lrtcvxzsoaeunJLCTYFZ0OQDHKAEMWN#%&$@8B', ATLAS = Q.get('glyphs') === 'mono' ? 'mono' : 'doto';
  // Doto, the site's dot-matrix face (6 KB, already fetched by the page for its boot), is declared here too.
  const doto = ATLAS === 'doto' ? new FontFace('Doto', `url(${file('../fonts/doto-latin-full-normal.woff2')})`, { weight: '100 900' }).load().then(font => { document.fonts.add(font); return true; }).catch(() => false) : Promise.resolve(false);
  let glyphCount = GLYPHS.length;
  /** The glyphs, darkest to brightest, painted for one cell size (uploaded by resize, with everything else). */
  async function paintAtlas(cw, ch) {
    const dotted = await Promise.race([doto, new Promise(done => setTimeout(() => done(false), 1500))]);
    const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true });
    const font = dotted ? `900 ${Math.round(ch * 1.04)}px Doto` : `700 ${Math.round(ch * .86)}px ui-monospace, "SF Mono", Menlo, Consolas, "DejaVu Sans Mono", "Roboto Mono", monospace`;
    const paint = list => { c.width = list.length * cw; c.height = ch; g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#fff'; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; list.forEach((s, i) => g.fillText(s, i * cw + cw / 2, ch * .55)); };
    paint([...GLYPHS]);
    const data = g.getImageData(0, 0, c.width, c.height).data, ink = [...GLYPHS].map((s, i) => { let sum = 0; for (let y = 0; y < ch; y++) for (let x = i * cw; x < (i + 1) * cw; x++) sum += data[(y * c.width + x) * 4]; return [sum, s]; });
    const order = ink.filter(([sum]) => sum > 0).sort((a, b) => a[0] - b[0]).map(([, s]) => s);
    paint(order); return { canvas: c, count: order.length };
  }

  // v38: the glyphs are painted first, then the canvas, its buffers and the atlas change together and a frame is drawn at
  // once, so a cleared canvas is never on screen (a slow phone drawing fewer pixels used to flash black here).
  async function resize() {
    const W = Math.max(1, innerWidth), H = Math.max(1, innerHeight), small = phone();
    const dpr = Math.min(devicePixelRatio || 1, small ? 1.5 : 2) * view.scale;
    const css = small ? [6.6, 11] : [9, 15], cw = Math.max(5, Math.round(css[0] * dpr)), ch = Math.max(8, Math.round(css[1] * dpr));
    const atlas = await paintAtlas(cw, ch);
    Object.assign(view, { W, H, dpr }); canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    view.cell = [cw, ch]; view.cols = Math.ceil(canvas.width / cw); view.rows = Math.ceil(canvas.height / ch); view.rt = [view.cols * 2, view.rows * 2];
    gl.bindTexture(gl.TEXTURE_2D, sceneTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, view.rt[0], view.rt[1], 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindRenderbuffer(gl.RENDERBUFFER, depth); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, view.rt[0], view.rt[1]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sceneTex, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
    gl.bindTexture(gl.TEXTURE_2D, cellTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, view.cols, view.rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, cellFbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, cellTex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    glyphCount = atlas.count; gl.bindTexture(gl.TEXTURE_2D, atlasTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas.canvas);
    fit(true); stale = true;
    if (running && phase !== 'loading') { if (raf) cancelAnimationFrame(raf); frame(performance.now()); }
  }

  // ---- the held view: the screen framed inside the part of the picture the page keeps free of words ----
  const held = { d: 60, cx: 0, cy: 0, fov: 34, eye: [0, 0, 0], target: [0, 0, 0], box: null, corners: null, want: null };
  const AZ = .2, EL = .06, dirView = V.norm(V.sum([S.n, Math.cos(EL) * Math.cos(AZ)], [S.right, Math.cos(EL) * Math.sin(AZ)], [UP, Math.sin(EL)]));
  const defaultRect = (W, H) => W >= 900 ? { x: W * .46, y: H * .12, w: W * .5, h: H * .72 } : { x: 12, y: H * .09, w: W - 24, h: H * .38 };
  const lensFor = (W, H) => { const a = W / H; return a >= 1 ? 34 : Math.min(74, 2 * Math.atan(Math.tan(27 * Math.PI / 180) / a) * 180 / Math.PI); };
  function poseAt(d, cx, cy, fov) {
    const { W, H } = view, eye = V.add(S.c, V.mul(dirView, d)), target = V.sub(S.c, [0, .6, 0]);
    const vp = mul4(lens(fov, W, H, cx, cy, 1, 7000), lookAt(eye, target));
    const toPx = p => { const q = project(vp, p); return [(q[0] * .5 + .5) * W, (.5 - q[1] * .5) * H]; };
    return { eye, target, box: S.box.map(toPx), corners: S.face.map(toPx) };
  }
  function fit(now = false) {
    const { W, H } = view, rc = view.rect || defaultRect(W, H), fov = lensFor(W, H);
    let d = held.want?.d || 60, cx = rc.x + rc.w / 2, cy = rc.y + rc.h / 2;
    for (let i = 0; i < 7; i++) {
      const { box } = poseAt(d, cx, cy, fov), xs = box.map(p => p[0]), ys = box.map(p => p[1]);
      d = clamp(d * Math.max((Math.max(...xs) - Math.min(...xs)) / (rc.w * .9), (Math.max(...ys) - Math.min(...ys)) / (rc.h * .9)), 22, 900);
      cx += rc.x + rc.w / 2 - (Math.max(...xs) + Math.min(...xs)) / 2; cy += rc.y + rc.h / 2 - (Math.max(...ys) + Math.min(...ys)) / 2;
    }
    held.want = { d, cx, cy, fov };
    if (now || phase !== 'ready') Object.assign(held, held.want);
    const pose = poseAt(d, cx, cy, fov); held.box = pose.box; held.corners = pose.corners;
    if (now || phase !== 'ready') { held.eye = pose.eye; held.target = pose.target; }
    report();
  }
  let reported = '';
  function report(force = false) {
    if (!held.box || phase !== 'ready') return;
    const xs = held.box.map(p => p[0]), ys = held.box.map(p => p[1]);
    const box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)].map(Math.round), corners = held.corners.map(p => p.map(Math.round)), key = JSON.stringify([box, corners]);
    if (key === reported && !force) return; reported = key; tell('ready', { box, corners });
  }

  // ---- the film: one path from in front of the mark, through its D, down the avenue, out over the bay and up to the screen ----
  let path = null;
  function buildPath() {
    const w = held.want, end = poseAt(w.d, w.cx, w.cy, w.fov), M = MARKED, o = V.mul(bay(AVENUE.th), -1), t = across(AVENUE.th);
    // Far enough back for the whole mark to fill most of the picture's width (on a phone, nearly all of it).
    const a = view.W / view.H, wide = 2 * Math.tan(lensFor(view.W, view.H) * Math.PI / 360) * a, d0 = clamp(M.w / ((a < 1 ? .98 : .8) * wide), 60, 230);
    const eyes = [
      V.sum([M.c, 1], [M.out, d0], [UP, 1.5]),                     // in front of the mark, which fills the picture
      V.sum([M.hole, 1], [M.out, 22]),                             // lined up with the D's counter
      V.sum([M.hole, 1], [M.out, -16]),                            // through it, into the avenue
      V.sum([o, R + 290], [UP, 22]),                               // down between the towers
      V.sum([o, R + 215], [UP, 13], [t, -2.5]),                    // low, past the hoardings
      V.sum([o, R + 140], [UP, 11], [t, 2.5]),
      V.sum([o, R + 55], [UP, 11]),                                // the avenue's mouth
      V.add(pol(AVENUE.th + .15, R + 18), [0, 10, 0]),             // banking right, low along the promenade's road and its lamps
      V.add(pol(AVENUE.th + .29, R - 24), [0, 19, 0]),             // rising over the sea wall, swinging out over the water
      end.eye,                                                     // the held view: the giant screen
    ];
    const eye = spline(eyes), pass = eye.u(2), turn = eye.u(7);
    path = { eye, pass, turn, end, reach: d0, lined: eye.u(1), low: eye.u(5), front: V.add(S.c, [0, -2, 0]), through: V.sum([M.hole, 1], [M.out, -60]),
      ahead: u => eye(Math.min(1, u + (u < eye.u(6) ? .07 : .035))) };
    // When (in film time) the camera passes through the mark: the mark has turned to face it by then.
    let lo = 0, hi = TIME.film; for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (progress(mid) < pass) lo = mid; else hi = mid; }
    path.passAt = lo;
  }
  /** The camera at a share u of the path: the eye, where it looks, and its roll (it banks into turns). */
  function camAt(u) {
    const p = path, eye = p.eye(u), endAim = p.end.target;
    // At the mark, then through its counter; down the avenue it looks ahead; out of it, along the promenade to the screen.
    let aim = V.lerp(MARKED.c, p.through, smooth(0, p.lined, u));
    aim = V.lerp(aim, p.ahead(u), smooth(p.lined, p.pass + .015, u));
    aim = V.lerp(aim, p.front, smooth(p.low, mix(p.low, p.turn, .8), u));
    aim = V.lerp(aim, endAim, smooth(p.turn, mix(p.turn, 1, .7), u));
    if (V.len(V.sub(aim, eye)) < .5) aim = endAim;
    const a = p.eye(Math.max(0, u - .02)), b = p.eye(Math.min(1, u + .02)), f0 = V.norm(V.sub(eye, a)), f1 = V.norm(V.sub(b, eye));
    const yaw = Math.atan2(f0[0] * f1[2] - f0[2] * f1[0], f0[0] * f1[0] + f0[2] * f1[2]);
    const roll = clamp(-yaw * 3.2, -.32, .32) * (1 - smooth(.9, 1, u));
    return { eye, aim, roll };
  }

  // ---- the clock (elapsed time from `start`, so a slow frame never stops the story) ----
  let t0 = 0, hand = null, settledAt = 0, lastFrame = 0, toldAt = 0, passed = false, built = false;
  const glitches = []; // { at, amp, ms, kind: 'decay' | 'pulse' }
  const glitchAt = now => REDUCED ? 0 : glitches.reduce((g, e) => Math.max(g, e.kind === 'decay' ? e.amp * (1 - smooth(0, e.ms, now - e.at)) * (now >= e.at ? 1 : 0) : e.amp * Math.exp(-(((now - e.at) / e.ms) ** 2))), 0);
  const elapsed = now => HOLD !== null ? HOLD : (now - t0) / 1000;
  function filmU(now) {
    if (hand) { const s = clamp((now - hand.at) / 1000 / TIME.hand); return clamp((2 * s ** 3 - 3 * s * s + 1) * hand.u + (s ** 3 - 2 * s * s + s) * hand.v * TIME.hand + (-2 * s ** 3 + 3 * s * s)); }
    return progress(elapsed(now));
  }

  // ---- drawing ----
  const moon = V.norm([Math.sin(-.62) * Math.cos(.36), Math.sin(.36), Math.cos(-.62) * Math.cos(.36)]);
  // The light on the mark: from in front of it, above, and a little to the camera's left.
  const MARK_KEY = V.norm(V.sum([MARKED.out, .9], [UP, .5], [across(AVENUE.th), .34]));
  /** The scene into the small picture. `cam`: { eye, aim, roll, cx, cy } (missing parts come from the held view). */
  function drawScene(now, cam, dest = { fbo, rt: view.rt }, markState = null) {
    const { W, H } = view, eye = cam.eye, target = cam.aim, cx = cam.cx ?? held.cx, cy = cam.cy ?? held.cy;
    const f = V.norm(V.sub(target, eye)), up = cam.roll ? V.norm(V.add(V.mul(UP, Math.cos(cam.roll)), V.mul(V.norm(V.cross(f, UP)), Math.sin(cam.roll)))) : UP;
    const vp = mul4(lens(held.fov, W, H, cx, cy, .6, 7000), lookAt(eye, target, up)), time = (now / 1000) % 1000;
    gl.bindFramebuffer(gl.FRAMEBUFFER, dest.fbo); gl.viewport(0, 0, dest.rt[0], dest.rt[1]);
    gl.clearColor(.03, .2, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.disable(gl.BLEND);
    gl.useProgram(programs.sky); gl.uniformMatrix4fv(U.sky.uInv, false, inv4(vp)); gl.uniform3fv(U.sky.uEye, eye); gl.uniform3fv(U.sky.uMoon, moon); gl.uniform1f(U.sky.uTime, time);
    gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LESS);
    gl.useProgram(programs.sea); gl.uniformMatrix4fv(U.sea.uVP, false, vp); gl.uniform3fv(U.sea.uEye, eye); gl.uniform1f(U.sea.uTime, time);
    gl.uniform3fv(U.sea.uSc, S.c); gl.uniform3fv(U.sea.uMoon, moon); gl.uniform3fv(U.sea.uSr, S.right); gl.uniform3fv(U.sea.uSn, S.n); gl.uniform2f(U.sea.uSs, SCREEN.w, SCREEN.h); gl.uniform1f(U.sea.uLamp, R + 10); gl.uniform1f(U.sea.uArc0, ARC[0]); gl.uniform1f(U.sea.uArc1, ARC[1]);
    gl.bindVertexArray(seaVao); gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.useProgram(programs.surf); gl.uniformMatrix4fv(U.surf.uVP, false, vp); gl.uniform3fv(U.surf.uEye, eye); gl.uniform1f(U.surf.uTime, time);
    gl.bindVertexArray(surfVao); gl.drawArrays(gl.TRIANGLES, 0, counts.surf);
    gl.useProgram(programs.tower); gl.uniformMatrix4fv(U.tower.uVP, false, vp); gl.uniform3fv(U.tower.uEye, eye); gl.uniform3fv(U.tower.uMoon, moon);
    gl.bindVertexArray(towerVao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 30, counts.towers);
    if (markState) { // the mark, turned by markState.turn, with its band of light at markState.sweep
      const m = MARKED, c = Math.cos(markState.turn), s = Math.sin(markState.turn);
      const X = V.add(V.mul(m.right, c), V.mul(m.out, -s)), Z = V.add(V.mul(m.right, s), V.mul(m.out, c));
      gl.useProgram(programs.mark); gl.uniformMatrix4fv(U.mark.uVP, false, vp); gl.uniform3fv(U.mark.uC, m.c); gl.uniform3fv(U.mark.uX, X); gl.uniform3fv(U.mark.uY, UP); gl.uniform3fv(U.mark.uZ, Z);
      gl.uniform3f(U.mark.uSize, m.cell, m.depth, m.bevel); gl.uniform3fv(U.mark.uEye, eye); gl.uniform3fv(U.mark.uKey, MARK_KEY); gl.uniform1f(U.mark.uTime, time); gl.uniform1f(U.mark.uSweep, markState.sweep);
      gl.uniform1f(U.mark.uBuild, markState.build ?? 1); gl.uniform3f(U.mark.uFrom, 80, .55, Math.max(20, (path?.reach ?? 120) * .35));
      gl.enable(gl.CULL_FACE); gl.bindVertexArray(markVao);
      if ((markState.build ?? 1) < 1) { gl.uniform1f(U.mark.uGhost, 1); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, counts.mark); }
      gl.uniform1f(U.mark.uGhost, 0); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, counts.mark); gl.disable(gl.CULL_FACE);
    }
    gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE);
    gl.useProgram(programs.points); gl.uniformMatrix4fv(U.points.uVP, false, vp); gl.uniform3fv(U.points.uEye, eye); gl.uniform1f(U.points.uTime, time); gl.uniform1f(U.points.uScale, dest.rt[1] / view.rt[1]); gl.uniform1f(U.points.uArc0, ARC[0]); gl.uniform1f(U.points.uArc1, ARC[1]);
    gl.bindVertexArray(pointVao); gl.drawArrays(gl.POINTS, 0, counts.points);
    gl.disable(gl.BLEND); gl.depthMask(true); gl.disable(gl.DEPTH_TEST);
    return vp;
  }
  /** The held view, with its slow orbit and the pull-back as the visitor scrolls away. */
  function heldCam(now, motion) {
    let eye = held.eye, target = held.target;
    if (motion > 0) {
      const t = now / 1000, a = .055 * Math.sin(t * .19) * motion, dist = V.len(V.sub(eye, target));
      eye = V.add(V.add(S.c, V.rotY(V.sub(eye, S.c), a)), [0, Math.sin(t * .23 + 1.1) * .007 * dist * motion, 0]);
    }
    if (scroll > 0) {
      const back = V.sub(eye, target), dist = V.len(back), k = smooth(0, 1, scroll);
      eye = V.sum([eye, 1], [back, .9 * k], [UP, .35 * dist * k]); target = V.add(target, [0, .12 * dist * k, 0]);
    }
    return { eye, aim: target, roll: 0 };
  }
  function composite(now, { glitch = 0, reveal = 1, on = 0, brk = 0, vp = null, exposure = 1 }) {
    // One texel per glyph cell first (tiny), then the glyphs at full size.
    gl.bindFramebuffer(gl.FRAMEBUFFER, cellFbo); gl.viewport(0, 0, view.cols, view.rows); gl.useProgram(programs.cell);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sceneTex); gl.uniform1i(U.cell.tScene, 0);
    gl.uniform2f(U.cell.uRes, canvas.width, canvas.height); gl.uniform2f(U.cell.uCell, view.cell[0], view.cell[1]); gl.uniform2f(U.cell.uGrid, view.cols, view.rows);
    gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);
    const u = U.glyph; gl.useProgram(programs.glyph);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sceneTex); gl.uniform1i(u.tScene, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, atlasTex); gl.uniform1i(u.tAtlas, 1);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, designTex); gl.uniform1i(u.tDesign, 2);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, cellTex); gl.uniform1i(u.tCell, 3);
    gl.uniform2f(u.uRes, canvas.width, canvas.height); gl.uniform2f(u.uCell, view.cell[0], view.cell[1]); gl.uniform2f(u.uGrid, view.cols, view.rows);
    gl.uniform1f(u.uN, glyphCount); gl.uniform1f(u.uCurve, phone() ? .06 : .075); gl.uniform1f(u.uTime, (now / 1000) % 1000); gl.uniform1f(u.uGlitch, glitch);
    gl.uniform1f(u.uReveal, reveal); gl.uniform1f(u.uOn, on); gl.uniform1f(u.uBrk, brk); gl.uniform1f(u.uExp, exposure); gl.uniform1f(u.uScroll, scroll);
    gl.uniform1f(u.uFlicker, REDUCED || CAPTURE || HOLD !== null ? 1 : 1 - .03 * Math.random());
    let has = 0;
    if (vp && (on > 0 || brk > 0)) { const pts = S.face.map(p => project(vp, p)); if (pts.every(p => p[2] > 1)) { const map = homography(pts.map(p => [p[0] * .5 + .5, p[1] * .5 + .5])); if (map) { gl.uniformMatrix3fv(u.uH, false, map); has = 1; } } }
    gl.uniform1f(u.uHas, has); gl.uniform4f(u.uFace, SCREEN.w, SCREEN.h, SCREEN.margin, SCREEN.arm);
    gl.uniform4fv(u.uCaret, caretAt || [0, 0, 0, 0]); gl.uniform1f(u.uCaretOn, caretShown(now) ? 1 : 0);
    gl.activeTexture(gl.TEXTURE0); gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // ---- one frame ----
  const stats = { frames: 0, js: [], gap: [], last: 0, at: [] };
  function frame(now) {
    raf = 0; if (!running) return;
    const began = performance.now();
    if ((stale && now - paintedAt >= 100) || (quick && now - typedAt >= 300)) paintDesign(now);
    if (phase === 'intro') {
      const e = elapsed(now), u = filmU(now), reveal = smooth(0, TIME.reveal, e), at = TIME.film - TIME.power[0], end = TIME.film - TIME.power[1];
      const on = hand ? Math.max(hand.on, clamp((now - hand.at) / 1000 / TIME.hand * 1.4)) : smooth(at, end, e), brk = hand ? on : smooth(at + .25, end + .2, e);
      const glitch = Math.max(glitchAt(now), on > 0 && on < 1 ? .25 * Math.sin(on * Math.PI) : 0);
      const { eye, aim, roll } = camAt(u), k = smoother(u), cam = { eye, aim, roll, cx: mix(view.W / 2, held.cx, k), cy: mix(view.H * .5, held.cy, k) };
      // v38: the logo builds itself out of glyphs, then turns to face the camera as it nears, a band of light crossing it
      // once it is whole; a glitch pulse marks the finished mark, another the pass through it.
      const build = hand ? 1 : buildAt(e), lit = TIME.build[1] - .15;
      const markState = u < path.pass + .04 ? { build, turn: -.62 * (1 - smoother(e / Math.max(.4, path.passAt * .85))), sweep: mix(-46, 40, clamp((e - lit) / Math.max(.4, path.passAt - lit))) } : null;
      if (!built && build >= 1) { built = true; if (!hand) glitches.push({ at: now, amp: .32, ms: 90, kind: 'pulse' }); }
      if (!passed && u >= path.pass) { passed = true; if (!hand) glitches.push({ at: now, amp: .55, ms: 120, kind: 'pulse' }); }
      const exposure = 1 + (EXPOSURE.high - 1) * (1 - smooth(.78, .99, u));
      composite(now, { glitch, reveal, on, brk, vp: drawScene(now, cam, undefined, markState), exposure });
      if (HOLD === null && u >= 1 && (e >= TIME.film || (hand && now - hand.at >= TIME.hand * 1000))) { phase = 'ready'; settledAt = now; report(true); }
      if (phase === 'intro' && now - toldAt > 90) { toldAt = now; tell('intro', { seconds: +e.toFixed(2), duration: TIME.film, t: +clamp(e / TIME.film).toFixed(3), part: u < path.pass ? 'mark' : 'city' }); }
    } else {
      if (phase === 'ready' && held.want) {
        // Small layout changes (the page's words wrapping differently) ease in: the camera never jumps.
        const k = 1 - Math.exp(-(now - (lastFrame || now)) / 1000 * 4);
        for (const key of ['d', 'cx', 'cy', 'fov']) held[key] = mix(held[key], held.want[key], k);
        const pose = poseAt(held.d, held.cx, held.cy, held.fov); held.eye = pose.eye; held.target = pose.target;
      }
      const ready = phase === 'ready', motion = ready && !REDUCED && HOLD === null && !CAPTURE ? smoother((now - settledAt) / 3000) : 0;
      composite(now, { reveal: ready || AUTO ? 1 : 0, on: ready ? 1 : 0, brk: ready ? 1 : 0, vp: drawScene(now, heldCam(now, motion)) });
    }
    lastFrame = now;
    stats.frames++; if (stats.js.length < 3000) { stats.js.push(performance.now() - began); if (DEBUG) stats.at.push([+(now / 1000).toFixed(2), phase, paintedAt === now ? 'paint' : '']); if (stats.last) stats.gap.push(now - stats.last); } stats.last = now;
    adapt();
    if (running && !CAPTURE && (phase === 'intro' || (phase === 'ready' && !REDUCED))) raf = requestAnimationFrame(frame);
    else if (running && (stale || quick)) setTimeout(wake, 110); // a design still to draw when nothing else moves
  }
  function wake() { if (!raf && running && phase !== 'loading') raf = requestAnimationFrame(frame); }
  // A device that cannot keep up draws fewer pixels.
  let adaptedAt = 0;
  function adapt() {
    if (FIXED || stats.gap.length < 50 || performance.now() - adaptedAt < 1500) return;
    const recent = stats.gap.slice(-45).sort((a, b) => a - b);
    if (recent[22] > 26 && view.scale > .67) { view.scale = Math.max(.67, view.scale * .8); adaptedAt = performance.now(); resize().then(wake); }
  }

  // ---- start, skip ----
  function begin() {
    if (phase !== 'armed') return;
    if (REDUCED) { settle(); return; }
    buildPath(); t0 = performance.now(); phase = 'intro'; toldAt = 0; passed = false; built = false;
    glitches.push({ at: t0, amp: .9, ms: 420, kind: 'decay' });
    wake();
  }
  function settle() {
    const now = performance.now();
    if (phase === 'ready') { report(true); return; }
    if (phase === 'intro') {
      // A skip during the film: a glitch cut while the mark is still ahead, else the path speeds up to its end.
      const e = elapsed(now), u = filmU(now);
      if (u < path.pass) { glitches.push({ at: now, amp: .9, ms: 110, kind: 'pulse' }); phase = 'ready'; settledAt = now; report(true); }
      else if (!hand) {
        const at = TIME.film - TIME.power[0], end = TIME.film - TIME.power[1], dt = .02, v = (progress(e + dt) - progress(e)) / dt;
        hand = { at: now, u, v, on: smooth(at, end, e) };
      }
      wake(); return;
    }
    phase = 'ready'; settledAt = now; report(true); wake();
  }
  let resizing = 0;
  addEventListener('resize', () => { clearTimeout(resizing); resizing = setTimeout(async () => { await resize(); if (phase === 'intro' && !hand) buildPath(); wake(); }, 120); });
  canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); running = false; still?.('lost'); });

  mark('buffers'); await resize(); mark('resized (atlas)'); paintDesign(); mark('design painted'); await idle();
  // Warm up: one frame into the small target compiles and uploads everything (the mark too) before the camera moves.
  buildPath(); composite(performance.now(), { reveal: 0, vp: drawScene(performance.now(), camAt(0), undefined, { build: .5, turn: -.5, sweep: -40 }) });
  drawScene(performance.now(), heldCam(performance.now(), 0)); composite(performance.now(), { reveal: 0 });
  gl.flush(); mark('warmed'); // sent now, so the GPU builds it all while the frame is still hidden behind the boot
  // Armed only once the GPU has finished that work (a fence, polled without blocking): the first frame the visitor
  // sees then never waits for shader builds. At most 2.5 s; the boot lasts longer than that.
  const fence = CAPTURE ? null : gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  if (fence) { gl.flush(); for (let i = 0; i < 150 && gl.getSyncParameter(fence, gl.SYNC_STATUS) !== gl.SIGNALED; i++) await new Promise(done => setTimeout(done, 16)); gl.deleteSync(fence); mark('gpu done'); }
  phase = 'armed';
  if (DEBUG) G.__instant = { stats: summary, held, view, counts, marks, paints, get phase() { return phase; }, begin, settle, set hold(s) { HOLD = s; wake(); }, set scroll(p) { scroll = clamp(p); wake(); }, worst: (k = 5) => stats.js.map((ms, i) => [+ms.toFixed(1), ...(stats.at[i] || [])]).sort((a, b) => b[0] - a[0]).slice(0, k) };
  tell('loading', { t: 1, armed: true });
  if (CAPTURE) { phase = 'ready'; settledAt = performance.now(); G.__capture = captureView(); return; }
  if (queued === 'skip' || Q.has('skip') || REDUCED) settle();
  else if (queued === 'start') begin();
  else if (AUTO) setTimeout(begin, HOLD !== null ? 0 : 400);
  wake();
  // If the page never answers (or the frame is opened on its own), it settles by itself.
  setTimeout(() => { if (phase === 'armed') settle(); }, 15000);

  function summary() {
    const s = a => { const v = [...a].sort((x, y) => x - y), q = k => +(v[Math.min(v.length - 1, Math.floor(k * v.length))] || 0).toFixed(2); return { n: v.length, median: q(.5), p95: q(.95), max: q(1) }; };
    return { js: s(stats.js), gap: s(stats.gap), frames: stats.frames, size: [canvas.width, canvas.height], cells: [view.cols, view.rows], rt: view.rt, dpr: view.dpr, scale: view.scale, counts };
  }
  function captureView() {
    // The still's map: the held view for this window, seen through the same lens widened K times (so the real frame is
    // the middle of the picture and the still can be fitted to any layout), as brightness, from the top row down.
    const K = 1.6, { W, H } = view, VW = W * K, VH = H * K, css = phone() ? [6.6, 11] : [9, 15];
    const rw = Math.ceil(VW / css[0]) * 2, rh = Math.ceil(VH / css[1]) * 2, dx = (VW - W) / 2, dy = (VH - H) / 2;
    const tex = gl.createTexture(), rb = gl.createRenderbuffer(), fb = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, rw, rh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, rw, rh);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
    const saved = { W, H, fov: held.fov, cx: held.cx, cy: held.cy };
    Object.assign(view, { W: VW, H: VH }); Object.assign(held, { cx: held.cx + dx, cy: held.cy + dy });
    held.fov = 2 * Math.atan(Math.tan(saved.fov * Math.PI / 360) * K) * 180 / Math.PI;
    drawScene(performance.now(), { eye: held.eye, aim: held.target, roll: 0 }, { fbo: fb, rt: [rw, rh] });
    const px = new Uint8Array(rw * rh * 4); gl.readPixels(0, 0, rw, rh, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    Object.assign(view, { W: saved.W, H: saved.H }); Object.assign(held, { fov: saved.fov, cx: saved.cx, cy: saved.cy });
    const c = document.createElement('canvas'); c.width = rw; c.height = rh; const g = c.getContext('2d'), img = g.createImageData(rw, rh);
    for (let y = 0; y < rh; y++) for (let x = 0; x < rw; x++) { const i = ((rh - 1 - y) * rw + x) * 4, o = (y * rw + x) * 4; img.data[o] = img.data[o + 1] = img.data[o + 2] = px[i]; img.data[o + 3] = 255; }
    g.putImageData(img, 0, 0);
    const frac = p => [+((p[0] + dx) / VW).toFixed(4), +((p[1] + dy) / VH).toFixed(4)];
    return { map: c.toDataURL('image/png'), size: [Math.round(VW), Math.round(VH)], window: [W, H], rt: [rw, rh], corners: held.corners.map(frac), box: held.box.map(frac) };
  }
}
