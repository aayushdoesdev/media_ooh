// v35: Instant's campaign planner and conversation tools (instant-ai). These tests guard what the planner and the
// panel promise: a plan stays within the monthly budget and is made of catalogue listings only, each with a reason;
// a rate per board counts every board, a rate on request is never counted as free; nothing is invented (every figure
// is the catalogue's or a sum or product of its values, and the place figures are the area research's, with source);
// "near me" orders listings with a usable map pin by distance and the position never leaves the page; the refinement
// chips and follow-ups change the last request in a stated way; the AI agent is asked first and search mode answers
// when it does not; and the static copy's SENDS switch is there exactly once. v36 adds the example briefs, the honest
// stretch, the budget bar, the map and the planning time. The TypeScript modules are bundled in memory, so the tests
// run the shipped source.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const at = file => path.join(root, file);
const read = file => readFileSync(at(file), 'utf8');
/** A source file without its comments, for checks on what it says to visitors. */
const code = file => read(file).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
const bundle = async file => {
  const out = await build({ entryPoints: [at(file)], bundle: true, format: 'esm', platform: 'neutral', mainFields: ['module', 'main'], write: false, logLevel: 'silent' });
  return import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`);
};
const planner = await bundle('app/components/instant/planner.ts');
const places = await bundle('app/components/instant/places.ts');
const search = await bundle('app/components/instant/search.ts');
const converse = await bundle('app/components/instant/converse.ts');
const enquiries = await bundle('app/lib/enquiries.ts');
const model = await bundle('app/components/market/model.ts');
const knowledge = JSON.parse(read('app/data/area-knowledge.json'));

const sheet = (rateBasis, extra = {}) => ({ asOf: '2026-11-19', rateBasis, availabilityRaw: 'Immediate', availableFrom: null, availabilityNote: null, components: [], note: null, trains: null, sheetCode: null, ...extra });
const site = (overrides = {}) => ({
  id: 'inv-X', mediaCode: 'ADM-X-001', name: 'Test', area: 'Testpur', city: 'MUMBAI', address: 'Test Road', format: 'static', mediaType: 'Hoarding', lighting: null, traffic: null,
  width: 40, height: 20, dimensionUnit: 'ft', dimensionUnitInferred: false, totalAreaSqft: 800, quantity: 1, resolution: null, slotSeconds: null, loopSeconds: null,
  lat: null, lng: null, coordinateStatus: 'missing', coordinatesVerifiedAt: null, mapMode: 'none', mapUrl: null, elevation: null, facing: null, headingDeg: null,
  status: 'available', availabilityVerifiedAt: '2026-11-19', rate: null, rateVerifiedAt: '2026-11-19', station: null, railLines: [], stationSource: null, photos: [], blocks: [], hasSourceRecord: true,
  updatedAt: '2026-11-19T00:00:00.000Z', sheet: sheet('per month'), ...overrides,
});
const photo = [{ url: '/p.webp', caption: '' }];
const pin = (lat, lng, status = 'provided') => ({ lat, lng, coordinateStatus: status, mapMode: 'pin' });
// A small catalogue with every case the planner must handle: monthly rates, rates per board (with and without a board
// count), a package rate, a rate on request, booked and under-maintenance listings, pins that can and cannot be used.
const catalogue = [
  site({ id: 'thane-screen', mediaCode: 'ADM-TH-001', area: 'Thane', station: 'Thane', city: 'THANE - KALYAN', format: 'digital', rate: 150000, slotSeconds: 10, loopSeconds: 60, photos: photo, ...pin(19.186, 72.975) }),
  site({ id: 'thane-boards', mediaCode: 'STN-TNA-001', area: 'Thane station · Platform boards', station: 'Thane', city: 'THANE - KALYAN', format: 'station', rate: 10000, quantity: 50, width: 8, height: 3, sheet: sheet('per board, per month'), photos: photo, ...pin(19.1863, 72.9758, 'station') }),
  site({ id: 'thane-station-hoarding', mediaCode: 'STN-TNA-004', area: 'Thane station · Station hoarding', station: 'Thane', city: 'THANE - KALYAN', format: 'station', rate: 35000, quantity: 2, sheet: sheet('per board, per month'), photos: photo, ...pin(19.1866, 72.9752, 'station') }),
  site({ id: 'thane-shelter', mediaCode: 'TH-BQS-001', area: 'Thane station west · Bus shelter (BQS)', station: 'Thane', city: 'THANE - KALYAN', format: 'street', rate: 65000, photos: photo, ...pin(19.1869, 72.9755) }),
  site({ id: 'thane-promotion', mediaCode: 'PA-THA-001', area: 'Thane station · Promotion space', station: 'Thane', city: 'THANE - KALYAN', format: 'activation', rate: 15000, mapMode: 'address_search', lat: 19.19, lng: 72.97, coordinateStatus: 'provided' }),
  site({ id: 'kalyan-hoarding', mediaCode: 'ADM-KL-009', area: 'Kalyan', station: 'Kalyan', city: 'THANE - KALYAN', format: 'static', rate: 150000, photos: photo, ...pin(19.235, 73.13) }),
  site({ id: 'kalyan-boards', mediaCode: 'STN-KYN-009', area: 'Kalyan station · Platform boards', station: 'Kalyan', city: 'THANE - KALYAN', format: 'station', rate: 14000, quantity: null, sheet: sheet('per board, per month'), photos: photo }),
  site({ id: 'kalyan-screen-booked', mediaCode: 'ADM-KL-016', area: 'Kalyan', station: 'Kalyan', city: 'THANE - KALYAN', format: 'digital', rate: 110000, status: 'booked', photos: photo, ...pin(19.2352, 73.1302) }),
  site({ id: 'dombivli-maintenance', mediaCode: 'ADM-DV-009', area: 'Dombivli', station: 'Dombivli', city: 'THANE - KALYAN', format: 'static', rate: 60000, status: 'maintenance', photos: photo }),
  site({ id: 'vashi-hoarding', mediaCode: 'ADM-VS-001', area: 'Vashi', city: 'NAVI MUMBAI', format: 'static', rate: 650000, photos: photo, ...pin(19.077, 72.999) }),
  site({ id: 'vashi-screen', mediaCode: 'ADM-VS-002', area: 'Vashi', city: 'NAVI MUMBAI', format: 'digital', rate: null, rateVerifiedAt: null, photos: photo, ...pin(19.0772, 72.9988) }),
  site({ id: 'airoli-boards', mediaCode: 'STN-AR-002', area: 'Airoli station · Platform exit boards', station: 'Airoli', city: 'NAVI MUMBAI', format: 'station', rate: 6000, quantity: 8, sheet: sheet('per board, per month'), photos: photo, ...pin(19.158, 72.999, 'station') }),
  site({ id: 'dadar-screen', mediaCode: 'ADM-MUM-006', area: 'Dadar', station: 'Dadar', city: 'MUMBAI', format: 'digital', rate: 150000, slotSeconds: 10, loopSeconds: 60, photos: photo, ...pin(19.018, 72.843) }),
  site({ id: 'borivali-package', mediaCode: 'FOB-BVI-001', area: 'Borivali station · FOB boards', station: 'Borivali', city: 'MUMBAI', format: 'station', rate: 350000, quantity: 42, sheet: sheet('per month, for the FOB package'), photos: photo, ...pin(19.229, 72.857, 'station') }),
  site({ id: 'central-trains', mediaCode: 'TRA-CEN-001', area: 'Central Line · Train Route Map', city: 'MUMBAI', format: 'transit', rate: 15000, quantity: 88 }),
  site({ id: 'andheri-promotion', mediaCode: 'PA-ADH-001', area: 'Andheri station · Promotion space', station: 'Andheri', city: 'MUMBAI', format: 'activation', rate: 20000, status: 'unconfirmed', availabilityVerifiedAt: null }),
];
const base = { brief: '', goal: 'launch', areas: [], near: null, budget: 300000, duration: { count: 1, unit: 'month' }, formats: [] };
const plan = (input = {}, options = {}) => planner.buildPlan({ ...base, ...input }, catalogue, options, knowledge);
const sum = picks => picks.reduce((total, pick) => total + pick.cost.monthly, 0);
const thane = { kind: 'station', value: 'Thane' };

test('a listing’s monthly cost is its sheet rate: per board counts every board, on request is never counted', () => {
  const byId = id => catalogue.find(item => item.id === id);
  assert.deepEqual(planner.costOf(byId('thane-screen')), { monthly: 150000, kind: 'month', boards: 1, perBoard: null });
  assert.deepEqual(planner.costOf(byId('thane-boards')), { monthly: 500000, kind: 'boards', boards: 50, perBoard: 10000 }, '50 boards × ₹10,000');
  assert.equal(planner.costOf(byId('borivali-package')).monthly, 350000, 'a package rate is the package’s, not per board');
  assert.equal(planner.costOf(byId('borivali-package')).kind, 'package');
  assert.equal(planner.costOf(byId('kalyan-boards')), null, 'per board with no board count cannot be counted');
  assert.equal(planner.costOf(byId('vashi-screen')), null, 'no rate is not a rate of zero');
  assert.equal(planner.costWords(planner.costOf(byId('airoli-boards'))), '₹48,000 a month: 8 boards × ₹6,000');
  assert.equal(planner.costWords(planner.costOf(byId('borivali-package'))), '₹3,50,000 a month for the package');
  // Rates are monthly: a campaign is counted in whole months, never less.
  assert.deepEqual([{ count: 1, unit: 'week' }, { count: 2, unit: 'week' }, { count: 6, unit: 'week' }, { count: 3, unit: 'month' }].map(planner.monthsFor), [1, 1, 2, 3]);
});

test('every plan stays within the monthly budget and is made of catalogue listings, each with a reason', () => {
  const areaSets = [[], [thane], [{ kind: 'region', value: 'NAVI MUMBAI' }], [{ kind: 'region', value: 'MUMBAI' }, { kind: 'station', value: 'Kalyan' }]];
  const formatSets = [[], ['static'], ['station', 'digital'], ['activation', 'street', 'transit']];
  let plans = 0;
  for (const budget of planner.BUDGET_STOPS) for (const areas of areaSets) for (const formats of formatSets) for (const goal of planner.GOALS.map(item => item.id)) {
    const duration = planner.DURATION_STOPS[(plans * 7) % planner.DURATION_STOPS.length], result = plan({ budget, areas, formats, goal, duration });
    plans++;
    assert.ok(result.monthly <= budget, `${budget}: ${result.monthly} is within the budget`);
    assert.equal(result.monthly, sum(result.picks)); assert.equal(result.left, budget - result.monthly);
    assert.equal(result.months, planner.monthsFor(duration)); assert.equal(result.total, result.monthly * result.months);
    assert.ok(result.picks.length <= planner.MAX_PICKS);
    assert.equal(new Set(result.picks.map(pick => pick.site.id)).size, result.picks.length, 'no listing twice');
    for (const pick of result.picks) {
      assert.ok(catalogue.includes(pick.site), 'a pick is a catalogue listing, as the catalogue has it');
      assert.ok(pick.site.status !== 'booked' && pick.site.status !== 'maintenance', 'never a booked listing, nor one under maintenance');
      assert.deepEqual(pick.cost, planner.costOf(pick.site), 'its cost is the sheet’s');
      assert.ok(pick.why.length > 0 && pick.why.every(reason => typeof reason === 'string' && reason.length > 3), 'each pick says why');
      if (formats.length) assert.ok(formats.includes(pick.site.format), 'only the media asked for');
      if (areas.length) assert.ok(areas.some(area => area.kind === 'station' ? pick.site.station === area.value : pick.site.city === area.value), 'only the places asked for');
    }
    for (const ask of result.ask) {
      assert.ok(!result.picks.some(pick => pick.site.id === ask.site.id), 'a listing to ask about is never also counted');
      assert.ok(['on-request', 'boards-unlisted', 'boards-over'].includes(ask.reason));
      if (ask.reason === 'on-request') assert.equal(ask.site.rate, null);
    }
  }
  assert.ok(plans > 1000, `${plans} plans checked`);
});

test('the greedy pick is the stated one: best first, a new kind of media or place each time, no single site eating the budget', () => {
  const launch = plan({ budget: 500000 });
  assert.ok(launch.picks.length >= 5, 'five or more listings for ₹5 lakh');
  const kinds = launch.picks.map(pick => pick.site.format);
  assert.ok(new Set(kinds.slice(0, 3)).size === 3, `the first three are three kinds of media (${kinds.join(', ')})`);
  assert.equal(launch.picks[0].site.photos.length > 0, true, 'photographed listings come first');
  // A rate on request and a set of boards over the budget are listed apart, with figures from the sheet.
  const thanePlan = plan({ areas: [thane], budget: 100000, goal: 'footfall' });
  const boards = thanePlan.ask.find(item => item.site.id === 'thane-boards');
  assert.ok(boards, 'the 50 boards are worth asking about');
  assert.equal(boards.reason, 'boards-over');
  // v36: shorter notes (the "Ask about" heading says once that these are not in the totals).
  assert.equal(boards.note, '₹10,000 a month per board × 50 boards = ₹5,00,000 a month, over your budget. Ask about fewer boards.');
  const kalyan = plan({ areas: [{ kind: 'station', value: 'Kalyan' }] });
  assert.equal(kalyan.ask.find(item => item.site.id === 'kalyan-boards')?.reason, 'boards-unlisted');
  const navi = plan({ areas: [{ kind: 'region', value: 'NAVI MUMBAI' }], budget: 750000 });
  assert.equal(navi.ask.find(item => item.site.id === 'vashi-screen')?.reason, 'on-request');
  assert.ok(!navi.picks.some(pick => pick.site.id === 'vashi-screen'));
  // The plan explains itself in the same terms, and promises no reach.
  const steps = planner.planSteps(launch, base).join(' ');
  for (const words of ['not booked', 'photographed', 'published daily figure', 'a new kind of media or place', 'never counted as free']) assert.ok(steps.includes(words), `the steps say: ${words}`);
});

test('nothing fits: the plan is empty and says what would fit', () => {
  const none = plan({ areas: [thane], formats: ['static'] });
  assert.deepEqual([none.picks.length, none.considered], [0, 0], 'no hoarding is listed at Thane station');
  const small = plan({ areas: [{ kind: 'region', value: 'NAVI MUMBAI' }], formats: ['static'], budget: 25000 });
  assert.equal(small.picks.length, 0); assert.equal(small.cheapest, 650000, 'the lowest monthly cost is the catalogue’s');
  assert.equal(small.monthly, 0); assert.equal(small.total, 0);
  const page = read('app/components/instant/CampaignPlanner.tsx');
  assert.match(page, /Nothing fits \$\{money\(plan\.budget\)\} a month/);
  assert.match(page, /Widen the area or raise the budget/);
});

test('swap, remove and fill keep the budget and the visitor’s choices', () => {
  const input = { ...base, budget: 300000 }, first = plan();
  const target = first.picks[0].site.id, swapped = planner.swapPick(first, target, input, catalogue, knowledge);
  assert.ok(!swapped.picks.some(pick => pick.site.id === target), 'the swapped listing is out');
  assert.ok(swapped.excluded.includes(target)); assert.ok(swapped.monthly <= input.budget);
  assert.match(swapped.notice, /^Swapped |^Nothing else fits/);
  for (const pick of first.picks.slice(1)) assert.ok(swapped.picks.some(item => item.site.id === pick.site.id) || swapped.notice.startsWith('Nothing'), 'the other picks stay');
  const removed = planner.removePick(swapped, swapped.picks[0].site.id, input, catalogue, knowledge);
  assert.equal(removed.picks.length, swapped.picks.length - 1); assert.match(removed.notice, /^Removed .+ of your monthly budget is free\.$/);
  const filled = planner.fillPlan(removed, input, catalogue, knowledge);
  assert.ok(filled.monthly <= input.budget);
  for (const id of removed.excluded) assert.ok(!filled.picks.some(pick => pick.site.id === id), 'what the visitor took out stays out');
});

test('no invented values: the text, the quote request and the place figures come from the catalogue and the research', () => {
  const input = { ...base, brief: 'Diwali offer for our new café in Vashi', goal: 'offer', budget: 500000, duration: { count: 6, unit: 'week' }, near: { lat: 19.0771, lng: 72.9986 } };
  const result = planner.buildPlan(input, catalogue, {}, knowledge), text = planner.planAsText(result, input);
  for (const pick of result.picks) assert.ok(text.includes(`${pick.site.mediaCode}, ${model.titleOf(pick.site)}: ${planner.costWords(pick.cost)}`), `${pick.site.mediaCode} with its sheet cost`);
  assert.ok(text.includes(`Monthly subtotal: ${model.money(result.monthly)}. For 2 months: ${model.money(result.total)}.`), '6 weeks are counted as 2 months');
  assert.doesNotMatch(text, /reach|impression|audience|19\.07|72\.99/i, 'no reach figure, and the visitor’s position is not in it');
  // The quote request passes the server's own checks.
  const body = planner.quoteRequest(result, input, { name: 'Kabir Shah', phone: '+91 98200 00000', email: 'kabir@example.com', company: 'Kabir Cafe' }, { privacyConsent: true, website: '' });
  const saved = enquiries.enquiryInput.parse(body);
  assert.equal(saved.brief.objective, 'offer'); assert.equal(saved.brief.budget, '5l-20l', '₹5 lakh × 2 months');
  assert.ok(enquiries.enquiryServices.includes(saved.service)); assert.ok(saved.message.length >= 20 && saved.message.length <= 3000);
  assert.doesNotMatch(JSON.stringify(body), /19\.07|72\.99/, 'the position is never sent');
  assert.equal(enquiries.enquiryInput.safeParse({ ...body, website: 'spam' }).success, false, 'the honeypot still works');
  // Place figures are the research's own, with publisher and date; nothing is added up.
  const listed = places.placesOf(catalogue.slice(0, 6), knowledge), thaneFact = listed.find(place => place.key === 'thane');
  assert.equal(thaneFact.figure.value, knowledge.places.thane.traffic.find(item => item.scope === 'site').value);
  assert.equal(thaneFact.figure.publisher, knowledge.sources[knowledge.places.thane.traffic[0].source].publisher);
  assert.match(places.figureText(thaneFact.figure), /^6 lakh\+ passengers a day \(Swarajya, May 2026\)$/);
  for (const place of places.placesOf(catalogue, knowledge)) if (place.figure) assert.ok(knowledge.places[place.key].traffic.some(item => item.value === place.figure.value), `${place.name}: a researched figure`);
  const facts = Object.fromEntries(places.listingFacts(catalogue[0], knowledge));
  assert.equal(facts.Rate, '₹1,50,000 a month. AD Media’s sheet, 19 Nov 2026'); assert.equal(facts.Plays, '10 s slot every 60 s');
  assert.equal(places.rateSource(site({ rate: 1000, rateVerifiedAt: null })), 'Rate not verified', 'an unverified rate says so');
  for (const file of ['app/components/instant/CampaignPlanner.tsx', 'app/components/instant/planner.ts', 'app/components/instant/InstantPanel.tsx'])
    assert.doesNotMatch(code(file), /\b(reach|impressions?|audience size)\b/i, `${file}: no reach or impressions`);
});

test('near me: listings with a usable pin, nearest first; the position stays in the page', () => {
  const near = { lat: 19.1868, lng: 72.9756 };
  const nearPlan = plan({ near, budget: 750000 });
  assert.ok(nearPlan.picks.length > 0);
  for (const pick of nearPlan.picks) { assert.ok(search.usablePin(pick.site)); assert.ok(pick.distance <= planner.NEAR_KM); assert.match(pick.why[0], /from you$/); }
  assert.ok(!nearPlan.picks.some(pick => pick.site.id === 'thane-promotion'), 'a pin under review is not used for distance');
  const answer = search.answerFor({ ...search.understand('screens and hoardings near me', catalogue), near, sort: 'near' }, catalogue, 10);
  const distances = answer.picks.map(pick => pick.distance);
  assert.deepEqual(distances, [...distances].sort((a, b) => a - b), 'nearest first');
  assert.ok(answer.picks.every(pick => search.usablePin(pick.site) && pick.site.status !== 'booked'));
  assert.match(answer.said, /^Nearest first/); assert.match(answer.said, /your position stays in this page/);
  assert.equal(search.distanceLabel(.42), '400 m'); assert.equal(search.distanceLabel(2.36), '2.4 km'); assert.equal(search.distanceLabel(14.2), '14 km');
  for (const file of ['app/components/instant/CampaignPlanner.tsx', 'app/components/instant/InstantPanel.tsx', 'app/components/instant/planner.ts', 'app/components/instant/converse.ts']) {
    assert.doesNotMatch(read(file), /localStorage|sessionStorage|indexedDB/, `${file}: the position is not stored`);
    assert.doesNotMatch(read(file), /inert=\{/, `${file}: no inert={…} (React 18 in the static copy ignores it)`);
  }
  assert.match(read('app/components/instant/CampaignPlanner.tsx'), /navigator\.geolocation\.getCurrentPosition/, 'asked for only through the browser, on a tap');
});

test('refinements and follow-ups change the last request in a stated way', () => {
  const sites = catalogue, first = search.answer('digital screens in Mumbai and Thane', sites);
  const cheaper = search.refine(first, 'cheaper');
  assert.ok(cheaper.budget < Math.max(...first.picks.map(pick => pick.site.rate ?? 0)), 'cheaper than what was shown');
  assert.equal(cheaper.capped, true); assert.equal(cheaper.sort, 'cheap');
  assert.ok(!cheaper.kept.some(part => /up to/.test(part)), 'the changed budget is not called kept');
  assert.equal(search.roundBelow(110000), 100000); assert.equal(search.roundBelow(150000), 120000); assert.equal(search.roundBelow(80000), 75000);
  const bigger = search.refine(first, 'bigger');
  assert.ok(bigger.minArea > 0); assert.ok(search.answerFor(bigger, sites).picks.every(pick => model.faceArea(pick.site) > bigger.minArea));
  assert.deepEqual(search.refine(first, 'digital').formats, ['digital']);
  assert.ok(search.refine(search.answer('hoardings in Kalyan', sites), 'stations').formats.includes('station'));
  const near = search.refine(first, 'near', { lat: 19.2, lng: 72.97 });
  assert.equal(near.sort, 'near'); assert.ok(near.near);
  // Typed follow-ups keep what they do not change; a new occasion or a long sentence starts again.
  const q = search.understand('hoardings in Kalyan under 2 lakh', sites);
  assert.deepEqual(search.followUp(q, 'only digital', sites).formats, ['digital']);
  assert.deepEqual(search.followUp(q, 'only digital', sites).places, ['kalyan']);
  assert.equal(search.followUp(q, 'under 1 lakh', sites).budget, 100000);
  assert.deepEqual(search.followUp(q, 'what about Thane', sites).places, ['thane']);
  assert.deepEqual(search.followUp(q, 'add Thane too', sites).places, ['kalyan', 'thane']);
  assert.equal(search.followUp(q, 'a birthday wish for Riya on a screen', sites).template, 'birthday', 'a new occasion is a new request');
  assert.deepEqual(search.followUp(q, 'what about Thane', sites).kept, ['hoarding', 'up to ₹2,00,000 a month']);
  assert.equal(search.refinementIn('Cheaper'), 'cheaper'); assert.equal(search.refinementIn('show me bigger ones'), 'bigger'); assert.equal(search.refinementIn('near me'), 'near');
  assert.equal(search.refinementIn('hoardings near Thane station please, under 2 lakh a month'), null);
  // A request in words reads back to the same request (for links).
  const again = search.understand(search.queryAsText(cheaper), sites);
  assert.deepEqual([again.formats, again.places, again.budget], [cheaper.formats, cheaper.places, cheaper.budget]);
  // Mumbai is not Navi Mumbai.
  assert.ok(search.answer('digital screens in Mumbai', sites).picks.every(pick => pick.site.city === 'MUMBAI'));
  // A media code asks about that listing.
  const asked = search.answer('tell me about adm-th-001', sites);
  assert.deepEqual(asked.picks.map(pick => pick.site.id), ['thane-screen']); assert.match(asked.said, /^Thane \(ADM-TH-001\)/);
});

test('the AI agent is asked first; search mode answers when it does not, and unknown codes are dropped', async () => {
  const sites = catalogue, history = [];
  const off = await converse.respond({ text: 'hoardings in Kalyan', history, sites, ask: async () => null });
  assert.equal(off.by, 'search'); assert.deepEqual(off.picks.map(pick => pick.site.id), ['kalyan-hoarding']);
  const broken = await converse.respond({ text: 'hoardings in Kalyan', history, sites, ask: async () => { throw new Error('down'); } });
  assert.equal(broken.by, 'search', 'an error falls back to search mode');
  let aborted = false;
  const slow = await converse.respond({ text: 'hoardings in Kalyan', history, sites, wait: 30, ask: (_turns, { signal }) => { signal.addEventListener('abort', () => { aborted = true; }); return new Promise(done => setTimeout(() => done({ said: 'late', picks: [] }), 300)); } });
  assert.equal(slow.by, 'search', 'a slow agent falls back to search mode'); assert.equal(aborted, true, 'and its request is called off');
  assert.equal(off.asked, true, 'the agent was asked first');
  let turns = null;
  const on = await converse.respond({ text: 'screens near stations', history: [{ text: 'hello', result: off }], sites, ask: async given => { turns = given; return { said: 'Two screens at busy stations.', picks: [{ code: 'ADM-TH-001', why: ['At Thane station'] }, { code: 'ADM-NOPE-999', why: ['invented'] }, { code: 'ADM-KL-016', why: ['booked'] }, { code: 'adm-mum-006', why: [42, 'At Dadar station'] }], followUps: ['Only digital', 7] }; } });
  assert.equal(on.by, 'agent');
  assert.deepEqual(on.picks.map(pick => pick.site.id), ['thane-screen', 'dadar-screen'], 'only catalogue listings that are not booked');
  assert.equal(on.dropped, 2); assert.deepEqual(on.picks[1].why, ['At Dadar station']); assert.deepEqual(on.followUps, ['Only digital']);
  assert.ok(on.picks.every(pick => sites.includes(pick.site)), 'the listing is the catalogue’s own object, with its own rate and photos');
  assert.deepEqual(turns.map(turn => turn.role), ['user', 'assistant', 'user']); assert.equal(turns.at(-1).text, 'screens near stations');
  assert.deepEqual(turns[1].codes, ['ADM-KL-009'], 'an answer goes back with the codes it showed, so "the second one" can be followed');
  // "Near me" never goes to the agent.
  let asked = false;
  const near = await converse.respond({ text: 'Near me', chip: 'near', history: [{ text: 'hoardings', result: off }], sites, near: { lat: 19.18, lng: 72.97 }, ask: async () => { asked = true; return { said: 'x', picks: [] }; } });
  assert.equal(asked, false, 'the position is never sent'); assert.equal(near.by, 'search'); assert.equal(near.asked, false); assert.equal(near.query.sort, 'near');
  assert.match(read('app/components/instant/InstantPanel.tsx'), /“Near me” is answered in this page, so your position is not sent anywhere\./, 'and the panel says so');
  // The panel says which mode answered, and only calls the agent through agent.ts.
  const panel = read('app/components/instant/InstantPanel.tsx');
  assert.match(panel, /import \{ agentAvailable, askAgent \} from '\.\/agent';/);
  assert.match(panel, /mode\.by === 'agent'\s*\n?\s*\? <><strong>AI agent\.<\/strong>/);
  assert.match(panel, /<strong>Search mode\.<\/strong>/); assert.match(panel, /result\.by === 'agent' \? 'AI agent' : 'Search mode'/);
  assert.doesNotMatch(read('app/components/instant/converse.ts'), /fetch\(/, 'no network of its own: agent.ts is the only door');
  // Voice input: a notice before the first listen of a page view, then it stops with the panel or a hidden page.
  assert.match(panel, /start: \(\) => \{ if \(voiceNoticeSeen\) listen\(\); else \{ setProblem\(''\); setAsking\(true\); \} \}/, 'the first tap shows the notice instead of listening');
  assert.match(panel, /may send the audio to its maker \(Google in Chrome, Apple in Safari\)\. This website does not receive the audio/);
  assert.match(panel, /aria-describedby=\{voice\.asking \|\| voice\.listening \|\| voice\.problem \? 'in-voice-note' : 'in-voice-desc'\}/, 'the description is a visible note, not only a title');
  assert.match(panel, /dialog\.addEventListener\('close', haltVoice\)/, 'closing the panel (Close, Escape, outside) stops listening');
  assert.match(panel, /addEventListener\('visibilitychange', hidden\)/, 'a hidden page stops listening');
  assert.doesNotMatch(panel, /onend = \(\) => \{[^}]*start\(\)/, 'it never restarts by itself');
});

test('the planner sends a request, not a booking, behind one SENDS switch, and opens from anywhere', () => {
  const page = read('app/components/instant/CampaignPlanner.tsx');
  assert.equal((page.match(/const SENDS = true;/g) || []).length, 1, 'one switch for the static copy to turn off');
  assert.match(page, /fetch\('\/api\/enquiries'/); assert.match(page, /quoteRequest\(plan, input, contact/);
  for (const field of ['name="privacyConsent" type="checkbox" required', 'name="website" type="text" tabIndex={-1}']) assert.ok(page.includes(field), `${field} is in the form`);
  assert.match(page, /'Request a quote'/); assert.doesNotMatch(page, />\s*Book (now|this plan|the plan)/i, 'no button books anything');
  assert.match(page, /Not a booking: AD Media confirms availability and the price\./);
  assert.match(page, /export \{ openPlanner \} from '\.\/plan-link';/);
  assert.match(page, /new URLSearchParams\(location\.search\)\.get\('plan'\)/, 'one line for the static copy to rewrite');
  const link = read('app/components/instant/plan-link.ts');
  assert.match(link, /export const PLAN_EVENT = 'ad-plan-campaign';/);
  assert.match(link, /location\.assign\(plannerAddress\(clean\)\);/);
  assert.match(read('app/components/instant/InstantPanel.tsx'), /openPlanner\(queryAsText\(query\)\)/, '“Plan this as a campaign” carries the request');
  // How long, from the words: a number right before the unit; "1.5 lakh a month" is a rate, not a duration.
  assert.deepEqual(planner.durationIn('New gym in Kharghar, around 1.5 lakh a month for 3 months'), { count: 3, unit: 'month' });
  assert.deepEqual(planner.durationIn('a six-week launch'), { count: 6, unit: 'week' });
  assert.deepEqual(planner.durationIn('for a month'), { count: 1, unit: 'month' });
  assert.equal(planner.durationIn('2 lakh a month, monthly'), null);
  assert.deepEqual(planner.durationIn('20 weeks'), { count: 5, unit: 'month' });
  assert.deepEqual(planner.durationStops({ count: 6, unit: 'week' }).map(planner.durationLabel).slice(0, 5), ['1 week', '2 weeks', '3 weeks', '1 month', '6 weeks']);
  assert.equal(planner.monthsFor({ count: 6, unit: 'week' }), 2);
  const prefill = planner.prefillFrom('Diwali offer for our new café in Vashi, hoardings under 2 lakh', catalogue);
  assert.deepEqual([prefill.goal, prefill.budget, prefill.formats], ['offer', 200000, ['static']]);
  assert.deepEqual(prefill.areas, [{ kind: 'region', value: 'NAVI MUMBAI' }]);
  assert.deepEqual(planner.prefillFrom('Launch at Thane station', catalogue).areas, [thane]);
  // "near Thane station" is a place, not a request for station media; "Thane station media" is both.
  assert.deepEqual(planner.prefillFrom('Launch of a project near Thane station, 5 lakh a month', catalogue).formats, []);
  assert.deepEqual(search.understand('screens near Thane station', catalogue).formats, ['digital']);
  assert.deepEqual(search.understand('Thane station media', catalogue).formats, ['station']);
  assert.deepEqual(search.understand('station media at Kalyan', catalogue).formats, ['station']);
  assert.equal(planner.exploreSelection(catalogue.slice(0, 2)), '/explore?region=THANE+-+KALYAN&view=map');
});

test('v35 review: a budget written as "50,000 a month" (or with ₹, Rs, lakh or k) is read; the planner says when it assumed one', () => {
  assert.equal(search.budgetIn('Cafe opening in Thane, 50,000 a month'), 50000);
  assert.equal(search.budgetIn('₹1,50,000'), 150000);
  assert.equal(search.budgetIn('1.5 lakh'), 150000);
  assert.equal(search.budgetIn('50k'), 50000);
  assert.equal(search.budgetIn('Rs 75,000 per month'), 75000);
  assert.equal(search.budgetIn('80000 pm for 3 months'), 80000);
  assert.equal(search.budgetIn('screens in Vashi, 60000/month'), 60000);
  assert.equal(search.budgetIn('monthly 90,000 in Kalyan'), 90000);
  assert.equal(search.budgetIn('for 3 months in Thane'), null, 'a duration is not a budget');
  assert.equal(search.budgetIn('a 10 second slot on the 14th'), null, 'a bare number is not a budget');
  assert.equal(search.budgetIn('our 2026 launch in Thane'), null, 'a year is not a budget');
  assert.equal(planner.prefillFrom('Cafe opening in Thane, 50,000 a month', catalogue).budget, 50000);
  const view = read('app/components/instant/CampaignPlanner.tsx');
  // v36: the answers sit beside the plan (behind Edit on a phone), not in numbered steps, so the note names the control,
  // and the name is a button that opens the answers and puts the focus on the budget.
  assert.match(view, /No budget in your words, so this plan uses \{money\(plan\.budget\)\} a month\. Change it under <button type="button" className="in-inline" onClick=\{onEditBudget\}>Monthly budget<\/button>\./);
  assert.match(view, /<label className="in-plan-label" htmlFor=\{`\$\{id\}-budget`\}>Monthly budget<\/label>/, 'the control has that name');
  assert.match(view, /setAssumed\(!given\)/, 'the note shows only when the words had no budget');
});

test('v36: example briefs plan at once from the catalogue; the starting plan and the phone line say what is assumed', () => {
  assert.ok(planner.PRESETS.length >= 3 && planner.PRESETS.length <= 4, 'three or four examples');
  for (const preset of planner.PRESETS) {
    const input = { ...base, ...preset }, result = planner.buildPlan(input, catalogue, {}, knowledge);
    assert.ok(result.picks.length > 0, `${preset.id}: the example gives a plan`);
    assert.ok(result.monthly <= preset.budget, `${preset.id}: within its budget`);
    assert.ok(planner.BUDGET_STOPS.includes(preset.budget), `${preset.id}: its budget is a stop on the slider`);
    for (const area of preset.areas) assert.ok(catalogue.some(item => area.kind === 'region' ? item.city === area.value : item.station === area.value), `${preset.id}: ${area.value} is a catalogue place`);
    for (const format of preset.formats) assert.ok(planner.PLAN_FORMATS.includes(format), `${preset.id}: ${format} is a media type`);
  }
  assert.equal(planner.answersLine(base), '₹3 lakh a month · 1 month · All areas · Instant chooses');
  assert.equal(planner.answersLine({ ...base, areas: [thane], formats: ['digital'] }), '₹3 lakh a month · 1 month · Thane station · Digital screens');
  assert.equal(planner.answersLine({ ...base, areas: [thane, { kind: 'region', value: 'MUMBAI' }], near: { lat: 19, lng: 73 }, formats: ['digital', 'static'] }), '₹3 lakh a month · 1 month · Near me + 2 · 2 media types');
  const view = code('app/components/instant/CampaignPlanner.tsx');
  assert.match(view, /Starting plan<span>, from the default answers\.<span className="in-plan-follows"> Change anything; the plan follows\.<\/span><\/span>/, 'the starting plan says it is made from the defaults');
  // v39 (less on the page): the planner shows no example chips (the hero above has its own examples); a brief from the
  // hero still fills every answer and plans at once (no pause), and forgets earlier removals.
  assert.doesNotMatch(view, /in-plan-presets|applyPreset/, 'no example chips in the planner');
  assert.match(view, /now\.current = true; setTouched\(true\); setExcluded\(\[\]\); setEdits\(null\); setNearScreen\(true\);/);
  // A new duration keeps the picks: rates are monthly, so only the months and the total change.
  const before = plan(), three = planner.withDuration(before, { count: 3, unit: 'month' });
  assert.equal(three.picks, before.picks); assert.equal(three.months, 3); assert.equal(three.total, before.monthly * 3);
  assert.equal(planner.withDuration(before, { count: 2, unit: 'week' }).months, 1, 'two weeks are counted as a month');
});

test('v36: the stretch is one real listing and exactly what it needs; taking it keeps the picks and leaves nothing unspent', () => {
  for (const budget of [150000, 300000]) {
    const input = { ...base, budget }, before = plan(input), stretch = planner.stretchFor(before, input, catalogue, knowledge);
    assert.ok(stretch, `${budget}: a listing is within reach`);
    assert.ok(catalogue.includes(stretch.site), 'a catalogue listing, as the catalogue has it');
    assert.ok(!before.picks.some(pick => pick.site.id === stretch.site.id), 'not one already in the plan');
    assert.equal(stretch.extra, planner.costOf(stretch.site).monthly - before.left, 'its sheet cost minus what is left, exactly');
    assert.ok(stretch.extra > 0 && stretch.extra <= planner.stretchCap(budget), 'within reach of the budget');
    assert.ok(stretch.why.length > 0, 'with its reasons');
    const taken = planner.acceptStretch(before, stretch, input, catalogue, knowledge);
    assert.equal(taken.input.budget, budget + stretch.extra, 'the budget rises by the extra and no more');
    assert.deepEqual(taken.plan.picks.map(pick => pick.site.id).sort(), [...before.picks.map(pick => pick.site.id), stretch.site.id].sort(), 'the same picks and the stretch');
    assert.equal(taken.plan.monthly, before.monthly + stretch.cost.monthly);
    assert.equal(taken.plan.left, 0, 'nothing left unspent');
    assert.match(taken.plan.notice, /^Added .+\. Your budget is now ₹[\d,]+ a month\.$/);
  }
  // A listing the visitor took out is never offered back as the stretch, nor a booked one or one under maintenance.
  const input = { ...base, budget: 300000 }, offered = planner.stretchFor(plan(input), input, catalogue, knowledge);
  const without = planner.buildPlan(input, catalogue, { exclude: [offered.site.id] }, knowledge), next = planner.stretchFor(without, input, catalogue, knowledge);
  assert.ok(!next || next.site.id !== offered.site.id, 'a removed listing stays out');
  for (const budget of planner.BUDGET_STOPS) for (const areas of [[], [{ kind: 'region', value: 'THANE - KALYAN' }]]) {
    const each = { ...base, budget, areas }, result = plan(each), stretch = planner.stretchFor(result, each, catalogue, knowledge);
    if (!stretch) continue;
    assert.ok(!['booked', 'maintenance'].includes(stretch.site.status), `${budget}: never a booked listing`);
    assert.ok(planner.costOf(stretch.site).monthly <= result.left + stretch.extra && stretch.extra <= planner.stretchCap(budget), `${budget}: it fits the budget plus the extra`);
    if (areas.length) assert.equal(stretch.site.city, 'THANE - KALYAN', 'within the areas asked for');
  }
  const tight = { ...base, areas: [thane], budget: 200000 };
  assert.equal(planner.stretchFor(plan(tight), tight, catalogue, knowledge), null, 'nothing at Thane is within reach, so none is offered');
  const none = { ...base, areas: [{ kind: 'region', value: 'NAVI MUMBAI' }], formats: ['static'], budget: 25000 };
  assert.equal(planner.stretchFor(plan(none), none, catalogue, knowledge), null, 'an empty plan gets no stretch');
  // v39 (less on the page): the planner no longer shows the stretch card; the logic above stays for the assistant.
  assert.doesNotMatch(code('app/components/instant/CampaignPlanner.tsx'), /StretchCard|more a month<\/p>/, 'no stretch card on the page');
});

test('v36: the budget bar splits the month by media type, adds up to the plan and keeps close hues apart', () => {
  for (const budget of planner.BUDGET_STOPS) {
    const result = plan({ budget }), split = planner.budgetSplit(result);
    assert.equal(split.parts.reduce((total, part) => total + part.monthly, 0), result.monthly, `${budget}: the blocks add up to the plan`);
    assert.equal(split.left, budget - result.monthly, 'the rest is shown as not spent');
    assert.equal(new Set(split.parts.map(part => part.format)).size, split.parts.length, 'one block per media type');
    assert.equal(split.parts.reduce((total, part) => total + part.count, 0), result.picks.length);
    for (const part of split.parts) assert.ok(Math.abs(part.share - part.monthly / budget) < 1e-9, 'a share of the monthly budget');
  }
  // Hoardings and bus shelters have hues too close to touch: with station media in the plan, blue goes between them.
  const fake = { budget: 250, monthly: 200, picks: [['static', 100], ['street', 90], ['station', 10]].map(([format, monthly]) => ({ site: { format }, cost: { monthly } })) };
  const split = planner.budgetSplit(fake);
  assert.deepEqual(split.parts.map(part => part.format), ['static', 'station', 'street']); assert.equal(split.separated, true);
  // One fixed hue per media type: it follows the type, never its rank.
  assert.deepEqual(Object.keys(planner.MEDIA_HUES).sort(), [...planner.PLAN_FORMATS].sort());
  assert.equal(new Set(Object.values(planner.MEDIA_HUES)).size, planner.PLAN_FORMATS.length);
});

test('v36: the map pins only usable positions, numbered as in the list, and says how far they are verified', () => {
  const result = plan({ budget: 1000000 }), { points, missing } = planner.mapPoints(result);
  assert.ok(points.length > 0); assert.equal(points.length + missing, result.picks.length);
  for (const point of points) {
    const pick = result.picks[point.number - 1];
    assert.deepEqual([point.lat, point.lng], [pick.site.lat, pick.site.lng], `${point.title}: the catalogue’s own position`);
    assert.ok(search.usablePin(pick.site), `${point.title}: a usable pin`);
  }
  result.picks.forEach((pick, index) => { if (!points.some(point => point.number === index + 1)) assert.ok(!search.usablePin(pick.site), 'only listings without a usable pin are left off'); });
  assert.equal(search.usablePin(catalogue.find(item => item.id === 'thane-promotion')), false, 'an address search is not a pin');
  const pinAt = verified => ({ lat: 19, lng: 73, number: 1, title: '', label: '', station: false, verified });
  assert.equal(planner.pinsNote([pinAt(false), pinAt(false)]), 'Map pins as supplied by AD Media; not verified.');
  assert.equal(planner.pinsNote([pinAt(true), pinAt(false)]), 'Map pins as supplied by AD Media; some are not verified.');
  assert.equal(planner.pinsNote([pinAt(true)]), 'Map pins verified by AD Media.');
  // The view frames every point and never shows less than 18 km; the scale bar is a round length.
  const one = planner.fitView([{ lat: 19.18, lng: 72.97 }], 640, 400, 50, 18);
  assert.deepEqual(one.project(19.18, 72.97), [320, 200]);
  assert.ok(one.kmPerUnit * (400 - 2 * 50) >= 18 - 1e-9, 'at least 18 km across');
  assert.equal(planner.scaleBarKm(one.kmPerUnit, 640), 10);
  const spread = planner.fitView([{ lat: 19.0, lng: 72.8 }, { lat: 19.3, lng: 73.1 }], 640, 400, 50, 18);
  for (const [lat, lng] of [[19.0, 72.8], [19.3, 73.1]]) { const [x, y] = spread.project(lat, lng); assert.ok(x > 49.99 && x < 590.01 && y > 49.99 && y < 350.01, 'inside the frame'); }
  const page = read('app/components/instant/CampaignPlanner.tsx');
  assert.equal((page.match(/const COAST_DATA = '\/journey\/data\/coast\.json';/g) || []).length, 1, 'one line for the static copy to rewrite');
  assert.match(code('app/components/instant/CampaignPlanner.tsx'), /Coast: Natural Earth\./);
  assert.match(code('app/components/instant/CampaignPlanner.tsx'), /<figcaption>\{pinsNote\(points\)\}/, 'the pins are labelled under the map');
});

test('v36: live planning: the plan follows every answer with no button, and reused scores never give a stale plan', () => {
  // The page re-plans after each change; the scores are reused while only the budget or the duration changes. A visitor's
  // run of changes, planned in turn, gives exactly the plans made from scratch (a copy of the catalogue misses the reuse).
  const steps = [
    {}, { budget: 150000 }, { budget: 150000, areas: [thane] }, { budget: 500000, areas: [thane] }, { budget: 500000, areas: [thane], goal: 'footfall' },
    { budget: 500000, formats: ['digital'] }, { budget: 500000, formats: ['digital'], brief: 'Diwali offer in Vashi' }, { budget: 75000, brief: 'Diwali offer in Vashi' },
    { budget: 75000, brief: 'Diwali offer in Vashi', near: { lat: 19.0771, lng: 72.9986 } }, {}, { duration: { count: 6, unit: 'week' } },
    // Room for one screen: the brief alone decides which, so a score reused across briefs would show.
    { budget: 150000, formats: ['digital'], brief: 'A screen in Thane' }, { budget: 150000, formats: ['digital'], brief: 'A screen in Dadar' },
    { budget: 150000, formats: ['digital'], brief: 'A screen in Dadar', goal: 'offer' }, { budget: 150000, formats: ['static'], brief: 'A screen in Dadar', goal: 'offer' },
    { budget: 150000, formats: ['static'], brief: 'A screen in Dadar', goal: 'offer', areas: [{ kind: 'region', value: 'THANE - KALYAN' }] },
    { budget: 150000, brief: 'A screen in Dadar', near: { lat: 19.0179, lng: 72.8431 } }, { budget: 150000, brief: 'A screen in Dadar', near: { lat: 19.1863, lng: 72.9757 } },
  ];
  assert.notDeepEqual(planner.buildPlan({ ...base, ...steps[11] }, [...catalogue], {}, knowledge).picks.map(pick => pick.site.id), planner.buildPlan({ ...base, ...steps[12] }, [...catalogue], {}, knowledge).picks.map(pick => pick.site.id), 'the two briefs pick different screens');
  const sameAs = (a, b) => assert.deepEqual([a.picks.map(pick => pick.site.id), a.ask.map(pick => pick.site.id), a.monthly, a.months, a.total], [b.picks.map(pick => pick.site.id), b.ask.map(pick => pick.site.id), b.monthly, b.months, b.total]);
  // First the visitor's run, in turn, on one catalogue (as the page does: each plan, then its stretch)…
  const live = steps.map(step => { const input = { ...base, ...step }, result = planner.buildPlan(input, catalogue, {}, knowledge); return { result, stretch: planner.stretchFor(result, input, catalogue, knowledge) }; });
  // …then each from scratch, on its own copy of the catalogue.
  steps.forEach((step, index) => {
    const input = { ...base, ...step }, copy = [...catalogue], result = planner.buildPlan(input, copy, {}, knowledge);
    sameAs(live[index].result, result);
    assert.equal(live[index].stretch?.site.id ?? null, planner.stretchFor(result, input, copy, knowledge)?.site.id ?? null, `step ${index}: the same stretch`);
  });
  // The same answers give the same plan, whatever was planned in between.
  sameAs(plan({ budget: 300000 }), (plan({ areas: [thane] }), plan({ budget: 300000 })));
  const view = code('app/components/instant/CampaignPlanner.tsx');
  assert.doesNotMatch(view, /Plan my campaign|Plan again/, 'no button to press first');
  assert.match(view, /const follow = \(\) => startTransition\(\(\) => \{ setPlanned\(input\); setShownTouched\(touched\); \}\);/, 'the plan follows the answers, drawn as a transition');
  assert.match(view, /const timer = window\.setTimeout\(follow, 160\);/, 'a moment after the last change');
  assert.match(view, /if \(now\.current\) \{ now\.current = false; follow\(\); return; \}/, 'at once after an example, a brief from elsewhere or the stretch');
  assert.match(view, /buildPlan\(planned, sites, \{ exclude: excluded \}, knowledge\)/, 'from the answers, keeping what the visitor took out');
  assert.match(view, /<div className="in-plan-result" data-stale=\{settled \? undefined : ''\}>/, 'the plan is dimmed until it has caught up');
  assert.match(view, /const PlanView = memo\(function PlanView/, 'typing does not redraw the plan before it changes');
});

test('v36/v37: minimal text: one line for the rates and "not a booking", the extras folded away, no explanatory paragraphs', () => {
  const view = code('app/components/instant/CampaignPlanner.tsx');
  assert.equal((view.match(/Not a booking: AD Media confirms availability and the price\./g) || []).length, 1, 'said once, in one line');
  assert.match(view, /<p className="in-plan-note">AD Media’s monthly sheet rates\{sheetDay \?/, 'with the rates’ source and the sheet’s date');
  // v37: the map, the places, what to ask about and how it picks share one disclosure under the actions.
  assert.match(view, /<details className="in-plan-extra">\s*<summary>Map, places and how it picks<\/summary>/, 'the extras are folded away, one tap from the plan');
  const extra = view.slice(view.indexOf('<details className="in-plan-extra">'), view.indexOf('</details>', view.indexOf('<details className="in-plan-extra">')));
  for (const part of ['<PlanMap', '<PlacesList', '<AskList', 'How it picks']) assert.ok(extra.includes(part), `${part} is inside it`);
  assert.ok(view.indexOf('className="in-plan-actions"') < view.indexOf('<details className="in-plan-extra">'), 'below the actions, so the quote is never further down the page');
  assert.match(view, /querySelectorAll\('details\.in-plan-extra'\)\.forEach\(element => element\.setAttribute\('open', ''\)\)/, 'and it is opened for printing');
  assert.doesNotMatch(view, /How Instant plans|PlanIntro|in-plan-fine|nx-fine/, 'no intro list, no fine-print paragraphs');
  assert.doesNotMatch(view, /Your answers<span>|The plan follows as you change them/, 'no heading paragraph over the answers');
  // The honesty essentials stay: the rate source on each card, the pins label, the figures’ sources, the consent.
  assert.match(view, /<p className="in-plan-cost">\{costWords\(pick\.cost\)\} <small>\{rateSource\(site\)\}<\/small><\/p>/);
  assert.match(view, /<cite>\{place\.figure\.url \?/);
  assert.match(view, /name="privacyConsent" type="checkbox" required/);
  // Terse labels.
  for (const label of ['Brief', 'Where', 'Monthly budget', 'Media']) assert.match(view, new RegExp(`>${label}</(label|legend)>`), `${label}`);
  // v40 (owner: "make the section a bit smaller... reduce the number of filters"): no goal, station or length controls.
  assert.doesNotMatch(view, />(Goal|How long)<\/(label|legend)>/, 'fewer filters');
  // No reach, impressions or audience words, and the figures are never added up (none of them is a number the page sums).
  assert.doesNotMatch(view, /\b(reach|impressions?|audience)\b/i);
  assert.doesNotMatch(view, /figure\.value\s*[+*]/, 'no sum of published figures');
});

test('v36: planning stays under 10 ms a plan on a catalogue the size of AD Media’s', () => {
  // About 300 listings: the test catalogue copied with new ids and shifted pins.
  const big = Array.from({ length: 18 }, (_, copy) => catalogue.map(item => ({ ...item, id: `${item.id}-${copy}`, mediaCode: `${item.mediaCode}-${copy}`, lat: item.lat == null ? null : item.lat + copy * .002, lng: item.lng == null ? null : item.lng + copy * .002 }))).flat();
  const inputs = [];
  for (const goal of planner.GOALS.map(item => item.id)) for (const areas of [[], [thane], [{ kind: 'region', value: 'MUMBAI' }]]) for (const formats of [[], ['static'], ['station', 'digital']]) inputs.push({ ...base, goal, areas, formats });
  planner.buildPlan(inputs[0], big, {}, knowledge);
  const start = performance.now();
  for (const input of inputs) { const result = planner.buildPlan(input, big, {}, knowledge); planner.stretchFor(result, input, big, knowledge); planner.budgetSplit(result); planner.mapPoints(result); }
  const each = (performance.now() - start) / inputs.length;
  assert.ok(each < 10, `${each.toFixed(2)} ms a plan, with its stretch, bar and map`);
});
