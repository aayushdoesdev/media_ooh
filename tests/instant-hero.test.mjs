// v38: the home page's opening (docs/v38-animated.md; v36's and v37's checks carried over). The owner, on the live v36:
// "Add this animation which u have removed and logo entry animation more better... Fully animated", then chose
// "Animation wapas, hero clean". These tests guard what the opening promises: the page and the film's frame keep one
// small contract; the frame stays light (no 3D library, no city modules, a byte budget); every boot line and the
// broadcast card say only true things; the logo builds itself out of AD Media's own mark, in its own colours; after
// the film the flat screen takes over and the frame is unloaded; the hero's words are few; a repeat visit, reduced
// motion and slow connections get the clean hero with no 3D code; and the camera's one path has no jumps.
// v39 (docs/v39-calmer.md): the same opening, calmer: a short steady boot, a fade instead of the broadcast card and the
// glitch, a 5 s film, and the bar usable within 7 s.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const at = file => path.join(root, file);
const read = file => readFileSync(at(file), 'utf8');
const size = file => statSync(at(file)).size;
const bundle = async file => {
  const out = await build({ entryPoints: [at(file)], bundle: true, format: 'esm', platform: 'neutral', mainFields: ['module', 'main'], write: false, logLevel: 'silent' });
  return import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`);
};
const hero = read('app/components/instant/InstantHero.tsx'), css = read('app/instant-hero.css'), canvas = read('app/components/instant/CreativeCanvas.tsx');
const page = read('public/instant/index.html'), film = read('public/instant/film.js');
const frameFiles = readdirSync(at('public/instant')).filter(name => /\.(js|html)$/.test(name)).map(name => `public/instant/${name}`);
const moments = await bundle('app/components/instant/moments.ts');
const creative = await import(pathToFileURL(at('public/journey/creative.js')).href);
const frame = await import(pathToFileURL(at('public/instant/film.js')).href);
const { MARK } = await import(pathToFileURL(at('public/instant/mark.js')).href);
const SPECTRUM = ['#22A93A', '#DBDB00', '#F06A00', '#E01B24', '#DF1482', '#6D2683', '#2B3A9B', '#07B2F2'];

test('the page and the film\'s frame keep one small contract', () => {
  assert.equal((hero.match(/^const FRAME = '\/instant\/index\.html\?v=39';$/gm) || []).length, 1, 'the frame address is one constant line');
  assert.doesNotMatch(hero, /journey\/index\.html/, 'the home page does not open a realistic city');
  for (const action of ["action: 'creative'", "action: 'start'", "action: 'skip'", "'resume' : 'pause'", "action: 'view'", "action: 'scroll'"]) assert.ok(hero.includes(action), `the page sends ${action}`);
  for (const phase of ["'ad-hero-state'", "'loading'", "'intro'", "'ready'", "'fallback'"]) assert.ok(hero.includes(phase), `the page hears ${phase}`);
  assert.match(hero, /event\.source !== frame\.current\?\.contentWindow/, 'only the frame itself is listened to');
  assert.match(hero, /postMessage\(\{ type: 'ad-hero', \.\.\.data \}, location\.origin\)/, 'and only the same origin is spoken to');
  for (const source of [film, page]) {
    assert.match(source, /event\.origin !== location\.origin \|\| event\.source !== parent \|\| event\.data\?\.type !== 'ad-hero'/, 'the frame listens to its parent only');
    for (const action of ["'creative'", "'skip'", "'view'"]) assert.ok(source.includes(`data.action === ${action}`), `the frame handles ${action}`);
  }
  for (const action of ["'start'", "'pause'", "'resume'", "'scroll'"]) assert.ok(film.includes(`data.action === ${action}`), `the film handles ${action}`);
  assert.match(film, /tell\('ready', \{ box, corners \}\)/, 'the screen\'s box and face corners are reported, so the page can take over from them');
  // The frame is decoration for assistive technology; the page says what it is.
  assert.match(hero, /title="Illustrative opening film" tabIndex=\{-1\} aria-hidden="true"/);
  assert.match(hero, /<p className="in-hero-note">Illustrative<\/p>/, 'a short "Illustrative" label sits on the film');
  assert.match(css, /\.nx \.in-hero\[data-frame=shown\] \.in-hero-note\{opacity:1\}/, 'whenever the film is shown');
  const contract = read('docs/v36-hero.md');
  for (const word of ['ad-hero-state', 'ad-hero', 'creative', 'start', 'skip', 'pause', 'resume', 'view', 'scroll', 'loading', 'intro', 'ready', 'fallback']) assert.ok(contract.includes(word), `the contract names ${word}`);
  assert.match(read('docs/v38-animated.md'), /handoff/i, 'v38\'s additions are written down');
  assert.match(read('docs/v39-calmer.md'), /fade/i, 'and so is v39\'s calmer opening');
});

test('the frame is light: no 3D library, no city modules, and a byte budget', () => {
  for (const file of frameFiles) {
    const source = read(file);
    assert.doesNotMatch(source, /three\.module|importmap|from ['"]three|from ['"]\/|import\(['"]\/|https?:\/\//i, `${file}: no 3D library, no absolute or outside address`);
    for (const city of ['world.js', 'realism.js', 'life.js', 'station.js', 'scene.js', 'hero.js', 'journey/textures', 'earth-night']) assert.ok(!source.includes(city), `${file} does not load ${city}`);
  }
  assert.match(film, /^import \{ drawCreative \} from '\.\.\/journey\/creative\.js\?v=35';$/m, 'from journey, only the design module (one address, as CreativeCanvas loads it)');
  assert.match(canvas, /const CREATIVE_MODULE = '\/journey\/creative\.js\?v=35';/, 'the same address the page uses');
  assert.match(film, /^import \{ MARK \} from '\.\/mark\.js\?v=39';$/m);
  const code = [...frameFiles, 'public/journey/creative.js', 'public/instant/stills/stills.json'];
  const total = code.reduce((sum, file) => sum + size(file), 0);
  assert.ok(total <= 150 * 1024, `the frame's code and data are ${Math.round(total / 1024)} KB`);
  const pictures = ['public/instant/stills/still-desktop.webp', 'public/instant/stills/still-phone.webp'];
  for (const file of pictures) assert.ok(existsSync(at(file)), `${file} is there`);
  assert.ok(pictures.reduce((sum, file) => sum + size(file), 0) <= 40 * 1024, 'the still\'s pictures stay small');
  const stillPart = page.slice(page.indexOf('async function still'), page.indexOf('const slow'));
  assert.doesNotMatch(stillPart, /import\(['"]\.\/(?:film|mark)\.js|mark\.js/, 'the still does not fetch the film');
  assert.match(page, /import\('\.\/film\.js\?v=39'\)/); assert.match(page, /pre\.href = 'mark\.js\?v=39'/, 'the mark is fetched beside the film, on its branch only');
  assert.match(page, /if \(!gl\) still\('webgl'\)/, 'a browser without WebGL2 gets the still (and the page goes straight to the clean hero)');
  assert.match(film, /Math\.min\(devicePixelRatio \|\| 1, small \? 1\.5 : 2\)/, 'the pixel ratio is capped near 1.5 on phones');
  assert.match(film, /recent\[22\] > 26 && view\.scale > \.67/, 'a slow device draws fewer pixels');
  assert.match(hero, /'resume' : 'pause'/, 'the frame stops drawing when the hero is off screen');
  assert.ok(frame.EXPOSURE.high > 1, 'the logo and the swoop are lifted');
  assert.match(film, /const exposure = 1 \+ \(EXPOSURE\.high - 1\) \* \(1 - smooth\(\.78, \.99, u\)\);/, 'and back to 1 as the camera settles');
});

test('v38: the logo builds itself out of glyphs, A to D, each cell locking into place with a flash and then its colour', () => {
  // Made from AD Media OOH's logo (public/brand/admedia-logo.png) into a grid of cells, in the logo's own colours.
  assert.deepEqual(MARK.spectrum, SPECTRUM); assert.equal(MARK.cells.length, MARK.cols * MARK.rows); assert.match(MARK.cells, /^[.a-hA-H]+$/);
  const filled = [...MARK.cells].filter(ch => ch !== '.').length;
  assert.ok(filled > 400 && filled < MARK.cells.length * .7, `${filled} cells: a mark, not a block`);
  // The build: 0 (a cloud) to 1 (every cell in place) within the first seconds of the film, before the camera speeds up.
  assert.equal(frame.buildAt(frame.TIME.build[0]), 0); assert.equal(frame.buildAt(frame.TIME.build[1]), 1);
  assert.ok(frame.TIME.build[1] <= 1.8, 'the logo is whole within 1.8 s');
  assert.ok(frame.speed(.8) < frame.speed(2.8) / 5, 'the camera hardly moves while the logo builds');
  assert.ok(frame.TIME.build[1] < frame.TIME.film * .35, 'and it is whole well before the flight');
  // The order: A (left) before D (right), with a little scatter; the vertex shader follows the same rule.
  const cells = frame.buildMark(), n = cells.length / 8, order = [];
  for (let i = 0; i < n; i++) order.push([cells[i * 8], frame.arrival(cells[i * 8], cells[i * 8 + 1])]);
  const left = order.filter(([x]) => x < -12).map(([, o]) => o), right = order.filter(([x]) => x > 12).map(([, o]) => o), mean = list => list.reduce((a, b) => a + b, 0) / list.length;
  assert.ok(mean(left) < mean(right) - .3, `the A arrives before the D (${mean(left).toFixed(2)} < ${mean(right).toFixed(2)})`);
  assert.ok(order.every(([, o]) => o >= 0 && o <= 1));
  assert.match(film, /float order=clamp\(\(iA\.x\/64\.\+\.5\)\*\.7\+hA\*\.3,0\.,1\.\)/, 'the shader\'s order is the tested one');
  // On its way in a cell is small, tumbling and amber; it flashes as it locks, then shows its colour; a faint imprint
  // of the mark is there from the start.
  assert.match(film, /uniform float uBuild,uGhost;/); assert.match(film, /vec3 q=vec3\(aP\.xy\*uSize\.x,z\)\*mix\(\.15,1\.,e\)\*\(uGhost>\.5\?\(k>=1\.\?0\.:1\.\):smoothstep\(0\.,\.08,k\)\)/, 'before its turn a cell is not drawn');
  assert.match(film, /flash=vK\.y>0\.\?exp\(-vK\.y\*10\.\):0\./); assert.match(film, /vK\.y>0\.\?vI\.x\/9\.:0\./, 'the colour arrives when the cell locks');
  assert.match(film, /if\(vK\.x<0\.\)\{o=vec4\(/, 'the ghost pass draws the faint imprint');
  assert.match(film, /if \(!built && build >= 1\) \{ built = true; if \(!hand\) glitches\.push\(\{ at: now, amp: \.32, ms: 90, kind: 'pulse' \}\); \}/, 'a glitch pulse marks the finished logo');
  // It still stands over the plaza, the D's counter open, and the camera flies through it.
  const col = Math.round(frame.MARKED.hx / frame.MARKED.cell + (MARK.cols - 1) / 2), row = Math.round((MARK.rows - 1) / 2 - frame.MARKED.hy / frame.MARKED.cell);
  for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) assert.equal(MARK.cells[(row + dr) * MARK.cols + col + dc], '.', 'the D\'s counter is open');
});

test('after the film the flat screen takes over from the giant screen and the frame is unloaded (a clean hero)', () => {
  assert.match(hero, /const HOLD_MS = 400, HANDOFF_MS = 700;/);
  assert.match(hero, /type Handoff = 'wait' \| 'go' \| 'done';/);
  assert.match(hero, /--in-flip': `translate\(/, 'the flat screen starts where the giant screen is in the picture');
  assert.match(hero, /const film = Boolean\(plan\?\.intro\) && handoff !== 'done';/); assert.match(hero, /\{film && <div className="in-hero-media" aria-hidden="true">/, 'the frame is in the page only while the film needs it');
  assert.match(hero, /const cx = b\.left - a\.left \+ b\.width \/ 2, cy = b\.top - a\.top \+ b\.height \/ 2, w = b\.width \* 1\.255, h = b\.height \* 1\.4;/, 'the giant screen lands where the flat screen sits');
  assert.match(css, /\.nx \.in-hero\[data-handoff=go\] \.in-hero-media\{opacity:0\}/, 'the city fades out');
  assert.match(css, /\.nx \.in-hero\[data-handoff=go\] \.in-screen-glass\{transform-origin:0 0;animation:in-handoff/, 'as the flat screen settles into its place');
  assert.match(css, /\.nx \.in-hero\[data-handoff=wait\] \.in-screen\{opacity:0/, 'it waits while the film is on');
  assert.match(css, /\.nx \.in-hero\[data-entry=plain\]\[data-state=ready\] \.in-screen-glass\{animation:in-power/, 'without the film it powers on by itself');
  // The giant screen and the flat one show the same words.
  assert.match(hero, /const creative = \{ template: design, message: screen\.message, from: screen\.from, caret: true \}/);
  assert.match(hero, /<CreativeCanvas template=\{design\} message=\{screen\.message\} from=\{screen\.from\} onCaret=\{setCaret\}\/>/);
});

test('every boot line says only true things; v39: no broadcast card and no glitch', () => {
  assert.match(hero, /const count = \(value\?: number\) => value && value > 0 \? value\.toLocaleString\('en-IN'\) : '';/);
  for (const [label, field] of [['MEDIA LISTED', 'media_'], ['PHOTOGRAPHED ON SITE', 'totals?.photographed'], ['DIGITAL SCREENS', 'totals?.digital'], ['RAILWAY STATIONS', 'stations_']])
    assert.ok(hero.includes(`label: '${label}', value: count(${field}), flag: count(${field}) ? 'OK' : ''`), `${label}: its count comes from the catalogue, OK only once known`);
  assert.match(hero, /label: 'OPENING FILM \(ILLUSTRATIVE\)', value: '', flag: frameState\.fallback \? 'OFF' : frameState\.armed \? 'OK' : ''/, 'the film line says OK only once the film is ready');
  assert.doesNotMatch(hero, /AVAILAB|LIVE'|REACH|IMPRESSION|AUDIENCE/, 'no pretend checks of availability, no reach');
  assert.match(hero, /<div className="in-boot" aria-hidden="true">/);
  assert.doesNotMatch(hero, /className="in-tc"|className="in-glitch"|\[ ENTER \]/, 'v39: the broadcast card and the glitch are gone');
  assert.doesNotMatch(css, /\.in-tc\b|\.in-glitch|@keyframes in-tear/, 'and so are their styles');
  assert.match(css, /\.nx \.in-hero\[data-state=fade\] \.in-boot\{opacity:0\}/, 'the boot fades into the film');
});

test('the preview screen shows the visitor\'s words on the design; the campaign design is in AD Media\'s colours', () => {
  assert.match(hero, /design: Design = mode === 'campaign' \? 'campaign' : template/);
  assert.match(canvas, /export type Design = MomentTemplate \| 'campaign';/);
  for (const key of moments.MOMENT_TEMPLATES) assert.equal(creative.TEMPLATES[key].sample.message, moments.MOMENT_SAMPLE[key].message);
  const campaign = creative.TEMPLATES.campaign; assert.ok(campaign, 'a campaign design');
  assert.match(hero, new RegExp(`CAMPAIGN_SAMPLE = \\{ message: '${campaign.sample.message}', from: '${campaign.sample.from}' \\}`), 'the page shows the same example');
  const words = extract(hero, 'screenWords');
  assert.equal(words('New homes in Thane West, 5 lakh a month'), 'New homes in Thane West');
  assert.equal(words('A store opening in Andheri under 3 lakh'), 'A store opening in Andheri');
  assert.equal(words('₹2,00,000 for a launch in Vashi'), 'a launch in Vashi', 'Indian digit grouping is one figure');
  assert.equal(words('Launch for 3 months in Thane, 1.5 lakh'), 'Launch in Thane', 'and a duration is not ad copy');
  assert.equal(words('Diwali sale 2026 in Dadar'), 'Diwali sale 2026 in Dadar', 'a year is kept');
  assert.match(hero, /window\.dispatchEvent\(new CustomEvent\(PLAN_EVENT, \{ detail: \{ text: brief\.trim\(\)\.slice\(0, PLAN_MAX\) \|\| undefined \} \}\)\)/);
  assert.match(hero, /momentHref\(ROUTES\.moment, \{ template, message: message\.trim\(\) \|\| undefined \}\)/, 'Moment books on /moment');
});

test('the hero is to the point: the heading, one short line, the bar, two examples and one honesty line', () => {
  const words = hero.slice(hero.indexOf('<div ref={copy} className="in-hero-copy">'), hero.indexOf('{/* The preview screen'));
  assert.match(words, /<h1 id="in-hero-title">Book media\.<br\/>Instantly\.<\/h1>/);
  const sub = words.match(/<p className="in-hero-sub">\{mode === 'campaign' \? '([^']+)' : '([^']+)'\}<\/p>/);
  assert.ok(sub, 'one line for each mode'); for (const line of sub.slice(1)) assert.ok(line.split(' ').length <= 8, `"${line}" is short`);
  assert.match(hero, /const EXAMPLES = \['[^']+', '[^']+'\];/, 'two examples');
  // v40 (owner, 3 Dec 2026): the honesty line under the bar is gone; the planner and the call-back still say it.
  assert.doesNotMatch(hero, /HONEST|in-hero-more/);
  assert.equal((words.match(/<p /g) || []).length, 1, 'one short paragraph');
});

test('the boot looks like a tube, steady (v39), and the film is short and always ends', () => {
  assert.match(css, /\.nx \.in-boot\{[^}]*text-shadow:0 0 1px #FFF0D2,0 0 3px [^;]+,0 0 44px rgba\(255,75,15,\.52\)/, 'a thick bloom');
  assert.match(css, /\.nx \.in-boot::after\{[^}]*repeating-linear-gradient\(0deg,rgba\(0,0,0,\.32\) 0 1px/, 'scanlines');
  assert.doesNotMatch(css, /in-barrel|in-flicker/, 'v39: no barrel curve and no flicker');
  assert.doesNotMatch(hero, /BARREL|data-in-curve/);
  const value = name => Number(hero.match(new RegExp(`\\b${name} = ([\\d.]+)`))?.[1]);
  assert.ok(value('BOOT_END') <= 1.5, 'the boot ends within 1.5 s of the page starting to load');
  assert.ok(value('FADE_MS') <= 400, 'a short fade into the film');
  assert.ok(value('UI_AT') <= .6, 'the bar opens by 60% of the film');
  assert.equal(value('INTRO_CAP'), 7, 'the bar is usable within seven seconds whatever happens');
  assert.match(hero, /const timer = window\.setTimeout\(\(\) => \{ if \(!done\.current\) \{ if \(isVideo\) finish\(\); else skip\(\); \} \}, cap\)/, 'the cap only skips when the bar is not open yet (v39: an uploaded video keeps playing behind the open bar)');
  assert.ok(frame.TIME.film <= 5, 'the film is short'); assert.ok(frame.TIME.hand <= 1, 'a skip glides to the end within a second');
});

test('a repeat visit, reduced motion, Save-Data and slow connections get the clean hero with no 3D code; Skip works from the first paint', () => {
  assert.match(hero, /const intro = kind !== 'none' && !reduced && !slow && !seen && location\.hash\.length <= 1 && !document\.documentElement\.hasAttribute\('data-in-skip'\);/);
  assert.match(hero, /setPlan\(\{ intro, reduced, src: intro && !isVideo \? `\$\{FRAME\}\$\{debug\}` : '' \}\);/, 'no frame address without the film');
  assert.match(hero, /if \(!intro\) \{ clean\(\); return; \}/, 'the clean hero at once');
  assert.match(hero, /const typing = on && !typed && Boolean\(plan\) && !plan\?\.reduced && !typedOnce\.has\(design\), first = typedOnce\.size === 0;/, 'with reduced motion the example is not typed');
  assert.match(css, /@media \(prefers-reduced-motion:reduce\)\{\s*\.nx \.in-hero \*,\.nx \.in-hero \*::before,\.nx \.in-hero \*::after\{animation:none!important;transition:none!important\}\s*\.nx \.in-drift\{display:none\}/);
  assert.match(hero, /const SKIP_HASH = '#skip-intro';/); assert.match(hero, /\(intro \|\| phase === 'wait'\) && <a className="in-skip"/, 'Skip is there from the first paint');
  assert.match(hero, /prefers-reduced-motion: reduce\)'\)\.matches\|\|location\.hash\.length>1\|\|c\.saveData/);
  assert.match(hero, /copy\.current\?\.toggleAttribute\('inert', phase !== 'ready'\)/); assert.doesNotMatch(hero, /inert=\{/);
  assert.match(css, /\.in-hero:not\(\[data-state=ready\]\) \.in-hero-copy\{[^}]*visibility:hidden/);
});

test('the camera follows one smooth path, with eased speed, and the design lands on the screen\'s corners', () => {
  const eyes = [[-260, 470, -320], [-150, 220, 30], [-40, 80, 200], [30, 25, 330]], route = frame.spline(eyes);
  assert.deepEqual(route(0), eyes[0]); assert.deepEqual(route(1).map(v => +v.toFixed(6)), eyes[3]);
  let before = 0, worst = 0;
  for (let i = 1; i <= 600; i++) { const now = frame.progress(i / 600 * frame.TIME.film); assert.ok(now >= before - 1e-9); worst = Math.max(worst, now - before); before = now; }
  assert.equal(frame.progress(0), 0); assert.equal(frame.progress(frame.TIME.film), 1); assert.ok(worst < .006, 'no jump in the camera\'s progress');
  assert.ok(frame.speed(frame.TIME.film - .05) < .05, 'it eases into the held view');
  const quad = [[.52, .62], [.78, .64], [.77, .4], [.53, .41]], H = frame.homography(quad);
  const apply = ([x, y]) => { const u = H[0] * x + H[3] * y + H[6], v = H[1] * x + H[4] * y + H[7], w = H[2] * x + H[5] * y + H[8]; return [u / w, v / w]; };
  [[0, 0], [1, 0], [1, 1], [0, 1]].forEach((corner, i) => apply(quad[i]).forEach((value, k) => assert.ok(Math.abs(value - corner[k]) < 1e-6)));
  assert.equal(frame.SCREEN.w / frame.SCREEN.h, 2, 'a 2:1 screen, like the design');
});

/** A pure function of the page, compiled from its source (its only type is the signature's). */
function extract(source, name) {
  const start = source.indexOf(`export function ${name}(`), open = source.indexOf('{', source.indexOf(')', start));
  let depth = 0, end = open;
  for (; end < source.length; end++) { if (source[end] === '{') depth++; else if (source[end] === '}' && --depth === 0) break; }
  return new Function('text', source.slice(open + 1, end));
}

test('v39: the administrator chooses the opening: the film, an uploaded video, or none', () => {
  const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
  const landing = readFileSync(new URL('../app/components/Landing.tsx', import.meta.url), 'utf8');
  const admin = readFileSync(new URL('../app/components/market/HeroAdmin.tsx', import.meta.url), 'utf8');
  const workspace = readFileSync(new URL('../app/components/Workspace.tsx', import.meta.url), 'utf8');
  assert.match(page, /opening = await heroOpening\(\)/, 'the home page reads the saved choice');
  assert.match(page, /catch \{/, 'and falls back to the film if the database is not there');
  assert.match(landing, /<InstantHero totals=\{totals\} opening=\{opening\}\/>/);
  assert.match(hero, /<video ref=\{video\} className="in-hero-video" src=\{videoUrl\} muted playsInline/, 'a muted, inline video');
  assert.match(hero, /\{!isVideo && <p className="in-hero-note">Illustrative<\/p>\}/, 'only the film is labelled Illustrative');
  assert.match(hero, /if\(\$\{kind === 'none' \? 'true\|\|' : ''\}\(sessionStorage/, 'no opening: the boot never paints');
  assert.ok(hero.includes("seen = sessionStorage.getItem(SEEN) === '1' && !/[?&]opening\\b/.test(location.search)"), '?opening replays it for the administrator');
  assert.match(admin, /href="\/\?opening"/, 'linked from the panel');
  assert.match(admin, /'Save and make live'/, 'an upload is live only once saved');
  assert.match(admin, /^import type \{ HeroAdminState, HeroMode \} from '\.\.\/\.\.\/lib\/hero';$/m, 'only types from lib/hero: no server code in the browser bundle');
  assert.match(hero, /const VIDEO_MAX = 90;/); assert.match(hero, /clip\.currentTime >= VIDEO_MAX/, 'v40: only a very long video is cut short, on its own clock');
  assert.match(hero, /if \(!isVideo \|\| !videoStarted\.current\) setHandoff/, 'v40: a playing video is not removed by the wall clock');
  assert.match(css, /\.nx \.in-hero\[data-frame=shown\] \.in-hero-video\{opacity:1\}/);
  assert.match(workspace, /<HeroPanel notify=\{showToast\}\/>/, 'Network admin has a Home opening tab');
  assert.ok(admin.includes("'/api/admin/hero/video', await uploadRequest(file, 'hero')"), 'v40: a form, or a direct Blob upload for large videos');
  assert.match(admin, /accept="video\/mp4,video\/webm/);
});

test('v40: an opening video is made "fast start" before upload: moov moves in front of mdat and chunk offsets follow', async () => {
  const { fastStart } = await bundle('app/lib/faststart.ts');
  const box = (type, ...parts) => { const body = Buffer.concat(parts); const head = Buffer.alloc(8); head.writeUInt32BE(8 + body.length); head.write(type, 4, 'latin1'); return Buffer.concat([head, body]); };
  const full = (type, payload) => box(type, Buffer.alloc(4), payload);
  const offsets = values => { const b = Buffer.alloc(4 + values.length * 4); b.writeUInt32BE(values.length); values.forEach((v, i) => b.writeUInt32BE(v, 4 + i * 4)); return b; };
  const ftyp = box('ftyp', Buffer.from('isom\0\0\0\0isom', 'latin1'));
  const media = Buffer.from('ABCDEFGHIJKLMNOP'), mdat = box('mdat', media);
  const mediaAt = ftyp.length + 8; // where the samples start in the original layout
  const moov = box('moov', box('trak', box('mdia', box('minf', box('stbl', full('stco', offsets([mediaAt, mediaAt + 8])))))));
  const input = new Uint8Array(Buffer.concat([ftyp, mdat, moov]));
  const out = Buffer.from(fastStart(input));
  assert.equal(out.length, input.length, 'same size');
  assert.equal(out.indexOf('moov'), ftyp.length + 4, 'moov right after ftyp');
  assert.ok(out.indexOf('moov') < out.indexOf('mdat'), 'and before the media');
  const stco = out.indexOf('stco') + 8, first = out.readUInt32BE(stco + 4), second = out.readUInt32BE(stco + 8);
  assert.equal(out.subarray(first, first + 8).toString(), 'ABCDEFGH', 'the first chunk offset points at its samples');
  assert.equal(out.subarray(second, second + 8).toString(), 'IJKLMNOP', 'and so does the second');
  assert.equal(fastStart(new Uint8Array(out)), null, 'a fast-start file is left alone');
  assert.match(read('app/lib/upload-client.ts'), /if \(kind === "hero" && \/\\.\(mp4\|m4v\)\$\/i\.test\(file\.name\)\)/, 'applied to opening videos before upload');
});
