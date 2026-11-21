// v23: life on the water and in the sky, and the sea front's night lights. Everything here is illustrative:
// a tidal mudflat with wading greater flamingos (generated cut-outs, see realism.js), a flock of flamingos crossing
// the opening view, black kites circling over the city, Koli fishing boats, and at night the lamps along the curved
// sea front (a "Queen's Necklace") with their glow, the light they throw on the road and their streaks on the water.
export function createLife(THREE, scene, look, {low = false} = {}) {
  const root = new THREE.Group(); root.name = 'Life'; scene.add(root);
  const {rand, coastX} = look, SEA = look.seaLevel ?? -1.1;
  const time = {value: 0}, res = {value: new THREE.Vector2(1280, 720)}, size = new THREE.Vector2();
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s3 = new THREE.Vector3(1, 1, 1);
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const gauss = () => Math.sqrt(-2 * Math.log(1 - rand() * .999)) * Math.cos(6.2832 * rand());
  const hash = (x, z) => { const h = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return h - Math.floor(h); };
  const noise = (x, z) => { const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz), a = hash(ix, iz), b = hash(ix + 1, iz), c = hash(ix, iz + 1), d = hash(ix + 1, iz + 1); return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz; };
  const fbm = (x, z) => noise(x, z) * .55 + noise(x * 2.1 + 5.2, z * 2.1 - 1.3) * .3 + noise(x * 4.3 - 2.7, z * 4.3 + 7.1) * .15;
  const roadX = z => -11 + 8 * Math.sin((z + 24) / 39);
  const frame = (z, off = 0) => { const dx = 8 / 39 * Math.cos((z + 24) / 39), len = Math.hypot(1, dx); return {x: roadX(z) + off / len, z: z - off * dx / len}; };
  let night = false;

  // ---------- the mudflat: a low bank of silt in front of the sea wall; where it dips under the flat sea, the water
  // shows through as pools and channels ----------
  const Z0 = 70, HALF = 60, FAR = 52;
  const mudY = (z, d) => SEA + .32 * (1 - smooth(4, 30, d)) - .4 * smooth(24, FAR, d) - .45 * smooth(.6, 1, Math.abs(z - Z0) / HALF) + .34 * (fbm((coastX(z) - d) * .075, z * .075) - .5) + .03;
  {
    const nu = low ? 44 : 72, nv = low ? 22 : 36, pos = [], col = [], idx = [];
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      const z = Z0 + (i / nu - .5) * HALF * 2, d = 2.4 + (j / nv) * (FAR - 2.4), y = mudY(z, d), wet = 1 - smooth(SEA - .02, SEA + .12, y);
      pos.push(coastX(z) - d, y, z); col.push(1 - .2 * wet, 1 - .19 * wet, 1 - .16 * wet);
      if (i < nu && j < nv) { const a = i * (nv + 1) + j, b = a + nv + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const mat = look.triplanar(new THREE.MeshStandardMaterial({color: '#fffaf3', roughness: .4, vertexColors: true}), look.T.mud, 7, {macro: true});
    const mud = new THREE.Mesh(geo, mat); mud.receiveShadow = true; mud.name = 'Mudflat'; root.add(mud);
  }
  // Greater flamingos feed in the shallows in a loose group, a few standing tall or resting on one leg. They are drawn
  // half as tall again as life (about 2 m), so the colony still reads from the opening view some 125 m away.
  {
    const want = low ? 16 : 28, big = 1.45; let placed = 0, tries = 0;
    while (placed < want && tries++ < 800) {
      const z = Z0 - 16 + gauss() * 8, d = 34 + gauss() * 5, y = mudY(z, d);
      if (y > SEA + .05 || y < SEA - .26) continue;
      const r = rand(), kind = r < .46 ? 'flamingoFeed' : r < .82 ? 'flamingoStand' : 'flamingoRest';
      const h = kind === 'flamingoStand' ? 1.36 + rand() * .16 : kind === 'flamingoFeed' ? .98 + rand() * .12 : 1.06 + rand() * .1;
      look.sprite(kind, coastX(z) - d, Math.min(y, SEA + .02) - .03, z, h * big); placed++;
    }
    look.flushSprites(root);
  }

  // ---------- birds in flight: low-poly bodies whose wings beat in the vertex shader ----------
  function solid(geo, color, span = 0) { const g = geo.index ? geo.toNonIndexed() : geo; return {g, color: new THREE.Color(color), span}; }
  function blob(c, r, color, segs = [8, 6]) { return solid(new THREE.SphereGeometry(1, ...segs).scale(...r).translate(...c), color); }
  function tube(a, b, r0, r1, color) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), dir = B.clone().sub(A), g = new THREE.CylinderGeometry(r1, r0, dir.length(), 5, 1);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize())); g.translate(...A.add(B).multiplyScalar(.5)); return solid(g, color);
  }
  // A wing as rows of quads, root to tip; `rows` gives, per station, [x, leading z, trailing z]; colour(t, u) picks the
  // colour at span t and chord u (0 leading, 1 trailing).
  function wing(rows, colour) {
    const pos = [], col = [], span = [], c = new THREE.Color(), x0 = rows[0][0], x1 = rows[rows.length - 1][0];
    for (const side of [-1, 1]) for (let k = 0; k < rows.length - 1; k++) for (let u = 0; u < 2; u++) {
      const P = (row, uu) => [side * row[0], 0, row[1] + (row[2] - row[1]) * uu];
      const a = P(rows[k], u / 2), b = P(rows[k + 1], u / 2), cc = P(rows[k + 1], (u + 1) / 2), d = P(rows[k], (u + 1) / 2);
      const tri = side > 0 ? [a, b, cc, a, cc, d] : [a, cc, b, a, d, cc];
      for (const p of tri) { pos.push(...p); const t = (Math.abs(p[0]) - x0) / (x1 - x0); c.set(colour(t, u)); col.push(c.r, c.g, c.b); span.push(Math.max(t, .001)); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    return {g, colors: col, spans: span};
  }
  function join(parts) {
    let n = 0; for (const p of parts) n += p.g.attributes.position.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), spn = new Float32Array(n); let o = 0;
    for (const p of parts) {
      const a = p.g.attributes, c = a.position.count; if (!a.normal) p.g.computeVertexNormals();
      pos.set(a.position.array, o * 3); nor.set(p.g.attributes.normal.array, o * 3);
      for (let i = 0; i < c; i++) { if (p.colors) col.set(p.colors.slice(i * 3, i * 3 + 3), (o + i) * 3); else col.set([p.color.r, p.color.g, p.color.b], (o + i) * 3); spn[o + i] = p.spans ? p.spans[i] : 0; }
      o += c;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aSpan', new THREE.BufferAttribute(spn, 1));
    return g;
  }
  // A flamingo in flight, about 1.9 m from beak to toe: neck stretched forward, legs trailing, pink coverts on the
  // wing and black flight feathers.
  function flamingoGeometry() {
    const pale = '#f4c7cf', pink = '#ec5d7c', black = '#151313', leg = '#e9758d';
    return join([
      blob([0, 0, 0], [.13, .12, .31], pale), blob([0, .01, -.33], [.09, .035, .13], pale),
      tube([0, .03, .25], [0, -.03, .96], .045, .03, pale), blob([0, -.03, 1.0], [.05, .052, .075], '#f2bcc6'),
      tube([0, -.05, 1.05], [0, -.1, 1.12], .026, .018, '#f3a6b6'), tube([0, -.1, 1.12], [0, -.14, 1.18], .018, .006, black),
      tube([.045, -.05, -.24], [.035, -.1, -1.04], .016, .013, leg), tube([-.045, -.05, -.24], [-.035, -.1, -1.04], .016, .013, leg),
      wing([[.08, .13, -.2], [.26, .12, -.24], [.44, .1, -.24], [.6, .07, -.2], [.74, .05, -.12], [.86, .02, -.03]], (t, u) => t > .58 ? black : u > 0 ? black : pink),
    ]);
  }
  // A black kite, the brown raptor that circles over every Mumbai street: long bent wings and a forked tail.
  function kiteGeometry() {
    const brown = '#3c3029', pale = '#6e5f53';
    const tail = new THREE.BufferGeometry(); tail.setAttribute('position', new THREE.Float32BufferAttribute([-.07, 0, -.24, .07, 0, -.24, .13, 0, -.6, -.07, 0, -.24, .13, 0, -.6, 0, 0, -.5, -.07, 0, -.24, 0, 0, -.5, -.13, 0, -.6], 3)); tail.computeVertexNormals();
    return join([
      blob([0, 0, 0], [.08, .075, .27], brown), blob([0, .015, .29], [.05, .05, .075], '#4c3e34'), solid(tail, '#46382d'),
      wing([[.06, .14, -.15], [.24, .16, -.17], [.42, .12, -.16], [.58, .08, -.1], [.76, .02, -.02]], (t, u) => t > .55 && t < .8 && u > 0 ? pale : brown),
    ]);
  }
  function birdMaterial(key, flap) {
    const m = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .85, side: THREE.DoubleSide});
    m.onBeforeCompile = shader => {
      shader.uniforms.uTime = time; shader.uniforms.uFlap = {value: new THREE.Vector4(...flap)};
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute float aSpan;\nattribute float aPhase;\nuniform float uTime;\nuniform vec4 uFlap;')
        .replace('#include <beginnormal_vertex>', `vec3 objectNormal = vec3(normal);
          // uFlap: beats a second, beat amplitude, extra bend at the tip, and 1 for a bird that mostly glides
          float beat = sin(uTime * 6.2832 * uFlap.x + aPhase * 6.2832);
          float flapOn = mix(1.0, smoothstep(.72, .96, sin(uTime * .37 + aPhase * 11.0)), uFlap.w);
          float flapA = (uFlap.y * beat * flapOn + .12 * (1.0 - flapOn) + .05) * smoothstep(0.0, .2, aSpan) + uFlap.z * beat * flapOn * smoothstep(.45, 1.0, aSpan);
          float flapS = sign(position.x);
          if (aSpan > 0.0) objectNormal = normalize(vec3(-flapS * sin(flapA), cos(flapA), 0.0)) * sign(objectNormal.y + 1e-4);`)
        .replace('#include <begin_vertex>', `vec3 transformed = vec3(position);
          if (aSpan > 0.0) { float r = abs(position.x) - .07; transformed.x = flapS * (.07 + r * cos(flapA)); transformed.y = position.y + r * sin(flapA); }
          transformed.y -= .03 * beat * flapOn;`);
    };
    m.customProgramCacheKey = () => 'bird-v23-' + key; return m;
  }
  function flight(geo, count, key, flap, scale = 1) {
    const phases = new Float32Array(count); for (let i = 0; i < count; i++) phases[i] = rand();
    geo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phases, 1));
    const im = new THREE.InstancedMesh(geo, birdMaterial(key, flap), count); im.frustumCulled = false; im.name = 'Birds: ' + key; im.userData.scale = scale; root.add(im); return im;
  }
  // The flamingos wheel in a long, lazy loop over the bay beside their feeding ground, as a flock does before it
  // settles; the loop rises as it passes in front of the opening view, so they are seen side on, necks out and legs
  // trailing.
  const FLY = low ? 11 : 17, flyers = flight(flamingoGeometry(), FLY, 'flamingo', [2.3, .56, .32, 0], 1.12);
  const LOOP = {x: -115, y: 32, z: 98, r: 32, w: .23, a: 2.3};
  const slots = [...Array(FLY)].map((_, i) => ({lag: i * .05 + (rand() - .5) * .02, out: (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .9 + (rand() - .5) * 1.2, up: (rand() - .5) * 1.4, wob: rand() * 6.28}));
  function updateFlock(t) {
    flyers.visible = !night; if (!flyers.visible) return;
    const k = flyers.userData.scale;
    slots.forEach((sl, i) => {
      const a = LOOP.a + LOOP.w * t - sl.lag, r = LOOP.r + 6 * Math.sin(2 * a) + sl.out;
      v.set(LOOP.x + r * Math.cos(a), LOOP.y + 9 * Math.cos(a - 2.4) + sl.up + .4 * Math.sin(t * .8 + sl.wob), LOOP.z + r * Math.sin(a));
      const hx = -Math.sin(a), hz = Math.cos(a);
      q.setFromEuler(e.set(.05 * Math.sin(t * .9 + sl.wob), Math.atan2(hx, hz) + .05 * Math.sin(t * .4 + sl.wob), -.26 + .06 * Math.sin(t * .7 + sl.wob * 2), 'YXZ'));
      flyers.setMatrixAt(i, m4.compose(v, q, s3.set(k, k, k)));
    });
    flyers.instanceMatrix.needsUpdate = true;
  }
  // Black kites ride the warm air over the city in slow circles, flapping only now and then.
  const KITES = low ? 5 : 9, kites = flight(kiteGeometry(), KITES, 'kite', [3.1, .42, .22, 1], 1.1);
  const circles = [...Array(KITES)].map(() => ({x: -20 + rand() * 170, z: -150 + rand() * 210, y: 58 + rand() * 50, r: 16 + rand() * 24, w: (rand() < .5 ? -1 : 1) * (.15 + rand() * .1), a: rand() * 6.28}));
  function updateKites(t) {
    kites.visible = !night; if (!kites.visible) return;
    const k = kites.userData.scale;
    circles.forEach((c, i) => {
      const a = c.a + c.w * t; v.set(c.x + c.r * Math.cos(a), c.y + 2.5 * Math.sin(a * .5 + c.a), c.z + c.r * Math.sin(a));
      const fx = -Math.sin(a) * Math.sign(c.w), fz = Math.cos(a) * Math.sign(c.w);
      q.setFromEuler(e.set(-.04, Math.atan2(fx, fz), -Math.sign(c.w) * .38, 'YXZ'));
      kites.setMatrixAt(i, m4.compose(v, q, s3.set(k, k, k)));
    });
    kites.instanceMatrix.needsUpdate = true;
  }

  // ---------- Koli fishing boats: painted wooden hulls, a wheelhouse aft, a mast strung with flags ----------
  const boatMat = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .7, side: THREE.DoubleSide});
  const boatLight = new THREE.MeshStandardMaterial({color: '#fff6e2', emissive: '#ffd9a0', emissiveIntensity: .05, roughness: .4});
  const schemes = [['#1f6fb2', '#f4f1e8', '#d7a21b'], ['#c23a2b', '#f2efe6', '#1f5c99'], ['#2a8a57', '#f6f2e6', '#e3b51c'], ['#e0b62a', '#23497a', '#c43a2c'], ['#1d4f8f', '#e64a2e', '#f4f0e5'], ['#7a2f8f', '#f3efe4', '#2c8b5a']];
  const flagColours = ['#e63b2e', '#f2b705', '#1e88e5', '#43a047', '#ff7f11', '#ffffff', '#d81b60', '#8e24aa'];
  function boatGeometry(L, B, scheme) {
    const [hull, trim, accent] = scheme, parts = [], N = 12, w = s => B / 2 * (s < .5 ? .78 + .22 * Math.sin(s / .5 * Math.PI / 2) : Math.pow(Math.max(0, Math.cos((s - .5) / .5 * Math.PI / 2)), .7));
    const deck = s => 1.05 + .85 * smooth(.62, 1, s) + .12 * (1 - s), keel = s => -.55 * (1 - Math.pow(s, 6)), z = s => (s - .5) * L;
    const pos = [], col = [], c = new THREE.Color();
    const quad = (a, b, cc, d, colour) => { c.set(colour); for (const p of [a, b, cc, a, cc, d]) { pos.push(...p); col.push(c.r, c.g, c.b); } };
    const ring = s => { const W = w(s), D = deck(s); return [[W, D, z(s)], [W * .99, D - .2, z(s)], [W * .96, .22, z(s)], [W * .6, -.32, z(s)], [0, keel(s), z(s)]]; };
    const bands = [trim, hull, '#5b1f19', '#5b1f19'];
    for (let i = 0; i < N; i++) {
      const A = ring(i / N), Bn = ring((i + 1) / N);
      for (const side of [-1, 1]) for (let k = 0; k < 4; k++) { const f = p => [p[0] * side, p[1], p[2]]; quad(f(A[k]), f(Bn[k]), f(Bn[k + 1]), f(A[k + 1]), bands[k]); }
      quad([-A[0][0], A[0][1] - .05, A[0][2]], [-Bn[0][0], Bn[0][1] - .05, Bn[0][2]], [Bn[0][0], Bn[0][1] - .05, Bn[0][2]], [A[0][0], A[0][1] - .05, A[0][2]], '#8a6b4c');
    }
    const S = ring(0); for (let k = 0; k < 4; k++) quad([S[k][0], S[k][1], S[k][2]], [-S[k][0], S[k][1], S[k][2]], [-S[k + 1][0], S[k + 1][1], S[k + 1][2]], [S[k + 1][0], S[k + 1][1], S[k + 1][2]], k ? bands[k] : accent);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); parts.push({g, colors: col});
    // wheelhouse, mast, bow post, flags strung from the masthead
    const d0 = deck(.15), zh = z(.16), mz = z(.6), top = deck(.6) + 6.4, bow = [0, deck(1) + .9, L / 2 + .25];
    parts.push(solid(new THREE.BoxGeometry(B * .72, 1.9, 2.6).translate(0, d0 + .95, zh), '#ece9e0'), solid(new THREE.BoxGeometry(B * .74, .42, 2.64).translate(0, d0 + 1.35, zh), '#26323b'), solid(new THREE.BoxGeometry(B * .8, .14, 2.9).translate(0, d0 + 1.97, zh), accent));
    parts.push(tube([0, deck(.6) - .1, mz], [0, top, mz], .07, .05, '#d8cfbd'), tube([0, deck(1) - .2, L / 2 - .1], bow, .09, .06, hull), tube([0, d0 + 2, zh - .9], [0, d0 + 4.1, zh - .9], .04, .03, '#d8cfbd'));
    const flagTri = [], flagCol = [];
    for (const [from, to, n] of [[[0, top, mz], bow, low ? 6 : 10], [[0, top, mz], [0, d0 + 4.1, zh - .9], low ? 4 : 7]]) for (let i = 1; i < n; i++) {
      const t = i / n, p = from.map((a, k) => a + (to[k] - a) * t), sag = Math.sin(t * Math.PI) * .5; p[1] -= sag; c.set(flagColours[(rand() * flagColours.length) | 0]);
      const dir = to.map((a, k) => (a - from[k])), len = Math.hypot(...dir), u = dir.map(a => a / len * .42);
      for (const pt of [p, [p[0] + u[0], p[1] + u[1], p[2] + u[2]], [p[0] + u[0] * .5 + .02, p[1] + u[1] * .5 - .38, p[2] + u[2] * .5]]) { flagTri.push(...pt); flagCol.push(c.r, c.g, c.b); }
    }
    for (const [colour, x] of [[flagColours[(rand() * 8) | 0], .55], ['#ff8f1f', -.55]]) {
      const base = [x, d0 + 2.05, zh + .9]; parts.push(tube(base, [x, d0 + 3.6, zh + .9], .025, .02, '#d8cfbd')); c.set(colour);
      for (const pt of [[x, d0 + 3.55, zh + .9], [x, d0 + 3.55, zh + .9 - 1.05], [x, d0 + 2.85, zh + .9 - 1.0], [x, d0 + 3.55, zh + .9], [x, d0 + 2.85, zh + .9 - 1.0], [x, d0 + 2.88, zh + .9]]) { flagTri.push(...pt); flagCol.push(c.r, c.g, c.b); }
    }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(flagTri, 3)); fg.computeVertexNormals(); parts.push({g: fg, colors: flagCol});
    return {geo: join(parts), lights: [[0, top + .1, mz], [0, d0 + 1.35, zh + 1.35]]};
  }
  function wakeTexture() {
    const c = document.createElement('canvas'); c.width = 128; c.height = 256; const x = c.getContext('2d');
    for (let i = 0; i < 900; i++) { const t = rand(), side = rand() < .5 ? -1 : 1, spread = t * 52, px = 64 + side * spread + (rand() - .5) * (4 + t * 8), py = t * 256; x.fillStyle = `rgba(255,255,255,${(1 - t) * .5 * rand()})`; x.beginPath(); x.arc(px, py, 1 + rand() * 2.2, 0, 6.3); x.fill(); }
    for (let i = 0; i < 700; i++) { const t = Math.pow(rand(), 1.4), px = 64 + (rand() - .5) * (10 + t * 30), py = t * 256; x.fillStyle = `rgba(255,255,255,${(1 - t) * .38 * rand()})`; x.beginPath(); x.arc(px, py, 1 + rand() * 3, 0, 6.3); x.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  const wakeMat = new THREE.MeshBasicMaterial({map: wakeTexture(), transparent: true, depthWrite: false, opacity: .7});
  const wakeGeo = new THREE.PlaneGeometry(9, 34).rotateX(-Math.PI / 2).rotateY(Math.PI).translate(0, 0, -17);
  const boats = [
    {x: -122, z: 30, yaw: .5, L: 13, B: 3.8, speed: 0}, {x: -168, z: -28, yaw: -.9, L: 12, B: 3.6, speed: 0}, {x: -96, z: -58, yaw: 1.9, L: 11, B: 3.4, speed: 0},
    {x: -205, z: 70, yaw: 0, L: 14, B: 4, speed: 2.6}, {x: -142, z: -150, yaw: 0, L: 12.5, B: 3.7, speed: -2.2}, {x: -262, z: -40, yaw: 2.6, L: 13, B: 3.8, speed: 0},
  ].slice(0, low ? 4 : 6).map((b, i) => {
    const {geo, lights} = boatGeometry(b.L, b.B, schemes[i % schemes.length]), group = new THREE.Group(), hull = new THREE.Mesh(geo, boatMat);
    hull.castShadow = !(low || look.bakeShadows); group.add(hull);
    for (const p of lights) { const l = new THREE.Mesh(new THREE.SphereGeometry(.14, 8, 6), boatLight); l.position.set(...p); group.add(l); }
    group.name = 'Fishing boat'; root.add(group);
    let wake = null; if (b.speed) { wake = new THREE.Mesh(wakeGeo, wakeMat); wake.name = 'Wake'; root.add(wake); }
    return {...b, group, wake, lights: lights.map(p => new THREE.Vector3(...p)), phase: rand() * 6.28};
  });
  function updateBoats(t) {
    for (const b of boats) {
      let z = b.z, yawNow = b.yaw + (b.speed ? 0 : .12 * Math.sin(t * .05 + b.phase));
      if (b.speed) { z = ((b.z + b.speed * t + 700) % 1400 + 1400) % 1400 - 700; yawNow = b.speed > 0 ? 0 : Math.PI; }
      b.group.position.set(b.x, SEA + .04 * Math.sin(t * 1.3 + b.phase), z);
      b.group.rotation.set(.02 * Math.sin(t * 1.1 + b.phase), yawNow, .035 * Math.sin(t * .9 + b.phase * 2), 'YXZ');
      if (b.wake) { b.wake.position.set(b.x, SEA + .03, z); b.wake.rotation.set(0, yawNow, 0); b.wake.translateZ(-b.L / 2 + 1); }
    }
  }

  // ---------- night: lamps along the sea front and their light ----------
  const lampMetal = new THREE.MeshStandardMaterial({color: '#39413f', roughness: .5, metalness: .55});
  const lampHead = new THREE.MeshStandardMaterial({color: '#fff3d6', emissive: '#ffcf7a', emissiveIntensity: .1, roughness: .4});
  const promenade = [], median = [];
  for (let z = -250; z <= 250; z += low ? 24 : 18) promenade.push([coastX(z) + 1.05, 6.55, z]);
  for (let z = -300; z <= 300; z += Math.abs(z) < 100 ? 22 : 33) for (const side of [-1, 1]) { const p = frame(z, side * 2.8); median.push([p.x, 9.0, p.z]); }
  {
    const poles = [], heads = [];
    for (const [x, y, z] of promenade) { poles.push(new THREE.CylinderGeometry(.055, .09, y, 6).translate(x, y / 2, z)); heads.push(new THREE.CylinderGeometry(.2, .12, .5, 6).translate(x, y + .2, z)); }
    const p = new THREE.Mesh(look.merge(poles), lampMetal), h = new THREE.Mesh(look.merge(heads), lampHead); p.name = 'Promenade lamp posts'; h.name = 'Promenade lamps'; p.castShadow = !low; root.add(p, h);
  }
  const nightGroup = new THREE.Group(); nightGroup.name = 'Night lights'; nightGroup.visible = false; root.add(nightGroup);
  // v26: one level for every glow, so the lamps come up gradually as the evening turns to night.
  const fade = {value: 0};
  const sodium = new THREE.Color('#ffb85c'), white = new THREE.Color('#fff1d8');
  // Glows: camera-facing, a world size but never smaller than a few pixels, so the necklace still reads from afar.
  function glowMesh(points, colour, worldSize, kind) {
    const geo = new THREE.PlaneGeometry(2, 2), n = points.length, colours = new Float32Array(n * 3), sizes = new Float32Array(n);
    points.forEach((p, i) => { const c = Array.isArray(colour) ? colour[i] : colour; colours.set([c.r, c.g, c.b], i * 3); sizes[i] = Array.isArray(worldSize) ? worldSize[i] : worldSize; });
    geo.setAttribute('aColor', new THREE.InstancedBufferAttribute(colours, 3)); geo.setAttribute('aSize', new THREE.InstancedBufferAttribute(sizes, 1));
    const reflect = kind === 'streak', mat = new THREE.ShaderMaterial({
      uniforms: {uRes: res, uTime: time, uFade: fade}, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec3 aColor; attribute float aSize; uniform vec2 uRes; varying vec3 vColor; varying vec2 vUv; varying float vSeed;
        void main() {
          vSeed = fract(float(gl_InstanceID) * .6180339); vUv = position.xy;
          vec3 L = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
          ${reflect ? `// the light's mirror image seen on the water (W), drawn as a column that runs up to the light's foot (B) and
          // on towards the viewer, as ruffled water stretches a reflection
          vec3 M = vec3(L.x, ${(2 * SEA).toFixed(2)} - L.y, L.z);
          float rayT = (${(SEA + .3).toFixed(2)} - cameraPosition.y) / min(M.y - cameraPosition.y, -1e-3);
          vec3 W = cameraPosition + (M - cameraPosition) * clamp(rayT, 0.0, 1.0), B = vec3(L.x, ${(SEA + .3).toFixed(2)}, L.z);
          vec4 cW = viewMatrix * vec4(W, 1.0), pW = projectionMatrix * cW, pB = projectionMatrix * viewMatrix * vec4(B, 1.0);
          float hs = max(aSize * projectionMatrix[1][1] / max(-cW.z, 1.0), 2.2 / uRes.y);
          vec4 clip = mix(pW + (pW - pB) * .8, pB, position.y * .5 + .5); clip.x += position.x * hs * .6 * uRes.y / uRes.x * clip.w;
          vColor = aColor * mix(.3, 1.0, exp(-.0012 * max(-cW.z - 60.0, 0.0))); gl_Position = clip;`
          : `vec4 c = viewMatrix * vec4(L, 1.0); c.xyz += normalize(-c.xyz) * 1.4;
          vec4 clip = projectionMatrix * c;
          float hs = max(aSize * projectionMatrix[1][1] / max(-c.z, 1.0), 3.2 / uRes.y);
          clip.xy += position.xy * hs * vec2(uRes.y / uRes.x, 1.0) * clip.w;
          vColor = aColor * mix(.3, 1.0, exp(-.0012 * max(-c.z - 60.0, 0.0))); gl_Position = clip;`}
        }`,
      fragmentShader: `uniform float uTime; uniform float uFade; varying vec3 vColor; varying vec2 vUv; varying float vSeed;
        void main() {
          ${reflect ? `float a = exp(-vUv.x * vUv.x * 5.0) * exp(-pow((vUv.y + .11) / .6, 2.0));
          a *= .4 + .6 * smoothstep(.2, .9, sin(vUv.y * 21.0 - uTime * 2.6 + vSeed * 40.0) * .5 + .5 + .3 * sin(vUv.y * 57.0 + uTime * 4.1)); a *= .8;`
          : 'float r2 = dot(vUv, vUv); float a = exp(-r2 * 4.5) * .55 + exp(-r2 * 38.0) * 1.6;'}
          gl_FragColor = vec4(vColor * a * uFade, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    const im = new THREE.InstancedMesh(geo, mat, n); points.forEach((p, i) => im.setMatrixAt(i, m4.makeTranslation(...p)));
    im.frustumCulled = false; im.renderOrder = 2; im.name = 'Night glow: ' + kind;
    im.onBeforeRender = renderer => { renderer.getDrawingBufferSize(size); res.value.copy(size); };
    nightGroup.add(im); return im;
  }
  glowMesh(median, sodium, 1.5, 'median'); glowMesh(promenade, sodium, 1.1, 'promenade'); glowMesh(promenade, sodium, 1.2, 'streak');
  const boatPoints = boats.flatMap(b => b.lights.map(() => [0, -100, 0])), boatColours = boats.flatMap(() => [white, sodium]);
  const boatGlow = boatPoints.length ? glowMesh(boatPoints, boatColours, .6, 'boat') : null, boatStreak = boatPoints.length ? glowMesh(boatPoints, boatColours, .55, 'streak') : null;
  // The pool of light each median lamp throws on the road.
  {
    const geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat = new THREE.ShaderMaterial({
      uniforms: {uFade: fade}, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2,
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform float uFade; varying vec2 vUv; void main() { float r2 = dot(vUv, vUv); gl_FragColor = vec4(vec3(1.0, .62, .26) * exp(-r2 * 3.2) * .22 * uFade, 1.0);\n#include <colorspace_fragment>\n}',
    });
    const im = new THREE.InstancedMesh(geo, mat, median.length); median.forEach(([x, , z], i) => im.setMatrixAt(i, m4.compose(v.set(x, .21, z), q.identity(), s3.set(16, 1, 16))));
    im.frustumCulled = false; im.name = 'Lamp light on the road'; nightGroup.add(im);
  }
  function updateBoatLights() {
    if (!boatGlow) return; let i = 0;
    for (const b of boats) { b.group.updateMatrixWorld(); for (const p of b.lights) { v.copy(p).applyMatrix4(b.group.matrixWorld); m4.makeTranslation(v.x, v.y, v.z); boatGlow.setMatrixAt(i, m4); boatStreak.setMatrixAt(i, m4); i++; } }
    boatGlow.instanceMatrix.needsUpdate = boatStreak.instanceMatrix.needsUpdate = true;
  }


  // ---------- v24: an AD Media airship holding over the city in the opening view. Its livery follows the "Amchi
  // Mumbai" taxi colours (black top, yellow body) with a truck-art band and AD Media's logo; the gondola is styled as a
  // Mumbai local coach. Procedural and illustrative: not a photograph and not a real aircraft. ----------
  const ship = (() => {
    const L = 32, R = L * .13, g = new THREE.Group(); g.name = 'AD Media airship'; root.add(g);
    const logo = new Image(), redraws = []; logo.decoding = 'async'; logo.onload = () => { for (const draw of redraws) draw(); };
    logo.src = new URL('../brand/admedia-logo.png', import.meta.url).href;
    const rounded = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
    // The hull: a lathe profile from the tail (u = 0) to the nose; uv runs along the length and around the hull.
    const N = low ? 30 : 52, SEG = low ? 32 : 64, pts = [], profile = u => R * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(u, .8))), .45);
    for (let j = 0; j <= N; j++) { const u = 1 - j / N; pts.push(new THREE.Vector2(Math.max(.02, profile(u)), -L / 2 + (j / N) * L)); }
    const hull = new THREE.LatheGeometry(pts, SEG, Math.PI / 2, Math.PI * 2), uv = hull.attributes.uv;
    for (let i = 0; i < uv.count; i++) { const around = uv.getX(i), along = uv.getY(i); uv.setXY(i, 1 - along, around); }
    hull.rotateZ(-Math.PI / 2);
    // The livery canvas: x runs nose (left edge) to tail; y runs around the hull from the keel, so the +z flank sits
    // at a quarter of the height (drawn turned half round) and the -z flank at three quarters.
    const W = low ? 1024 : 2048, H = W / 2, px = W / L, kv = (H / (2 * Math.PI * R)) / px;
    const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H; const c = canvas.getContext('2d');
    const livery = new THREE.CanvasTexture(canvas); livery.colorSpace = THREE.SRGBColorSpace; livery.anisotropy = 8;
    const truckArt = (x0, x1, y0, h) => {
      const colours = ['#e63946', '#2a9d8f', '#3a86ff', '#ff7b00', '#8338ec', '#06d6a0'];
      c.fillStyle = '#121212'; c.fillRect(x0, y0, x1 - x0, h);
      const step = h * .9; let i = 0;
      for (let x = x0; x < x1 - step * .5; x += step, i++) {
        c.fillStyle = colours[i % colours.length]; c.beginPath(); c.moveTo(x, y0 + h * .78); c.lineTo(x + step / 2, y0 + h * .2); c.lineTo(x + step, y0 + h * .78); c.closePath(); c.fill();
        c.fillStyle = colours[(i + 3) % colours.length]; c.beginPath(); c.moveTo(x + step / 2, y0 + h * .22); c.lineTo(x + step, y0 + h * .76); c.lineTo(x + step * 1.5, y0 + h * .22); c.closePath(); c.globalAlpha = .55; c.fill(); c.globalAlpha = 1;
        c.fillStyle = '#fff6d8'; c.beginPath(); c.arc(x + step / 2, y0 + h * .56, h * .07, 0, 6.2832); c.fill();
      }
      c.fillStyle = '#ffd23f'; c.fillRect(x0, y0, x1 - x0, h * .1); c.fillRect(x0, y0 + h * .9, x1 - x0, h * .1);
      c.fillStyle = '#e63946'; c.fillRect(x0, y0 + h * .1, x1 - x0, h * .04); c.fillRect(x0, y0 + h * .86, x1 - x0, h * .04);
    };
    // One flank, drawn as the viewer sees it, in metres from the flank's centre (x to the right, y down).
    const flank = noseLeft => {
      const m = px, side = noseLeft ? -1 : 1;
      truckArt(-L / 2 * m * .78, L / 2 * m * .8, 1.15 * m, 1.05 * m);
      c.save(); c.font = `900 ${2.2 * m}px Arial, Helvetica, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
      const text = 'AMCHI MUMBAI', tw = c.measureText(text).width, fit = Math.min(1, 12.6 * m / tw), tx = -.2 * m * side;
      c.translate(tx, -.55 * m); c.scale(fit, 1); c.lineJoin = 'round';
      c.fillStyle = 'rgba(0,0,0,.28)'; c.fillText(text, .12 * m, .14 * m);
      c.lineWidth = .42 * m; c.strokeStyle = '#111'; c.strokeText(text, 0, 0); c.lineWidth = .16 * m; c.strokeStyle = '#fff'; c.strokeText(text, 0, 0);
      c.fillStyle = '#ffffff'; c.fillText(text, 0, 0); c.restore();
      // The AD Media logo on a white sticker near the nose.
      const lw = 4.4 * m, lh = lw * (logo.naturalHeight || 311) / (logo.naturalWidth || 768), lx = side * 9.7 * m - lw / 2, ly = -.55 * m - lh / 2;
      c.fillStyle = '#111'; rounded(c, lx - .5 * m, ly - .45 * m, lw + m, lh + .9 * m, .7 * m); c.fill();
      c.fillStyle = '#ffffff'; rounded(c, lx - .35 * m, ly - .3 * m, lw + .7 * m, lh + .6 * m, .55 * m); c.fill();
      if (logo.complete && logo.naturalWidth) c.drawImage(logo, lx, ly, lw, lh);
    };
    const paint = () => {
      c.fillStyle = '#f9c80e'; c.fillRect(0, 0, W, H);
      // black crown (the top of the hull), with a white pinstripe at the edge
      c.fillStyle = '#141414'; c.fillRect(0, H * .37, W, H * .26); c.fillStyle = '#fff4d6'; c.fillRect(0, H * .365, W, H * .008); c.fillRect(0, H * .627, W, H * .008);
      // the nose cap and tail cone a shade darker, as on the real thing
      const nose = c.createLinearGradient(0, 0, W * .07, 0); nose.addColorStop(0, 'rgba(0,0,0,.35)'); nose.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = nose; c.fillRect(0, 0, W * .07, H);
      for (const [cy, turn] of [[H * .75, false], [H * .25, true]]) { c.save(); c.translate(W / 2, cy); if (turn) c.rotate(Math.PI); c.scale(1, kv); flank(!turn); c.restore(); }
      livery.needsUpdate = true;
    };
    paint(); redraws.push(paint);
    const skin = new THREE.MeshStandardMaterial({map: livery, emissiveMap: livery, emissive: 0xffffff, emissiveIntensity: 0, roughness: .55, metalness: 0});
    const envelope = new THREE.Mesh(hull, skin); envelope.name = 'Airship envelope'; g.add(envelope);
    const parts = new THREE.Group(); // fins, gondola, cables, pods and lights: merged by material below
    // Four tail fins in a cross, red with a yellow edge.
    const fin = new THREE.Shape(); fin.moveTo(-L / 2 + .6, .5); fin.lineTo(-L / 2 + 6.4, 2.6); fin.lineTo(-L / 2 + 5.1, 5.7); fin.lineTo(-L / 2 + 1.1, 5.7); fin.closePath();
    const finGeo = new THREE.ExtrudeGeometry(fin, {depth: .22, bevelEnabled: false}); finGeo.translate(0, 0, -.11);
    const red = new THREE.MeshStandardMaterial({color: 0xd62828, roughness: .5}), edge = new THREE.MeshStandardMaterial({color: 0xffc300, roughness: .5});
    for (let k = 0; k < 4; k++) {
      const f = new THREE.Mesh(finGeo, red); f.rotation.x = k * Math.PI / 2; parts.add(f);
      const rim = new THREE.Mesh(new THREE.BoxGeometry(4.1, .18, .28), edge); rim.position.set(-L / 2 + 3.1, 5.7, 0); const arm = new THREE.Group(); arm.rotation.x = k * Math.PI / 2; arm.add(rim); parts.add(arm);
    }
    // The gondola: a short Mumbai local coach, cream with the purple band, slung under the hull on four cables.
    const sideCanvas = document.createElement('canvas'); sideCanvas.width = 512; sideCanvas.height = 160; const sc = sideCanvas.getContext('2d');
    sc.fillStyle = '#ece6d6'; sc.fillRect(0, 0, 512, 160); sc.fillStyle = '#7a4a78'; sc.fillRect(0, 112, 512, 32); sc.fillRect(0, 10, 512, 8);
    sc.fillStyle = '#1f3436'; for (let i = 0; i < 6; i++) { if (i === 3) continue; rounded(sc, 22 + i * 80, 34, 58, 56, 8); sc.fill(); }
    sc.fillStyle = '#b5bcb6'; sc.fillRect(258, 28, 52, 116); sc.fillStyle = '#1f3436'; sc.fillRect(283, 28, 2, 116);
    sc.fillStyle = '#fff4d6'; sc.font = '700 18px Arial'; sc.textBaseline = 'middle'; sc.fillText('AD MEDIA', 20, 128);
    const sideTex = new THREE.CanvasTexture(sideCanvas); sideTex.colorSpace = THREE.SRGBColorSpace; sideTex.anisotropy = 4;
    const coachSide = new THREE.MeshStandardMaterial({map: sideTex, emissiveMap: sideTex, emissive: 0xffd9a0, emissiveIntensity: 0, roughness: .45, metalness: .2});
    const coachEnd = new THREE.MeshStandardMaterial({color: 0xe7bb3c, roughness: .4}), roof = new THREE.MeshStandardMaterial({color: 0x9aa39d, roughness: .5, metalness: .4});
    const GY = -R - 1.55, body = new THREE.Mesh(new THREE.BoxGeometry(7.58, 2.08, 2.08), roof); body.position.set(2.2, GY, 0); parts.add(body);
    for (const side of [-1, 1]) {
      const face = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 2.1), coachSide); face.position.set(2.2, GY, side * 1.052); face.rotation.y = side > 0 ? 0 : Math.PI; parts.add(face);
      const end = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.1), coachEnd); end.position.set(2.2 + side * 3.802, GY, 0); end.rotation.y = side * Math.PI / 2; parts.add(end);
    }
    const cable = new THREE.MeshStandardMaterial({color: 0x30383a, roughness: .6}), steelPod = new THREE.MeshStandardMaterial({color: 0x59626a, roughness: .35, metalness: .7});
    for (const [x, z] of [[-1.2, -.8], [-1.2, .8], [5.6, -.8], [5.6, .8]]) { const top = -profile(1 - (x + L / 2) / L) * .93; const len = top - (GY + 1.05); const cab = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, len, 5), cable); cab.position.set(x, GY + 1.05 + len / 2, z); parts.add(cab); }
    // Engine pods with blurred propeller discs either side of the gondola.
    const disc = new THREE.MeshBasicMaterial({color: 0x1b1b1b, transparent: true, opacity: .22, side: THREE.DoubleSide, depthWrite: false});
    for (const z of [-1.9, 1.9]) {
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(.42, .34, 1.9, 12), steelPod); pod.rotation.z = Math.PI / 2; pod.position.set(.6, GY + .4, z); parts.add(pod);
      const strut = new THREE.Mesh(new THREE.BoxGeometry(.5, .12, .9), steelPod); strut.position.set(.6, GY + .4, z * .78); parts.add(strut);
      const blades = new THREE.Mesh(new THREE.CircleGeometry(1.15, 20), disc); blades.rotation.y = Math.PI / 2; blades.position.set(-.45, GY + .4, z); parts.add(blades); // a spinning blur looks the same at every angle
    }
    // Navigation lights (red to port, green to starboard) and a white strobe on the crown.
    const navRed = new THREE.MeshStandardMaterial({color: 0x8a1c1c, emissive: 0xff3030, emissiveIntensity: .3}), navGreen = new THREE.MeshStandardMaterial({color: 0x1c6b3a, emissive: 0x30ff70, emissiveIntensity: .3}), strobe = new THREE.MeshStandardMaterial({color: 0xdddddd, emissive: 0xffffff, emissiveIntensity: 0});
    const bulb = new THREE.SphereGeometry(.32, 10, 8);
    for (const [mat, z] of [[navRed, -1.12], [navGreen, 1.12]]) { const b = new THREE.Mesh(bulb, mat); b.position.set(6.05, GY + .3, z); parts.add(b); }
    const top = new THREE.Mesh(bulb, strobe); top.position.set(3, R + .25, 0); parts.add(top);
    for (const {material, geometry} of look.bake(parts)) g.add(new THREE.Mesh(geometry, material));
    g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
    // It holds station over the sea front, drifting a little on the wind, broadside to the opening view.
    const HOME = new THREE.Vector3(-33, 76, 28), HEAD = -1.11;
    function update(t) {
      g.position.set(HOME.x + 6 * Math.sin(t * .021), HOME.y + 1.1 * Math.sin(t * .17), HOME.z + 4.5 * Math.sin(t * .016 + 1));
      g.rotation.set(0, HEAD + .12 * Math.sin(t * .013), .025 * Math.sin(t * .11));
      strobe.emissiveIntensity = night && (t % 2.4) < .12 ? 6 : 0;
    }
    function setNight(level) { const n = typeof level === 'number' ? level : level ? 1 : 0; skin.emissiveIntensity = .62 * n; coachSide.emissiveIntensity = .5 * n; navRed.emissiveIntensity = navGreen.emissiveIntensity = .3 + 2.7 * n; }
    return {group: g, update, setNight, home: HOME, length: L};
  })();

  // v26: a level from 0 (evening) to 1 (night). The lamps come up once dusk has settled; birds go to roost.
  function setNight(value) {
    const n = Math.max(0, Math.min(1, typeof value === 'number' ? value : value ? 1 : 0)), t = Math.max(0, Math.min(1, (n - .25) / .55)), lit = t * t * (3 - 2 * t);
    night = n > .5; fade.value = lit; nightGroup.visible = lit > .002; lampHead.emissiveIntensity = .1 + 2.5 * lit; boatLight.emissiveIntensity = .05 + 2.95 * lit;
    flyers.visible = kites.visible = n < .55; ship.setNight(n);
  }
  function update(t) { time.value = t; updateFlock(t); updateKites(t); updateBoats(t); ship.update(t); if (nightGroup.visible) updateBoatLights(); }
  update(0);
  return {group: root, update, setNight, boats, flock: LOOP, airship: ship};
}
