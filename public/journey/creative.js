// v34: a visitor's "moment" as artwork. One drawing function, used by the giant screen of the 3D city (hero.js lays it
// on the screen as a texture), by the still fallback (hero-still.html) and by the site's own pages (CreativeCanvas.tsx).
// v35: also a campaign: the brand's own words as a headline, with AD Media's spectrum as a sash (the home page's opening,
// public/instant/, shows it on the giant screen while the visitor types what they are promoting).
// Plain 2D canvas, no 3D library. Fonts are the site's own (Archivo for the message, DM Sans for the small lines);
// callers load them first. The design is the visitor's; the only Instant marks on it are the small "via" line and,
// while it is a preview, the PREVIEW chip in Instant's amber.
const AMBER = '#FFB547';

export const TEMPLATES = {
  birthday: { label: 'Birthday', kicker: 'A BIRTHDAY WISH', decor: 'balloons', sample: { message: 'Happy birthday, Riya!', from: 'from Kabir, Meera and the whole gang' },
    bg: ['#1d0940', '#140a3c', '#06193f'], glow: ['rgba(255,46,136,.55)', 'rgba(255,140,50,.30)', 'rgba(60,220,255,.20)'], ink: ['#ffd166', '#ff8a3d', '#ff4f9a'], dot: '#ff4f9a' },
  anniversary: { label: 'Anniversary', kicker: 'AN ANNIVERSARY', decor: 'hearts', sample: { message: 'Happy 25th, Maa & Papa', from: 'with love, from all of us' },
    bg: ['#3a0b22', '#2a0a2c', '#12061c'], glow: ['rgba(255,95,120,.50)', 'rgba(255,200,120,.28)', 'rgba(170,90,255,.22)'], ink: ['#fff0c9', '#ffc56b', '#ff8f9e'], dot: '#ffc56b' },
  launch: { label: 'Shop launch', kicker: 'NOW OPEN', decor: 'rays', sample: { message: 'Now open. Come say hello!', from: 'your shop’s name and street' },
    bg: ['#032a2b', '#06423c', '#021a22'], glow: ['rgba(255,210,63,.42)', 'rgba(124,240,197,.30)', 'rgba(40,160,255,.18)'], ink: ['#fff7b8', '#ffd23f', '#7cf0c5'], dot: '#ffd23f' },
  shoutout: { label: 'Shout-out', kicker: 'A SHOUT-OUT', decor: 'stars', sample: { message: 'Thank you, night shift!', from: 'from everyone on the day shift' },
    bg: ['#0a1746', '#14226a', '#060b26'], glow: ['rgba(255,138,61,.46)', 'rgba(90,150,255,.34)', 'rgba(255,255,255,.12)'], ink: ['#ffffff', '#ffd166', '#ff8a3d'], dot: '#ff8a3d' },
  campaign: { label: 'Campaign', kicker: 'YOUR CAMPAIGN', decor: 'spectrum', sample: { message: 'New homes in Thane West', from: 'Site visits open this weekend' },
    bg: ['#17100b', '#100b08', '#07050a'], glow: ['rgba(255,90,31,.40)', 'rgba(223,20,130,.24)', 'rgba(7,178,242,.20)'], ink: ['#FFD08A', '#FFB547', '#FF5A1F'], dot: AMBER },
};
/** AD Media OOH's logo colours, for the campaign design's sash. */
const SPECTRUM = ['#22A93A', '#DBDB00', '#F06A00', '#E01B24', '#DF1482', '#6D2683', '#2B3A9B', '#07B2F2'];

const HEAD = 'Archivo, "Arial Narrow", Arial, sans-serif', TEXT = '"DM Sans", Arial, sans-serif';
function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
function stretch(ctx, value) { try { ctx.fontStretch = value; } catch { /* older browsers keep the normal width */ } }
/** The message's typeface. (The width is set after the font: setting `font` puts it back to normal.) */
function head(ctx, size) { ctx.font = `900 ${size}px ${HEAD}`; stretch(ctx, 'condensed'); }
function spacing(ctx, px) { try { ctx.letterSpacing = `${px}px`; } catch { /* no letter spacing here */ } }

function background(ctx, W, H, t) {
  const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, t.bg[0]); g.addColorStop(.55, t.bg[1]); g.addColorStop(1, t.bg[2]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const m = Math.min(W, H * 2, Math.max(W, H));
  const pool = (x, y, r, c) => { const rg = ctx.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, c); rg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H); };
  pool(W * .1, H * 1.05, m * .5, t.glow[0]); pool(W * .78, 0, m * .44, t.glow[1]); pool(W * .98, H * .95, m * .38, t.glow[2]);
}

// Small decorations, kept clear of the text block (`box`: left, top, right, bottom as shares of the screen).
function confetti(ctx, W, H, t, box, count = 80) {
  const r = rng(11), m = Math.min(W, H * 2, Math.max(W, H)), cols = [t.ink[0], t.ink[2], AMBER, '#ffffff', t.ink[1]];
  for (let i = 0; i < count; i++) {
    const x = r() * W, y = r() * H, s = m * (.005 + r() * .007), rot = r() * 6.283, a = .45 + r() * .5;
    if (x > W * box[0] && x < W * box[2] && y > H * box[1] && y < H * box[3]) continue;
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha = a; ctx.fillStyle = cols[i % cols.length];
    if (i % 3) ctx.fillRect(-s, -s * .38, s * 2, s * .76); else { ctx.beginPath(); ctx.arc(0, 0, s * .7, 0, 6.283); ctx.fill(); }
    ctx.restore();
  }
}
function balloon(ctx, x, y, r, c1, c2) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = Math.max(2, r * .03);
  ctx.beginPath(); ctx.moveTo(x, y + r * 1.22); ctx.bezierCurveTo(x - r * .35, y + r * 1.8, x + r * .35, y + r * 2.3, x - r * .1, y + r * 3.0); ctx.stroke();
  const g = ctx.createRadialGradient(x - r * .35, y - r * .45, r * .1, x, y, r * 1.25); g.addColorStop(0, c1); g.addColorStop(1, c2);
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, r, r * 1.18, 0, 0, 6.283); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - r * .12, y + r * 1.3); ctx.lineTo(x + r * .12, y + r * 1.3); ctx.lineTo(x, y + r * 1.15); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.ellipse(x - r * .38, y - r * .48, r * .16, r * .28, -.5, 0, 6.283); ctx.fill();
  ctx.restore();
}
function heart(ctx, x, y, s, colour, alpha = 1) {
  ctx.save(); ctx.translate(x, y); ctx.globalAlpha = alpha; ctx.fillStyle = colour; ctx.beginPath();
  ctx.moveTo(0, s * .32); ctx.bezierCurveTo(-s * 1.1, -s * .45, -s * .45, -s * 1.05, 0, -s * .42); ctx.bezierCurveTo(s * .45, -s * 1.05, s * 1.1, -s * .45, 0, s * .32); ctx.fill(); ctx.restore();
}
function star(ctx, x, y, s, colour, alpha = 1) {
  ctx.save(); ctx.translate(x, y); ctx.globalAlpha = alpha; ctx.fillStyle = colour; ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? s * .44 : s; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  ctx.closePath(); ctx.fill(); ctx.restore();
}
/** The campaign design's sash: AD Media's eight colours as slanted bars in a corner, and a thin bar along the foot. */
function spectrum(ctx, W, H, strip, tall) {
  ctx.save();
  const bars = SPECTRUM.length, bar = strip ? H * .2 : tall ? W * .055 : W * .021, slant = strip ? H * .5 : tall ? W * .1 : H * .2;
  const x0 = strip ? W - H * .3 - bars * bar : tall ? W * .5 - bars * bar / 2 + slant / 2 : W * .79, top = strip ? H * .08 : tall ? H * .05 : H * .07, bottom = strip ? H * .92 : tall ? H * .27 : H * .84;
  const across = (y) => (y - top) / (bottom - top) * slant;
  SPECTRUM.forEach((colour, i) => {
    const x = x0 + i * bar; ctx.fillStyle = colour; ctx.globalAlpha = .95; ctx.beginPath();
    ctx.moveTo(x, top); ctx.lineTo(x + bar * .82, top); ctx.lineTo(x + bar * .82 - across(bottom), bottom); ctx.lineTo(x - across(bottom), bottom); ctx.closePath(); ctx.fill();
  });
  ctx.globalAlpha = 1; const foot = Math.max(3, H * (strip ? .06 : .014)), g = ctx.createLinearGradient(0, 0, W, 0);
  SPECTRUM.forEach((colour, i) => g.addColorStop(i / (bars - 1), colour)); ctx.fillStyle = g; ctx.fillRect(0, H - foot, W, foot);
  ctx.restore();
}
function decorate(ctx, W, H, t, cx, cy, u) { // centre and unit size of the decoration area
  if (t.decor === 'balloons') { balloon(ctx, cx - u * .7, cy + u * .1, u * 1.05, '#ff7ab8', '#b0104f'); balloon(ctx, cx + u * .75, cy - u * .65, u * .9, '#ffe08a', '#c4830c'); balloon(ctx, cx + u * .55, cy + u * 1.5, u * .82, '#9af8ff', '#1189a6'); }
  else if (t.decor === 'hearts') { heart(ctx, cx, cy, u * 1.5, t.ink[2]); heart(ctx, cx + u * 1.35, cy - u * 1.1, u * .75, t.ink[1], .9); heart(ctx, cx - u * 1.2, cy + u * 1.25, u * .55, t.ink[0], .85); }
  else if (t.decor === 'rays') {
    ctx.save(); ctx.translate(cx, cy);
    for (let i = 0; i < 16; i++) { ctx.rotate(Math.PI / 8); ctx.fillStyle = i % 2 ? t.ink[1] : t.ink[2]; ctx.globalAlpha = i % 2 ? .9 : .55; ctx.beginPath(); ctx.moveTo(u * .62, -u * .1); ctx.lineTo(u * 1.75, 0); ctx.lineTo(u * .62, u * .1); ctx.closePath(); ctx.fill(); }
    ctx.globalAlpha = 1; ctx.fillStyle = t.ink[0]; ctx.beginPath(); ctx.arc(0, 0, u * .5, 0, 6.283); ctx.fill(); ctx.restore();
  } else { star(ctx, cx, cy, u * 1.35, t.ink[1]); star(ctx, cx + u * 1.45, cy - u * 1.05, u * .62, t.ink[0], .95); star(ctx, cx - u * 1.2, cy + u * 1.3, u * .5, t.ink[2], .9); }
}

/** Splits the message over 1 to `max` lines, as evenly as the words allow. */
function splits(words, max) {
  const out = [[words.join(' ')]];
  for (let n = 2; n <= Math.min(max, words.length); n++) {
    const target = words.join(' ').length / n, lines = []; let line = '';
    for (const word of words) {
      const next = line ? `${line} ${word}` : word;
      if (line && lines.length < n - 1 && Math.abs(next.length - target) > Math.abs(line.length - target)) { lines.push(line); line = word; } else line = next;
    }
    lines.push(line); if (lines.length === n) out.push(lines);
  }
  return out;
}
/** The biggest type in which the message fits the box, and its lines. */
function fit(ctx, message, maxW, maxH, maxLines, top) {
  const words = message.toUpperCase().split(/\s+/).filter(Boolean); let best = { size: 0, lines: [''] };
  for (const lines of splits(words, maxLines)) {
    let size = Math.min(top, maxH / (lines.length * .98));
    head(ctx, size); const widest = Math.max(...lines.map(line => ctx.measureText(line).width));
    if (widest > maxW) size *= maxW / widest;
    if (size > best.size) best = { size, lines };
  }
  return best;
}

/**
 * Draws one design. `o`: { template, message, from, caret, chip, standby }.
 * `caret`: a text cursor after the message. `chip`: the PREVIEW chip. `standby`: the empty screen, waiting for a message.
 * Returns { caret: [x, y, width, height] }, where the caret goes, as shares of the width and height (v35).
 */
export function drawCreative(ctx, W, H, o = {}) {
  const t = TEMPLATES[o.template] || TEMPLATES.birthday, aspect = W / H, strip = aspect >= 3, tall = aspect < 1.2;
  const message = String(o.message || '').trim().slice(0, 80), from = String(o.from || '').trim().slice(0, 80), standby = o.standby || !message;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.clearRect(0, 0, W, H); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; spacing(ctx, 0);
  background(ctx, W, H, t);
  const u = Math.min(H, W / (strip ? 6 : 1.6)); // one unit of size for this screen
  const box = strip ? [.02, 0, .86, 1] : tall ? [.05, .34, .95, .9] : [.04, .08, .7, .95];
  if (t.decor === 'spectrum') spectrum(ctx, W, H, strip, tall);
  else {
    if (!strip) confetti(ctx, W, H, t, box, tall ? 60 : 80);
    if (strip) decorate(ctx, W, H, t, W - H * .9, H * .5, H * .2);
    else if (tall) decorate(ctx, W, H, t, W * .5, H * .17, Math.min(W, H) * .085);
    else decorate(ctx, W, H, t, W * .865, H * .36, H * .115);
  }
  if (standby) { ctx.fillStyle = 'rgba(4,6,14,.34)'; ctx.fillRect(0, 0, W, H); }

  const x0 = strip ? H * .5 : tall ? W * .07 : W * .06, maxW = strip ? W * .5 : tall ? W * .86 : W * .63, centre = tall;
  const at = line => centre ? W / 2 - ctx.measureText(line).width / 2 : x0;
  // the small line above the message
  if (!strip) {
    const ky = tall ? H * .37 : H * .145, size = Math.round(u * .045 * (tall ? 1.25 : 1));
    ctx.font = `600 ${size}px ${TEXT}`; spacing(ctx, Math.round(size * .16)); ctx.fillStyle = 'rgba(255,255,255,.82)';
    const kx = at(t.kicker); ctx.fillText(t.kicker, kx + (centre ? size * .5 : 0), ky);
    ctx.fillStyle = t.dot; ctx.beginPath(); ctx.arc(kx - size * .55 + (centre ? size * .5 : 0), ky - size * .34, size * .24, 0, 6.283); ctx.fill(); spacing(ctx, 0);
    if (o.chip !== false) { // PREVIEW, in Instant's amber
      const ch = size * 1.65, text = 'PREVIEW'; ctx.font = `700 ${Math.round(size * .8)}px ${TEXT}`; spacing(ctx, Math.round(size * .1));
      const cw = ctx.measureText(text).width + ch * 1.1, cx = centre ? W / 2 - cw / 2 : kx + ctx.measureText(t.kicker).width * 1.5 + size * 2.2, cy = centre ? ky + size * .9 : ky - ch * .68;
      ctx.strokeStyle = AMBER; ctx.lineWidth = Math.max(2, size * .13); ctx.beginPath(); ctx.roundRect(cx, cy, cw, ch, ch / 2); ctx.stroke();
      ctx.fillStyle = AMBER; ctx.textBaseline = 'middle'; ctx.fillText(text, cx + ch * .55, cy + ch / 2 + 1); ctx.textBaseline = 'alphabetic'; spacing(ctx, 0);
    }
  }
  // the message
  const areaTop = strip ? H * .16 : tall ? H * .47 : H * .22, areaH = strip ? H * .68 : tall ? H * .3 : (from ? H * .5 : H * .58);
  const { size, lines } = standby ? { size: Math.min(u * .34, areaH * .6), lines: [''] } : fit(ctx, message, maxW, areaH, strip ? 1 : 3, strip ? H * .62 : u * .46);
  head(ctx, size);
  const lineH = size * .98, blockH = lineH * lines.length, y0 = areaTop + (areaH - blockH) / 2 + size * .8;
  let endX = x0, endY = y0;
  lines.forEach((line, index) => {
    const x = at(line), y = y0 + index * lineH, width = ctx.measureText(line).width, last = index === lines.length - 1;
    if (last && line) {
      const g = ctx.createLinearGradient(x, 0, x + Math.max(width, 1), 0); g.addColorStop(0, t.ink[0]); g.addColorStop(.5, t.ink[1]); g.addColorStop(1, t.ink[2]);
      ctx.save(); ctx.shadowColor = t.glow[0].replace(/[\d.]+\)$/, '.6)'); ctx.shadowBlur = size * .12; ctx.fillStyle = g; ctx.fillText(line, x, y); ctx.restore();
    } else { ctx.fillStyle = '#ffffff'; ctx.fillText(line, x, y); }
    if (last) { endX = x + width; endY = y; }
  });
  // The caret: drawn here when asked, and its place returned either way (the 3D frame blinks it on the screen itself).
  const caret = [endX + size * .07, endY - size * .76, Math.max(3, size * .065), size * .82];
  if (o.caret) { ctx.save(); ctx.fillStyle = AMBER; ctx.shadowColor = AMBER; ctx.shadowBlur = size * .08; ctx.fillRect(...caret); ctx.restore(); }
  stretch(ctx, 'normal');
  // the second line, and the small "via" line
  if (from && !standby) {
    const fs = Math.round(strip ? H * .26 : u * .062 * (tall ? 1.3 : 1)); ctx.font = `500 ${fs}px ${TEXT}`; ctx.fillStyle = 'rgba(255,255,255,.88)';
    if (strip) { const fx = endX + H * .45, room = W - H * 2.2 - fx; if (room > H * 1.6) ctx.fillText(from, fx, H * .6, room); }
    else { const fw = Math.min(ctx.measureText(from).width, maxW); ctx.fillText(from, centre ? W / 2 - fw / 2 : x0, y0 + (lines.length - 1) * lineH + size * .2 + fs * 1.25, maxW); }
  }
  if (!strip) { const vs = Math.round(u * .034 * (tall ? 1.2 : 1)); ctx.font = `600 ${vs}px ${TEXT}`; ctx.fillStyle = 'rgba(255,255,255,.62)'; ctx.textAlign = centre ? 'center' : 'right'; ctx.fillText('via Instant by AD Media', centre ? W / 2 : W * .965, H * .945); }
  ctx.restore();
  return { caret: [caret[0] / W, caret[1] / H, caret[2] / W, caret[3] / H] };
}
