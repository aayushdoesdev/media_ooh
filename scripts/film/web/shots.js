// The story film: six shots of five seconds at 30 frames a second. Every value is a function of the frame number,
// so any frame can be drawn again exactly.
export const FPS = 30, LEN = 150;
const lerp = (a, b, u) => a + (b - a) * u, mix = (a, b, u) => a.map((v, i) => lerp(v, b[i], u));
const sat = u => Math.min(1, Math.max(0, u)), ease = u => { u = sat(u); return u * u * (3 - 2 * u); };
// a path through three points (quadratic), or a straight move between two
const path = (pts, u) => pts.length === 2 ? mix(pts[0], pts[1], u) : pts[0].map((_, i) => (1 - u) * (1 - u) * pts[0][i] + 2 * u * (1 - u) * pts[1][i] + u * u * pts[2][i]);
export const SHOTS = [
  {name: 'city', t0: 21, pos: [[-222, 27, 236], [-164, 33, 172]], look: [[-12, 20, 4], [0, 15, -6]], fov: [35, 36], more: () => ({wetness: 0})},
  {name: 'find', t0: 44, pos: [[-104, 50, 150], [-80, 38, 126]], look: [[-12, 6, 26], [-12, 6, 24]], fov: [40, 40],
    more: s => ({pinsAt: s - .45, markSize: 1.3, wetness: 0})},
  {name: 'preview', t0: 63, pos: [[-34.5, 1.7, 52.5], [-32.5, 2.3, 46], [-28.5, 2.5, 44.5]], look: [[-27.5, 12.8, 13], [-27.5, 13, 13], [-27.5, 13.2, 13]], fov: [42, 41],
    more: s => ({campaign: s < 1.1 ? 'brand' : s < 2.4 ? 'launch' : s < 3.7 ? 'living' : 'daybreak'})},
  {name: 'rail', t0: 82, pos: [[15.5, 4.1, 10.5], [19.5, 4.6, 5]], look: [[27.5, 2.6, -18], [28.5, 2.4, -20]], fov: [42, 40],
    more: s => ({train: lerp(.36, 1, ease(s / 4.3)), panels: ease((s - 3) / 1.6), exposure: 1.5, wetness: 0})},
  {name: 'plan', t0: 101, pos: [[-116, 126, 126], [-131, 141, 141]], look: [[-6, 7, 20], [-6, 7, 20]], fov: [40, 40],
    more: s => ({pinsAt: 10, planAt: s - .4, markSize: 1.3, wetness: 0})},
  {name: 'live', t0: 460, pos: [[1.1, 1.35, 94], [4.9, 1.6, 74]], look: [[-13, 6.2, 30], [-17, 8.2, 24]], fov: [36, 36], more: () => ({wetness: 1.3})},
];
export function spec(shot, frame) {
  const S = SHOTS[shot], u = frame / (LEN - 1), s = frame / FPS;
  return {t: S.t0 + s, pos: path(S.pos, u), look: path(S.look, u), fov: lerp(S.fov[0], S.fov[1], u), ...(S.more ? S.more(s) : {})};
}
