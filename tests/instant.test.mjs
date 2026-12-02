// v34: Instant by AD Media. These tests guard what the new home page and booking flow promise:
// every public figure has the source the page names; Instant's search mode only ever returns catalogue listings and
// respects a place, a media type and a budget; a moment is a request, not a booking; and the page and the 3D frame
// keep to their contract. The TypeScript modules are bundled in memory, so the tests run the shipped source.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const at = file => path.join(root, file);
const read = file => readFileSync(at(file), 'utf8');
const bundle = async file => {
  const out = await build({ entryPoints: [at(file)], bundle: true, format: 'esm', platform: 'neutral', mainFields: ['module', 'main'], write: false, logLevel: 'silent' });
  return import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`);
};
const facts = await bundle('app/components/instant/facts.ts');
const moments = await bundle('app/components/instant/moments.ts');
const search = await bundle('app/components/instant/search.ts');
const enquiries = await bundle('app/lib/enquiries.ts');
const brief = await bundle('app/lib/brief.ts');
const knowledge = JSON.parse(read('app/data/area-knowledge.json'));

const site = (overrides = {}) => ({
  id: 'inv-X', mediaCode: 'ADM-X-001', name: 'Test', area: 'Testpur', city: 'MUMBAI', address: 'Test Road', format: 'static', mediaType: 'Hoarding', lighting: null, traffic: null,
  width: 40, height: 20, dimensionUnit: 'ft', dimensionUnitInferred: false, totalAreaSqft: 800, quantity: 1, resolution: null, slotSeconds: null, loopSeconds: null,
  lat: null, lng: null, coordinateStatus: 'missing', coordinatesVerifiedAt: null, mapMode: 'none', mapUrl: null, elevation: null, facing: null, headingDeg: null,
  status: 'available', availabilityVerifiedAt: null, rate: null, rateVerifiedAt: null, station: null, railLines: [], stationSource: null, photos: [], blocks: [], hasSourceRecord: true, updatedAt: '2026-11-19T00:00:00.000Z', ...overrides,
});
const photo = [{ url: '/p.webp', caption: '' }];
const catalogue = [
  site({ id: 'kalyan-screen', mediaCode: 'ADM-KL-016', area: 'Kalyan', station: 'Kalyan', city: 'THANE - KALYAN', format: 'digital', rate: 110000, slotSeconds: 10, loopSeconds: 60, photos: photo }),
  site({ id: 'thane-screen', mediaCode: 'ADM-TH-001', area: 'Thane', station: 'Thane', city: 'THANE - KALYAN', format: 'digital', rate: 150000, slotSeconds: 10, loopSeconds: 60, status: 'booked', photos: photo }),
  site({ id: 'dadar-screen', mediaCode: 'ADM-MUM-006', area: 'Dadar', station: 'Dadar', city: 'MUMBAI', format: 'digital', rate: 150000, slotSeconds: 10, loopSeconds: 60, photos: photo }),
  site({ id: 'vashi-hoarding', mediaCode: 'ADM-VS-001', area: 'Vashi', city: 'NAVI MUMBAI', format: 'static', rate: 90000, photos: photo }),
  site({ id: 'belapur-hoarding', mediaCode: 'ADM-BL-001', area: 'Belapur', city: 'NAVI MUMBAI', format: 'static', rate: 250000 }),
  site({ id: 'kalyan-station', mediaCode: 'ST-KL-001', area: 'Kalyan station', station: 'Kalyan', city: 'THANE - KALYAN', format: 'station', rate: null }),
  site({ id: 'parel-hoarding', mediaCode: 'ADM-MUM-020', area: 'Parel', city: 'MUMBAI', format: 'static', rate: 60000, photos: photo }),
];

test('every station figure on the home page is in the area research, with the source the page names', () => {
  const sourceOf = item => knowledge.sources[item.source];
  // v37: the boot shows AD Media's own counts only, so the "Did you know?" facts left; the station boards keep theirs.
  assert.equal(facts.FACTS, undefined, 'no facts left over from the old opening');
  // The owner remembered "Kalyan 6 lakh"; the published figure for Kalyan is 2 lakh+, and 6 lakh+ is Thane.
  for (const place of facts.PLACE_FACTS) {
    const found = knowledge.places[place.station.toLowerCase()].traffic.find(item => item.value === place.figure);
    assert.ok(found, `${place.station}: ${place.figure} is in the research`);
    assert.equal(found.what.replace(/ in August 2024$/, ''), place.what, `${place.station}: the same definition`);
    assert.ok(place.source.startsWith(sourceOf(found).publisher), `${place.station}: the same publisher`);
  }
  assert.equal(facts.PLACE_FACTS.find(place => place.station === 'Kalyan').figure, '2 lakh+');
  const links = Object.values(knowledge.sources).map(source => source.url);
  for (const source of facts.FACT_SOURCES) assert.ok(links.includes(source.href), `${source.publisher}: the link is the researched one`);
  for (const place of facts.PLACE_FACTS) assert.ok(facts.FACT_SOURCES.some(source => source.claim.includes(place.station)), `${place.station}: its source is on the Credits page`);
  assert.match(read('app/components/Landing.tsx'), /not AD Media’s measurements/, 'the home page says whose figures they are');
  assert.match(read('app/credits/page.tsx'), /FACT_SOURCES\.map/, 'and the Credits page links every source');
});

test('Instant in search mode reads a place, a media type, a budget and an occasion', () => {
  assert.equal(search.budgetIn('hoardings under ₹2 lakh'), 200000);
  assert.equal(search.budgetIn('around 50k a month'), 50000);
  assert.equal(search.budgetIn('1.5 lakhs'), 150000);
  assert.equal(search.budgetIn('budget 80000'), 80000);
  assert.equal(search.budgetIn('a 10 second slot on the 14th'), null, 'a bare number is not a budget');
  const wish = search.understand('Happy birthday wish for Riya on a screen in Kalyan', catalogue);
  assert.deepEqual([wish.intent, wish.template, wish.places, wish.formats], ['moment', 'birthday', ['kalyan'], ['digital']]);
  assert.equal(search.understand('launch campaign for our new store, budget 3 lakh', catalogue).intent, 'campaign', 'a budgeted launch is a campaign');
  assert.equal(search.understand('hello', catalogue).intent, 'browse');
  assert.deepEqual(search.understand('hoardings in Navi Mumbai', catalogue).places, ['navi'], '"Navi Mumbai" is one place, not also Mumbai');
  const named = [...catalogue, site({ id: 'odd-name', area: 'Vashi Hoardings', city: 'NAVI MUMBAI' })];
  assert.deepEqual(search.understand('hoardings in Navi Mumbai', named).places, ['navi'], 'a media word in an area’s name is not a place');
  assert.match(search.answer('hoardings in Navi Mumbai under ₹1 lakh', named).said, /^I looked for Navi Mumbai, hoarding/, 'and Navi Mumbai reads as itself');
});

test('a shortlist holds only catalogue listings that fit, and says why', () => {
  const wish = search.answer('birthday wish on a screen near Kalyan', catalogue);
  assert.ok(wish.picks.length > 0 && wish.picks.every(pick => pick.site.format === 'digital'), 'a moment is shortlisted on digital screens only');
  assert.equal(wish.picks[0].site.id, 'kalyan-screen'); assert.ok(wish.picks[0].why.includes('At Kalyan station'));
  assert.ok(wish.picks.every(pick => pick.site.status !== 'booked'), 'a booked screen is never offered');
  const navi = search.answer('hoardings in Navi Mumbai under ₹1 lakh', catalogue);
  assert.deepEqual(navi.picks.map(pick => pick.site.id), ['vashi-hoarding'], 'over-budget and other-region listings are left out');
  assert.match(navi.picks[0].why.join(' '), /₹90,000 a month, within your budget/);
  const station = search.answer('station media at Kalyan', catalogue);
  assert.deepEqual(station.picks.map(pick => pick.site.id), ['kalyan-station']);
  assert.doesNotMatch(station.picks[0].why.join(' '), /₹/, 'no rate is mentioned where the catalogue has none');
  const none = search.answer('hoardings in Kalyan under 10k', catalogue);
  assert.equal(none.picks.length, 0); assert.match(none.said, /^Nothing in the catalogue fits/);
  const open = search.answer('hello', catalogue);
  assert.match(open.said, /^Tell me a place, a media type or a budget/);
  for (const result of [wish, navi, station, open]) for (const pick of result.picks) assert.ok(catalogue.includes(pick.site), 'every pick is a listing from the catalogue');
  assert.match(search.answerAsText(navi), /Vashi \(ADM-VS-001\), Hoarding, Navi Mumbai, ₹90,000 a month/);
  const panel = read('app/components/instant/InstantPanel.tsx');
  assert.match(panel, /Search mode\./, 'the panel says when it is in search mode');
  assert.match(panel, /Its AI agent is not switched on yet/, 'and that no AI agent is running, when none is');
  assert.match(panel, /mode\.by === 'agent'/, 'v35: it says "AI agent" only when the agent answered');
  assert.match(panel, /nothing is booked here/, 'and that nothing is booked from it');
});

test('a moment is a request: the wording, the reference and the address round-trip', () => {
  const reference = moments.newReference();
  assert.match(reference, /^IN-[A-HJ-NP-Z2-9]{6}$/);
  const request = { ref: reference, template: 'birthday', message: 'Happy birthday, Riya!', from: 'from Kabir', screen: 'ADM-KL-016', screenTitle: 'Kalyan', date: '2026-12-20', window: 'evening' };
  const text = moments.momentText(request, { name: 'Kabir Shah', phone: '+91 98200 00000', email: '' });
  for (const part of [reference, '“Happy birthday, Riya!”', 'Kalyan (ADM-KL-016)', '2026-12-20, Evening, 4 pm to 8 pm', 'I am 18 or older', 'Please confirm the slot and the price'])
    assert.ok(text.includes(part), `the request says: ${part}`);
  assert.doesNotMatch(text, /Email:/, 'an email that was not given is not listed');
  const address = moments.momentHref('/moment', { template: 'anniversary', message: 'x'.repeat(90), screen: 'ADM-KL-016' });
  const back = moments.momentFromSearch(address.slice(address.indexOf('?')));
  assert.deepEqual([back.template, back.message.length, back.screen], ['anniversary', moments.MESSAGE_MAX, 'ADM-KL-016']);
  assert.equal(moments.momentFromSearch('?t=nonsense').template, null);
  assert.equal(moments.MOMENT_WINDOWS.at(-1).hours.endsWith('11 pm'), true, 'the last slot ends when the screens switch off');
  assert.equal(moments.AFTER_STEPS.length, 6); assert.equal(moments.AFTER_STEPS[0].title, 'Request sent');
  assert.match(moments.AFTER_STEPS.map(step => step.text).join(' '), /Nothing is charged.*nothing is booked.*takes no payment/s);

  const page = read('app/components/instant/MomentPage.tsx');
  assert.equal((page.match(/const SENDS = true;/g) || []).length, 1, 'one switch for the static copy to turn off');
  assert.match(page, /fetch\('\/api\/enquiries'/, 'the deployed site saves it in the enquiry inbox');
  assert.match(page, /service: 'moment'/);
  for (const field of ['name="adult" type="checkbox" required', 'name="permission" type="checkbox" required', 'name="privacyConsent" type="checkbox" required'])
    assert.ok(page.includes(field), `${field}: asked for before sending`);
  assert.match(page, /A price for one day is not published yet; AD Media quotes it with the approval/, 'no day price is invented');
  assert.match(page, /Nothing is booked or charged until AD Media confirms/);
  assert.match(read('app/components/instant/RequestsPage.tsx'), /this page does not update by itself yet/, 'the tracker does not pretend to be live');
});

test('the enquiry inbox accepts a moment and shows its details', () => {
  const base = { name: 'Kabir Shah', email: 'KABIR@example.com', phone: '+91 98200 00000', service: 'moment', message: 'Instant request IN-7K2M9Q: a moment on a digital screen.', privacyConsent: true };
  const moment = { ref: 'IN-7K2M9Q', template: 'birthday', message: 'Happy birthday, Riya!', from: 'from Kabir', screen: 'ADM-KL-016', screenTitle: 'Kalyan', date: '2026-12-20', window: 'evening' };
  const saved = enquiries.enquiryInput.parse({ ...base, brief: { moment } });
  assert.equal(saved.email, 'kabir@example.com'); assert.deepEqual(saved.brief.moment, moment);
  assert.equal(enquiries.enquiryInput.safeParse({ ...base, brief: { moment: { ...moment, ref: 'whatever' } } }).success, false, 'a reference has one shape');
  assert.equal(enquiries.enquiryInput.safeParse({ ...base, brief: { moment: { ...moment, message: 'x'.repeat(61) } } }).success, false, 'a message is at most 60 characters');
  assert.equal(enquiries.enquiryInput.safeParse({ ...base, brief: { moment: { ...moment, window: 'midnight' } } }).success, false, 'no slot after the screens switch off');
  const rows = Object.fromEntries(brief.describeBrief({ moment }));
  assert.deepEqual([rows.Reference, rows.Design, rows['On screen'], rows.Screen, rows.Day], ['IN-7K2M9Q', 'Birthday', 'Happy birthday, Riya!', 'Kalyan (ADM-KL-016)', '2026-12-20, Evening, 4 pm to 8 pm']);
  assert.equal(Object.fromEntries(brief.describeBrief({ moment: { ...moment, screen: undefined, screenTitle: undefined } })).Screen, 'To be suggested by AD Media');
  assert.match(read('app/components/Workspace.tsx'), /moment: 'Moment booking'/, 'the inbox names the request');
  assert.match(read('app/privacy/page.tsx'), /Booking a moment, and Instant/, 'the privacy notice covers it');
  assert.match(read('app/terms/page.tsx'), /A request is not a booking/, 'and so do the terms');
});

test('the home page opens with the film, then a clean hero, and keeps its order (v38)', () => {
  const hero = read('app/components/instant/InstantHero.tsx');
  // v38: the film's frame is back for the opening only (tests/instant-hero.test.mjs has the opening's own checks).
  assert.match(hero, /const FRAME = '\/instant\/index\.html\?v=39';/, 'the light film frame, not a realistic city');
  assert.match(hero, /\{film && <div className="in-hero-media" aria-hidden="true">/, 'only while the film needs it');
  assert.match(hero, /<CreativeCanvas template=\{design\}/, 'then the flat preview screen');
  assert.match(hero, /prefers-reduced-motion: reduce/, 'no film for reduced motion');
  assert.match(hero, /Nothing is booked online; AD Media confirms availability and price\./);
  assert.match(hero, />Skip intro</);
  const home = read('app/components/Landing.tsx');
  // v39 (owner, 3 Dec 2026: "shuffle the section more"): opening, media we run, plan a campaign, how it works, book by
  // location, past work, book a moment, call-back.
  const order = ['<InstantHero', 'id="formats"', 'id="campaign"', 'id="how"', 'id="location"', 'id="work"', 'id="moment"', '<CallbackForm'].map(mark => home.indexOf(mark));
  assert.ok(order.every(position => position > 0) && order.every((position, index) => index === 0 || position > order[index - 1]), 'home page order (v39): opening, media we run, plan a campaign, how it works, book by location, past work, book a moment, call-back');
  for (const way of ['Plan a campaign', 'Book by location', 'Book a moment', 'Open the marketplace map']) assert.ok(home.includes(way), `${way} is on the home page`);
});

test('the Instant logo and the dot-matrix face are in the package', () => {
  for (const file of ['instant-icon.svg', 'instant-mark.svg', 'instant-mark-cream.svg', 'instant-mark-ink.svg', 'instant-wordmark.svg', 'instant-wordmark-ink.svg', 'instant-lockup.svg', 'instant-lockup-ink.svg', 'instant-icon-512.png', 'instant-icon-192.png', 'instant-icon-180.png', 'instant-icon-32.png'])
    assert.ok(existsSync(at(`public/brand/${file}`)), `${file} is in public/brand`);
  const icon = read('public/brand/instant-icon.svg');
  // The dot of the "i" carries the colours of the AD Media OOH logo (owner's request, 1 Dec 2026).
  for (const colour of ['#22A93A', '#DBDB00', '#F06A00', '#E01B24', '#DF1482', '#6D2683', '#2B3A9B', '#07B2F2']) assert.ok(icon.includes(colour), `${colour} is in the mark`);
  assert.doesNotMatch(read('public/brand/instant-wordmark.svg'), /<text|font-family/, 'the wordmark is outlines: it needs no font');
  const chrome = read('app/components/site/SiteChrome.tsx');
  // v35: AD Media OOH's own logo is top left; the Instant lock-up is in the footer and the mark in "Ask Instant".
  assert.match(chrome, /aria-label="AD Media OOH, home"/); assert.match(chrome, /\/brand\/admedia-logo(?:-96\.webp|\.png)/, 'AD Media’s own logo');
  assert.match(chrome, /\/brand\/instant-lockup\.svg/, 'the Instant lock-up stays in the footer'); assert.match(chrome, /<InstantMark size=\{17\}\/><span>Ask Instant<\/span>/, 'and the Instant mark in Ask Instant');
  assert.match(chrome, /<InstantPanel\/>/, 'Instant is part of every public page');
  assert.ok(existsSync(at('public/fonts/doto-latin-full-normal.woff2')));
  assert.match(read('app/globals.css'), /font-family:'Doto'/); assert.match(read('public/fonts/LICENSES.txt'), /===== Doto =====/);
});

test('the drawing module: plain 2D canvas code, the four moment designs and the campaign design (v37: the 3D frame is gone)', async () => {
  const creative = read('public/journey/creative.js');
  assert.doesNotMatch(creative, /three|THREE/, 'no 3D library in the drawing module');
  const drawing = await import(`data:text/javascript;base64,${Buffer.from(creative).toString('base64')}`);
  assert.deepEqual(Object.keys(drawing.TEMPLATES), ['birthday', 'anniversary', 'launch', 'shoutout', 'campaign'], 'the four moment designs and the campaign design');
  for (const key of moments.MOMENT_TEMPLATES) assert.equal(drawing.TEMPLATES[key].sample.message, moments.MOMENT_SAMPLE[key].message, `${key}: the same sample wording`);
  assert.match(creative, /'PREVIEW'/, 'a preview says so on the screen');
  // The old opening's files are gone, and nothing credits a texture the site no longer has.
  for (const gone of ['public/journey/hero.js', 'public/journey/scene.js', 'public/journey/hero-still.html', 'public/journey/stills', 'public/journey/data/site-points.json', 'public/journey/textures/earth-night-4096.webp', 'public/journey/textures/earth-night-2048.webp'])
    assert.ok(!existsSync(at(gone)), `${gone} is gone`);
  assert.doesNotMatch(read('app/credits/page.tsx'), /Solar System Scope/, 'the Earth texture left with the opening, and so did its credit');
  // The old share pictures were frames of the 3D city; the home page shares a picture of its own hero (brand/admedia-og.jpg).
  for (const gone of ['public/brand/instant-og.jpg', 'public/film/story-og.jpg']) assert.ok(!existsSync(at(gone)), `${gone} is gone`);
  assert.ok(existsSync(at('public/brand/admedia-og.jpg')));
});
