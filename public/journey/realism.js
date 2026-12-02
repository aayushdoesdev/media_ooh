// Realistic look for the illustrative Mumbai city (v14).
// A sky with drifting clouds, haze and matching reflections; surface textures painted in the browser
// (plaster, concrete, asphalt, kerbs, pavers, gravel, ground, bark, leaves); world-space texturing so
// stretched and instanced parts keep true scale; land and sea running to the horizon; a surrounding
// city that fades into the haze; vehicles (cars, kaali-peeli taxis, auto-rickshaws, a red city bus)
// and trees with leaf cards. Nothing is downloaded and no real place is implied.

export function createLook(THREE, scene, renderer, {low = false, sun = new THREE.Vector3(90, 120, 120), warm = false, evening = false, envIntensity = .8, liteSky = false} = {}) {
  let seed = 90127; const rand = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  // v27: phones filter at 4x (8x on larger screens): half the texture reads at glancing angles for a difference too small to see there.
  const maxAniso = Math.min(low ? 4 : 8, renderer?.capabilities?.getMaxAnisotropy?.() || 4);
  let S = low ? 0.5 : 1; // painted texture resolution on phones (see `full` below for the ones seen close up)

  // ---------- canvas helpers ----------
  function canvas(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
  function texture(c, {srgb = true, repeat = true} = {}) {
    const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = maxAniso; t.needsUpdate = true; return t;
  }
  function speckle(x, n, count, colors, min = .6, max = 1.8) {
    for (let i = 0; i < count; i++) { x.fillStyle = colors[(rand() * colors.length) | 0]; const r = min + rand() * (max - min); x.fillRect(rand() * n, rand() * n, r, r); }
  }
  function blotches(x, n, count, rgb, rmin, rmax, alpha) { // soft, seamless blotches ("rgb" is "r,g,b")
    for (let i = 0; i < count; i++) {
      const cx = rand() * n, cy = rand() * n, r = rmin + rand() * (rmax - rmin), a = alpha * (.4 + rand() * .6);
      for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) {
        const px = cx + ox, py = cy + oy; if (px + r < 0 || px - r > n || py + r < 0 || py - r > n) continue;
        const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
        x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2);
      }
    }
  }

  // ---------- surface textures ----------
  function plasterTexture() { // weathered painted plaster with monsoon streaks
    const n = 512 * S | 0, [c, x] = canvas(n); x.fillStyle = '#eeeae2'; x.fillRect(0, 0, n, n);
    blotches(x, n, 40, '120,110,95', n * .04, n * .16, .12); blotches(x, n, 30, '255,255,255', n * .04, n * .12, .25);
    for (let i = 0; i < 80; i++) { const sx = rand() * n, sy = rand() * n, len = n * (.08 + rand() * .4), w = 1 + rand() * 4, g = x.createLinearGradient(0, sy, 0, sy + len); g.addColorStop(0, 'rgba(70,64,58,.2)'); g.addColorStop(1, 'rgba(70,64,58,0)'); x.fillStyle = g; x.fillRect(sx, sy, w, len); if (sy + len > n) x.fillRect(sx, sy - n, w, len); }
    speckle(x, n, 5000 * S, ['rgba(90,84,76,.18)', 'rgba(255,255,255,.3)'], .6, 1.4); return texture(c);
  }
  function concreteTexture() {
    const n = 512 * S | 0, [c, x] = canvas(n); x.fillStyle = '#c3c0b8'; x.fillRect(0, 0, n, n);
    blotches(x, n, 45, '90,88,80', n * .03, n * .14, .16); blotches(x, n, 25, '255,255,250', n * .03, n * .1, .2);
    speckle(x, n, 14000 * S, ['rgba(70,68,62,.35)', 'rgba(250,250,245,.35)', 'rgba(120,116,108,.4)'], .7, 1.6);
    x.strokeStyle = 'rgba(70,68,62,.28)'; x.lineWidth = 1.2; x.beginPath(); for (const k of [0, .5]) { x.moveTo(0, n * k + .5); x.lineTo(n, n * k + .5); x.moveTo(n * k + .5, 0); x.lineTo(n * k + .5, n); } x.stroke();
    return texture(c);
  }
  function asphaltTexture() {
    const n = 512 * S | 0, [c, x] = canvas(n); x.fillStyle = '#4b4d4e'; x.fillRect(0, 0, n, n);
    blotches(x, n, 40, '24,25,26', n * .04, n * .2, .24); blotches(x, n, 30, '128,126,120', n * .03, n * .12, .12);
    speckle(x, n, 26000 * S, ['rgba(20,20,20,.45)', 'rgba(150,148,140,.5)', 'rgba(95,94,90,.6)', 'rgba(185,180,170,.35)'], .6, 1.6);
    x.strokeStyle = 'rgba(22,22,22,.4)'; x.lineWidth = 1.1; for (let i = 0; i < 9; i++) { x.beginPath(); let px = rand() * n, py = rand() * n; x.moveTo(px, py); for (let k = 0; k < 8; k++) { px += (rand() - .5) * 30; py += (rand() - .5) * 30; x.lineTo(px, py); } x.stroke(); }
    return texture(c);
  }
  function paverTexture() { // interlocking footpath pavers
    const n = 512 * S | 0, [c, x] = canvas(n); x.fillStyle = '#5c5753'; x.fillRect(0, 0, n, n);
    const rows = 8, cols = 4, h = n / rows, w = n / cols, tones = ['#9c968e', '#a8a199', '#918b84', '#b0a79c', '#8f8178'];
    for (let r = 0; r < rows; r++) for (let k = -1; k < cols; k++) { const ox = (r % 2) * w / 2 + k * w; x.fillStyle = tones[(rand() * tones.length) | 0]; x.fillRect(ox + 2, r * h + 2, w - 4, h - 4); }
    blotches(x, n, 30, '40,36,32', n * .03, n * .1, .14); speckle(x, n, 6000 * S, ['rgba(40,38,34,.3)', 'rgba(230,226,220,.25)']); return texture(c);
  }
  function kerbTexture() { // the black-and-yellow painted kerb stones of Mumbai's roads, bands along v
    const n = 256, [c, x] = canvas(n); for (let i = 0; i < 4; i++) { x.fillStyle = i % 2 ? '#1f2021' : '#e3bf37'; x.fillRect(0, i * n / 4, n, n / 4); }
    blotches(x, n, 18, '60,55,40', 10, 40, .25); speckle(x, n, 2500, ['rgba(40,40,40,.35)', 'rgba(255,255,240,.25)']); return texture(c);
  }
  function groundTexture() { // open urban ground: dry, dusty earth with worn patches of grass
    const n = 512 * S | 0, [c, x] = canvas(n); x.fillStyle = '#8c8170'; x.fillRect(0, 0, n, n);
    blotches(x, n, 50, '112,104,90', n * .04, n * .16, .5); blotches(x, n, 46, '96,108,70', n * .03, n * .12, .5);
    blotches(x, n, 30, '168,158,138', n * .03, n * .1, .4);
    speckle(x, n, 22000 * S, ['rgba(70,64,54,.5)', 'rgba(100,112,72,.45)', 'rgba(150,140,120,.45)', 'rgba(60,70,44,.35)'], .7, 1.8); return texture(c);
  }
  function mudTexture() { // stand-in for the tidal mudflat photo
    const n = 256 * S | 0, [c, x] = canvas(n); x.fillStyle = '#7b7266'; x.fillRect(0, 0, n, n);
    blotches(x, n, 30, '96,90,80', n * .04, n * .16, .4); blotches(x, n, 20, '150,150,146', n * .03, n * .1, .3);
    speckle(x, n, 9000 * S, ['rgba(60,54,46,.4)', 'rgba(170,166,158,.35)'], .6, 1.4); return texture(c);
  }
  function lawnTexture() { // a kept lawn after the monsoon (v21: muted olive, with dry and worn patches)
    const n = 512 * S | 0, [c, x] = canvas(n); x.fillStyle = '#5e673d'; x.fillRect(0, 0, n, n);
    blotches(x, n, 60, '58,72,38', n * .04, n * .14, .55); blotches(x, n, 34, '150,140,92', n * .03, n * .12, .36); blotches(x, n, 16, '128,112,88', n * .02, n * .07, .3);
    speckle(x, n, 26000 * S, ['rgba(50,64,32,.5)', 'rgba(128,138,86,.45)', 'rgba(94,102,60,.5)', 'rgba(150,136,100,.35)'], .7, 1.6); return texture(c);
  }
  function gravelTexture() {
    const n = 256, [c, x] = canvas(n); x.fillStyle = '#77736d'; x.fillRect(0, 0, n, n);
    for (let i = 0; i < 1300; i++) { const r = 1.5 + rand() * 3.5, g = 92 + rand() * 90 | 0; x.fillStyle = `rgb(${g},${g - 4},${g - 10})`; x.beginPath(); x.ellipse(rand() * n, rand() * n, r, r * (.6 + rand() * .4), rand() * 3, 0, 7); x.fill(); }
    return texture(c);
  }
  function sheetTexture() { // corrugated metal sheet with rust runs
    const n = 256, [c, x] = canvas(n); for (let i = 0; i < n; i += 8) { const g = x.createLinearGradient(i, 0, i + 8, 0); g.addColorStop(0, '#8d9496'); g.addColorStop(.5, '#c9ced0'); g.addColorStop(1, '#7c8385'); x.fillStyle = g; x.fillRect(i, 0, 8, n); }
    blotches(x, n, 14, '140,82,40', 8, 40, .35); return texture(c);
  }
  function barkTexture() {
    const n = 256, [c, x] = canvas(n); x.fillStyle = '#5d5045'; x.fillRect(0, 0, n, n);
    for (let i = 0; i < 160; i++) { x.fillStyle = rand() < .5 ? 'rgba(40,32,26,.5)' : 'rgba(140,124,104,.35)'; x.fillRect(rand() * n, rand() * n, 1 + rand() * 3, 10 + rand() * 60); }
    return texture(c);
  }
  function leafTexture(colors, flowers = false) { // a leafy cluster on a transparent ground, dense enough to hold up at a distance
    const n = 256, [c, x] = canvas(n), cx = n / 2;
    x.fillStyle = colors[0]; x.beginPath(); for (let a = 0; a <= 6.3; a += .3) { const r = n * (.3 + rand() * .08); x.lineTo(cx + Math.cos(a) * r, cx + Math.sin(a) * r * .92); } x.fill();
    for (let i = 0; i < 950; i++) {
      const a = rand() * Math.PI * 2, d = Math.pow(rand(), .6) * n * .46, px = cx + Math.cos(a) * d, py = cx + Math.sin(a) * d * .92;
      x.fillStyle = flowers && d > n * .12 && rand() < .13 ? (rand() < .6 ? '#c9361f' : '#e2602c') : colors[(rand() * colors.length) | 0];
      x.save(); x.translate(px, py); x.rotate(rand() * Math.PI * 2); x.beginPath(); x.ellipse(0, 0, 3.5 + rand() * 4.5, 1.8 + rand() * 2.2, 0, 0, Math.PI * 2); x.fill(); x.restore();
    }
    return texture(c, {repeat: false});
  }
  function frondTexture() { // a coconut palm frond: rib and leaflets
    const w = 512, h = 128, [c, x] = canvas(w, h);
    x.strokeStyle = '#6f6a3e'; x.lineWidth = 4; x.beginPath(); x.moveTo(0, h / 2); x.lineTo(w, h / 2); x.stroke();
    for (let i = 8; i < w - 6; i += 6) { const len = (h * .47) * Math.sin(Math.PI * (i / w) * .9 + .15) + 4; for (const s of [-1, 1]) { x.strokeStyle = ['#56702f', '#6a8438', '#4c6429', '#7a9145'][(rand() * 4) | 0]; x.lineWidth = 3.4; x.beginPath(); x.moveTo(i, h / 2); x.quadraticCurveTo(i + 10, h / 2 + s * len * .5, i + 18, h / 2 + s * len); x.stroke(); } }
    return texture(c, {repeat: false});
  }
  // Facade atlas for the surrounding city (v21: four 12 m x 12 m styles side by side, each four floors of four
  // 3 m bays). A: an older housing society (punched windows, sunshades, grills, AC units, stains). B: a newer tower
  // (ribbon glazing, light spandrels). C: a glass office tower (full-height panes, slab edges). D: a balcony block
  // (balcony slabs, railings, sliding doors, plants and washing). The second texture is the evening glow; its alpha
  // marks the glass, which the facade shader makes smooth and reflective, and gives each window its own room.
  function facadeAtlas() {
    const n = 512 * S | 0, [c, x] = canvas(n * 4, n), [cn, xn] = canvas(n * 4, n), cell = n / 4, px = n / 12;
    const pane = (gx, gy, gw, gh, lit = .42) => { xn.fillStyle = rand() < lit ? (rand() < .75 ? '#ffd28f' : '#d6e6ff') : '#000'; xn.fillRect(gx, gy, gw, gh); };
    const stain = (sx, sy, w, len, a = .22) => { const g = x.createLinearGradient(0, sy, 0, sy + len); g.addColorStop(0, `rgba(66,60,54,${a})`); g.addColorStop(1, 'rgba(66,60,54,0)'); x.fillStyle = g; x.fillRect(sx, sy, w, len); };
    // A: older housing society
    x.fillStyle = '#ece7dd'; x.fillRect(0, 0, n, n);
    blotches(x, n, 26, '110,100,88', n * .05, n * .15, .14);
    for (let fy = 0; fy < 4; fy++) {
      const y0 = fy * cell; x.fillStyle = '#d9d4ca'; x.fillRect(0, y0 + cell - px * .3, n, px * .3); x.fillStyle = 'rgba(0,0,0,.14)'; x.fillRect(0, y0 + cell, n, px * .12);
      for (let bx = 0; bx < 4; bx++) {
        const x0 = bx * cell, wx = x0 + cell * .25, wy = y0 + cell * .26, ww = cell * .5, wh = cell * .45, r = rand();
        const g = x.createLinearGradient(wx, wy, wx + ww, wy + wh); g.addColorStop(0, '#5a646c'); g.addColorStop(.55, '#2d343b'); g.addColorStop(1, '#434d56'); x.fillStyle = g; x.fillRect(wx, wy, ww, wh); pane(wx, wy, ww, wh);
        x.strokeStyle = '#c9ccc9'; x.lineWidth = Math.max(1, px * .08); x.strokeRect(wx, wy, ww, wh); x.beginPath(); x.moveTo(wx + ww / 2, wy); x.lineTo(wx + ww / 2, wy + wh); x.stroke();
        x.fillStyle = '#f2efe8'; x.fillRect(wx - px * .25, wy - px * .3, ww + px * .5, px * .16); x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(wx - px * .2, wy - px * .14, ww + px * .4, px * .2);
        if (r > .55 && r < .8) { x.strokeStyle = 'rgba(40,44,46,.85)'; x.lineWidth = Math.max(1, px * .05); x.beginPath(); for (let k = 1; k < 5; k++) { x.moveTo(wx + ww * k / 5, wy); x.lineTo(wx + ww * k / 5, wy + wh); } x.moveTo(wx, wy + wh / 2); x.lineTo(wx + ww, wy + wh / 2); x.stroke(); }
        if (r > .82) { x.fillStyle = '#bfc2bd'; x.fillRect(wx + ww * .55, wy + wh + px * .15, px * .8, px * .5); x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(wx + ww * .55, wy + wh + px * .62, px * .8, px * .08); }
        stain(wx + ww * .1, wy + wh, ww * .8, cell * .55, .26);
      }
    }
    // B: newer tower with ribbon glazing
    x.fillStyle = '#d7dadb'; x.fillRect(n, 0, n, n);
    for (let fy = 0; fy < 4; fy++) {
      const y0 = fy * cell, gy = y0 + cell * .18, gh = cell * .62;
      const g = x.createLinearGradient(0, gy, 0, gy + gh); g.addColorStop(0, '#6f7f8b'); g.addColorStop(.6, '#343f49'); g.addColorStop(1, '#4b5a68'); x.fillStyle = g; x.fillRect(n, gy, n, gh);
      x.fillStyle = 'rgba(255,255,255,.06)'; x.fillRect(n, gy, n, gh * .25);
      for (let k = 0; k < 8; k++) pane(n + k * n / 8 + 1, gy, n / 8 - 2, gh, .4);
      x.strokeStyle = '#aeb6bb'; x.lineWidth = Math.max(1, px * .06); x.beginPath(); for (let k = 0; k <= 8; k++) { x.moveTo(n + k * n / 8, gy); x.lineTo(n + k * n / 8, gy + gh); } x.stroke();
      x.fillStyle = 'rgba(0,0,0,.16)'; x.fillRect(n, gy + gh, n, px * .1);
      for (let k = 0; k < 6; k++) stain(n + rand() * n, gy + gh + px * .1, 1 + rand() * px * .3, cell * .3, .14);
    }
    // C: glass office tower (curtain wall)
    const ox = n * 2; x.fillStyle = '#4f6772'; x.fillRect(ox, 0, n, n);
    for (let fy = 0; fy < 4; fy++) {
      const y0 = fy * cell, sy = y0 + cell * .8;
      for (let k = 0; k < 8; k++) {
        const g = x.createLinearGradient(0, y0, 0, sy), t = rand() * .06; g.addColorStop(0, `rgb(${98 + t * 300 | 0},${124 + t * 260 | 0},${134 + t * 220 | 0})`); g.addColorStop(1, '#3a505c');
        x.fillStyle = g; x.fillRect(ox + k * n / 8, y0, n / 8, sy - y0); pane(ox + k * n / 8 + 1, y0, n / 8 - 2, sy - y0, .38);
      }
      x.fillStyle = '#8b959a'; x.fillRect(ox, sy, n, cell * .2); x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(ox, sy, n, px * .08);
      x.strokeStyle = '#59656c'; x.lineWidth = Math.max(1, px * .07); x.beginPath(); for (let k = 0; k <= 8; k++) { x.moveTo(ox + k * n / 8, y0); x.lineTo(ox + k * n / 8, sy); } x.stroke();
    }
    // D: balcony block
    const od = n * 3; x.fillStyle = '#e8e0d1'; x.fillRect(od, 0, n, n);
    for (let fy = 0; fy < 4; fy++) {
      const y0 = fy * cell, slab = y0 + cell - px * .32, rail = slab - px * 1.05;
      for (let bx = 0; bx < 4; bx++) {
        const x0 = od + bx * cell, r = rand();
        // the recess behind the balcony: darker wall, a sliding door, a soffit shadow under the slab above
        x.fillStyle = '#cfc6b6'; x.fillRect(x0 + px * .1, y0, cell - px * .2, slab - y0);
        const dx = x0 + cell * .2, dw = cell * .6, dy = y0 + cell * .2, dh = slab - dy;
        const g = x.createLinearGradient(dx, dy, dx + dw, dy + dh); g.addColorStop(0, '#59646d'); g.addColorStop(.5, '#2b3238'); g.addColorStop(1, '#3f4a53'); x.fillStyle = g; x.fillRect(dx, dy, dw, dh); pane(dx, dy, dw, dh, .38);
        x.strokeStyle = '#dcd8cf'; x.lineWidth = Math.max(1, px * .07); x.strokeRect(dx, dy, dw, dh); x.beginPath(); x.moveTo(dx + dw / 2, dy); x.lineTo(dx + dw / 2, dy + dh); x.stroke();
        const soffit = x.createLinearGradient(0, y0, 0, y0 + px * .9); soffit.addColorStop(0, 'rgba(30,28,26,.55)'); soffit.addColorStop(1, 'rgba(30,28,26,0)'); x.fillStyle = soffit; x.fillRect(x0, y0, cell, px * .9);
        // railing: a solid parapet on some bays, black bars on the rest
        if (r < .35) { x.fillStyle = '#efe9de'; x.fillRect(x0, rail, cell, slab - rail); x.fillStyle = 'rgba(0,0,0,.08)'; x.fillRect(x0, rail, cell, px * .08); }
        else { x.strokeStyle = 'rgba(28,30,31,.9)'; x.lineWidth = Math.max(1, px * .045); x.beginPath(); x.moveTo(x0, rail); x.lineTo(x0 + cell, rail); for (let k = 0; k <= 12; k++) { x.moveTo(x0 + k * cell / 12, rail); x.lineTo(x0 + k * cell / 12, slab); } x.stroke(); }
        if (r > .55 && r < .72) for (let k = 0; k < 4; k++) { x.fillStyle = ['#4d6b33', '#5d7d3a', '#3f5a2a'][k % 3]; x.beginPath(); x.arc(x0 + cell * (.15 + k * .23), rail - px * .05, px * (.22 + rand() * .15), 0, 6.3); x.fill(); }
        if (r > .82) for (let k = 0; k < 3; k++) { x.fillStyle = ['#b8463a', '#2f5d8a', '#e2c35a', '#f1f0ea', '#7a3e7a'][(rand() * 5) | 0]; x.fillRect(x0 + cell * (.2 + k * .2), rail + px * .05, px * .45, px * .55); }
      }
      x.fillStyle = '#f3eee5'; x.fillRect(od, slab, n, px * .32); x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(od, slab + px * .32, n, px * .1);
      for (let k = 0; k < 5; k++) stain(od + rand() * n, slab + px * .42, 1 + rand() * px * .35, cell * .4, .2);
    }
    speckle(x, n * 4, 18000 * S, ['rgba(80,74,66,.12)', 'rgba(255,255,255,.18)'], .6, 1.4);
    const t = texture(c), tn = texture(cn); return [t, tn];
  }
  function waterNormalTexture() { // a tiling normal map from many waves (v21: a fuller spectrum, so no ripple pattern shows)
    const n = low ? 128 : 256, [c, x] = canvas(n), img = x.createImageData(n, n), hgt = new Float32Array(n * n), tau = Math.PI * 2; // v27: 128 px on phones
    const waves = Array.from({length: 64}, () => { const f = 2 + Math.floor(Math.pow(rand(), 1.6) * 30), a = rand() * tau; let k = Math.round(Math.cos(a) * f), l = Math.round(Math.sin(a) * f); if (!k && !l) k = 1; return {k, l, p: rand() * tau, a: (.4 + rand() * .6) * Math.pow(Math.hypot(k, l), -1.25)}; });
    const sx = new Float32Array(n), cx = new Float32Array(n);
    for (const w of waves) for (let j = 0; j < n; j++) {
      const row = j * n, base = w.l * j / n * tau + w.p;
      for (let i = 0; i < n; i++) hgt[row + i] += w.a * Math.sin(w.k * i / n * tau + base);
    }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const dx = hgt[j * n + (i + 1) % n] - hgt[j * n + (i - 1 + n) % n], dy = hgt[((j + 1) % n) * n + i] - hgt[((j - 1 + n) % n) * n + i];
      const nx = -dx * 2.4 * n / 256, ny = -dy * 2.4 * n / 256, l = Math.hypot(nx, ny, 1), o = (j * n + i) * 4; // (slopes per texel, kept equal at either size)
      img.data[o] = (nx / l * .5 + .5) * 255; img.data[o + 1] = (ny / l * .5 + .5) * 255; img.data[o + 2] = (1 / l * .5 + .5) * 255; img.data[o + 3] = 255;
    }
    x.putImageData(img, 0, 0); return texture(c, {srgb: false});
  }
  // v27: the photographic textures (v23) no longer paint a stand-in first. Each starts as a flat tone and takes its
  // photograph when it arrives; the painted version is drawn only if the photograph cannot load. That removes most of
  // the canvas work at start-up (it was two thirds of this function's time on a phone). The textures seen close up
  // (plaster, concrete) are painted at full size on phones too.
  const flat = (colours, {srgb = true} = {}) => { const list = [].concat(colours), [c, x] = canvas(list.length * 2, 2); list.forEach((colour, i) => { x.fillStyle = colour; x.fillRect(i * 2, 0, 2, 2); }); return texture(c, {srgb}); };
  const full = fn => { const keep = S; S = 1; try { return fn(); } finally { S = keep; } };
  const T = {plaster: full(plasterTexture), concrete: full(concreteTexture), asphalt: flat('#4b4d4e'), pavers: flat('#8f8a84'), kerb: kerbTexture(), ground: groundTexture(), lawn: flat('#5e673d'), gravel: gravelTexture(), sheet: sheetTexture(), bark: barkTexture(), water: waterNormalTexture()};
  T.facade = flat(['#ece7dd', '#d7dadb', '#4f6772', '#e8e0d1']); T.facadeNight = flat(['rgba(0,0,0,0)', 'rgba(0,0,0,0)', 'rgba(0,0,0,0)', 'rgba(0,0,0,0)']);
  const painted = {asphalt: asphaltTexture, pavers: paverTexture, lawn: lawnTexture, mud: mudTexture};
  // v23: photographic textures. They were made with an image generator (Higgsfield) for this illustrative city: no
  // real building, street or site is pictured. Each one replaces its painted stand-in once it has loaded; if one
  // fails, the painted texture stays. The facades swap as a pair (daylight and the night-time window layer).
  const copyCanvas = src => { const [c, x] = canvas(src.width, src.height); x.drawImage(src, 0, 0); return c; };
  T.roof = texture(copyCanvas(T.concrete.image)); T.mud = flat('#7b7266');
  const photoU = {value: 0}, photoWaits = [];
  // v27: phones take the full-size photographs for what the camera passes close to (facades, road, footpaths); the
  // lawn, mudflat and roofs keep their lighter files there.
  const sharp = new Set(['facade-day', 'facade-night', 'asphalt', 'pavers']);
  const photo = file => new Promise(done => {
    const img = new Image(); img.decoding = 'async';
    img.onload = () => done(img); img.onerror = () => { console.warn('City texture did not load:', file); done(null); };
    img.src = new URL(`textures/${file}${low && !sharp.has(file) ? '-lo' : ''}.webp?v=34`, import.meta.url).href;
  });
  // A texture's size is fixed once it has been drawn, so one that changes size is released first and made again.
  const swap = (tex, img) => { if (!img) return false; if (tex.image && (tex.image.width !== img.width || tex.image.height !== img.height)) tex.dispose(); tex.image = img; tex.needsUpdate = true; scene.userData.invalidate?.(); return true; };
  // Painting a stand-in later must not disturb the numbers the city's layout is drawn from.
  const paintLater = fn => { const keep = seed; seed = 4711; try { return fn(); } finally { seed = keep; } };
  photoWaits.push(Promise.all([photo('facade-day'), photo('facade-night')]).then(([day, night]) => {
    if (day && night) { swap(T.facade, day); swap(T.facadeNight, night); photoU.value = 1; }
    else paintLater(() => { const [t, tn] = facadeAtlas(); swap(T.facade, t.image); swap(T.facadeNight, tn.image); });
  }));
  for (const key of ['asphalt', 'pavers', 'lawn', 'roof', 'mud']) photoWaits.push(photo(key).then(img => { if (!swap(T[key], img) && painted[key]) paintLater(() => swap(T[key], painted[key]().image)); }));
  T.leaves = leafTexture(['#3a5726', '#4a6b30', '#5a7d3c', '#33501f', '#678a44']);
  T.leavesFlower = leafTexture(['#3c5a28', '#4e7036', '#5f823d', '#35511f'], true);
  T.mangrove = leafTexture(['#2c4622', '#3a5a2a', '#476a32']);
  T.frond = frondTexture();
  // v27: the city's layout (blocks, heights, trees, traffic) is drawn from the same run of numbers as before, whatever
  // was or was not painted above: these are the generator's states after v26's texture painting on each tier.
  seed = low ? 155811537 : 4018513523;

  // ---------- world-space (triplanar) texturing ----------
  // Parts are unit boxes scaled per instance, so ordinary UVs would stretch. These materials sample the
  // texture by world position on three axes, blended by the surface normal, so every surface keeps true scale.
  // "macro" adds a slow second sample that breaks up visible tiling on large ground areas.
  function triplanar(material, map, metresPerTile = 4, {macro = false} = {}) {
    material.map = map; const scale = 1 / metresPerTile;
    material.onBeforeCompile = shader => {
      shader.uniforms.uTri = {value: scale};
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTriPos;\nvarying vec3 vTriNormal;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vec4 triWorld = vec4(transformed, 1.0); vec3 triN = objectNormal;
          #ifdef USE_INSTANCING
            triWorld = instanceMatrix * triWorld; triN = mat3(instanceMatrix) * triN;
          #endif
          triWorld = modelMatrix * triWorld; vTriPos = triWorld.xyz; vTriNormal = normalize(mat3(modelMatrix) * triN);`);
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uTri;\nvarying vec3 vTriPos;\nvarying vec3 vTriNormal;')
        .replace('#include <map_fragment>', `#ifdef USE_MAP
          ${low ? `// v27, phones: one texture read, along the axis the surface faces. The city is built of upright boxes and flat
          // ground, where this gives the same picture as blending three reads.
          vec3 triA = abs(normalize(vTriNormal));
          vec2 triP = triA.x > triA.y && triA.x > triA.z ? vTriPos.zy : (triA.y > triA.z ? vTriPos.xz : vTriPos.xy);
          vec4 triC = texture2D(map, triP * uTri);`
          : `vec3 triW = pow(abs(normalize(vTriNormal)), vec3(4.0)); triW /= (triW.x + triW.y + triW.z + 1e-5);
          vec4 triC = texture2D(map, vTriPos.zy * uTri) * triW.x + texture2D(map, vTriPos.xz * uTri) * triW.y + texture2D(map, vTriPos.xy * uTri) * triW.z;`}
          ${macro ? 'triC.rgb *= mix(vec3(1.0), texture2D(map, vTriPos.xz * uTri * 0.071 + 0.37).rgb * 1.35, 0.55);' : ''}
          diffuseColor *= triC;
        #endif`);
    };
    material.customProgramCacheKey = () => 'tri' + (macro ? 'm' : '') + (low ? '1' : '');
    return material;
  }
  const std = o => new THREE.MeshStandardMaterial(o);
  // v33: window panes are thin instanced boxes (world.js); each pane is lit or dark on its own, in warm or cool light, at
  // its own strength. Glass drawn at full scale (vehicle cabins) never glows, so cars no longer look lit from inside.
  function windowGlass(material) {
    material.onBeforeCompile = shader => {
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying float vNSeed; varying float vNThin;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          #ifdef USE_INSTANCING
            vNSeed = fract(sin(dot(instanceMatrix[3].xyz, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
            vNThin = min(length(instanceMatrix[0].xyz), min(length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)));
          #else
            vNSeed = .5; vNThin = 1.0;
          #endif`);
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vNSeed; varying float vNThin;')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          { float nOn = step(vNSeed, .45); vec3 nTint = fract(vNSeed * 7.7) < .7 ? vec3(1.0, .85, .62) : vec3(.8, .9, 1.1);
            totalEmissiveRadiance *= vNThin < .25 ? nTint * mix(.05, 1.3 + 1.2 * fract(vNSeed * 31.0), nOn) : vec3(0.0); }`);
    };
    material.customProgramCacheKey = () => 'window-glass-v33';
    return material;
  }
  const M = {
    concreteLight: triplanar(std({color: '#d8d5cd', roughness: .9}), T.concrete, 5),
    concrete: triplanar(std({color: '#bab6ad', roughness: .92}), T.concrete, 5),
    concreteDark: triplanar(std({color: '#8f8b83', roughness: .95}), T.concrete, 4),
    asphalt: triplanar(std({color: '#ffffff', roughness: .9}), T.asphalt, 5),
    pavers: triplanar(std({color: '#ffffff', roughness: .9}), T.pavers, 1.05), // v23: true size for the photo's I-shaped pavers
    ground: triplanar(std({color: '#ffffff', roughness: 1}), T.ground, 14, {macro: true}),
    lawn: triplanar(std({color: '#d9dccb', roughness: 1}), T.lawn, 5, {macro: true}),
    mud: triplanar(std({color: '#ffffff', roughness: .55}), T.mud, 7, {macro: true}),
    gravel: triplanar(std({color: '#ffffff', roughness: 1}), T.gravel, 1.4),
    sheet: triplanar(std({color: '#ffffff', roughness: .45, metalness: .5}), T.sheet, 2),
    bark: triplanar(std({color: '#ffffff', roughness: .95}), T.bark, 1.6),
    kerb: std({map: T.kerb, roughness: .72}), // uses the strip's own UVs, bands along the road
    paint: std({color: '#f2f1ec', roughness: .6}),
    yellowPaint: std({color: '#e3bd3a', roughness: .6}),
    metal: std({color: '#8e9696', roughness: .38, metalness: .8}),
    darkMetal: std({color: '#3b4143', roughness: .45, metalness: .7}),
    galvanised: std({color: '#b4b9b7', roughness: .32, metalness: .9}),
    tank: std({color: '#1d1f20', roughness: .55}),
    glass: windowGlass(std({color: '#6d8392', roughness: .06, metalness: .85, emissive: '#ffcf8a', emissiveIntensity: 0})),
    glassLight: std({color: '#7f949e', roughness: .06, metalness: .5, transparent: true, opacity: .55}),
    rubber: std({color: '#1b1c1d', roughness: .85}),
    chrome: std({color: '#d7dbdc', roughness: .15, metalness: 1}),
    headlight: std({color: '#f6f2e6', emissive: '#fff1cc', emissiveIntensity: .25, roughness: .2}),
    taillight: std({color: '#8e1f1b', emissive: '#c82a1f', emissiveIntensity: .3, roughness: .3}),
    soil: std({color: '#4e4033', roughness: 1}),
    cornice: triplanar(std({color: '#ffffff', roughness: .9}), T.concrete, 4),
    solar: std({color: '#1c2635', roughness: .22, metalness: .35}),
    skin: ['#8d5a3c', '#6f4630', '#a8714f', '#5b3a28'].map(color => std({color, roughness: .7})),
    cloth: ['#e9e6dd', '#2c3e64', '#8b2b2b', '#d9a441', '#3f6b52', '#6b4a7b', '#1f2224', '#c2c6c8'].map(color => std({color, roughness: .85})),
  };
  const plasterTints = ['#efe8da', '#ecd9b0', '#e8c6b2', '#cfdcd8', '#e3dccb', '#d8bea0', '#f0e2bf', '#c9cfc8', '#e6cfc4', '#d5d0e0'];
  const plasterMats = plasterTints.map(color => triplanar(std({color, roughness: .92}), T.plaster, 7));
  M.plaster = i => plasterMats[((i % plasterMats.length) + plasterMats.length) % plasterMats.length];

  // ---------- sky, haze and the light it gives ----------
  // v19: `warm` gives the home page city a late-afternoon sky: a warm haze at the horizon and a brighter glow around the sun.
  // v25: `evening` (the home page city) deepens the blue overhead, warms the horizon towards the low sun and cools it away
  // from it (with the faint pink band of the anti-twilight arch), lights the clouds gold on the sun's side, and fades the
  // distance into a blue-grey evening haze.
  const sunDir = sun.clone().normalize(), HAZE = evening ? '#b3b5bf' : warm ? '#e6dccd' : '#d3dde5';
  const skyUniforms = {
    uSun: {value: sunDir}, uTime: {value: 0}, uNight: {value: 0},
    uZenith: {value: new THREE.Color(evening ? '#163d80' : warm ? '#3a76c8' : '#3d7dcf')}, uHorizon: {value: new THREE.Color(HAZE)}, uGlow: {value: warm ? 1 : 0}, uMid: {value: new THREE.Color(evening ? '#6f98cc' : '#a9cbec')},
    uEvening: {value: evening ? 1 : 0}, uHorizonWarm: {value: new THREE.Color('#f3c595')}, uHorizonCool: {value: new THREE.Color('#a9b3c7')},
    uNightZenith: {value: new THREE.Color('#050b18')}, uNightHorizon: {value: new THREE.Color('#1b2633')},
    uMoon: {value: new THREE.Vector3(.6, .15, -.79).normalize()}, // v23: placed to show above the skyline in the opening view
  };
  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms, side: THREE.BackSide, depthWrite: false, toneMapped: false, defines: {OCTAVES: low ? 3 : 5},
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w; }',
    fragmentShader: `
      uniform vec3 uSun; uniform float uTime; uniform float uNight; uniform float uGlow; uniform vec3 uMid; uniform vec3 uZenith; uniform vec3 uHorizon; uniform vec3 uNightZenith; uniform vec3 uNightHorizon; uniform vec3 uMoon;
      uniform float uEvening; uniform vec3 uHorizonWarm; uniform vec3 uHorizonCool;
      varying vec3 vDir;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      float fbm(vec2 p){ float v = 0.0, a = .5; for (int i = 0; i < OCTAVES; i++) { v += a * noise(p); p = p * 2.03 + 17.1; a *= .5; } return v; }
      void main(){
        vec3 d = normalize(vDir); float h = d.y, t = pow(clamp(h, 0.0, 1.0), .42);
        vec3 col = mix(uHorizon, uZenith, t);
        // warm sky: the warm haze stays low, and a clear light blue sits between it and the zenith (no grey middle)
        if (uGlow > 0.0) col = mix(uHorizon, mix(uMid, uZenith, smoothstep(.06, .62, h)), smoothstep(-.01, .15, h));
        float s = max(dot(d, uSun), 0.0); vec3 hz = uHorizon;
        if (uEvening > 0.0) {
          // v25 evening: the horizon is warm towards the sun and blue-grey away from it; a faint pink band sits just above
          // the horizon opposite the sun; the blue deepens quickly overhead.
          float toward = dot(normalize(d.xz + 1e-5), normalize(uSun.xz + 1e-5)) * .5 + .5;
          hz = mix(uHorizonCool, uHorizonWarm, pow(toward, 1.8));
          col = mix(hz, mix(uMid, uZenith, smoothstep(.03, .5, h)), smoothstep(-.01, .17, h));
          float band = smoothstep(-.01, .04, h) * (1.0 - smoothstep(.06, .2, h));
          col = mix(col, vec3(.86, .7, .72), band * pow(1.0 - toward, 1.5) * .32);
          col += vec3(1.0, .6, .3) * pow(s, 4.0) * .2 * (1.0 - t);
        }
        col += vec3(1.0, .88, .7) * pow(s, 10.0) * (.16 + uGlow * .14);
        col += vec3(1.0, .76, .52) * pow(s, 3.0) * uGlow * .1 * (1.0 - t);
        col = mix(col, vec3(7.0, 6.4, 5.4), smoothstep(.99955, .9998, s));
        if (h > 0.0) {
          vec2 uv = d.xz / (h + .1) * 1.35 + uTime * vec2(.0035, .0013);
          float c = fbm(uv * 1.05) * .62 + fbm(uv * 2.8 + 3.7) * .38;
          float cover = smoothstep(.5 + uGlow * .07, .73 + uGlow * .06, c) * smoothstep(.015, .22, h);
          float lit = smoothstep(.48, .92, c);
          vec3 cloud = mix(hz * .86, vec3(1.0, .995, .985), lit) + vec3(1.0, .9, .75) * pow(s, 5.0) * .18;
          // evening clouds: grey-blue bellies, gold edges on the sun's side
          if (uEvening > 0.0) cloud = mix(hz * .72 + vec3(.02, .03, .06), vec3(1.0, .9, .8), lit * .85) + vec3(1.0, .62, .32) * pow(s, 3.0) * .32;
          col = mix(col, cloud, cover * .92);
        }
        if (uNight > .001) {
          // v26: the night sky blends in over the evening (uNight 0..1), so the lights can come on gradually
          // v23 night: deep blue overhead; the city's sodium glow low on the horizon and under the clouds; a few stars
          // through the haze; the moon
          vec3 n = mix(uNightHorizon, uNightZenith, t); float low = 1.0 - smoothstep(-.02, .16, h); // v33: a narrower warm band
          n += vec3(.2, .1, .04) * low * low;
          if (h > 0.0) {
            vec2 uv = d.xz / (h + .1) * 1.35 + uTime * vec2(.0035, .0013);
            float c = fbm(uv * 1.05) * .62 + fbm(uv * 2.8 + 3.7) * .38, cover = smoothstep(.52, .78, c) * smoothstep(.015, .22, h);
            n = mix(n, vec3(.075, .062, .058) + vec3(.13, .07, .032) * low, cover * .85);
            vec3 sd = d * 190.0, cell = floor(sd), f = fract(sd) - .5;
            float r = fract(sin(dot(cell, vec3(12.9898, 78.233, 37.719))) * 43758.5453), r2 = fract(r * 17.23 + .31);
            float star = step(.976, r) * smoothstep(.17, .0, length(f - (vec3(fract(r * 3.7), fract(r * 7.3), fract(r * 11.1)) - .5) * .6)) * (.45 + 1.1 * r2) * (.75 + .25 * sin(uTime * (1.5 + r2 * 3.0) + r * 40.0));
            n += vec3(.9, .93, 1.0) * star * smoothstep(.04, .25, h) * (1.0 - cover);
          }
          float m = max(dot(d, uMoon), 0.0);
          n += vec3(.32, .36, .44) * (pow(m, 1400.0) * 1.1 + pow(m, 160.0) * .2 + pow(m, 30.0) * .06); // v33: the moon's halo
          n = mix(n, vec3(1.1, 1.06, .96) * (.86 + .14 * noise(d.xy * 1400.0)), smoothstep(.99982, .99987, m));
          col = mix(col, n, uNight);
        }
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(4000, 48, 24), skyMat); skyDome.name = 'Sky'; skyDome.frustumCulled = false; skyDome.renderOrder = -1; scene.add(skyDome);
  scene.fog = new THREE.FogExp2(HAZE, evening ? (low ? .00135 : .00122) : low ? .00125 : .0011); scene.background = new THREE.Color(HAZE);
  // v25: reflections come from a lighter version of the evening sky (the late-afternoon blues), so the sea does not
  // mirror the deep blue overhead as a dark band and surfaces keep their colour; the visible sky stays evening.
  const envSkyColours = evening ? {zenith: new THREE.Color('#3470c0'), mid: new THREE.Color('#a2c4e8'), horizon: new THREE.Color('#dcd3c8')} : {zenith: skyUniforms.uZenith.value.clone(), mid: skyUniforms.uMid.value.clone(), horizon: skyUniforms.uHorizon.value.clone()};
  // v27, phones (`liteSky`): the sky's light and reflections come from a short formula instead of the prefiltered sky
  // map. Reading that map was about a third of the cost of every pixel on a phone; the formula follows the same sky
  // (its three colours, the bright haze below the horizon, the warm glow round the sun) and was fitted against the
  // map at every roughness, so surfaces keep their colour and glass and water still mirror the sky's gradient.
  // Clouds no longer show in reflections there.
  if (liteSky) {
    const v = c => `vec3( ${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)} )`, {zenith, mid, horizon} = envSkyColours;
    const level = horizon.clone().multiplyScalar(.5).add(mid.clone().lerp(zenith, .45).multiplyScalar(.5)), overhead = zenith.clone().lerp(mid, .17), glow = warm ? 1 : 0;
    THREE.ShaderChunk.envmap_physical_pars_fragment = `#ifdef USE_ENVMAP
      // d: a direction in the world; r: 0 for a mirror, 1 for the light a matt surface gathers
      vec3 skyLite( vec3 d, float r ) {
        float h = clamp( d.y, -1.0, 1.0 ), wide = smoothstep( .15, .85, r ), s = max( dot( d, vec3( ${sunDir.x.toFixed(4)}, ${sunDir.y.toFixed(4)}, ${sunDir.z.toFixed(4)} ) ), 0.0 ), s2 = s * s, s4 = s2 * s2;
        vec3 sharp = mix( ${v(horizon)}, mix( ${v(mid)}, ${v(zenith)}, smoothstep( .06, .62, h ) ), smoothstep( -.01, .15, h ) ) + vec3( 1.0, .88, .7 ) * ( s4 * s4 * s2 * ${(.16 + glow * .14).toFixed(2)} );
        vec3 soft = ( h > 0.0 ? mix( ${v(level)}, ${v(overhead)}, 1.0 - pow( 1.0 - h, 1.3 ) ) : mix( ${v(level)}, ${v(horizon)}, 1.0 - pow( 1.0 + h, 1.6 ) ) ) + vec3( .11, .09, .08 ) * ( s2 * ${(.45 + glow * .55).toFixed(2)} );
        return mix( sharp, soft, wide );
      }
      vec3 getIBLIrradiance( const in vec3 normal ) { return PI * skyLite( inverseTransformDirection( normal, viewMatrix ), 1.0 ) * envMapIntensity; }
      vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
        vec3 reflectVec = reflect( - viewDir, normal ); reflectVec = normalize( mix( reflectVec, normal, roughness * roughness ) );
        return skyLite( inverseTransformDirection( reflectVec, viewMatrix ), roughness ) * envMapIntensity;
      }
      #ifdef USE_ANISOTROPY
        vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) { return getIBLRadiance( viewDir, normal, roughness ); }
      #endif
    #endif`;
    // The materials still need "a sky map" to switch their sky light on; this one is never read.
    const stand = new THREE.DataTexture(new Uint8Array(4 * 256), 1, 256); stand.mapping = THREE.CubeUVReflectionMapping; stand.needsUpdate = true;
    scene.environment = stand; scene.environmentIntensity = envIntensity;
  } else try { // reflections and soft fill light from the same sky
    const pm = new THREE.PMREMGenerator(renderer), envScene = new THREE.Scene(), envSky = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), skyMat);
    const keep = evening ? [skyUniforms.uZenith.value.clone(), skyUniforms.uMid.value.clone(), skyUniforms.uHorizon.value.clone()] : null;
    if (keep) { skyUniforms.uEvening.value = 0; skyUniforms.uZenith.value.copy(envSkyColours.zenith); skyUniforms.uMid.value.copy(envSkyColours.mid); skyUniforms.uHorizon.value.copy(envSkyColours.horizon); }
    envScene.add(envSky); scene.environment = pm.fromScene(envScene, 0, .1, 300).texture; scene.environmentIntensity = envIntensity; pm.dispose(); envSky.geometry.dispose();
    if (keep) { skyUniforms.uEvening.value = 1; skyUniforms.uZenith.value.copy(keep[0]); skyUniforms.uMid.value.copy(keep[1]); skyUniforms.uHorizon.value.copy(keep[2]); }
  } catch (error) { console.warn('Sky reflections unavailable.', error); }

  // ---------- land, sea wall and sea, out to the horizon ----------
  const seaTime = {value: 0};
  // The coastline: the original curve near the district, then it keeps a lawn's width from the road out of sight.
  const roadX = z => -11 + 8 * Math.sin((z + 24) / 39);
  const coastX = z => { const t = Math.min(1, Math.max(0, (Math.abs(z) - 60) / 50)), s = t * t * (3 - 2 * t); return (-43 + Math.sin(z * .058) * 5) * (1 - s) + (roadX(z) - 33 + 5 * Math.sin(z * .021)) * s; };
  function addGround(root) {
    const far = 3200, shape = new THREE.Shape(); shape.moveTo(far, -far);
    for (let z = -far; z <= far; z += Math.abs(z) < 160 ? 3 : 30) shape.lineTo(coastX(z), z);
    shape.lineTo(far, far);
    const land = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, {depth: 1.6, bevelEnabled: false, curveSegments: 1}), [M.ground, M.concreteDark]);
    land.rotation.x = Math.PI / 2; land.position.y = .1; land.receiveShadow = true; land.name = 'Land'; root.add(land);
    // v21: the sea mixes two wave scales running different ways (no visible tiling), calms with distance so the
    // far water mirrors the hazy sky, turns a turbid green-grey near the sea wall, and breaks into foam on the
    // tetrapods.
    const seaMat = new THREE.MeshStandardMaterial({color: '#345a5f', roughness: .12, metalness: .05, normalMap: T.water, normalScale: new THREE.Vector2(.28, .28)});
    T.water.repeat.set(900, 900);
    seaMat.onBeforeCompile = shader => {
      shader.uniforms.uSeaTime = seaTime;
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSeaPos;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSeaPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
          uniform float uSeaTime; varying vec3 vSeaPos;
          float sHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          float sNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(sHash(i), sHash(i + vec2(1.0, 0.0)), f.x), mix(sHash(i + vec2(0.0, 1.0)), sHash(i + vec2(1.0, 1.0)), f.x), f.y); }
          float seaRoadX(float z) { return -11.0 + 8.0 * sin((z + 24.0) / 39.0); }
          float seaCoastX(float z) { float t = clamp((abs(z) - 60.0) / 50.0, 0.0, 1.0), s = t * t * (3.0 - 2.0 * t); return (-43.0 + sin(z * .058) * 5.0) * (1.0 - s) + (seaRoadX(z) - 33.0 + 5.0 * sin(z * .021)) * s; }`)
        .replace('#include <map_fragment>', `#include <map_fragment>
          float seaOff = seaCoastX(vSeaPos.z) - vSeaPos.x, seaDist = length(vSeaPos - cameraPosition);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.33, .37, .29), (1.0 - smoothstep(3.0, 70.0, seaOff)) * .5);
          diffuseColor.rgb *= .9 + .2 * sNoise(vSeaPos.xz * .012 + uSeaTime * .01);
          float seaFoam = 0.0; // v27: only within reach of the sea wall (it is zero beyond 4.2 m), so open water skips the work
          if (seaOff < 4.3) seaFoam = (1.0 - smoothstep(.4, 4.2, seaOff + .9 * sNoise(vSeaPos.xz * .35 + uSeaTime * .4))) * smoothstep(.35, .75, sNoise(vSeaPos.xz * vec2(.7, .28) + vec2(uSeaTime * .55, 0.0)) * (.65 + .35 * sin(uSeaTime * 1.1 + vSeaPos.z * .12)));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .88, .86), seaFoam * .85);`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, .85, seaFoam);')
        .replace('#include <normal_fragment_maps>', `
          vec3 seaA = texture2D(normalMap, vSeaPos.xz / 9.0 + uSeaTime * vec2(.028, .017)).xyz * 2.0 - 1.0;
          vec3 seaB = texture2D(normalMap, mat2(.8, -.6, .6, .8) * vSeaPos.xz / 23.0 - uSeaTime * vec2(.012, .021)).xyz * 2.0 - 1.0;
          vec3 seaC = texture2D(normalMap, mat2(.28, .96, -.96, .28) * vSeaPos.xz / 61.0 + uSeaTime * vec2(.006, -.004)).xyz * 2.0 - 1.0;
          // where a pixel covers more water (far off, or a small screen), the fine waves average out, so the broad ones carry the texture
          float seaPx = length(fwidth(vSeaPos.xz));
          vec3 mapN = normalize(vec3(seaA.xy * .8 * (1.0 - .7 * smoothstep(.15, .6, seaPx)) + seaB.xy * (1.0 - .4 * smoothstep(.4, 1.4, seaPx)) + seaC.xy * (.9 + .35 * smoothstep(.3, 1.6, seaPx)), 1.0));
          // wind patches: some stretches ruffled, some calm
          float seaWind = .45 + .65 * sNoise(vSeaPos.xz * .0045 + vec2(uSeaTime * .004, 0.0)) * sNoise(vSeaPos.xz * .011 + 3.1);
          mapN.xy *= normalScale * seaWind * mix(1.0, .3, smoothstep(110.0, 1000.0, seaDist)) * (1.0 - seaFoam * .6);
          normal = normalize(tbn * mapN);`);
    };
    seaMat.customProgramCacheKey = () => 'sea-v27';
    // v25: the baked long shadows of the city stay off the water. With the low evening sun they reached far across
    // the sea as a hard-edged dark stripe; water shows mostly reflected sky, so the shade is left to the land.
    seaMat.userData.noCityShadow = true;
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(8000, 8000), seaMat); sea.rotation.x = -Math.PI / 2; sea.position.y = -1.1; sea.name = 'Sea'; root.add(sea);
    // Tetrapods armour the sea wall along the visible coast.
    const arm = new THREE.CylinderGeometry(.16, .4, 1.3, low ? 5 : 7); arm.translate(0, .65, 0); // v27: 5 sides on phones
    const legs = [[0, 1, 0], [.94, -.33, 0], [-.47, -.33, .82], [-.47, -.33, -.82]].map(v => new THREE.Vector3(...v).normalize());
    const tetra = merge(legs.map(d => arm.clone().applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d))));
    const count = low ? 220 : 480, im = new THREE.InstancedMesh(tetra, M.concreteDark, count), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    for (let i = 0; i < count; i++) { const z = -260 + (i / count) * 520 + rand() * .8, x = coastX(z) - .9 - rand() * 1.8; q.setFromEuler(e.set(rand() * 6, rand() * 6, rand() * 6)); m4.compose(new THREE.Vector3(x, -.75 + rand() * .55, z), q, new THREE.Vector3(1, 1, 1).multiplyScalar(.7 + rand() * .3)); im.setMatrixAt(i, m4); }
    im.castShadow = im.receiveShadow = true; im.name = 'Tetrapods'; root.add(im);
    return {land, sea};
  }

  // Merges geometries (any mix of indexed and not) into one non-indexed geometry with position, normal and uv.
  function merge(list) {
    const flat = list.map(g => g.index ? g.toNonIndexed() : g);
    let n = 0; for (const g of flat) n += g.attributes.position.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2); let o = 0;
    for (const g of flat) { const c = g.attributes.position.count; pos.set(g.attributes.position.array, o * 3); if (g.attributes.normal) nor.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2); o += c; }
    const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    if (!out.attributes.normal.array.some(Boolean)) out.computeVertexNormals();
    return out;
  }
  // Bakes a group of meshes into one geometry per material (far fewer draw calls), in the group's own space.
  function bake(group) {
    group.updateMatrixWorld(true); const byMat = new Map();
    group.traverse(o => { if (!o.isMesh) return; const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(o.matrixWorld); if (!byMat.has(o.material)) byMat.set(o.material, []); byMat.get(o.material).push(g); });
    return [...byMat].map(([material, list]) => ({material, geometry: merge(list)}));
  }

  // ---------- the surrounding city, fading into the haze ----------
  // Surrounding blocks take their facade from the atlas by world position, so one instanced box serves every
  // size. v21: each building carries its style and a random number (aSeed: style + fraction) and its plaster tint
  // (aTint), so a tower's setback crown keeps its body's facade. Glass is smooth and reflects the sky (office glass
  // more strongly); every window gets its own room (curtains, blinds, dark rooms); rain streaks and grime weather
  // the walls, and the foot of every wall is darker. The ground floor reads as shopfronts in shade; roofs are concrete.
  function facadeMaterial() {
    const m = new THREE.MeshStandardMaterial({map: T.facade, roughness: .88, metalness: 0, emissive: '#ffffff', emissiveIntensity: 0});
    m.onBeforeCompile = shader => {
      shader.uniforms.uRoof = {value: T.roof}; shader.uniforms.uLit = {value: T.facadeNight}; shader.uniforms.uPhoto = photoU; m.userData.shader = shader;
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute float aSeed;\nattribute vec3 aTint;\nvarying vec3 vFPos;\nvarying vec3 vFNormal;\nvarying float vSeed;\nvarying float vStyle;\nvarying vec3 vTint;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vec4 fWorld = vec4(transformed, 1.0); vec3 fN = objectNormal; vSeed = fract(aSeed); vStyle = floor(aSeed + .001); vTint = aTint;
          #ifdef USE_INSTANCING
            fWorld = instanceMatrix * fWorld; fN = mat3(instanceMatrix) * fN;
          #endif
          fWorld = modelMatrix * fWorld; vFPos = fWorld.xyz; vFNormal = normalize(mat3(modelMatrix) * fN);`);
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
          uniform sampler2D uRoof; uniform sampler2D uLit; uniform float uPhoto; varying vec3 vFPos; varying vec3 vFNormal; varying float vSeed; varying float vStyle; varying vec3 vTint;
          float fHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          float fNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(fHash(i), fHash(i + vec2(1.0, 0.0)), f.x), mix(fHash(i + vec2(0.0, 1.0)), fHash(i + vec2(1.0, 1.0)), f.x), f.y); }`)
        .replace('#include <map_fragment>', `
          vec3 fn = normalize(vFNormal); vec2 fRaw = vec2(0.0), fUv = vec2(0.0); bool fWall = abs(fn.y) < 0.5; float fGlass = 0.0; vec3 fGlow = vec3(0.0);
          if (!fWall) {
            // roofs: bare concrete, white waterproofing, an old brown coating or dark tar, building by building
            vec4 r = texture2D(uRoof, vFPos.xz / 6.0 + vSeed * vec2(17.0, 29.0)); float rk = fHash(vec2(vSeed * 71.0, 3.7));
            vec3 coat = rk < .45 ? vec3(.8) : rk < .7 ? vec3(1.08, 1.07, 1.03) : rk < .87 ? vec3(.78, .62, .5) : vec3(.42, .42, .44);
            diffuseColor.rgb *= r.rgb * coat * mix(.86, 1.06, fNoise(vFPos.xz * .25 + vSeed * 9.0));
          }
          else {
            fRaw = (abs(fn.x) > 0.5 ? vec2(vFPos.z, vFPos.y) : vec2(vFPos.x, vFPos.y)) / 12.0; fRaw.x += vSeed * 7.0;
            fUv = vec2((fract(fRaw.x) + vStyle) * 0.25, fract(fRaw.y));
            vec2 gx = dFdx(fRaw) * vec2(0.25, 1.0), gy = dFdy(fRaw) * vec2(0.25, 1.0);
            vec4 f = textureGrad(map, fUv, gx, gy), lit = textureGrad(uLit, fUv, gx, gy);
            fGlass = lit.a; fGlow = lit.rgb;
            // photo facades carry their own colour: the building's tint is applied at half strength
            f.rgb *= mix(mix(vTint, vec3(1.0), uPhoto * .45), vec3(1.0), fGlass);
            if (vFPos.y < 3.4) { f.rgb *= vec3(0.38, 0.38, 0.41); fGlass = 0.0; }
            // each window its own room: light curtains, warm curtains, blinds, dim rooms
            float hc = fHash(floor(fRaw * 4.0) + vSeed * 37.0);
            vec3 room = hc < .3 ? vec3(1.3, 1.22, 1.08) : hc < .42 ? vec3(1.4, 1.02, .72) : hc < .5 ? vec3(.95, 1.05, 1.25) : hc < .8 ? vec3(.82) : vec3(.55);
            f.rgb = mix(f.rgb, f.rgb * room, fGlass * (vStyle > 1.5 && vStyle < 2.5 ? .25 : .85) * (1.0 - uPhoto * .6));
            // weathering: rain streaks run down from sills and parapets, and the plaster is patchy
            float streak = fNoise(vec2(fRaw.x * 52.0 + vSeed * 19.0, fRaw.y * 2.4)) * fNoise(vec2(fRaw.x * 11.0, fRaw.y * .8 + vSeed * 5.0));
            f.rgb *= 1.0 - (1.0 - fGlass) * smoothstep(.16, .55, streak) * (.24 - uPhoto * .14);
            f.rgb *= .9 + .16 * fNoise(vFPos.xz * .045 + vFPos.y * .021 + vSeed * 11.0);
            diffuseColor.rgb *= f.rgb;
          }
          // the foot of every wall is darker (contact shade and grime)
          diffuseColor.rgb *= mix(.6, 1.0, smoothstep(.0, 7.5, vFPos.y));`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, vStyle > 1.5 && vStyle < 2.5 ? .05 : .1, fGlass);')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor = mix(metalnessFactor, vStyle > 1.5 && vStyle < 2.5 ? .6 : .0, fGlass);')
        .replace('#include <emissivemap_fragment>', `if (fWall && vFPos.y > 3.4) {
          // v33: each building lights its own share of rooms (30 to 75%), in warm, neutral or cool light, at different strengths
          vec2 nWin = floor(fRaw * 4.0);
          float nA = fHash(nWin + vSeed * 53.0), nB = fHash(nWin.yx * 1.37 + vSeed * 17.0);
          float nOn = step(nA, .3 + .45 * fract(vSeed * 7.31));
          vec3 nTint = nB < .55 ? vec3(1.0, .8, .55) : nB < .85 ? vec3(1.0, .93, .82) : vec3(.72, .86, 1.12);
          totalEmissiveRadiance *= fGlow * nTint * mix(.04, .75 + .7 * fract(nA * 13.7), nOn);
        } else totalEmissiveRadiance *= 0.0;`);
    };
    m.customProgramCacheKey = () => 'facade-v23';
    return m;
  }
  let surroundings = null, facadeCache = null; const facades = new Set();
  const sharedFacade = () => facadeCache ??= facadeMaterial();
  // A street grid of blocks, each split into lots; buildings stay clear of the detailed district, the road and
  // the railway (the "avoid" test comes from the world). Most blocks are mid-rise; a few towers stand back.
  function addSurroundings(root, avoid, {center = [10, -2], frontage = null} = {}) {
    const facade = sharedFacade(), SX = 66, SZ = 74, X0 = -230, Z0 = -1036, STREET = 11, reach = low ? 560 : 960;
    const clusters = [[360, -660, 200], [660, -170, 210], [170, -1000, 190], [430, 420, 200]];
    const pull = (x, z) => clusters.reduce((a, [cx, cz, cr]) => Math.max(a, Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (cr * cr))), 0);
    const lots = [], streets = [], open = [];
    for (let i = 0; i < 18; i++) for (let j = 0; j < 29; j++) {
      const x0 = X0 + i * SX, z0 = Z0 + j * SZ, cx = x0 + SX / 2, cz = z0 + SZ / 2, r = Math.hypot(cx - center[0], (cz - center[1]) / 1.25);
      if (r > reach) continue;
      for (const s of [[x0, cz, STREET, SZ + STREET], [cx, z0, SX + STREET, STREET]]) if (s[0] - s[2] / 2 > coastX(s[1]) + 4 && !avoid(s[0], s[1], s[2] / 2 - 6, s[3] / 2 - 6)) streets.push(s);
      const bx0 = x0 + STREET / 2 + 1.5, bz0 = z0 + STREET / 2 + 1.5, bw = SX - STREET - 3, bd = SZ - STREET - 3;
      const nx = rand() < .55 ? 2 : 3, nz = rand() < .5 ? 2 : 3, lw = bw / nx, ld = bd / nz;
      for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) {
        const lx = bx0 + (a + .5) * lw, lz = bz0 + (b + .5) * ld;
        if (rand() < .09) { if (lx > coastX(lz) + 20 && !avoid(lx, lz, 8, 8)) open.push([lx, lz]); continue; }
        const w = lw - 2.5 - rand() * 4, d = ld - 2.5 - rand() * 4;
        if (lx - w / 2 < coastX(lz) + 12 || avoid(lx, lz, w / 2, d / 2)) continue;
        // v21: towers gather in a few clusters, as Mumbai's do, instead of standing evenly everywhere; the nearer
        // blocks stay mid-rise, so the skyline steps up with distance.
        const k = pull(lx, lz), tower = r > 280 && rand() < .006 + .13 * k;
        const floors = tower ? 22 + (rand() * 26 | 0) + (k > .6 && rand() < .3 ? 14 : 0) : 4 + (rand() * rand() * 15 | 0) + (r > 420 ? 2 : 0) + (k * 4 | 0);
        lots.push({x: lx, z: lz, w: tower ? Math.min(w, 26) : w, d: tower ? Math.min(d, 24) : d, h: floors * 3 + .4, r});
      }
    }
    // Two rows of buildings face the main road beyond the district, so the city meets the road everywhere.
    if (frontage) for (const [z0, z1] of [[-470, -88], [86, 470]]) for (const row of [0, 1]) for (let z = z0; z < z1;) {
      const d = 14 + rand() * 14, w = 11 + rand() * 9, zc = z + d / 2, x = frontage(zc) + (row ? 28 : 3) + w / 2; z += d + 3 + rand() * 6;
      if (Math.abs(zc) > reach || avoid(x, zc, w / 2, d / 2) || lots.some(l => Math.abs(l.x - x) < (l.w + w) / 2 + 2 && Math.abs(l.z - zc) < (l.d + d) / 2 + 2)) continue;
      lots.push({x, z: zc, w, d, h: (4 + (rand() * 12 | 0)) * 3 + .4, r: Math.hypot(x - center[0], (zc - center[1]) / 1.25)});
    }
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), color = new THREE.Color(), Y = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), s = new THREE.Vector3();
    const roads = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), M.asphalt, streets.length);
    streets.forEach(([x, z, w, d], i) => { m4.compose(v.set(x, .11, z), q.identity(), s.set(w, .1, d)); roads.setMatrixAt(i, m4); });
    roads.receiveShadow = true; roads.name = 'Streets'; root.add(roads);
    addBlocks(root, lots, {facade, nearRadius: low ? 420 : 560});
    surroundings = {facade, placed: lots, open}; return surroundings;
  }

  /** Plastered blocks for a list of lots {x, z, w, d, h, r}: one instanced box textured from the facade atlas,
      with stair rooms and black water tanks on the roofs of lots nearer than nearRadius (r is the distance from
      the centre of interest). Used by the city's surroundings and by the billboard studio's street.
      v21: taller buildings may step back to a narrower crown; every roof edge has a cornice band; each building
      keeps one facade style (taller ones lean to towers and glass); and the blocks cast long sun shadows on the
      ground and on each other (see bakeCityShadows and applyCityShadows below). */
  function addBlocks(root, lots, {facade = sharedFacade(), nearRadius = low ? 420 : 560, name = 'Surrounding city'} = {}) {
    facades.add(facade);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), color = new THREE.Color(), v = new THREE.Vector3(), s = new THREE.Vector3();
    const pieces = [], pick = (weights, r = rand()) => { for (let i = 0; i < weights.length; i++) { if ((r -= weights[i]) < 0) return i; } return 0; };
    for (const l of lots) {
      const tall = l.h > 50, style = pick(tall ? [.12, .42, .3, .16] : [.46, .14, .05, .35]), seed = style + rand() * .998;
      const tint = color.set(plasterTints[(rand() * plasterTints.length) | 0]).toArray();
      if (l.h > 40 && rand() < .55) {
        const floors = Math.round((l.h - .4) / 3), top = Math.max(3, Math.round(floors * (.12 + rand() * .2))), h0 = (floors - top) * 3 + .4;
        const cw = l.w * (.58 + rand() * .22), cd = l.d * (.58 + rand() * .22), cx = l.x + (rand() - .5) * (l.w - cw) * .8, cz = l.z + (rand() - .5) * (l.d - cd) * .8;
        pieces.push({x: l.x, z: l.z, w: l.w, d: l.d, y0: 0, y1: h0, seed, tint}, {x: cx, z: cz, w: cw, d: cd, y0: h0, y1: l.h, seed, tint});
        l.roof = {x: cx, z: cz, w: cw, d: cd};
      } else pieces.push({x: l.x, z: l.z, w: l.w, d: l.d, y0: 0, y1: l.h, seed, tint});
    }
    const geometry = new THREE.BoxGeometry(1, 1, 1), seeds = new Float32Array(pieces.length), tints = new Float32Array(pieces.length * 3);
    const blocks = new THREE.InstancedMesh(geometry, facade, pieces.length);
    pieces.forEach((p, i) => { m4.compose(v.set(p.x, (p.y0 + p.y1) / 2 + .1, p.z), q.identity(), s.set(p.w, p.y1 - p.y0, p.d)); blocks.setMatrixAt(i, m4); seeds[i] = p.seed; tints.set(p.tint, i * 3); });
    geometry.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 1)); geometry.setAttribute('aTint', new THREE.InstancedBufferAttribute(tints, 3));
    blocks.castShadow = false; blocks.receiveShadow = true; blocks.name = name; root.add(blocks);
    // A cornice band just below every roof edge (the parapet rises 0.3 m above it) catches the light and draws
    // the top of each building.
    const cornices = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), M.cornice, pieces.length);
    pieces.forEach((p, i) => { m4.compose(v.set(p.x, p.y1 - .5, p.z), q.identity(), s.set(p.w + .5, .6, p.d + .5)); cornices.setMatrixAt(i, m4); cornices.setColorAt(i, color.fromArray(p.tint).multiplyScalar(1.04)); });
    cornices.receiveShadow = true; cornices.name = name + ': cornices'; root.add(cornices);
    // Stair rooms and black water tanks on the nearer roofs read as Mumbai from any distance.
    const near = lots.filter(l => (l.r ?? 0) < nearRadius);
    const rooms = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), M.concrete, near.length), tanks = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1.6, low ? 6 : 8), M.tank, near.length * 2); let ti = 0;
    near.forEach((l, i) => { const f = l.roof || l, rx = f.x + (rand() - .5) * f.w * .4, rz = f.z + (rand() - .5) * f.d * .4; m4.compose(v.set(rx, l.h + 1.3, rz), q.identity(), s.set(Math.min(5, f.w * .3), 2.6, Math.min(4.5, f.d * .3))); rooms.setMatrixAt(i, m4); for (let k = 0; k < (f.w > 16 ? 2 : 1); k++) { m4.compose(v.set(rx + (k - .5) * 2.1, l.h + 3.4, rz), q.identity(), s.set(.9, 1, .9)); tanks.setMatrixAt(ti++, m4); } });
    tanks.count = ti; rooms.name = 'Stair rooms'; tanks.name = 'Roof tanks'; root.add(rooms, tanks);
    // v21: the clutter of a Mumbai roof seen from above: AC units and lift rooms, and solar panels on some roofs.
    const units = [], panels = [];
    for (const l of near) {
      const f = l.roof || l, inner = (a, b) => (rand() - .5) * Math.max(0, a - b);
      for (let k = 1 + (rand() * 4 | 0); k > 0; k--) { const w = .8 + rand() * 1.4, d = .7 + rand() * 1.1, unit = [f.x + inner(f.w - 1.2, w), l.h + .1 + .45, f.z + inner(f.d - 1.2, d), w, .9, d]; if (!low || k % 2) units.push(unit); } // v27: every other one on phones
      if (rand() < .22 && f.w > 10 && f.d > 10) { const cols = 2 + (rand() * 3 | 0), rows = 1 + (rand() * 2 | 0), ox = f.x + inner(f.w - 2, cols * 1.8), oz = f.z + inner(f.d - 2, rows * 1.2); for (let a = 0; a < cols; a++) for (let b = 0; b < rows; b++) panels.push([ox + (a - (cols - 1) / 2) * 1.8, l.h + .75, oz + (b - (rows - 1) / 2) * 1.2, 1.7, .08, 1.05]); }
    }
    for (const [list, material, label] of [[units, M.galvanised, 'Roof units'], [panels, M.solar, 'Solar panels']]) {
      if (!list.length) continue;
      const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, list.length);
      list.forEach(([x, y, z, w, h, d], i) => { m4.compose(v.set(x, y, z), q.identity(), s.set(w, h, d)); im.setMatrixAt(i, m4); });
      im.receiveShadow = true; im.name = label; root.add(im);
    }
    bakeCityShadows(pieces); bakeCitySky(pieces);
    return {facade, blocks};
  }

  // ---------- v21: long sun shadows across the surrounding city ----------
  // The blocks are boxes and the sun does not move, so their shadows are worked out once, on the graphics card,
  // into a top-down "shadow height" map: for each spot on the ground, the height below which a point there is in
  // some building's shadow (a building of height h shades the ground at distance L from it, along the sun's
  // direction, up to h - L x tan(sun's elevation)). Every lit material then looks it up (applyCityShadows) and
  // takes the sun away below that height, so streets, roofs and the lower floors of neighbours fall into shade.
  const cityShadow = {map: {value: null}, rect: {value: new THREE.Vector4(0, 0, 0, 0)}, texel: {value: 1}};
  // v22: how much sky a spot sees. Streets and lower floors between tall blocks get less light from the sky
  // (the ambient and reflected light, not the sun): a blurred top-down map of building heights, made once on load.
  const cityAO = {map: {value: null}, rect: {value: new THREE.Vector4(0, 0, 0, 0)}};
  const CITY_SHADOW_GLSL = `
    uniform sampler2D uCityShadow; uniform vec4 uCityRect; uniform float uCityTexel;
    float cityShadow(vec3 wp, vec3 wn) {
      if (uCityRect.z <= 0.0) return 1.0;
      vec3 q = wp + wn * max(1.6, uCityTexel * 1.3);
      vec2 uv = (q.xz - uCityRect.xy) * uCityRect.zw;
      if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return 1.0;
      float h = texture2D(uCityShadow, uv).r * 255.0;
      return 1.0 - smoothstep(-1.2, 1.2, h - q.y) * smoothstep(0.0, 1.5, h);
    }
    uniform sampler2D uCityAO; uniform vec4 uCityAORect;
    float citySky(vec3 wp, vec3 wn) {
      if (uCityAORect.z <= 0.0) return 1.0;
      vec2 uv = (wp.xz + wn.xz * 2.5 - uCityAORect.xy) * uCityAORect.zw;
      if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return 1.0;
      float around = texture2D(uCityAO, uv).r * 255.0;
      return 1.0 - .55 * clamp((around - wp.y) / 30.0, 0.0, 1.0);
    }`;
  function bakeCityShadows(pieces) {
    if (!renderer || !pieces.length) return;
    const flat = Math.hypot(sunDir.x, sunDir.z), tanE = sunDir.y / flat, sx = sunDir.x / flat, sz = sunDir.z / flat;
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    const quads = pieces.map(p => {
      const L = p.y1 / tanE, ax = p.x - p.w / 2, bx = p.x + p.w / 2, az = p.z - p.d / 2, bz = p.z + p.d / 2;
      const q = [Math.min(ax, ax - sx * L), Math.min(az, az - sz * L), Math.max(bx, bx - sx * L), Math.max(bz, bz - sz * L)];
      x0 = Math.min(x0, q[0]); z0 = Math.min(z0, q[1]); x1 = Math.max(x1, q[2]); z1 = Math.max(z1, q[3]);
      return [q, [ax, az, bx, bz], p.y1 + .1];
    });
    const side = Math.max(x1 - x0, z1 - z0, 1), size = low ? 1024 : 2048, n = quads.length * 6;
    const pos = new Float32Array(n * 3), foot = new Float32Array(n * 4), hgt = new Float32Array(n);
    quads.forEach(([q, f, h], i) => {
      const corners = [[q[0], q[1]], [q[2], q[1]], [q[2], q[3]], [q[0], q[1]], [q[2], q[3]], [q[0], q[3]]];
      corners.forEach(([cx, cz], k) => { const o = i * 6 + k; pos.set([cx, 0, cz], o * 3); foot.set(f, o * 4); hgt[o] = h; });
    });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aFoot', new THREE.BufferAttribute(foot, 4)); geo.setAttribute('aH', new THREE.BufferAttribute(hgt, 1));
    const rect = new THREE.Vector4(x0, z0, 1 / side, 1 / side);
    const mat = new THREE.ShaderMaterial({
      uniforms: {uRect: {value: rect}, uSun: {value: new THREE.Vector3(Math.abs(sx) < 1e-4 ? 1e-4 : sx, Math.abs(sz) < 1e-4 ? 1e-4 : sz, tanE)}},
      vertexShader: 'attribute vec4 aFoot; attribute float aH; uniform vec4 uRect; varying vec2 vP; varying vec4 vFoot; varying float vH; void main(){ vP = position.xz; vFoot = aFoot; vH = aH; gl_Position = vec4((position.xz - uRect.xy) * uRect.zw * 2.0 - 1.0, 0.0, 1.0); }',
      fragmentShader: `uniform vec3 uSun; varying vec2 vP; varying vec4 vFoot; varying float vH;
        void main(){
          vec2 inv = 1.0 / uSun.xy, t0 = (vFoot.xy - vP) * inv, t1 = (vFoot.zw - vP) * inv, tn = min(t0, t1), tf = max(t0, t1);
          float a = max(max(tn.x, tn.y), 0.0), b = min(tf.x, tf.y);
          if (b < a) discard;
          float v = vH - a * uSun.z; if (v <= 0.0) discard;
          gl_FragColor = vec4(min(v, 255.0) / 255.0, 0.0, 0.0, 1.0);
        }`,
      blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false,
    });
    const target = new THREE.WebGLRenderTarget(size, size, {type: THREE.UnsignedByteType, format: THREE.RedFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, depthBuffer: false, stencilBuffer: false});
    const bakeScene = new THREE.Scene(), mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; bakeScene.add(mesh);
    const was = {target: renderer.getRenderTarget(), color: renderer.getClearColor(new THREE.Color()), alpha: renderer.getClearAlpha(), autoClear: renderer.autoClear, shadows: renderer.shadowMap.enabled, needs: renderer.shadowMap.needsUpdate};
    try {
      renderer.shadowMap.enabled = false; renderer.autoClear = false; renderer.setRenderTarget(target); renderer.setClearColor(0x000000, 0); renderer.clear(true, false, false);
      renderer.render(bakeScene, new THREE.OrthographicCamera());
      cityShadow.target?.dispose?.(); cityShadow.target = target; cityShadow.map.value = target.texture; cityShadow.rect.value.copy(rect); cityShadow.texel.value = side / size;
    } catch (error) { console.warn('City shadows unavailable.', error); target.dispose(); }
    finally {
      renderer.setRenderTarget(was.target); renderer.setClearColor(was.color, was.alpha); renderer.autoClear = was.autoClear; renderer.shadowMap.enabled = was.shadows; renderer.shadowMap.needsUpdate = was.needs;
      geo.dispose(); mat.dispose();
    }
  }
  function bakeCitySky(pieces) {
    if (!pieces.length) return;
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (const p of pieces) { x0 = Math.min(x0, p.x - p.w / 2); x1 = Math.max(x1, p.x + p.w / 2); z0 = Math.min(z0, p.z - p.d / 2); z1 = Math.max(z1, p.z + p.d / 2); }
    const pad = 40; x0 -= pad; z0 -= pad; x1 += pad; z1 += pad;
    const side = Math.max(x1 - x0, z1 - z0), n = low ? 256 : 512, cell = side / n, grid = new Float32Array(n * n);
    for (const p of pieces) {
      const i0 = Math.max(0, Math.floor((p.x - p.w / 2 - x0) / cell)), i1 = Math.min(n - 1, Math.floor((p.x + p.w / 2 - x0) / cell));
      const j0 = Math.max(0, Math.floor((p.z - p.d / 2 - z0) / cell)), j1 = Math.min(n - 1, Math.floor((p.z + p.d / 2 - z0) / cell));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) grid[j * n + i] = Math.max(grid[j * n + i], p.y1);
    }
    // two separable box blurs about 25 m wide: roughly the heights a spot "sees" around it
    const r = Math.max(1, Math.round(12 / cell)), tmp = new Float32Array(n * n);
    const blur = (src, dst, dx, dy) => { for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let sum = 0, cnt = 0; for (let k = -r; k <= r; k++) { const ii = i + k * dx, jj = j + k * dy; if (ii < 0 || jj < 0 || ii >= n || jj >= n) continue; sum += src[jj * n + ii]; cnt++; } dst[j * n + i] = sum / cnt; } };
    for (let pass = 0; pass < 2; pass++) { blur(grid, tmp, 1, 0); blur(tmp, grid, 0, 1); }
    const bytes = new Uint8Array(n * n); for (let k = 0; k < n * n; k++) bytes[k] = Math.min(255, Math.round(grid[k]));
    const map = new THREE.DataTexture(bytes, n, n, THREE.RedFormat, THREE.UnsignedByteType); map.magFilter = map.minFilter = THREE.LinearFilter; map.needsUpdate = true;
    cityAO.map.value?.dispose?.(); cityAO.map.value = map; cityAO.rect.value.set(x0, z0, 1 / side, 1 / side);
  }
  /** Makes every lit material under `root` take the sun away where the city's shadow map says so. Call it once,
      after the scene is built and before it is first drawn. */
  function applyCityShadows(root) {
    if (!cityShadow.map.value) return;
    const done = new Set();
    root.traverse(o => { for (const m of [].concat(o.material || [])) patch(m); });
    function patch(m) {
      if (!m || done.has(m) || m.userData.noCityShadow || !(m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial)) return;
      done.add(m); const before = m.onBeforeCompile, key = m.customProgramCacheKey();
      m.onBeforeCompile = (shader, r) => {
        before.call(m, shader, r);
        Object.assign(shader.uniforms, {uCityShadow: cityShadow.map, uCityRect: cityShadow.rect, uCityTexel: cityShadow.texel, uCityAO: cityAO.map, uCityAORect: cityAO.rect});
        shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\n' + CITY_SHADOW_GLSL)
          .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n { float citySkyLit = citySky(cityWP, cityWN); reflectedLight.indirectDiffuse *= citySkyLit; reflectedLight.indirectSpecular *= mix(1.0, citySkyLit, .6); }')
          .replace('#include <lights_fragment_begin>', 'vec3 cityWP = cameraPosition + transpose(mat3(viewMatrix)) * (-vViewPosition), cityWN = normalize(transpose(mat3(viewMatrix)) * normal); float cityLit = cityShadow(cityWP, cityWN);\n' +
            THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); if ( UNROLLED_LOOP_INDEX == 0 ) directLight.color *= cityLit;'));
      };
      m.customProgramCacheKey = () => key + '|city-shadow-sky';
      m.needsUpdate = true;
    }
  }

  // ---------- trees ----------
  // Leaf cards: three crossed planes whose normals point out from the card's centre, so each card shades like a
  // soft clump of leaves rather than flat panes (the back-face normal flip is switched off to match).
  const card = (() => { const g = merge([new THREE.PlaneGeometry(1, 1), new THREE.PlaneGeometry(1, 1).rotateY(Math.PI / 2), new THREE.PlaneGeometry(1, 1).rotateX(Math.PI / 2)]); const p = g.attributes.position, nrm = g.attributes.normal, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.set(p.getX(i), p.getY(i) + .35, p.getZ(i)).normalize(); nrm.setXYZ(i, v.x, v.y, v.z); } return g; })();
  const leafMat = map => { const m = new THREE.MeshStandardMaterial({map, alphaTest: .4, side: THREE.DoubleSide, roughness: .85}); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', '')); }; m.customProgramCacheKey = () => 'leaf-v14'; return m; };
  const leafMats = {green: leafMat(T.leaves), flower: leafMat(T.leavesFlower), mangrove: leafMat(T.mangrove)};
  const frondMat = new THREE.MeshStandardMaterial({map: T.frond, alphaTest: .4, side: THREE.DoubleSide, roughness: .8});
  const frondGeo = (() => { const g = new THREE.PlaneGeometry(5.2, 1.3, 8, 1); g.translate(2.6, 0, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, -Math.pow(x / 5.2, 2) * 1.9); } g.rotateX(-Math.PI / 2); g.computeVertexNormals(); return g; })();
  const treeParts = {cards: {green: [], flower: [], mangrove: []}, fronds: [], logs: []};

  // ---------- photo sprites (v16) ----------
  // Trees, palms and people from the images AD Media supplied, cut out and drawn as upright cards that turn to
  // face the camera. They cost two triangles each, cast shadows shaped like the photo, are a little darker at the
  // foot and lighter on the sun's side, and fade into the haze like everything else.
  const viewer = {value: new THREE.Vector3(0, 60, 200)}, sunSide = {value: new THREE.Vector2(sunDir.x, sunDir.z).normalize()};
  const spriteDefs = {
    neem: {file: 'textures/tree-neem.webp', aspect: .606}, rain: {file: 'textures/tree-rain.webp', aspect: 1.203}, palm: {file: 'textures/palm.webp', aspect: .583},
    man: {file: 'textures/person-man.webp', aspect: .338}, woman: {file: 'textures/person-woman.webp', aspect: .35},
    // v23: greater flamingos (generated cut-outs), mirrored in the shallows they stand in
    flamingoStand: {file: 'textures/flamingo-stand.webp?v=34', aspect: .583, day: '#e4e0dc', reflect: true},
    flamingoFeed: {file: 'textures/flamingo-feed.webp?v=34', aspect: .773, day: '#e4e0dc', reflect: true},
    flamingoRest: {file: 'textures/flamingo-rest.webp?v=34', aspect: .661, day: '#e4e0dc', reflect: true},
  };
  const SEA_LEVEL = -1.1;
  const spriteLoader = new THREE.TextureLoader();
  const spriteGeo = new THREE.PlaneGeometry(1, 1).translate(0, .5, 0);
  function billboard(shader, depthOnly, mirror = false) {
    shader.uniforms.uViewPos = viewer; shader.uniforms.uSunSide = sunSide;
    if (mirror) { // v23: the card's reflection, turned upside down below the water line, then laid on the water along the
      // view rays (so it covers the same pixels as a true mirror image, but nearer things still hide it)
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute float aFlip;\nvarying float vSpriteY;')
        .replace('#include <project_vertex>', `
          vec4 bbCentre = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          vec2 bbSize = vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz));
          vec2 toView = cameraPosition.xz - bbCentre.xz; toView = length(toView) > 1e-4 ? normalize(toView) : vec2(0.0, 1.0);
          vec3 bbRight = vec3(toView.y, 0.0, -toView.x);
          vec3 mirrored = vec3(bbCentre.x, 2.0 * ${SEA_LEVEL.toFixed(2)} - bbCentre.y, bbCentre.z) + bbRight * position.x * bbSize.x * aFlip - vec3(0.0, position.y * bbSize.y, 0.0);
          float rayT = (${(SEA_LEVEL + .3).toFixed(2)} - cameraPosition.y) / min(mirrored.y - cameraPosition.y, -1e-3);
          vec3 onWater = cameraPosition + (mirrored - cameraPosition) * clamp(rayT, 0.0, 1.0); vSpriteY = position.y;
          vec4 mvPosition = viewMatrix * vec4(onWater, 1.0);
          gl_Position = projectionMatrix * mvPosition;`);
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vSpriteY;').replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\n diffuseColor.a *= smoothstep(.35, .6, diffuseColor.a) * (1.0 - vSpriteY * .7); if (diffuseColor.a < .01) discard;');
      return;
    }
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uViewPos;\nuniform vec2 uSunSide;\nattribute float aFlip;\nvarying float vSpriteSide;\nvarying float vSpriteY;\nvarying vec3 vSpriteWorld;')
      .replace('#include <project_vertex>', `
        vec4 bbCentre = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        vec2 bbSize = vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz));
        vec2 toView = ${depthOnly ? 'uSunSide' : 'uViewPos.xz - bbCentre.xz; toView = length(toView) > 1e-4 ? normalize(toView) : vec2(0.0, 1.0)'};
        vec3 bbRight = vec3(toView.y, 0.0, -toView.x);
        vec3 bbWorld = bbCentre.xyz + bbRight * position.x * bbSize.x * aFlip + vec3(0.0, position.y * bbSize.y, 0.0);
        vSpriteSide = position.x * aFlip * dot(bbRight.xz, uSunSide); vSpriteY = position.y; vSpriteWorld = bbWorld;
        vec4 mvPosition = viewMatrix * vec4(bbWorld, 1.0);
        gl_Position = projectionMatrix * mvPosition;`);
    // The cut-out edge is drawn here rather than with alphaTest: three.js would otherwise swap the shadow
    // material for a plain copy without the shape above. With antialiasing the edge is softened (alpha to coverage).
    const edge = depthOnly ? 'if (diffuseColor.a < .5) discard;' : 'diffuseColor.a = smoothstep(.5, .5 + max(fwidth(diffuseColor.a), 1e-3), diffuseColor.a); if (diffuseColor.a < .004) discard;';
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vSpriteSide;\nvarying float vSpriteY;\nvarying vec3 vSpriteWorld;').replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\n' + edge);
    // v21: a tree or person standing in a building's shadow is darker too.
    if (!depthOnly) { Object.assign(shader.uniforms, {uCityShadow: cityShadow.map, uCityRect: cityShadow.rect, uCityTexel: cityShadow.texel, uCityAO: cityAO.map, uCityAORect: cityAO.rect}); shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\n' + CITY_SHADOW_GLSL).replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb *= mix(.66, 1.0, smoothstep(.0, .42, vSpriteY)) * (1.0 + vSpriteSide * .32) * mix(.6, 1.0, cityShadow(vSpriteWorld, vec3(0.0, 1.0, 0.0))) * mix(.8, 1.0, citySky(vSpriteWorld, vec3(0.0)));'); }
  }
  // Each kind stays hidden until its picture has loaded, so a tree never shows as a blank card.
  const spriteKinds = {}, spriteWaits = [];
  function spriteKind(name) {
    if (spriteKinds[name]) return spriteKinds[name];
    const def = spriteDefs[name], kind = {def, list: [], mesh: null, loaded: false};
    let settle; spriteWaits.push(new Promise(done => { settle = done; }));
    const map = spriteLoader.load(new URL(def.file, import.meta.url).href,
      () => { kind.loaded = true; if (kind.mesh) kind.mesh.visible = true; if (kind.reflection) kind.reflection.visible = true; if (renderer) renderer.shadowMap.needsUpdate = true; settle(); scene.userData.invalidate?.(); },
      undefined, () => { console.warn('City picture did not load:', def.file); settle(); });
    map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = maxAniso;
    const day = def.day ?? (name === 'man' || name === 'woman' ? '#d9d9d4' : '#c9d0bf');
    const material = new THREE.MeshBasicMaterial({map, side: THREE.DoubleSide, color: day, alphaToCoverage: true}); material.userData.day = day;
    material.onBeforeCompile = s => billboard(s, false); material.customProgramCacheKey = () => 'sprite-v22';
    // Shadows are cast by a card turned square to the sun (not to the camera), so they keep still as the view moves.
    const depth = new THREE.MeshDepthMaterial({depthPacking: THREE.RGBADepthPacking, map, side: THREE.DoubleSide});
    depth.onBeforeCompile = s => billboard(s, true); depth.customProgramCacheKey = () => 'sprite-depth-v16';
    if (def.reflect) {
      kind.mirror = new THREE.MeshBasicMaterial({map, side: THREE.DoubleSide, color: '#8f989a', transparent: true, opacity: .5, depthWrite: false}); kind.mirror.userData.day = '#8f989a';
      kind.mirror.onBeforeCompile = s => billboard(s, false, true); kind.mirror.customProgramCacheKey = () => 'sprite-mirror-v23';
    }
    return (spriteKinds[name] = Object.assign(kind, {material, depth}));
  }
  /** An upright photo card at (x, y, z), `height` metres tall, randomly mirrored. Returns a handle for placeSprite. */
  function sprite(name, x, y, z, height, flip = rand() < .5 ? -1 : 1) { const k = spriteKind(name); k.list.push([x, y, z, height * k.def.aspect, height, flip]); return {kind: k, index: k.list.length - 1, size: [height * k.def.aspect, height]}; }
  const moved = new THREE.Matrix4(), still = new THREE.Quaternion(), spot = new THREE.Vector3(), scale = new THREE.Vector3();
  /** Moves a sprite made by sprite() (after flushTrees). */
  function placeSprite(handle, x, y, z) {
    const im = handle?.kind.mesh; if (!im) return;
    im.setMatrixAt(handle.index, moved.compose(spot.set(x, y, z), still, scale.set(handle.size[0], handle.size[1], 1))); im.instanceMatrix.needsUpdate = true;
  }
  function flushSprites(root) {
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), out = [];
    for (const [name, k] of Object.entries(spriteKinds)) {
      if (!k.list.length) continue;
      const geo = spriteGeo.clone(), flips = new Float32Array(k.list.length), im = new THREE.InstancedMesh(geo, k.material, k.list.length);
      k.list.forEach(([x, y, z, w, h, f], i) => { m4.compose(v.set(x, y, z), q, s.set(w, h, 1)); im.setMatrixAt(i, m4); flips[i] = f; });
      geo.setAttribute('aFlip', new THREE.InstancedBufferAttribute(flips, 1));
      im.customDepthMaterial = k.depth; im.castShadow = !(low && (name === 'man' || name === 'woman')); im.receiveShadow = false; im.frustumCulled = false; im.name = 'Photo sprites: ' + name;
      im.visible = k.loaded; k.mesh = im; root.add(im); out.push(im);
      if (k.mirror) { const r = new THREE.InstancedMesh(geo, k.mirror, k.list.length); r.instanceMatrix = im.instanceMatrix; r.frustumCulled = false; r.renderOrder = 1; r.name = 'Reflections: ' + name; root.add(r); out.push(r); k.reflection = r; r.visible = k.loaded; }
      k.list = [];
    }
    return out;
  }

  function tree(x, z, size = 3, kind = 'green') {
    // v16: a photo tree — a broad rain tree on streets, a tall neem elsewhere.
    if (kind !== 'card') { const broad = kind === 'flower' || rand() < .55; sprite(broad ? 'rain' : 'neem', x, .1, z, broad ? size * 2.5 + 1.5 : size * 3.1 + 1.5); return; }
    const trunkH = size * 1.1; treeParts.logs.push([[x, .1, z], [x + (rand() - .5) * .4, trunkH, z + (rand() - .5) * .4], .12 + size * .045]);
    for (let b = 0; b < 3; b++) { const a = rand() * 6.28; treeParts.logs.push([[x, trunkH * .8, z], [x + Math.cos(a) * size * .55, trunkH + size * .3, z + Math.sin(a) * size * .55], .06 + size * .02]); }
    const n = Math.round((low ? 7 : 11) + size * (low ? 2 : 3.5));
    for (let i = 0; i < n; i++) { const a = rand() * 6.28, r = Math.sqrt(rand()) * size * 1.05, y = trunkH + size * .5 + (rand() - .4) * size * .75; treeParts.cards[kind].push([x + Math.cos(a) * r, y, z + Math.sin(a) * r * .9, size * (.9 + rand() * .5), rand() * 6.28]); }
  }
  function mangrove(x, z, size = 1.6) { const n = low ? 3 : 4; for (let i = 0; i < n; i++) treeParts.cards.mangrove.push([x + (rand() - .5) * size, size * .5 + rand() * size * .45, z + (rand() - .5) * size, size * (1.1 + rand() * .5), rand() * 6.28]); }
  function palm(x, z, h = 9) { sprite('palm', x, .1, z, h * 1.18); }
  function shrub(x, z, size = .9) { treeParts.cards.green.push([x, .35 + size * .4, z, size, rand() * 6.28]); }
  function flushTrees(root) {
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), up = new THREE.Vector3(0, 1, 0), color = new THREE.Color(), out = flushSprites(root);
    for (const kind of Object.keys(treeParts.cards)) { const list = treeParts.cards[kind]; if (!list.length) continue; const im = new THREE.InstancedMesh(card, leafMats[kind], list.length);
      list.forEach(([x, y, z, s, r], i) => { q.setFromEuler(e.set((rand() - .5) * .5, r, (rand() - .5) * .5)); m4.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(s, s * .9, s)); im.setMatrixAt(i, m4); im.setColorAt(i, color.setRGB(.82 + rand() * .3, .86 + rand() * .22, .74 + rand() * .2)); });
      im.castShadow = im.receiveShadow = true; im.name = 'Leaves'; root.add(im); out.push(im); }
    if (treeParts.fronds.length) { const im = new THREE.InstancedMesh(frondGeo, frondMat, treeParts.fronds.length);
      treeParts.fronds.forEach(([p, yaw, droop, s], i) => { q.setFromEuler(e.set(0, yaw, -.2 - droop * .4, 'YXZ')); m4.compose(new THREE.Vector3(...p), q, new THREE.Vector3(s, 1, s)); im.setMatrixAt(i, m4); });
      im.castShadow = im.receiveShadow = true; im.name = 'Palm fronds'; root.add(im); out.push(im); }
    if (treeParts.logs.length) { const geo = new THREE.CylinderGeometry(.75, 1, 1, 7), im = new THREE.InstancedMesh(geo, M.bark, treeParts.logs.length);
      treeParts.logs.forEach(([a, b, r], i) => { const av = new THREE.Vector3(...a), bv = new THREE.Vector3(...b), dir = bv.clone().sub(av); q.setFromUnitVectors(up, dir.clone().normalize()); m4.compose(av.add(bv).multiplyScalar(.5), q, new THREE.Vector3(r, dir.length(), r)); im.setMatrixAt(i, m4); });
      im.castShadow = im.receiveShadow = true; im.name = 'Trunks'; root.add(im); out.push(im); }
    return out;
  }

  // ---------- vehicles ----------
  // Side profiles run from the rear (-z) to the front (+z); y is up from the road.
  function profile(points) { const s = new THREE.Shape(); s.moveTo(...points[0]); for (const p of points.slice(1)) s.lineTo(...p); return s; }
  function extrudeSide(shape, width, bevel = .06) { const g = new THREE.ExtrudeGeometry(shape, {depth: width - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 4}); g.translate(0, 0, -(width - bevel * 2) / 2); g.rotateY(-Math.PI / 2); return g; }
  const paintMat = color => new THREE.MeshPhysicalMaterial({color, roughness: .3, metalness: .35, clearcoat: low ? 0 : .8, clearcoatRoughness: .12});
  const wheelGeo = new THREE.CylinderGeometry(.33, .33, .22, 16).rotateZ(Math.PI / 2), rimGeo = new THREE.CylinderGeometry(.19, .19, .23, 10).rotateZ(Math.PI / 2), archGeo = new THREE.CylinderGeometry(.42, .42, .02, 16).rotateZ(Math.PI / 2);
  function wheels(g, half, zs, scale = 1) {
    for (const s of [-1, 1]) for (const z of zs) {
      const y = .33 * scale, x = s * (half - .07 * scale);
      const w = new THREE.Mesh(wheelGeo, M.rubber); w.scale.setScalar(scale); w.position.set(x, y, z); g.add(w);
      const r = new THREE.Mesh(rimGeo, M.galvanised); r.scale.setScalar(scale); r.position.set(x, y, z); g.add(r);
      const a = new THREE.Mesh(archGeo, M.rubber); a.scale.setScalar(scale); a.position.set(s * (half + .006), y + .03 * scale, z); g.add(a);
    }
  }
  function lights(g, y, front, back, xs) { for (const x of xs) { const h = new THREE.Mesh(new THREE.BoxGeometry(.32, .13, .05), M.headlight); h.position.set(x, y, front); g.add(h); const t = new THREE.Mesh(new THREE.BoxGeometry(.3, .12, .05), M.taillight); t.position.set(x, y, back); g.add(t); } }
  const carBody = {
    hatch: [[-1.86, .3], [-1.95, .62], [-1.88, .88], [-1.2, .93], [.9, .93], [1.76, .82], [1.93, .6], [1.87, .3]],
    sedan: [[-2.25, .3], [-2.32, .66], [-2.16, .92], [-1.4, .95], [1.0, .95], [2.05, .83], [2.25, .62], [2.18, .3]],
    suv: [[-2.2, .38], [-2.28, .8], [-2.22, 1.1], [-1.5, 1.13], [1.05, 1.13], [2.08, 1.03], [2.28, .78], [2.22, .38]],
  };
  const carCabin = { // rear base, rear top, roof rear, roof front, front base
    hatch: [[-1.72, .9], [-1.56, 1.42], [-1.3, 1.5], [.25, 1.5], [.97, .91]],
    sedan: [[-1.6, .93], [-1.22, 1.4], [-.95, 1.46], [.42, 1.46], [1.18, .94]],
    suv: [[-2.12, 1.1], [-2.06, 1.72], [-1.86, 1.79], [.55, 1.79], [1.22, 1.12]],
  };
  function car(type, bodyColor, {roofColor = null} = {}) {
    const g = new THREE.Group(), body = paintMat(bodyColor), width = type === 'suv' ? 1.86 : type === 'sedan' ? 1.76 : 1.66, cab = carCabin[type];
    g.add(new THREE.Mesh(extrudeSide(profile(carBody[type]), width), body));
    g.add(new THREE.Mesh(extrudeSide(profile(cab), width * .9, .04), M.glass));
    const roofMat = roofColor ? paintMat(roofColor) : body;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(width * .87, .07, cab[3][0] - cab[2][0] + .14), roofMat); roof.position.set(0, cab[2][1] + .02, (cab[3][0] + cab[2][0]) / 2); g.add(roof);
    const pillar = (a, b, x) => { const dz = b[0] - a[0], dy = b[1] - a[1], m = new THREE.Mesh(new THREE.BoxGeometry(.07, Math.hypot(dz, dy), .1), roofMat); m.position.set(x, (a[1] + b[1]) / 2, (a[0] + b[0]) / 2); m.rotation.x = Math.atan2(dz, dy); g.add(m); };
    for (const s of [-1, 1]) { pillar(cab[4], cab[3], s * width * .44); pillar(cab[0], cab[2], s * width * .44); const mirror = new THREE.Mesh(new THREE.BoxGeometry(.2, .12, .1), body); mirror.position.set(s * (width / 2 + .07), cab[4][1] + .1, cab[4][0] - .2); g.add(mirror); }
    const front = carBody[type].at(-1)[0], back = carBody[type][0][0];
    lights(g, type === 'suv' ? .86 : .7, front + .02, back - .02, [-.55, .55]);
    const grille = new THREE.Mesh(new THREE.BoxGeometry(width * .5, .12, .04), M.darkMetal); grille.position.set(0, type === 'suv' ? .68 : .52, front + .03); g.add(grille);
    for (const z of [front + .02, back - .02]) { const bumper = new THREE.Mesh(new THREE.BoxGeometry(width * .97, .17, .12), M.darkMetal); bumper.position.set(0, type === 'suv' ? .44 : .36, z); g.add(bumper); }
    const plate = new THREE.Mesh(new THREE.BoxGeometry(.5, .12, .02), M.paint); plate.position.set(0, type === 'suv' ? .55 : .45, front + .09); g.add(plate);
    wheels(g, width / 2, [back + .65, front - .65]); g.userData.paint = body; return g;
  }
  function autoRickshaw() { // black body, yellow canopy, open sides
    const g = new THREE.Group(), black = paintMat('#141516'), yellow = new THREE.MeshStandardMaterial({color: '#e8b81c', roughness: .7});
    g.add(new THREE.Mesh(extrudeSide(profile([[-1.25, .32], [-1.3, .78], [.5, .82], [1.18, .66], [1.28, .32]]), 1.3), black));
    const part = (geo, mat, x, y, z, rx = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.x = rx; g.add(m); return m; };
    part(new THREE.BoxGeometry(1.4, .08, 2.15), yellow, 0, 1.84, -.2);                   // canopy roof
    part(new THREE.BoxGeometry(1.4, 1.0, .06), yellow, 0, 1.33, -1.26);                  // canopy back
    for (const s of [-1, 1]) { part(new THREE.BoxGeometry(.06, 1.0, .06), black, s * .66, 1.33, .82); part(new THREE.BoxGeometry(.05, .09, 2.1), yellow, s * .69, 1.8, -.2); }
    part(new THREE.BoxGeometry(1.25, .6, .04), M.glass, 0, 1.38, .86, -.22);              // windscreen
    part(new THREE.BoxGeometry(1.2, .42, .55), M.darkMetal, 0, 1.02, -.82);              // rear seat
    part(new THREE.BoxGeometry(.5, .5, .22), yellow, 0, .62, 1.3);                       // nose
    part(new THREE.CylinderGeometry(.09, .09, .06, 10).rotateX(Math.PI / 2), M.headlight, 0, .8, 1.43);
    const w = new THREE.Mesh(wheelGeo, M.rubber); w.scale.setScalar(.8); w.position.set(0, .27, 1.02); g.add(w);
    for (const s of [-1, 1]) { const r = new THREE.Mesh(wheelGeo, M.rubber); r.scale.setScalar(.8); r.position.set(s * .6, .27, -.86); g.add(r); }
    return g;
  }
  function bus() { // a red city bus with a white band
    const g = new THREE.Group(), red = paintMat('#b4232a'), w = 2.5, L = 11;
    g.add(new THREE.Mesh(extrudeSide(profile([[-L / 2, .42], [-L / 2, 3.0], [-L / 2 + .2, 3.15], [L / 2 - .3, 3.15], [L / 2, 2.9], [L / 2, .42]]), w, .1), red));
    const part = (sx, sy, sz, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat); m.position.set(x, y, z); g.add(m); };
    part(w + .02, 1.0, L - .7, M.glass, 0, 2.18, -.15); part(w + .03, .14, L - .4, M.paint, 0, 1.46, 0);
    part(w - .2, 1.35, .05, M.glass, 0, 2.12, L / 2 + .02);
    part(1.6, .28, .05, new THREE.MeshStandardMaterial({color: '#151515', emissive: '#ffb347', emissiveIntensity: .7}), 0, 2.93, L / 2 + .03);
    part(w * .96, .3, .12, M.darkMetal, 0, .5, L / 2 + .02); part(w * .96, .3, .12, M.darkMetal, 0, .5, -L / 2 - .02);
    lights(g, .82, L / 2 + .03, -L / 2 - .03, [-.95, .95]); wheels(g, w / 2, [-L / 2 + 2.3, L / 2 - 2.5], 1.45);
    return g;
  }
  function tempo() { // a small white box truck, as on any Mumbai road
    const g = new THREE.Group(), white = paintMat('#eeeeea'), box = new THREE.MeshStandardMaterial({color: '#e9eae6', roughness: .45, metalness: .25}), L = 5.2, w = 1.9;
    const part = (sx, sy, sz, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat); m.position.set(x, y, z); g.add(m); };
    g.add(new THREE.Mesh(extrudeSide(profile([[1.0, .55], [1.0, 2.05], [1.45, 2.1], [2.35, 2.0], [2.6, 1.25], [2.6, .55]]), w, .08), white));
    part(w - .25, .75, .06, M.glass, 0, 1.62, 2.43); for (const s of [-1, 1]) part(.05, .55, .7, M.glass, s * (w / 2 + .005), 1.62, 1.75);
    part(w + .04, 2.0, 3.2, box, 0, 1.6, -.75); for (const s of [-1, 1]) for (const z of [-2.33, .83]) part(.06, 2.04, .08, M.galvanised, s * (w / 2 + .03), 1.6, z);
    part(w * .8, .32, 1.2, M.darkMetal, 0, .62, -.6); part(w * .96, .22, .12, M.darkMetal, 0, .52, 2.62);
    lights(g, .95, 2.62, -2.37, [-.7, .7]); wheels(g, w / 2, [-1.55, 1.75], 1.05);
    return g;
  }
  function vehicleKinds() {
    return {
      tempo: {group: tempo(), tint: false, length: 5.2},
      hatch: {group: car('hatch', '#ffffff'), tint: true, length: 3.9},
      sedan: {group: car('sedan', '#ffffff'), tint: true, length: 4.6},
      suv: {group: car('suv', '#ffffff'), tint: true, length: 4.6},
      taxi: {group: car('hatch', '#141516', {roofColor: '#f2c41b'}), tint: false, length: 3.9},
      auto: {group: autoRickshaw(), tint: false, length: 2.7},
      bus: {group: bus(), tint: false, length: 11},
    };
  }
  const carColours = ['#f2f2ef', '#c9ccce', '#8c9194', '#2b2e31', '#e9e8e4', '#7b1f24', '#2f4a6d', '#d8d6cf', '#b7b2a8', '#5b6d7a'];

  // ---------- evening ----------
  // v26: night is a level from 0 (the early evening) to 1 (after dark), so the city can light up gradually: the sky and
  // haze darken first, the windows, headlights and people follow (a boolean still works: true is 1).
  const hazeEvening = new THREE.Color(HAZE), hazeNight = new THREE.Color('#101a26'), nightTint = new THREE.Color('#2c3442'), nightMirror = new THREE.Color('#1d242c'), mixed = new THREE.Color();
  // v33: the night haze is denser (.0028), so the far city becomes silhouettes against the warm horizon.
  const fogDay = scene.fog.density;
  function setNight(value) {
    const n = Math.max(0, Math.min(1, typeof value === 'number' ? value : value ? 1 : 0)), lit = n * n * (3 - 2 * n), L = (a, b, t = n) => a + (b - a) * t;
    skyUniforms.uNight.value = n; mixed.copy(hazeEvening).lerp(hazeNight, n); scene.fog.color.copy(mixed); scene.background.copy(mixed); scene.environmentIntensity = L(envIntensity, .15);
    scene.fog.density = L(fogDay, .0028);
    // v25 evening: a few rooms already lit and headlights on before dark
    for (const facade of facades) facade.emissiveIntensity = L(evening ? .26 : 0, 1.2, lit);
    M.headlight.emissiveIntensity = L(evening ? .8 : .25, 7, lit); M.taillight.emissiveIntensity = L(evening ? .7 : .3, 6, lit); // v33: lamps that read in wide shots
    for (const k of Object.values(spriteKinds)) { k.material.color.set(k.material.userData.day).lerp(nightTint, n); if (k.mirror) k.mirror.color.set(k.mirror.userData.day).lerp(nightMirror, n); }
    for (const m of blobMats) m.opacity = m.userData.base * L(1, .45);
  }
  function update(time, camera) { skyUniforms.uTime.value = time; seaTime.value = time; T.water.offset.set(time * .003, time * .002); if (camera) viewer.value.copy(camera.position); }


  // ---------- v19: soft contact shadows for moving things on the lighter tier ----------
  // There the sun's shadow map is drawn once and kept, so traffic and the train carry a soft dark patch instead
  // of a live shadow. One small texture (a soft-edged rectangle) is shared by every patch.
  let blobMap = null; const blobMats = new Set();
  function blobMaterial(opacity = .5) {
    if (!blobMap) {
      const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), img = g.createImageData(64, 64);
      const ease = v => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); };
      for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
        const u = (x + .5) / 64, w = (y + .5) / 64, a = ease(Math.min(u, 1 - u) / .3) * ease(Math.min(w, 1 - w) / .3);
        img.data.set([0, 0, 0, Math.round(a * 255)], (y * 64 + x) * 4);
      }
      g.putImageData(img, 0, 0); blobMap = new THREE.CanvasTexture(c); blobMap.colorSpace = THREE.SRGBColorSpace;
    }
    const m = new THREE.MeshBasicMaterial({map: blobMap, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2});
    m.userData.base = opacity; blobMats.add(m); return m;
  }
  const blobGeometry = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);

  // ---------- v19: drawing resolution follows the device ----------
  // Watches how long drawn frames take against the pace they were meant to keep (`budget`, in ms). About twenty
  // slow frames lower the drawing resolution one small step, down to `min`; several seconds of easy frames raise
  // it again, up to `max`. A device still slow at the lowest step is marked `strained`, and the scenes then draw
  // their ambient motion (traffic, people) less often. The first frames, which compile and upload, are ignored.
  // v27: `start` is the step to begin at (the phone city starts in the middle and climbs when frames come easily), and
  // `apply` lets a scene set the resolution itself (the phone city draws a little coarser while the camera moves).
  // v27: a resolution that proved too much is not tried again for a good while (it used to climb back every few
  // seconds and step down again), and a device counts as strained only after three slow spells in a row at the floor.
  function governor({max, min, start = max, apply = r => renderer.setPixelRatio(r), onChange = () => {}}) {
    let ratio = Math.min(max, Math.max(min, start)), samples = [], easy = 0, rest = 2, slowAtFloor = 0, strained = false, ceiling = Infinity, spent = 0;
    apply(ratio);
    const set = next => { ratio = next; apply(ratio); rest = 1; easy = 0; onChange(ratio); };
    return {
      get ratio() { return ratio; }, get strained() { return strained; },
      sample(gap, budget) {
        if (!(gap > 0) || gap > 1500 || !budget) return;
        // v27: very slow frames count too (they used to be set aside as hiccups, so a phone drawing three frames a
        // second was never noticed). A spell is 20 frames, or two and a half seconds of at least six frames.
        samples.push(Math.min(gap, 400) / budget); spent += Math.min(gap, 400);
        if (samples.length < 20 && !(spent > 2500 && samples.length >= 6)) return;
        samples.sort((a, b) => a - b); const load = samples[samples.length >> 1]; samples = []; spent = 0;
        if (rest > 0) { rest--; return; }
        if (load > 1.25) { easy = 0; if (ratio > min + .001) { ceiling = ratio; set(load > 2.5 ? min : Math.max(min, ratio * .85)); } else if (++slowAtFloor >= 3) strained = true; }
        else { slowAtFloor = 0; if (load < 1.06 && ratio < max - .001) { const next = Math.min(max, ratio / .85); if (++easy >= (next > ceiling - .001 ? 40 : 5)) set(next); } else easy = 0; }
      },
    };
  }

  /** Resolves when every photo sprite has loaded (or failed), or after `ms`, whichever is first. */
  const spritesReady = (ms = 4000) => Promise.race([Promise.all([...spriteWaits, ...photoWaits]), new Promise(done => setTimeout(done, ms))]);
  return {T, M, low, rand, triplanar, coastX, merge, bake, addGround, addSurroundings, applyCityShadows, cityShadow, cityAO, tree, palm, mangrove, shrub, sprite, flushTrees, spritesReady, placeSprite, flushSprites, seaLevel: SEA_LEVEL, addBlocks, vehicleKinds, carColours, setNight, update, haze: HAZE, governor, blobMaterial, blobGeometry};
}
