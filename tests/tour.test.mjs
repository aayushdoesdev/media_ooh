import test from 'node:test';
import assert from 'node:assert/strict';
import * as geo from '../public/tour/geo.js';

// Pure logic behind the 3D tour: solar geometry, map-data reduction and the
// labelled placement estimate. Rendering is checked separately in a browser.
const deg = radians => radians * 180 / Math.PI;
const MUMBAI = [19.076, 72.8777];

test('sun position matches textbook solstice and equinox geometry for Mumbai', () => {
  // Solar noon altitude = 90 - |latitude - declination|.
  for (const [date, declination] of [['2026-03-20', 0], ['2026-06-21', 23.44], ['2026-12-21', -23.44]]) {
    const { noon, maxAltitude } = geo.sunTimes(date, ...MUMBAI);
    assert.ok(Math.abs(deg(maxAltitude) - (90 - Math.abs(MUMBAI[0] - declination))) < 0.6, `${date} altitude ${deg(maxAltitude)}`);
    assert.ok(noon > 12 * 60 + 15 && noon < 13 * 60, `${date} solar noon ${noon}`); // Mumbai's solar noon is after 12:30 IST
  }
  // In June the midday sun is north of Mumbai; in December it is south.
  const june = geo.sunPosition(geo.istToUtc('2026-06-21', geo.sunTimes('2026-06-21', ...MUMBAI).noon - 30), ...MUMBAI);
  const december = geo.sunPosition(geo.istToUtc('2026-12-21', geo.sunTimes('2026-12-21', ...MUMBAI).noon), ...MUMBAI);
  assert.ok(deg(june.azimuth) < 90 || deg(june.azimuth) > 270, `June azimuth ${deg(june.azimuth)}`);
  assert.ok(Math.abs(deg(december.azimuth) - 180) < 3, `December azimuth ${deg(december.azimuth)}`);
});

test('sunrise and sunset are plausible for Mumbai across the year and the night sun is below the horizon', () => {
  const winter = geo.sunTimes('2026-12-21', ...MUMBAI), summer = geo.sunTimes('2026-06-21', ...MUMBAI);
  // Published values: about 07:07 / 18:05 in late December and 06:02 / 19:18 in late June.
  assert.ok(Math.abs(winter.sunrise - (7 * 60 + 7)) < 6, `winter sunrise ${winter.sunrise}`);
  assert.ok(Math.abs(winter.sunset - (18 * 60 + 5)) < 6, `winter sunset ${winter.sunset}`);
  assert.ok(Math.abs(summer.sunrise - (6 * 60 + 2)) < 6, `summer sunrise ${summer.sunrise}`);
  assert.ok(Math.abs(summer.sunset - (19 * 60 + 18)) < 6, `summer sunset ${summer.sunset}`);
  assert.ok(geo.sunPosition(geo.istToUtc('2026-11-18', 1 * 60), ...MUMBAI).altitude < 0);
  assert.equal(geo.formatClock(18 * 60 + 5), '6:05 pm'); assert.equal(geo.formatClock(0), '12:00 am'); assert.equal(geo.formatClock(12 * 60 + 30), '12:30 pm');
});

test('local projection is metric and round-trips', () => {
  const { toLocal, toGeo } = geo.projector(...MUMBAI);
  const [x, n] = toLocal(MUMBAI[0] + 0.001, MUMBAI[1] + 0.001);
  assert.ok(Math.abs(n - 111.19) < 0.2, `north ${n}`); assert.ok(Math.abs(x - 105.09) < 0.3, `east ${x}`);
  const [lat, lng] = toGeo(x, n);
  assert.ok(Math.abs(lat - MUMBAI[0] - 0.001) < 1e-9); assert.ok(Math.abs(lng - MUMBAI[1] - 0.001) < 1e-9);
  assert.equal(geo.compassWord(0), 'north'); assert.equal(geo.compassWord(135), 'south-east'); assert.equal(geo.compassWord(359), 'north');
  assert.ok(Math.abs(geo.vectorToBearing(...geo.bearingToVector(217)) - 217) < 1e-9);
});

// An Overpass response in the exact shape the public API returns (out tags geom).
const node = (dLat, dLng) => ({ lat: MUMBAI[0] + dLat, lon: MUMBAI[1] + dLng });
const overpass = { version: 0.6, generator: 'Overpass API', elements: [
  { type: 'way', id: 1, tags: { highway: 'primary', name: 'Main Road', lanes: '4', oneway: 'yes' }, geometry: [node(-0.002, 0.0001), node(-0.001, 0.0001), node(0, 0.0001), node(0.001, 0.0001)] },
  { type: 'way', id: 2, tags: { highway: 'primary', name: 'Main Road', oneway: '-1', width: '9' }, geometry: [node(0.001, -0.0001), node(-0.002, -0.0001)] },
  { type: 'way', id: 3, tags: { highway: 'footway' }, geometry: [node(0, 0), node(0.0005, 0.0005)] },
  { type: 'way', id: 4, tags: { highway: 'residential', tunnel: 'yes' }, geometry: [node(0, 0), node(0.0005, 0)] },
  { type: 'way', id: 5, tags: { highway: 'service' }, geometry: [node(0.0002, 0.0001), node(0.0002, 0.0012)] },
  { type: 'way', id: 6, tags: { building: 'yes', 'building:levels': '10' }, geometry: [node(0.0003, 0.0004), node(0.0003, 0.0007), node(0.0006, 0.0007), node(0.0006, 0.0004), node(0.0003, 0.0004)] },
  { type: 'way', id: 7, tags: { building: 'apartments', height: '45 m' }, geometry: [node(-0.0006, 0.0004), node(-0.0006, 0.0007), node(-0.0003, 0.0007), node(-0.0003, 0.0004), node(-0.0006, 0.0004)] },
  { type: 'way', id: 8, tags: { building: 'yes' }, geometry: [node(0.0008, 0.0004), node(0.0008, 0.0006), node(0.001, 0.0006), node(0.001, 0.0004), node(0.0008, 0.0004)] },
  { type: 'way', id: 9, tags: { building: 'yes' }, geometry: [node(0.0008, 0.0004), node(0.0008, 0.0006), node(0.001, 0.0006)] }, // not a closed ring
  { type: 'way', id: 10, tags: { building: 'yes' }, geometry: [node(0.05, 0.05), node(0.05, 0.0501), node(0.0501, 0.0501), node(0.0501, 0.05), node(0.05, 0.05)] }, // far away
  { type: 'way', id: 11, tags: { railway: 'rail' }, geometry: [node(-0.002, 0.002), node(0.002, 0.002)] },
  { type: 'way', id: 12, tags: { natural: 'water' }, geometry: [node(-0.001, -0.002), node(-0.001, -0.001), node(-0.0005, -0.001), node(-0.0005, -0.002), node(-0.001, -0.002)] },
  { type: 'node', id: 13, lat: MUMBAI[0], lon: MUMBAI[1] },
  { type: 'way', id: 14, tags: { highway: 'primary' }, geometry: [{ lat: 'x', lon: null }, node(0, 0)] },
] };

test('Overpass data reduces to compact context without inventing features; untagged heights are flagged', () => {
  const context = geo.simplifyOverpass(overpass, ...MUMBAI, 320, '2026-11-18T10:00:00.000Z');
  assert.equal(context.v, 1); assert.equal(context.source, 'openstreetmap'); assert.deepEqual(context.origin, { lat: MUMBAI[0], lng: MUMBAI[1] });
  assert.deepEqual(context.roads.map(road => road.k).sort(), ['primary', 'primary', 'service']);
  const main = context.roads.find(road => road.w === 13.2);
  assert.ok(main, 'lanes tag sets the width'); assert.equal(main.o, true); assert.equal(main.n, 'Main Road');
  assert.ok(main.p[1] < main.p[main.p.length - 1], 'stored south to north, the direction of travel');
  const reversed = context.roads.find(road => road.w === 9);
  assert.ok(reversed.p[1] < reversed.p[reversed.p.length - 1], 'oneway=-1 is reversed into the direction of travel');
  assert.equal(context.buildings.length, 3);
  assert.deepEqual(context.buildings.map(building => [building.h, building.e]).sort((a, b) => a[0] - b[0]), [[9.6, true], [32, false], [45, false]]);
  for (const building of context.buildings) assert.equal(building.p.length, 8);
  assert.equal(context.rails.length, 1); assert.deepEqual(context.areas.map(area => area.k), ['water']);
  for (const feature of [...context.roads, ...context.buildings, ...context.rails]) for (const value of feature.p) assert.ok(Number.isFinite(value) && Math.abs(value) < 3000);
  // The size guard removes distant buildings before anything else.
  const many = { elements: Array.from({ length: 400 }, (_, i) => ({ type: 'way', id: 100 + i, tags: { building: 'yes' }, geometry: [node(0.0001 * (i % 20), 0.0001 * Math.floor(i / 20)), node(0.0001 * (i % 20), 0.0001 * Math.floor(i / 20) + 0.00005), node(0.0001 * (i % 20) + 0.00005, 0.0001 * Math.floor(i / 20) + 0.00005), node(0.0001 * (i % 20) + 0.00005, 0.0001 * Math.floor(i / 20)), node(0.0001 * (i % 20), 0.0001 * Math.floor(i / 20))] })) };
  const capped = geo.simplifyOverpass(many, ...MUMBAI, 320, '2026-11-18T10:00:00.000Z', 6000);
  assert.ok(JSON.stringify(capped).length <= 6000 || capped.buildings.length <= 50);
  assert.ok(capped.buildings.length < 400);
  assert.match(geo.overpassQuery(...MUMBAI, 300), /^\[out:json\]\[timeout:25\];\(way\["highway"~.*around:300,19\.076000,72\.877700.*out tags geom;$/);
});

test('placement uses an administrator heading when supplied and otherwise labels its estimate', () => {
  const context = geo.simplifyOverpass(overpass, ...MUMBAI, 320, '2026-11-18T10:00:00.000Z');
  const site = { width: 40, height: 20, format: 'static', headingDeg: null };
  const estimated = geo.estimatePlacement(context, site);
  assert.equal(estimated.headingSource, 'estimated');
  // Nearest carriageway is the one-way road travelling north, so the face looks south at oncoming traffic.
  assert.ok(Math.abs(estimated.bearing - 180) < 2, `bearing ${estimated.bearing}`);
  assert.equal(estimated.positionSource, 'pin'); assert.equal(estimated.x, 0); assert.equal(estimated.n, 0);
  assert.ok(geo.pathLength(estimated.approach) > 150);
  assert.ok(estimated.approach[1] < -100, 'the approach starts well south of the site');
  assert.ok(estimated.besideAlong > 100 && estimated.besideAlong < geo.pathLength(estimated.approach));
  assert.ok(estimated.notes.some(note => /One-way/.test(note)));
  const supplied = geo.estimatePlacement(context, { ...site, headingDeg: 0 });
  assert.equal(supplied.headingSource, 'admin'); assert.equal(supplied.bearing, 0);
  assert.ok(supplied.approach[1] > 50, 'a north-facing display is approached from the north');
});

test('a pin on the carriageway moves to the roadside, a pin on a building is flagged, and no road means a placeholder', () => {
  const onRoad = { v: 1, roads: [{ k: 'secondary', w: 10, p: [0, -300, 0, 200] }], buildings: [], rails: [] };
  const placed = geo.estimatePlacement(onRoad, { width: 30, height: 20, format: 'static', headingDeg: null });
  assert.equal(placed.positionSource, 'roadside');
  assert.ok(Math.abs(placed.x) > 5 && Math.abs(placed.x) < 14, `offset ${placed.x}`);
  assert.ok(placed.x < 0, 'left of traffic approaching from the south (keep-left)');
  assert.ok(Math.abs(placed.bearing - 180) < 1e-6); assert.equal(placed.laneOffset, 2.5);
  const roof = { v: 1, roads: [{ k: 'secondary', w: 10, p: [40, -300, 40, 200] }], buildings: [{ h: 20, e: true, p: [-10, -10, 10, -10, 10, 10, -10, 10] }], rails: [] };
  const rooftop = geo.estimatePlacement(roof, { width: 30, height: 20, format: 'static', headingDeg: null });
  assert.equal(rooftop.onBuilding.h, 20); assert.equal(rooftop.positionSource, 'pin');
  const none = geo.estimatePlacement({ v: 1, roads: [], buildings: [], rails: [] }, { width: 30, height: 20, format: 'static', headingDeg: null });
  assert.equal(none.headingSource, 'none'); assert.equal(none.approachRoad, null); assert.ok(geo.pathLength(none.approach) > 300);
  const schematic = geo.schematicContext(...MUMBAI);
  assert.equal(schematic.schematic, true); assert.equal(schematic.buildings.length, 0);
  assert.equal(geo.estimatePlacement(schematic, { width: 30, height: 20, format: 'static', headingDeg: null }).positionSource, 'roadside');
  // A road that stops beside the site is continued straight and says so.
  const stub = geo.estimatePlacement({ v: 1, roads: [{ k: 'primary', w: 12, o: true, p: [0, -20, 0, 60] }], buildings: [], rails: [] }, { width: 30, height: 20, format: 'static', headingDeg: null });
  assert.ok(geo.pathLength(stub.approach) >= 160); assert.ok(stub.notes.some(note => /straight line/.test(note)));
  for (const value of stub.approach) assert.ok(Number.isFinite(value));
});

test('approach paths continue through connected ways and never double back', () => {
  const context = { v: 1, buildings: [], rails: [], roads: [
    { k: 'primary', n: 'Link Road', w: 12, o: true, p: [0, -60, 0, 40] },
    { k: 'primary', n: 'Link Road', w: 12, o: true, p: [0, -260, 0, -60] },
    { k: 'residential', w: 6, p: [0, -60, 150, -60] },
    { k: 'primary', n: 'Link Road', w: 12, o: true, p: [0, 40, 0, 200] },
  ] };
  const placed = geo.estimatePlacement(context, { width: 40, height: 40, format: 'static', headingDeg: null });
  assert.ok(Math.abs(placed.bearing - 180) < 1e-6);
  assert.ok(Math.abs(placed.approach[0]) < 1 && placed.approach[1] <= -259, `starts at ${placed.approach.slice(0, 2)}`);
  for (let i = 3; i < placed.approach.length; i += 2) assert.ok(placed.approach[i] >= placed.approach[i - 2] - 1e-6, 'monotonic northwards');
  assert.ok(placed.approach.every((value, index) => index % 2 === 1 || Math.abs(value) < 1), 'stays on Link Road rather than the side street');
});

test('creative fitting, clearance assumption and viewing rules of thumb', () => {
  const wide = geo.coverUv(16 / 9, 1);
  assert.ok(Math.abs(wide.repeatX - 0.5625) < 1e-9 && wide.repeatY === 1 && Math.abs(wide.offsetX - 0.21875) < 1e-9 && Math.abs(wide.cropped - 0.4375) < 1e-9);
  const tall = geo.coverUv(0.5, 2);
  assert.ok(tall.repeatX === 1 && Math.abs(tall.repeatY - 0.25) < 1e-9);
  assert.deepEqual(geo.coverUv(0, 1), { repeatX: 1, repeatY: 1, offsetX: 0, offsetY: 0, cropped: 0 });
  assert.deepEqual(geo.containScale(2, 1), { x: 1, y: 0.5 }); assert.deepEqual(geo.containScale(1, 2), { x: 0.5, y: 1 });
  assert.equal(geo.assumedClearance({ width: 12, height: 10, format: 'digital' }), 3.5);
  assert.equal(geo.assumedClearance({ width: 40, height: 40, format: 'static' }), 4);
  assert.equal(geo.assumedClearance({ width: 20, height: 16, format: 'digital' }), 5);
  assert.ok(Math.abs(geo.legibility(0.5).comfortableM - 60) < 1e-9 && Math.abs(geo.legibility(0.5).maximumM - 180) < 1e-9);
  assert.ok(Math.abs(geo.letterHeightFor(120).comfortableM - 1) < 1e-9);
  assert.deepEqual(geo.longestRun([true, false, true, true, true, false]), { start: 2, end: 4 }); assert.deepEqual(geo.longestRun([true, true, false]), { start: 0, end: 1 });
  assert.equal(geo.longestRun([false, false]), null); assert.equal(geo.longestRun([]), null); assert.deepEqual(geo.longestRun([true]), { start: 0, end: 0 });
  assert.ok(Math.abs(geo.pathLength([0, 0, 3, 4, 3, 10]) - 11) < 1e-9);
  const along = geo.pointAlong([0, 0, 10, 0, 10, 10], 15);
  assert.ok(Math.abs(along.x - 10) < 1e-9 && Math.abs(along.n - 5) < 1e-9 && along.tn === 1);
  assert.equal(geo.pointInPolygon([0, 0, 10, 0, 10, 10, 0, 10], 5, 5), true); assert.equal(geo.pointInPolygon([0, 0, 10, 0, 10, 10, 0, 10], 15, 5), false);
});

// v20: a v19 edit put a line comment in the middle of a minified line in
// public/journey/world.js, which silently commented out the rest of the line.
// The page still loaded, but the city fell back to its illustration. Every
// browser script that ships as-is must at least parse.
test('every hand-written browser script under public/ parses as a module', async () => {
  const { readdirSync, statSync } = await import('node:fs');
  const { join } = await import('node:path');
  const { spawnSync } = await import('node:child_process');
  const root = new URL('../public/', import.meta.url).pathname;
  const files = [];
  const walk = dir => { for (const name of readdirSync(dir)) { const path = join(dir, name); if (statSync(path).isDirectory()) { if (name !== 'vendor' && name !== 'node_modules') walk(path); } else if (name.endsWith('.js') && !name.endsWith('.min.js')) files.push(path); } };
  walk(root);
  assert.ok(files.length > 10, `found ${files.length} scripts`);
  const broken = files.map(file => [file, spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' })]).filter(([, run]) => run.status !== 0).map(([file, run]) => `${file.slice(root.length)}: ${run.stderr.split('\n').find(line => /Error/.test(line)) ?? run.stderr.slice(0, 200)}`);
  assert.deepEqual(broken, []);
});

// v37: the 3D city left the website (owner, 1 Dec 2026: "remove 3d city"). Its scene, stills, boards, train, airship and
// chapter card went with it, and so did their tests (v20 to v26). What stays is checked here: the campaign studio's
// realism layer and its textures, with one cache tag, and the statement that the textures are not photographs.
test('the campaign studio keeps its realism layer and textures, under one cache tag (v37: the city itself is gone)', async () => {
  const { existsSync, readFileSync } = await import('node:fs');
  const at = path => new URL('../' + path, import.meta.url);
  const read = path => readFileSync(at(path), 'utf8');
  for (const gone of ['public/journey/index.html', 'public/journey/scene.js', 'public/journey/world.js', 'public/journey/station.js', 'public/journey/life.js', 'public/journey/fallback.js', 'app/components/CityJourney.tsx'])
    assert.ok(!existsSync(at(gone)), `${gone} is gone`);
  const tags = {
    photos: [...read('public/journey/realism.js').matchAll(/\.webp\?v=(\d+)/g)].map(m => m[1]),
    studioRealism: read('public/studio/studio.js').match(/journey\/realism\.js\?v=(\d+)/)?.[1],
  };
  assert.ok(tags.studioRealism, 'the studio loads the realism layer with a cache tag');
  for (const v of tags.photos) assert.equal(v, tags.studioRealism, 'the textures carry the same tag');
  for (const name of ['facade-day', 'facade-night', 'asphalt', 'pavers', 'lawn', 'roof', 'mud'])
    for (const file of [name, name + '-lo']) assert.ok(existsSync(at(`public/journey/textures/${file}.webp`)), file);
  const readme = read('public/journey/README.md');
  assert.match(readme, /not photos of real places/, 'the journey README says the textures are not photographs of real places');
  assert.match(read('public/journey/textures/CREDITS.txt'), /\S/, 'and their credits are kept');
  // The campaign studio still shows campaign creatives only; real site photographs stay in the marketplace.
  for (const name of ['aster', 'daybreak', 'tideline']) for (const ext of ['jpg', 'mp4'])
    assert.ok(existsSync(at(`public/experience/assets/campaigns/${name}.${ext}`)), `${name}.${ext}`);
});
