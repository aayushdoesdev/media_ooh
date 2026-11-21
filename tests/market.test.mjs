// Pure helpers behind the public marketplace: what may be said about availability, how sites
// are grouped on the map, and the perspective maths of the real-photo mockup.
// The TypeScript module is compiled in memory so the test exercises the shipped source.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = readFileSync(path.join(root, 'app/components/market/model.ts'), 'utf8');
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
const model = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`);
const quads = JSON.parse(readFileSync(path.join(root, 'app/data/photo-quads.json'), 'utf8'));
const inventory = JSON.parse(readFileSync(path.join(root, 'app/data/inventory-source.json'), 'utf8'));

const site = (overrides = {}) => ({
  id: 'inv-ADM-X-001', mediaCode: 'ADM-X-001', name: 'Test — ADM-X-001', area: 'Testpur', city: 'NAVI MUMBAI', address: 'Sector 1, Test Road',
  format: 'static', mediaType: 'Hoarding', lighting: 'front_lit', traffic: null, width: 40, height: 20, dimensionUnit: 'ft', dimensionUnitInferred: true,
  totalAreaSqft: 800, quantity: 1, resolution: null, slotSeconds: null, loopSeconds: null, lat: 19.07, lng: 73.01, coordinateStatus: 'provided',
  coordinatesVerifiedAt: null, mapMode: 'pin', mapUrl: 'https://www.google.com/maps/search/?api=1&query=19.07,73.01', elevation: null, facing: null, headingDeg: null,
  status: 'unconfirmed', availabilityVerifiedAt: null, rate: null, rateVerifiedAt: null, photos: [], blocks: [], hasSourceRecord: true, updatedAt: '2026-11-18T00:00:00.000Z', ...overrides,
});
const near = (actual, expected, tolerance = 1e-6) => assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not within ${tolerance} of ${expected}`);

test('availability is never claimed: only an administrator status or a dated block changes the label', () => {
  const unknown = model.availabilityFor(site(), '2026-12-01', '2026-12-31');
  assert.equal(unknown.state, 'unconfirmed'); assert.match(unknown.label, /unconfirmed/i);
  // No block on the chosen dates is not the same as "available".
  const noBlocks = model.availabilityFor(site({ blocks: [{ start: '2027-03-01', end: '2027-03-31', kind: 'booked' }] }), '2026-12-01', '2026-12-31');
  assert.equal(noBlocks.state, 'unconfirmed');
  const marked = model.availabilityFor(site({ status: 'available', availabilityVerifiedAt: '2026-11-18' }), '2026-12-01', '2026-12-31');
  assert.equal(marked.state, 'available'); assert.match(marked.detail, /18 Nov 2026/); assert.match(marked.detail, /enquiry confirms/i);
  const general = model.availabilityFor(site({ status: 'available' }));
  assert.equal(general.label, 'Marked available'); assert.doesNotMatch(general.detail, /Checked by/);
});

test('blocks apply only when the dates overlap, inclusive of both ends, with booked ranked first', () => {
  const blocks = [{ start: '2026-12-10', end: '2026-12-20', kind: 'hold' }, { start: '2026-12-15', end: '2026-12-18', kind: 'booked' }, { start: '2027-01-05', end: '2027-01-06', kind: 'maintenance' }];
  const listed = site({ status: 'available', blocks });
  assert.equal(model.availabilityFor(listed, '2026-12-01', '2026-12-09').state, 'available');
  assert.equal(model.availabilityFor(listed, '2026-12-01', '2026-12-10').state, 'hold');
  assert.equal(model.availabilityFor(listed, '2026-12-20', '2026-12-25').state, 'hold');
  assert.equal(model.availabilityFor(listed, '2026-12-21', '2026-12-25').state, 'available');
  const both = model.availabilityFor(listed, '2026-12-12', '2026-12-16');
  assert.equal(both.state, 'booked'); assert.equal(both.blocks.length, 2);
  assert.equal(model.availabilityFor(listed, '2027-01-06', '2027-01-10').state, 'maintenance');
  // Without chosen dates a block says nothing about the site in general.
  assert.equal(model.availabilityFor(listed).state, 'available');
  // A digital screen carries several advertisers, so "booked" is worded as booked slots.
  assert.match(model.availabilityFor(site({ format: 'digital', blocks }), '2026-12-16', '2026-12-16').label, /slots/);
});

test('dates, money and labels format predictably and keep the source wording', () => {
  assert.equal(model.daysInclusive('2026-12-08', '2027-01-07'), 31);
  assert.equal(model.addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(model.shortDate('2026-11-18'), '18 Nov 2026'); assert.equal(model.shortDate(null), ''); assert.equal(model.shortDate('not a date'), '');
  assert.equal(model.money(185000), '₹1,85,000');
  assert.equal(model.regionLabel('THANE - KALYAN'), 'Thane – Kalyan'); assert.equal(model.regionLabel('NAVI MUMBAI'), 'Navi Mumbai');
  assert.equal(model.sizeLabel(site()), '40 × 20 ft'); assert.equal(model.sizeLabel(site({ width: null })), 'Size not supplied');
  assert.equal(model.sizeLabel(site({ dimensionUnit: null })), '40 × 20');
  assert.equal(model.lightingLabel(null), 'Not supplied'); assert.equal(model.lightingLabel('front_lit'), 'Front-lit');
  assert.equal(model.faceArea(site()), 800); assert.equal(model.faceArea(site({ height: null })), null);
  assert.equal(model.sizeBand(site()), 'large'); assert.equal(model.sizeBand(site({ width: 10, height: 10 })), 'compact'); assert.equal(model.sizeBand(site({ width: null })), null);
  assert.equal(model.sitePath(site()), '/explore/ADM-X-001'); assert.equal(model.titleOf(site({ area: null })), 'Test — ADM-X-001');
});

test('search matches every typed word across name, area, region, address, code and format', () => {
  const listed = site();
  for (const query of ['', 'testpur', 'ADM-X', 'navi sector', 'hoarding test road']) assert.equal(model.matchesQuery(listed, query), true, query);
  for (const query of ['digital', 'testpur thane', 'kalyan']) assert.equal(model.matchesQuery(listed, query), false, query);
});

test('sites that share a pin form one marker; sites without a pin are left off the map', () => {
  const groups = model.groupByPin([site({ id: 'a' }), site({ id: 'b', lat: 19.0700004, lng: 73.0100004 }), site({ id: 'c', lat: 19.2, lng: 72.9, mapMode: 'address_search' }), site({ id: 'd', lat: null, lng: null })]);
  assert.equal(groups.length, 2);
  assert.deepEqual(groups[0].sites.map(item => item.id), ['a', 'b']); assert.equal(groups[0].review, false);
  assert.equal(groups[1].review, true);
  // The catalogue itself: listings at one place (a station, a bus depot) share one marker.
  const usable = inventory.sites.filter(item => !/conflict|withheld/.test(item.coordinateStatus) && item.lat != null);
  const pinned = usable.map(item => site({ id: item.mediaCode, lat: item.lat, lng: item.lng }));
  assert.equal(model.groupByPin(pinned).length, new Set(usable.map(item => `${item.lat.toFixed(5)},${item.lng.toFixed(5)}`)).size);
  assert.ok(model.groupByPin(pinned).length < pinned.length);
});

test('pin notes say exactly how far a pin can be trusted', () => {
  assert.deepEqual(model.pinNote(site()), { kind: 'catalogue', text: 'Source map pin, unverified' });
  assert.equal(model.pinNote(site({ coordinateStatus: 'verified' })).kind, 'verified');
  assert.equal(model.pinNote(site({ mapMode: 'address_search' })).kind, 'review');
  assert.deepEqual(model.pinNote(site({ lat: null, lng: null, coordinateStatus: 'needs_review' })), { kind: 'missing', text: 'Map pin under review' });
  assert.equal(model.pinNote(site({ lat: null, lng: null, coordinateStatus: 'missing' })).text, 'No map pin supplied');
  near(model.distanceKm({ lat: 19.076, lng: 72.8777 }, { lat: 19.033, lng: 73.0297 }), 16.7, 0.3); // Mumbai to Navi Mumbai
});

test('the homography carries each corner of the artwork onto its marked corner, and straight lines stay straight', () => {
  const from = [[0, 0], [1000, 0], [1000, 500], [0, 500]], to = [[120, 80], [640, 40], [660, 360], [100, 330]];
  const h = model.homography(from, to);
  from.forEach(([x, y], index) => { const [u, v] = model.applyHomography(h, x, y); near(u, to[index][0], 1e-6); near(v, to[index][1], 1e-6); });
  // The centre of the artwork lands where the diagonals of the marked face cross.
  const [cx, cy] = model.applyHomography(h, 500, 250);
  const cross = (a, b, c, d) => { const t = ((a[0] - c[0]) * (c[1] - d[1]) - (a[1] - c[1]) * (c[0] - d[0])) / ((a[0] - b[0]) * (c[1] - d[1]) - (a[1] - b[1]) * (c[0] - d[0])); return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]; };
  const [dx, dy] = cross(to[0], to[2], to[1], to[3]);
  near(cx, dx, 1e-6); near(cy, dy, 1e-6);
  // Three points along the top edge of the artwork stay collinear in the photograph.
  const [a, b, c] = [0, 400, 1000].map(x => model.applyHomography(h, x, 0));
  near((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), 0, 1e-6);
  // An unsolvable set of corners is refused rather than drawn.
  assert.equal(model.homography(from, [[0, 0], [10, 10], [20, 20], [30, 30]]), null);
  assert.equal(model.cssMatrix(1000, 500, [[0, 0], [10, 10], [20, 20], [30, 30]]), null);
});

test('the CSS transform is the same mapping, written for matrix3d', () => {
  const quad = [[120, 80], [640, 40], [660, 360], [100, 330]], css = model.cssMatrix(1000, 500, quad);
  const m = css.slice(9, -1).split(',').map(Number);
  assert.equal(m.length, 16);
  // matrix3d is column-major: a point (x, y, 0, 1) maps to (m0 x + m4 y + m12, m1 x + m5 y + m13) / (m3 x + m7 y + m15).
  const apply = (x, y) => { const w = m[3] * x + m[7] * y + m[15]; return [(m[0] * x + m[4] * y + m[12]) / w, (m[1] * x + m[5] * y + m[13]) / w]; };
  [[0, 0], [1000, 0], [1000, 500], [0, 500]].forEach(([x, y], index) => { const [u, v] = apply(x, y); near(u, quad[index][0], 1e-4); near(v, quad[index][1], 1e-4); });
});

test('only a sensible four-sided face is offered for mockups', () => {
  assert.equal(model.quadIsUsable([[0.2, 0.2], [0.6, 0.25], [0.62, 0.6], [0.18, 0.55]]), true);
  assert.equal(model.quadIsUsable([[0.2, 0.2], [0.62, 0.6], [0.6, 0.25], [0.18, 0.55]]), false, 'crossed');
  assert.equal(model.quadIsUsable([[0.2, 0.2], [0.4, 0.2], [0.6, 0.2], [0.2, 0.5]]), false, 'three corners in a line');
  assert.equal(model.quadIsUsable([[0.2, 0.2], [0.6, 0.2], [0.35, 0.3], [0.2, 0.6]]), false, 'dented');
  assert.equal(model.quadIsUsable(null), false); assert.equal(model.quadIsUsable(undefined), false);
});

test('artwork shape advice: exact matches, near matches and the share that Fill would crop', () => {
  assert.equal(model.ratioLabel(16 / 9), '16 : 9'); assert.equal(model.ratioLabel(1), '1 : 1'); assert.equal(model.ratioLabel(2.5), '5 : 2'); assert.equal(model.ratioLabel(0.75), '3 : 4');
  assert.equal(model.ratioLabel(1.618), '1.62 : 1'); assert.equal(model.ratioLabel(0), '');
  assert.equal(model.ratioLabel(1080 / 1920), '9 : 16'); assert.equal(model.ratioLabel(1200 / 628), '1.91 : 1'); assert.equal(model.ratioLabel(628 / 1200), '1 : 1.91'); assert.equal(model.ratioLabel(19 / 10), '19 : 10');
  assert.deepEqual(model.artworkFit(40, 40, 1024, 512), { matches: false, face: '1 : 1', artwork: '2 : 1', croppedPercent: 50 });
  assert.equal(model.artworkFit(40, 20, 2000, 1000).matches, true);
  assert.equal(model.artworkFit(16, 9, 1920, 1100).matches, true, 'within four percent counts as a match');
  assert.equal(model.artworkFit(30, 40, 1080, 1920).croppedPercent, 25);
  assert.equal(model.artworkFit(null, 40, 100, 100), null); assert.equal(model.artworkFit(40, 40, 0, 100), null);
});

test('bundled corner marks: every photograph exists, every quad is usable, and all are labelled draft', () => {
  const entries = Object.entries(quads.photos);
  assert.equal(entries.length, 73);
  const catalogue = new Set(inventory.sites.flatMap(item => item.photos.map(photo => photo.url ?? photo.src ?? photo)));
  for (const [url, mark] of entries) {
    assert.match(url, /^\/inventory\/photos\/[a-z0-9-]+\.webp$/);
    assert.ok(readFileSync(path.join(root, 'public', url)).length > 1000, url);
    assert.equal(mark.status, 'draft', url);
    assert.equal(model.quadIsUsable(mark.quad), true, url);
    for (const [x, y] of mark.quad) assert.ok(x > 0 && x < 1 && y > 0 && y < 1, `${url} corner outside the photograph`);
    // top-left, top-right, bottom-right, bottom-left
    assert.ok(mark.quad[0][0] < mark.quad[1][0] && mark.quad[3][0] < mark.quad[2][0] && mark.quad[0][1] < mark.quad[3][1] && mark.quad[1][1] < mark.quad[2][1], `${url} corner order`);
    assert.ok(catalogue.has(url), `${url} is not a catalogue photograph`);
  }
  // The two photographs that show two different screens are deliberately not marked.
  for (const shared of ['digital-s19', 'digital-s20']) assert.equal(entries.some(([url]) => url.includes(`/${shared}.`)), false, shared);
});

// ---------------------------------------------------------------------------
// Stations and the campaign brief (v12): pure rules shared by server and browser
// ---------------------------------------------------------------------------
const load = async file => {
  const text = readFileSync(path.join(root, file), 'utf8');
  const output = ts.transpileModule(text, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
  return import(`data:text/javascript;base64,${Buffer.from(output).toString('base64')}`);
};
const stations = await load('app/lib/stations.ts');
const brief = await load('app/lib/brief.ts');

test('station names are matched however they are typed, and unknown stations are never given a line or a Marathi name', () => {
  for (const typed of ['Dadar', ' dadar ', 'DADAR STATION', 'Dadar Railway Station', 'dadar jn']) assert.equal(stations.findStation(typed)?.name, 'Dadar', typed);
  assert.equal(stations.findStation('Kalyan Junction').name, 'Kalyan');
  assert.equal(stations.findStation('Ambarnath').name, 'Ambernath');
  assert.equal(stations.findStation('Wadala').name, 'Wadala Road');
  assert.equal(stations.cleanStationName('  diva   junction '), 'Diva');
  assert.equal(stations.cleanStationName('  Virar   East '), 'Virar East');
  for (const unknown of ['Palghar', 'Dadar West Market', '', null, undefined]) assert.equal(stations.findStation(unknown), null, String(unknown));
  assert.deepEqual(stations.defaultLines('Palghar'), []);
  assert.deepEqual(stations.defaultLines('thane'), ['central', 'trans-harbour']);
  // Every directory entry has a Marathi name in Devanagari and at least one known line; no spelling leads to two stations.
  const owner = new Map();
  for (const entry of stations.STATION_DIRECTORY) {
    assert.match(entry.local, /^[ऀ-ॿ ]+$/, entry.name);
    assert.ok(entry.lines.length >= 1 && entry.lines.every(line => stations.RAIL_LINES.includes(line)), entry.name);
    for (const label of [entry.name, ...(entry.aliases ?? [])]) { const key = stations.stationKey(label); assert.ok(!owner.has(key) || owner.get(key) === entry.name, label); owner.set(key, entry.name); }
  }
  assert.deepEqual(stations.cleanLines(['port', 'western', 'metro', 'western', 7]), ['western', 'port']);
  assert.deepEqual(stations.cleanLines('western'), []);
});

test('station summaries count listings only, merge spellings, and keep enquiry-only stations apart', () => {
  const listed = [
    { station: 'Dadar', railLines: ['western', 'central'], format: 'digital' },
    { station: 'dadar station', railLines: ['western', 'central'], format: 'static' },
    { station: 'Palghar', railLines: ['western'], format: 'digital' },
    { station: 'Nowhere Halt', railLines: [], format: 'digital' },
    { station: null, railLines: [], format: 'static' },
  ];
  const summary = stations.summariseStations(listed, [{ name: 'Dadar', lines: ['western'] }, { name: 'Dronagiri', lines: ['port'] }, { name: '  ', lines: ['western'] }]);
  assert.deepEqual(summary.map(item => [item.name, item.media, item.digital, item.static, item.enquiryOnly]),
    [['Dadar', 2, 1, 1, false], ['Dronagiri', 0, 0, 0, true], ['Nowhere Halt', 1, 1, 0, false], ['Palghar', 1, 1, 0, false]]);
  assert.equal(summary[0].local, 'दादर'); assert.equal(summary.find(item => item.name === 'Palghar').local, null);
  assert.equal(stations.primaryLine(summary[0]), 'western');
  assert.equal(stations.primaryLine(summary.find(item => item.name === 'Nowhere Halt')), null);
  assert.deepEqual(stations.summariseStations([], []), []);
  // The marketplace filter lists only stations that have listings, with their counts.
  const options = model.stationOptions([site({ station: 'Panvel' }), site({ station: 'Panvel' }), site({ station: 'Dadar' }), site({ station: null })]);
  assert.deepEqual(options, [{ id: 'Dadar', label: 'Dadar', count: 1 }, { id: 'Panvel', label: 'Panvel', count: 2 }]);
  assert.equal(model.matchesQuery(site({ station: 'Panvel' }), 'panvel station'), true);
});

test('a brief is described from what was given, and the enquiry keeps one honest service label', () => {
  assert.equal(brief.serviceFor(['station']), 'station');
  assert.equal(brief.serviceFor(['unsure']), 'other');
  assert.equal(brief.serviceFor([]), 'other');
  assert.equal(brief.serviceFor(['digital', 'train']), 'several');
  assert.equal(brief.serviceFor(['unsure', 'train']), 'train');
  assert.equal(brief.compactBrief({ company: '', formats: [], audience: undefined }), null);
  assert.equal(brief.compactBrief(null), null);
  assert.deepEqual(brief.compactBrief({ company: 'Acme', formats: [], areas: 'Thane' }), { company: 'Acme', areas: 'Thane' });
  assert.deepEqual(brief.describeBrief({ formats: ['train', 'atl-btl'], budget: 'over-20l', startDate: '2027-03-01' }),
    [['Formats', 'Train media, ATL / BTL support'], ['Budget', 'Over ₹20 lakh'], ['Dates', 'From 2027-03-01']]);
  assert.deepEqual(brief.describeBrief({ endDate: '2027-03-31', objective: 'event' }), [['Objective', 'Promote an event'], ['Dates', 'Until 2027-03-31']]);
  assert.deepEqual(brief.describeBrief(null), []);
  assert.equal(brief.briefAsText({ company: 'Acme', areas: 'Thane' }), 'Company: Acme\nAreas: Thane');
  // Every choice the form offers has a label, so the inbox never shows a raw code for a current option.
  for (const [list, labels] of [[brief.BRIEF_FORMATS, brief.BRIEF_FORMAT_LABEL], [brief.BRIEF_OBJECTIVES, brief.BRIEF_OBJECTIVE_LABEL], [brief.BRIEF_BUDGETS, brief.BRIEF_BUDGET_LABEL]]) {
    for (const value of list) assert.ok(labels[value], value);
  }
});

test('v25: every listing has researched Area knowledge, and every figure names its source and date', () => {
  const knowledge = JSON.parse(readFileSync(path.join(root, 'app/data/area-knowledge.json'), 'utf8'));
  const defaults = JSON.parse(readFileSync(path.join(root, 'app/data/station-defaults.json'), 'utf8')).sites;
  assert.match(knowledge.researchedOn, /^\d{4}-\d{2}-\d{2}$/);
  assert.match(knowledge.note, /not AD Media measurements/);
  const unmapped = [];
  for (const item of inventory.sites) {
    const station = item.station ?? defaults[item.mediaCode] ?? null;
    const key = model.areaKeyFor({ format: item.format, station, area: item.area, name: item.name }, knowledge);
    if (!key) unmapped.push(`${item.mediaCode} (${item.area})`);
  }
  assert.deepEqual(unmapped, [], 'every bundled listing maps to a researched place');
  for (const [key, place] of Object.entries(knowledge.places)) {
    assert.ok(place.name && place.profile && place.audience, `${key} has a name, profile and audience`);
    for (const figure of place.traffic) {
      const source = knowledge.sources[figure.source];
      assert.ok(source, `${key}: source ${figure.source} exists`);
      assert.match(source.url ?? '', /^https:\/\//, `${key}: ${figure.source} links to its source`);
      assert.ok(['site', 'corridor'].includes(figure.scope), `${key}: figure scope is stated`);
      assert.ok(figure.value && figure.what, `${key}: figure has a value and a definition`);
    }
  }
  // Specific mappings: trains by line, station media by station, roads by area, aliases resolve.
  const keyOf = site => model.areaKeyFor({ station: null, name: '', ...site }, knowledge);
  assert.equal(keyOf({ format: 'transit', area: 'Western line' }), 'western-line');
  assert.equal(keyOf({ format: 'station', station: 'Thane', area: 'Thane station' }), 'thane');
  assert.equal(keyOf({ format: 'digital', area: 'Chunnabhati' }), 'chunabhatti');
  assert.equal(keyOf({ format: 'static', area: 'Vasai West Manikpur — opposite Hanuman Mandir towards DMart' }), 'vasai-road');
  assert.equal(keyOf({ format: 'static', area: 'Thane-Kalyan-Nashik Highway' }), 'mumbai-nashik-highway');
  assert.equal(keyOf({ format: 'static', area: 'Nowhere Nagar' }), null);
});
