// v30: the film-first, dark public site. These tests guard the parts that are easy to break without noticing:
// every address the menu and old bookmarks point to, the brand film's files, the self-hosted typefaces, and the
// lines that say what is illustrative.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const at = file => path.join(root, file);
const read = file => readFileSync(at(file), 'utf8');
const load = async file => {
  const output = ts.transpileModule(read(file), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
  return import(`data:text/javascript;base64,${Buffer.from(output).toString('base64')}`);
};
const walk = (dir, keep, out = []) => {
  for (const name of readdirSync(at(dir))) {
    if (name === 'node_modules' || name.startsWith('.')) continue;
    const file = path.join(dir, name);
    if (statSync(at(file)).isDirectory()) walk(file, keep, out); else if (keep.test(name)) out.push(file);
  }
  return out;
};
const routes = await load('app/lib/routes.ts');

// A route is real when the app has a page for it, or the public folder has the file.
const exists = address => {
  const pathname = address.split(/[?#]/)[0];
  if (pathname === '/') return existsSync(at('app/page.tsx'));
  return existsSync(at(`app${pathname}/page.tsx`)) || existsSync(at(`public${pathname}`));
};

test('every address in the route table leads to a page that exists', () => {
  for (const [name, address] of Object.entries(routes.ROUTES)) assert.ok(exists(address), `${name}: ${address}`);
});

test('links to sections that used to be on the home page still land on a real page', () => {
  const moved = Object.entries(routes.MOVED_HOME_SECTIONS);
  assert.ok(moved.length >= 8, 'the old home page sections are listed');
  for (const [hash, address] of moved) { assert.match(hash, /^#[a-z]+$/); assert.ok(exists(address), `${hash} -> ${address}`); }
  for (const file of walk('app', /\.tsx$/)) assert.doesNotMatch(read(file), /href=(?:"|\{`|\{')\/#/, `${file} still links to a section of the old home page`);
});

test('the brief form link carries what the visitor chose, and reads it back', () => {
  assert.equal(routes.briefHref(), '/contact#brief');
  const href = routes.briefHref({ format: 'station', areas: 'Dadar station' });
  assert.equal(href, '/contact?format=station&areas=Dadar+station#brief');
  assert.deepEqual(routes.briefFromSearch(new URL(href, 'https://example.test').search), { format: 'station', areas: 'Dadar station' });
  assert.deepEqual(routes.briefFromSearch(''), {});
  assert.ok(routes.briefHref({ areas: 'x'.repeat(200) }).length < 120, 'a long place name is cut, not sent whole');
  assert.equal(routes.exploreType('bus-shelter'), '/explore?type=bus-shelter');
  assert.equal(routes.siteHref('ADM AM/001'), '/explore/ADM%20AM%2F001');
});

// v33: the six-scene 3D story film and the film hero left the home page (the owner's brief of 30 Nov 2026); the home
// page opens with the scroll-driven 3D city instead. The brand film stays on the About page.
test('the brand film is in the package and small enough, and the 3D story film is gone', () => {
  const megabytes = file => statSync(at(file)).size / 1048576;
  assert.ok(megabytes('public/film/ad-media-ooh-film.mp4') < 12, 'the brand film stays under 12 MB');
  assert.ok(existsSync(at('public/film/poster-1024.webp')), 'the film\'s poster');
  // v37: story-og.jpg was a frame of the 3D city; it left with the city.
  const gone = ['story-og.jpg', 'story-1600.mp4', 'story-720.mp4', 'story-poster.webp', 'story-poster-sq.webp', 'hero-1024.mp4', 'hero-720.mp4', 'poster-720.webp', 'poster-wide.jpg'];
  for (let n = 1; n <= 6; n++) for (const cut of ['', '-sq']) gone.push(`scene-${n}${cut}.mp4`, `scene-${n}${cut}.webp`);
  for (const file of gone) assert.ok(!existsSync(at(`public/film/${file}`)), `${file} is no longer shipped`);
  for (const file of ['FilmHero.tsx', 'StoryScroll.tsx']) assert.ok(!existsSync(at(`app/components/site/${file}`)), `${file} is gone`);
  for (const file of walk('app', /\.(tsx?|css)$/)) assert.doesNotMatch(read(file), /\/film\/(?:story-\d|scene-\d|story-poster)/, `${file} still points at the story film`);
  const credits = read('app/credits/page.tsx');
  assert.doesNotMatch(credits, /The 3D story film/, 'the credits no longer describe it'); assert.match(credits, /The brand film/, 'the brand film stays');
  assert.match(read('app/page.tsx'), /\/brand\/admedia-og\.jpg/, 'a shared link shows the home page opening with AD Media\'s logo'); // (v35)
  assert.ok(existsSync(at('public/brand/admedia-og.jpg')));
});

test('typefaces are served by the site itself', () => {
  for (const file of [...walk('app', /\.(css|tsx?|html)$/), ...walk('public', /\.(css|html|js)$/)])
    assert.doesNotMatch(read(file), /fonts\.(?:googleapis|gstatic)\.com/, `${file} asks a font provider`);
  const faces = read('app/globals.css');
  for (const family of ['Archivo', 'DM Sans', 'Manrope']) assert.match(faces, new RegExp(`font-family:\\s*'${family}'`), family);
  for (const url of [...faces.matchAll(/url\(['"]?(\/fonts\/[\w.-]+)['"]?\)/g)].map(match => match[1])) assert.ok(existsSync(at(`public${url}`)), url);
  assert.match(read('public/fonts/LICENSES.txt'), /Open Font License/i);
  assert.match(read('app/privacy/page.tsx'), /typefaces are served from this website itself/, 'the privacy notice says so');
});

test('the dark layer leaves the 3D city its own look, and the public pages wear the shared shell', () => {
  const noir = read('app/noir.css');
  assert.match(noir, /html\.corp \.nx \.city-journey\{[^}]*--c-ink:#12162e/, 'the city card keeps the tokens it was tuned with');
  assert.match(noir, /prefers-reduced-motion:reduce/, 'reduced motion is respected');
  assert.match(read('app/layout.tsx'), /import '\.\/noir\.css'/);
  for (const page of ['world', 'work', 'about', 'contact', 'stations', 'try']) assert.ok(existsSync(at(`app/${page}/page.tsx`)), page);
  for (const page of ['privacy', 'terms', 'credits']) assert.match(read(`app/${page}/page.tsx`), /<SitePage active="legal"/, `${page} uses the site's header and footer`);
  const market = read('app/components/market/ui.tsx');
  assert.match(market, /<SiteHeader active=\{active\}\/>/, 'the marketplace uses the site header');
  assert.match(market, /<SiteFooter note=/, 'and the site footer, with its catalogue note');
});

test('the home page counts are labelled as listings, and nothing claims a case study', () => {
  const home = read('app/components/Landing.tsx');
  assert.match(home, /not AD Media’s measurements/, 'public figures are not AD Media’s measurements');
  assert.match(home, /not case studies/, 'a photographed campaign is not a case study');
  assert.match(read('app/components/site/WorkPage.tsx'), /not a case study or an endorsement/, 'site photographs are not case studies');
  assert.match(read('app/components/site/AboutPage.tsx'), /a listing, not a testimonial or an endorsement/, 'client logos are a listing');
});

// v32: the home page leads with what is listed and how to ask for it (the client's two reference sites: an OOH
// operator's area-by-area locations and an agency's media finder with counts).
// v33: it opens with the scroll-driven 3D city after dark, then stays short: what is real (live counts and the client
// logos), formats, regions and a call-back form.
// v34: the home page opens with Instant (tests/instant.test.mjs). The city tour, the media finder and the area cards
// of v33 moved to the "Explore 3D world" page.
// v37: the 3D city left the website (owner, 1 Dec 2026: "remove 3d city"), and with it that page: /world lands on the
// marketplace map, whose filters count every format and region. The call-back form and WhatsApp stay.
test('the 3D world page is gone and /world lands on the map; the home page keeps the call-back form, and WhatsApp is on every page', () => {
  const home = read('app/components/Landing.tsx');
  for (const gone of ['app/components/site/WorldPage.tsx', 'app/components/CityJourney.tsx', 'app/components/site/HomeInventory.tsx', 'public/journey/index.html', 'public/journey/scene.js'])
    assert.ok(!existsSync(at(gone)), `${gone} is gone`);
  assert.match(read('app/world/page.tsx'), /redirect\(exploreMap\(\)\)/, '/world lands on the marketplace map');
  assert.doesNotMatch(home, /FilmHero|StoryScroll|nx-ledger|<CityJourney/, 'no film hero, story film, second block of numbers or scroll tour on the home page');
  assert.match(home, /<CallbackForm about=\{null\}/, 'the call-back form closes the home page');
  assert.equal((read('app/components/site/offers.ts').match(/\{ type: '(?:static|digital|station|transit|street|activation)', name: /g) || []).length, 6, 'six marketplace families');
  assert.match(read('app/components/market/Explore.tsx'), /regions: list\('region'\)/, 'the marketplace reads regions from its address');
  // The call-back form: the deployed site saves it; the static copy's build turns SENDS off and hands it to WhatsApp.
  const callback = read('app/components/site/CallbackForm.tsx');
  assert.equal((callback.match(/const SENDS = true;/g) || []).length, 1, 'one switch for the static copy to turn off');
  assert.match(callback, /fetch\('\/api\/enquiries'/, 'it saves to the enquiry inbox');
  assert.match(callback, /privacyConsent/, 'with the privacy acknowledgement');
  // WhatsApp: AD Media's contact number unless another is saved in settings.
  const whatsapp = read('app/lib/whatsapp.ts');
  assert.match(whatsapp, /DEFAULT_WHATSAPP = '919920374688'/);
  assert.match(read('app/components/site/SiteChrome.tsx'), /phone: '\+919920374688'/, 'it is the contact number');
  assert.match(read('app/lib/marketplace.ts'), /whatsapp: settings\.whatsappNumber \|\| DEFAULT_WHATSAPP/, 'a saved number replaces it');
  assert.match(read('app/components/site/SiteChrome.tsx'), /<WhatsAppButton\/>\n  <\/footer>/, 'the button is in the footer every public page shares');
  assert.doesNotMatch(read('app/components/site/WhatsApp.tsx'), /<svg/, 'a plain chat icon, not WhatsApp’s logo');
  const privacy = read('app/privacy/page.tsx');
  assert.match(privacy, /When you ask for a call back on the home page/, 'the privacy notice covers the call-back form');
  assert.match(privacy, /Every public page has a WhatsApp button/, 'and the WhatsApp button');
  assert.match(read('app/lib/enquiries.ts'), /PRIVACY_VERSION = "2026-12-01-r2"/, 'with a new notice version');
});
