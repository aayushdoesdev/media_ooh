// v35 (agent A3, home): the home page is campaign first, the header carries AD Media OOH's own logo and a Marketplace
// button on every screen size, and "Book by Location" opens the marketplace on its map. These tests guard what the
// owner asked for on 1 Dec 2026 and what the review asked of the layout (44 px targets, nothing hidden from phones,
// the WhatsApp button never left on top of something to tap), and run the near-me helpers against a fake browser.
// v36 (the file keeps its name, so the test list in package.json is unchanged): the owner's "poora design polish",
// then "minimalist, to the point". Five home sections with one header system (a kicker, six words or fewer, at most one
// sentence), #screens and #after moved off the home page (old links still land), the glyph motif and bracket corners,
// a bento of six photographs, the client logos in one calm row, and a footer with the essential links only.
// v37: "More better minimalist content remove 3d city": no 3D world in the menu, no decorative glyphs, the moment
// section is one band (the sample design and one button), shorter section sentences.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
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
const routes = await load('app/lib/routes.ts');
const home = read('app/components/Landing.tsx'), chrome = read('app/components/site/SiteChrome.tsx'), css = read('app/instant.css'), explore = read('app/components/market/Explore.tsx');
/** The source between two markers (the first after `from`). */
const between = (text, from, to) => { const start = text.indexOf(from); assert.ok(start >= 0, `${from} is there`); const end = text.indexOf(to, start + from.length); return text.slice(start, end < 0 ? undefined : end); };
/** Every declaration block of instant.css whose selector mentions `selector`, with the media query around it. */
const rulesFor = selector => [...css.matchAll(/([^{}]*)\{([^{}]*)\}/g)].filter(([, sel]) => sel.includes(selector)).map(([, sel, body]) => ({ sel: sel.trim(), body }));

test('the header: AD Media OOH’s logo top left, a Marketplace button, Ask Instant with the Instant mark, the plan and the menu', () => {
  const header = between(chrome, '<header className="nx-header"', '</header>');
  assert.match(header, /<a className="nx-logo in-logo" href=\{ROUTES\.home\} aria-label="AD Media OOH, home">/, 'the logo links home and says so');
  assert.match(header, /<img src="\/brand\/admedia-logo-96\.webp" alt="AD Media OOH" width="237" height="96"/, 'the header-sized logo, with its size set');
  assert.ok(existsSync(at('public/brand/admedia-logo-96.webp')) && existsSync(at('public/brand/admedia-logo.png')), 'both logo files are in the package');
  assert.doesNotMatch(header, /instant-wordmark|instant-icon\.svg|Instant by AD Media, home/, 'the Instant lock-up is no longer top left');
  // In this order: Marketplace, Ask Instant, My media plan, Menu.
  const order = ['className="in-market-button in-corners" href={ROUTES.explore}', 'className="in-ask-button"', 'className="nx-plan-button"', 'className="nx-menu-button"'].map(mark => header.indexOf(mark));
  assert.ok(order.every(position => position > 0) && order.every((position, index) => index === 0 || position > order[index - 1]), 'bar order: Marketplace, Ask Instant, plan, menu');
  assert.match(header, /<span>Marketplace<\/span><\/a>/, 'the Marketplace button says "Marketplace"');
  const ask = between(header, 'className="in-ask-button"', '</button>');
  assert.ok(ask.includes('aria-label="Ask Instant"') && ask.includes('<InstantMark') && ask.includes('openInstant()'), 'Ask Instant keeps the Instant mark, opens Instant, and keeps its name when the word is hidden');
  assert.match(header, /aria-label="Menu"/, 'the menu button keeps its name when the word is hidden');
  assert.doesNotMatch(header, /nx-world-link/, 'Explore 3D world left the bar');
  // The Marketplace word is never hidden on a phone, and every control in the bar is a 44 px target.
  for (const { sel, body } of rulesFor('.in-market-button')) if (!/svg/.test(sel)) assert.doesNotMatch(body, /display:\s*none|visibility:\s*hidden/, `${sel} keeps the Marketplace button on screen`);
  for (const button of ['.in-market-button{', '.in-ask-button{']) assert.match(css, new RegExp(`\\.nx \\${button}[^}]*height:44px`), `${button} is 44 px tall`);
  assert.match(css, /\.nx \.nx-plan-button,\.nx \.nx-menu-button\{min-width:44px/, 'the plan and menu buttons are at least 44 px wide');
});

test('the menu and the footer put campaigns first, then the marketplace, and keep every page reachable', () => {
  const menu = between(chrome, 'const PRIMARY', '];');
  assert.ok(menu.indexOf("'Plan a campaign', href: HOME_SECTIONS.campaign") > 0 && menu.indexOf("'Plan a campaign'") < menu.indexOf("'Marketplace', href: ROUTES.explore"), 'menu: Plan a campaign, then Marketplace');
  assert.ok(menu.indexOf("'Marketplace'") < menu.indexOf("'Book a moment'"), 'then Book a moment');
  const footer = between(chrome, 'aria-label="Site"', '</nav>');
  assert.ok(footer.indexOf('Plan a campaign') > 0 && footer.indexOf('Plan a campaign') < footer.indexOf('>Marketplace<') && footer.indexOf('>Marketplace<') < footer.indexOf('Book a moment'), 'footer: Plan a campaign, Marketplace, Book a moment');
  for (const route of ['plan', 'work', 'about', 'contact', 'moment', 'stations', 'studio', 'requests', 'metaverse', 'login', 'home'])
    assert.match(between(chrome, 'const PRIMARY', 'export const CONTACT'), new RegExp(`ROUTES\\.${route}\\b`), `the menu still links ${route}`);
  // v37: the 3D city is gone, so is its page: the menu has no "Explore 3D world", and /world lands on the marketplace map.
  assert.doesNotMatch(between(chrome, 'const PRIMARY', 'export const CONTACT'), /Explore 3D world|ROUTES\.world/, 'no 3D world in the menu');
  assert.match(read('app/world/page.tsx'), /redirect\(exploreMap\(\)\)/, '/world lands on the marketplace map');
  // v36: the footer keeps the essential links only; the rest are in the menu (checked above), LinkedIn on Contact.
  const footerLinks = [...between(chrome, '<footer className="nx-footer">', '</footer>').matchAll(/<a [^>]*>([^<]+)</g)].map(match => match[1]);
  assert.deepEqual(footerLinks, ['Plan a campaign', 'Marketplace', 'Book a moment', 'My requests', 'Our work', 'About us', 'Get in touch', 'Privacy', 'Terms', 'Credits and map data'], 'footer: the essential links, then the legal ones');
  assert.match(read('app/components/site/ContactPage.tsx'), /CONTACT\.linkedin/, 'LinkedIn is on the Contact page');
  assert.equal(routes.HOME_SECTIONS.campaign, '/#campaign');
  // A link to a section of the open page closes the menu (the browser then scrolls to it).
  assert.match(chrome, /closest\('a\[href\]'\)\) menu\.current\?\.close\(\)/);
  // The footer shows AD Media OOH's logo and keeps Instant as the assistant.
  assert.match(chrome, /aria-label="AD Media OOH, home"><img src="\/brand\/admedia-logo\.png" alt="AD Media OOH"[^>]*loading="lazy"/);
  assert.match(chrome, /\/brand\/instant-lockup\.svg/);
});

test('the home page (v36): campaign first, then location, a moment, past work and the call-back; #screens and #after have moved', () => {
  const marks = ['<InstantHero', 'id="campaign"', 'id="location"', 'id="moment"', 'id="work"', 'id="callback"'];
  const order = marks.map(mark => home.indexOf(mark));
  assert.ok(order.every(position => position > 0), `every section is there: ${marks.filter((_, index) => order[index] < 0).join(', ')}`);
  assert.ok(order.every((position, index) => index === 0 || position > order[index - 1]), 'in the owner’s order');
  for (const id of ['campaign', 'location', 'moment', 'work', 'callback']) assert.equal(home.split(`id="${id}"`).length, 2, `#${id} is used once`);
  assert.equal((home.match(/<section /g) || []).length, 5, 'five sections after the opening');
  // The real screens and the six steps left the home page; old links land where they live now.
  assert.doesNotMatch(home, /id="screens"|id="after"|<Steps|in-screen-row/, 'no #screens or #after section, no steps on the home page');
  assert.equal(routes.MOVED_HOME_SECTIONS['#screens'], '/explore?type=digital', '#screens: the marketplace’s digital screens');
  assert.equal(routes.MOVED_HOME_SECTIONS['#after'], '/moment', '#after: the moment page, which keeps the steps');
  assert.match(read('app/components/instant/MomentPage.tsx'), /<Steps compact\/>/, 'the moment page still lists the six steps');
  // The planner is the heart of the campaign section; nothing else on the page duplicates it.
  const campaign = between(home, 'id="campaign"', 'id="location"');
  if (existsSync(at('app/components/instant/CampaignPlanner.tsx'))) {
    assert.match(home, /import CampaignPlanner from '\.\/instant\/CampaignPlanner';/);
    assert.match(campaign, /<CampaignPlanner\/>/);
    assert.doesNotMatch(home, /PlannerPlaceholder|in-plan-temp/, 'the stand-in is gone once the planner has landed');
  }
  assert.doesNotMatch(home, /in-way-asks|Three ways|Book a Campaign/, 'v34’s campaign starters (now the planner’s job) are gone');
  assert.match(campaign, /<SectionHead id="in-campaign-title"/);
  assert.match(campaign, /href=\{briefHref\(\)\}/, 'and a way to brief the team instead');
  // Three proof points, all live counts from the catalogue (a dash until the marketplace answers).
  const proof = between(campaign, '<ul className="in-proof"', '</ul>');
  for (const total of ['totals?.media', 'totals?.photographed', 'totals?.stationsWithMedia']) assert.ok(proof.includes(`count(${total}) ?? '—'`), `${total} is counted live`);
  assert.equal((proof.match(/<li>/g) || []).length, 3);
  assert.doesNotMatch(proof.replace(/\{[^}]*\}/g, ''), /\d/, 'no number is written into the proof points by hand');
  assert.doesNotMatch(home, /\b(reach|impressions?|eyeballs|audience of)\b/i, 'no reach or audience claims');
  // The opening gets the catalogue's counts.
  assert.ok(/<InstantHero totals=\{totals\}\/>/.test(home) || (/<InstantHero \{\.\.\.hero\}\/>/.test(home) && /const hero = \{ totals,/.test(home)), 'the opening is given the totals');
});

test('one section header everywhere: a numbered kicker, a heading of six words or fewer, at most one sentence', () => {
  const heads = [...home.matchAll(/<SectionHead id="([^"]+)" index="(\d\d)" kicker="([^"]+)" title=\{<>([\s\S]*?)<\/>\}\s*intro="([^"]*)"/g)];
  assert.equal(heads.length, 5, 'every section opens with SectionHead');
  assert.deepEqual(heads.map(head => head[2]), ['01', '02', '03', '04', '05'], 'numbered in order');
  for (const [, id, , kicker, title, intro] of heads) {
    const words = title.replace(/<br\/>/g, ' ').trim().split(/\s+/);
    assert.ok(words.length <= 6, `${id}: "${words.join(' ')}" is six words or fewer`);
    assert.ok(kicker.split(/\s+/).length <= 4, `${id}: a short kicker`);
    assert.equal((intro.match(/[.!?](\s|$)/g) || []).length, 1, `${id}: one sentence ("${intro}")`);
    assert.ok(intro.length <= 100, `${id}: a short sentence`);
  }
  const head = read('app/components/site/SectionHead.tsx');
  assert.match(head, /<p className="in-kicker"><span className="in-kicker-no" aria-hidden="true">\{index\}<\/span>\{kicker\}<\/p>/);
  assert.match(head, /<h2 id=\{id\}>\{title\}<\/h2>/, 'the heading names the section (aria-labelledby)');
  for (const id of ['in-campaign-title', 'in-location-title', 'in-moment-title', 'in-work-title', 'nx-talk-title']) assert.match(home, new RegExp(`aria-labelledby="${id}"`));
  // One scale and rhythm, set once; phones tighter.
  assert.match(css, /--in-h2:clamp\(34px,4\.4vw,64px\);--in-sec-y:clamp\(64px,7vw,112px\)/);
  assert.match(css, /\.nx \.in-head h2\{[^}]*font-size:var\(--in-h2\)/);
  assert.match(css, /@media \(max-width:700px\)\{\n \.nx\{--in-sec-y:44px;--in-head-gap:20px;--in-radius:14px\}/);
  // Body text on phones is 16 px or more.
  assert.match(css, /\.nx \.in-head-intro\{font-size:16\.5px\}/);
  // No extra paragraphs: each section has at most its header sentence, its content and one foot link.
  assert.doesNotMatch(home, /in-near-status[^>]*>\{near === 'asking' \? '[^']*' : near !== 'idle' \? SPOT_FAILURE\[near\] : '[^']+'/, 'no standing note under "near me"');
  assert.doesNotMatch(home, /in-stations|More stations with listings|busiest/, 'the "more stations" chips are gone (the marketplace has them)');
});

test('the honesty essentials stay on the home page, once each', () => {
  // The station figures: each with its publisher and date, and one line on whose figures they are.
  const location = between(home, 'id="location"', 'id="moment"');
  assert.match(location, /<small className="in-board-source">\{place\.source\}<\/small>/, 'each figure’s source and date');
  assert.match(location, /Public estimates, not AD Media’s measurements\./);
  assert.equal((home.match(/not AD Media’s measurements/g) || []).length, 1, 'said once');
  // A moment's screen, slot and price are confirmed by AD Media (v37: no rates in the moment band, so no sheet line there).
  const moment = between(home, 'id="moment"', 'id="work"');
  assert.match(moment, /AD Media confirms the screen, the slot and the price\./);
  assert.doesNotMatch(moment, /money\(|in-card|in-specs/, 'v37: the moment band is the sample design and one button, no screen cards');
  assert.equal((moment.match(/<a /g) || []).length, 3, 'in the source: the sample design, the button and "All digital screens"');
  // A photograph is not a case study; the planner and the call-back carry their own lines.
  assert.match(between(home, 'id="work"', 'id="callback"'), /not case studies/);
  assert.match(read('app/components/site/CallbackForm.tsx'), /name="privacyConsent" type="checkbox" required/, 'the call-back form asks for the privacy consent');
  assert.match(home, /\.slice\(0, 6\)/, 'at most six photographs of past work');
});

test('v38: the glyph motif is back, and the bracket corners: decoration only, off screen they stop, reduced motion has none', () => {
  const glyphs = read('app/components/site/Glyphs.tsx');
  assert.match(glyphs, /className="in-glyphs" aria-hidden="true"/, 'hidden from assistive technology');
  assert.match(glyphs, /new IntersectionObserver\(entries => \{ for \(const entry of entries\) entry\.target\.toggleAttribute\('data-run', entry\.isIntersecting\); \}/, 'runs only near the screen');
  assert.doesNotMatch(glyphs, /requestAnimationFrame|setInterval/, 'CSS animations only, no script loop');
  const total = [...home.matchAll(/<Glyphs seed=\{\d+\}(?: count=\{(\d+)\})?\/>/g)].reduce((sum, match) => sum + Number(match[1] ?? 8), 0);
  assert.ok(total >= 24 && total <= 48, `a few dozen characters (${total})`);
  assert.match(css, /\.nx \.in-glyphs\{position:absolute;inset:0;z-index:-1;overflow:hidden;pointer-events:none;contain:strict/, 'absolutely placed and contained: no layout shift, no taps');
  assert.match(css, /animation-play-state:paused;will-change:transform,opacity\}/);
  assert.match(css, /\n\.nx \.in-glyphs\[data-run\] span\{animation-play-state:running\}/);
  // They keep off the text: in the band above the kicker (a short rise) or in the side gutters, the gutters only on phones.
  assert.match(glyphs, /calc\(24px \+ \$\{random\(\)\.toFixed\(3\)\} \* max\(0px, var\(--in-sec-y\) - 64px - var\(--s\)\)\)/);
  assert.match(css, /\.nx \.in-glyphs span\[data-band\]\{--ra:16px;--rb:-32px;--drift:var\(--dx\)\}/);
  assert.match(css, /@media \(prefers-reduced-motion:reduce\)\{\.nx \.in-glyphs\{display:none\}\}/);
  // The corners are one pseudo-element: no layout shift.
  assert.match(css, /\.nx \.in-corners::before\{content:"";position:absolute;inset:calc\(-1\*var\(--cg,10px\)\);z-index:2;pointer-events:none/);
  for (const corner of ['nx-button in-corners" href={exploreMap()}', 'nx-button in-corners" href={ROUTES.moment}', 'nx-callback-panel in-corners']) assert.ok(home.includes(corner), corner);
});

test('v38: the sections come in once as they reach the screen; figures decode; nothing moves with reduced motion', () => {
  assert.match(home, /document\.documentElement\.setAttribute\('data-motion', ''\)/, 'the entrances are switched on only from the page\'s script');
  assert.match(home, /matchMedia\('\(prefers-reduced-motion: reduce\)'\)\.matches\) return;/, 'and never with reduced motion');
  assert.match(home, /if \(seen\(section\)\) section\.setAttribute\('data-in', ''\)/, 'a section already on screen (a link to it) is simply there');
  assert.match(css, /html\[data-motion\] \.nx \.in-sec:not\(\[data-in\]\) \.in-head h2\{opacity:0;transform:translateY\(34px\);clip-path:inset\(0 0 100% 0\)\}/, 'the heading rises out of a mask');
  assert.match(css, /html\[data-motion\] \.nx \.in-sec:not\(\[data-in\]\) \.in-kicker::after\{transform:scaleX\(0\)\}/, 'the kicker\'s line draws');
  assert.match(css, /calc\(\.36s \+ var\(--i,0\) \* 90ms\)/, 'boards and photographs arrive one after another');
  assert.doesNotMatch(css.slice(css.indexOf('/* v38 ("Fully animated")'), css.indexOf('/* Small print')), /(?:^|[;{])\s*(?:width|height|margin|padding|top|left)\s*:/m, 'transforms, opacity and clip-path only: nothing changes size');
  const decode = read('app/components/site/Decode.tsx');
  assert.match(decode, /<span aria-hidden="true">\{running \?\? text\}<\/span><span className="in-sr">\{text\}<\/span>/, 'the true figure is always there for assistive technology');
  assert.match(decode, /!\/\\d\/\.test\(ch\)/, 'only digits run; letters and punctuation stay');
  for (const figure of ["<Decode text={count(totals?.media) ?? '—'}/>", '<Decode text={place.figure}/>']) assert.ok(home.includes(figure), figure);
  assert.match(home, /message=\{momentTyped === null \? sample\.message : sample\.message\.slice\(0, Math\.max\(0, momentTyped - 1\)\)\}/, 'the moment design types its message once');
  assert.match(css, /html\[data-in-ready\] \.nx\.in-home \.nx-logo\.in-logo img\{animation:in-logo-lit/, 'the header logo lights up as the hero opens');
});

test('past work is a bento of six, and the client logos are one calm row, unaltered, that stops off screen', () => {
  assert.match(css, /\.nx \.in-bento\[data-full\] li:nth-child\(1\)\{grid-column:1\/span 2;grid-row:1\/span 2\}/, 'a large tile');
  assert.match(css, /\.nx \.in-bento\[data-full\] li:nth-child\(6\)\{grid-column:5\/span 2;grid-row:1\/span 2\}/, 'and another');
  const marquee = read('app/components/site/ClientMarquee.tsx');
  assert.match(home, /<ClientMarquee logos=\{clientLogos\} label="In good company"\/>/);
  assert.doesNotMatch(home, /className="nx-clients"/, 'no white slab');
  assert.match(marquee, /aria-hidden=\{copy \? 'true' : undefined\}/, 'the second copy (for a seamless loop) is hidden from assistive technology');
  assert.match(marquee, /alt=\{copy \? '' : logo\.name\}/);
  assert.match(marquee, /watch\(element\)/, 'it moves only while on screen');
  assert.match(marquee, /aria-label=\{paused \? 'Play the logos' : 'Pause the logos'\}/, 'and can be paused (WCAG 2.2.2)');
  assert.match(css, /\.nx \.in-logos-list li\{flex:none;width:148px;aspect-ratio:16\/9;overflow:hidden;border-radius:10px;background:#fff\}/, 'light tiles of one size');
  assert.match(css, /\.nx \.in-logos-row\[data-run\] \.in-logos-track\{animation-play-state:running\}/);
  assert.match(css, /\.nx \.in-logos-track\{animation:none\}\n \.nx \.in-logos-list\[aria-hidden\]\{display:none\}/, 'reduced motion: a still row');
  // Every logo is a square file on white whose artwork sits inside the band a 16:9 tile shows (cover keeps the middle
  // 56%), so the tile crops only white margin: the logos are shown as published.
  const logos = read('app/components/client-data.ts');
  assert.equal((logos.match(/"width": 400,\n\s+"height": 400/g) || []).length, 16, 'sixteen square logo files');
});

test('Book by Location opens the marketplace on its map, the stations open it on that station, and "near me" asks only on a tap', () => {
  assert.equal(routes.exploreMap(), '/explore?view=map');
  assert.equal(routes.exploreNear(), '/explore?near=1');
  assert.equal(routes.exploreStation('Thane'), '/explore?station=Thane');
  const location = between(home, 'id="location"', 'id="moment"');
  assert.match(location, /<a className="nx-button in-corners" href=\{exploreMap\(\)\}>/, 'the main button opens the marketplace map');
  assert.doesNotMatch(location, /ROUTES\.stations/, 'the stations page is not the way in any more');
  assert.match(location, /href=\{exploreStation\(place\.station\)\}/, 'each station with a footfall figure opens the marketplace on it');
  assert.doesNotMatch(location, /href=\{exploreStation\(name\)\}/, 'v36: the chips of more stations are gone (the marketplace lists every station)');
  assert.match(location, /href=\{exploreNear\(\)\} onClick=\{nearMe\}/, '"near me" is a link that asks on the tap');
  // The position is asked for inside the tap handler only, never when the page loads.
  assert.match(between(home, 'const nearMe', '};'), /locate\(\)\.then\(\(\) => location\.assign\(exploreNear\(\)\)/);
  for (const effect of home.match(/useEffect\(\(\) => \{[\s\S]*?\}, \[[^\]]*\]\);/g) || []) assert.doesNotMatch(effect, /locate\(|geolocation/, 'no effect asks for the position');
  assert.match(location, /SPOT_FAILURE\[near\]/, 'a refusal is explained');
});

test('the marketplace reads ?view=map and ?near=1, keeps them in the address, and asks for a position only on a tap', () => {
  assert.match(explore, /const readView = \(\): View => new URLSearchParams\(location\.search\)\.get\('view'\) === 'map' \? 'map' : 'list';/);
  assert.match(explore, /setView\(readView\(\)\)/, 'the address chooses the first view');
  assert.match(explore, /if \(view === 'map'\) params\.set\('view', 'map'\);/, 'and the map view stays in the address');
  assert.match(explore, /sort: params\.get\('near'\) === '1' \? 'near'/, '?near=1 sorts nearest first');
  assert.match(explore, /if \(filters\.sort === 'near'\) params\.set\('near', '1'\);/);
  assert.match(explore, /regions: list\('region'\)/, 'the region filter is still read (the planner’s links use it with view=map)');
  assert.match(explore, /<option value="near">Nearest to me<\/option>/);
  // locate() runs from the "Use my location" button and the Sort list only.
  const calls = explore.match(/findMe\(\)|onClick=\{findMe\}/g) || [];
  assert.ok(calls.length >= 2, 'the button and the Sort list ask');
  assert.equal((explore.match(/locate\(\)/g) || []).length, 1, 'one place asks the browser');
  assert.match(between(explore, 'const findMe', '};'), /locate\(\)\.then/);
  for (const effect of explore.match(/useEffect\(\(\) => \{[\s\S]*?\}, \[[^\]]*\]\);/g) || []) assert.doesNotMatch(effect, /locate\(|findMe\(/, 'no effect asks for the position');
  assert.match(explore, /Distances use the catalogue’s map pins\./, 'distances are said to come from the catalogue’s pins');
});

test('"near me" keeps the position in the tab, rounded, and says why when there is none', async () => {
  const store = new Map();
  const sessionStorage = { getItem: key => store.has(key) ? store.get(key) : null, setItem: (key, value) => store.set(key, String(value)), removeItem: key => store.delete(key) };
  const original = Object.getOwnPropertyDescriptor(globalThis, 'navigator'), originalStore = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
  const fake = geolocation => Object.defineProperty(globalThis, 'navigator', { value: { geolocation }, configurable: true, writable: true });
  Object.defineProperty(globalThis, 'sessionStorage', { value: sessionStorage, configurable: true, writable: true });
  try {
    assert.equal(routes.readSpot(), null, 'nothing until the visitor shares it');
    fake({ getCurrentPosition: ok => ok({ coords: { latitude: 19.186546, longitude: 72.975803 } }) });
    assert.deepEqual(await routes.locate(), { lat: 19.187, lng: 72.976 }, 'rounded to about 100 m');
    assert.deepEqual(routes.readSpot(), { lat: 19.187, lng: 72.976 }, 'and kept in this tab');
    assert.equal(JSON.parse(store.get(routes.NEAR_KEY)).lat, 19.187);
    fake({ getCurrentPosition: (_ok, fail) => fail({ code: 1, PERMISSION_DENIED: 1 }) });
    await assert.rejects(routes.locate(), reason => reason === 'denied');
    fake({ getCurrentPosition: (_ok, fail) => fail({ code: 3, PERMISSION_DENIED: 1 }) });
    await assert.rejects(routes.locate(), reason => reason === 'unavailable');
    fake(undefined);
    await assert.rejects(routes.locate(), reason => reason === 'unsupported');
    for (const reason of ['denied', 'unsupported', 'unavailable']) assert.match(routes.SPOT_FAILURE[reason], /station or an area/, `${reason}: offers another way in`);
    store.set(routes.NEAR_KEY, '{"lat":"x"}');
    assert.equal(routes.readSpot(), null, 'a damaged value is ignored');
  } finally {
    if (original) Object.defineProperty(globalThis, 'navigator', original); else delete globalThis.navigator;
    if (originalStore) Object.defineProperty(globalThis, 'sessionStorage', originalStore); else delete globalThis.sessionStorage;
  }
  // Old links to v34's "ways to book" land on the campaign section.
  assert.equal(routes.MOVED_HOME_SECTIONS['#book'], '/#campaign');
  assert.match(home, /addEventListener\('hashchange', land\)/, 'also when a link on the page changes the address');
});

test('the WhatsApp button steps aside: never on top of something to tap, and out of the way while reading', () => {
  assert.match(chrome, /const TAPPABLE = 'a\[href\],button,input,select,textarea,label,summary/);
  assert.match(chrome, /document\.elementsFromPoint\(x, y\)\.find\(element => !button\.contains\(element\)\)/, 'it looks at what is under the button');
  assert.match(chrome, /root\.toggleAttribute\('data-wa-away', next\)/);
  assert.match(chrome, /new DOMMatrixReadOnly\(transform\)/, 'measured without the slide it makes as it hides (else it would flicker on and off)');
  assert.match(chrome, /xs = \[box\.left - 6, box\.left \+ 12, \(box\.left \+ box\.right\) \/ 2, box\.right - 12, box\.right \+ 6\]/, 'a 5 by 5 grid, so one line of text cannot slip between the points');
  assert.match(chrome, /const focused = Boolean\(document\.activeElement\?\.closest\('\.nx-wa'\)\)/, 'a keyboard user who reached it keeps it');
  assert.match(chrome, /useCornerGuard\(\);/, 'on every public page (the header runs it)');
  // v36: the reading-only exception is the marketplace's list and map (links and pins edge to edge), not a listing or the plan.
  assert.match(chrome, /market = Boolean\(document\.querySelector\('\.mk-page \.mk-explore'\)\)/);
  assert.match(css, /html\[data-wa-away\] \.nx \.nx-wa\[data-shown\]\{opacity:0;visibility:hidden/, 'hidden, and out of the tab order, while away');
  assert.match(css, /\.nx \.nx-footer\{padding-bottom:calc\(26px \+ 74px/, 'room for it at the very end of a page on a phone');
  // v36: the footer's links are 44 px targets, and the legal line has room below it for the button.
  assert.match(css, /\.nx \.nx-footer-links a\{min-height:44px/);
  assert.match(css, /\.nx \.nx-footer-legal a\{display:inline-flex;align-items:center;min-height:44px\}/);
});

test('the home page and the header work on the React 18 static copy', () => {
  // React 18.3 drops inert={…} and does not know fetchPriority; the static copy runs it.
  for (const [name, source] of [['Landing.tsx', home], ['SiteChrome.tsx', chrome], ['ClientMarquee.tsx', read('app/components/site/ClientMarquee.tsx')], ['Glyphs.tsx', read('app/components/site/Glyphs.tsx')]]) {
    assert.doesNotMatch(source, /\binert=\{/, `${name}: no inert prop`);
    assert.doesNotMatch(source, /fetchPriority=/, `${name}: no fetchPriority prop`);
  }
  // Every address the home page adds is built in routes.ts on one line, for the static build to rewrite if it must.
  for (const line of ["export const exploreMap = () => `${ROUTES.explore}?view=map`;", "export const exploreNear = () => `${ROUTES.explore}?near=1`;", "export const HOME_SECTIONS = { campaign: '/#campaign', location: '/#location', moment: '/#moment' } as const;", "  '#screens': exploreType('digital'),", "  '#after': ROUTES.moment,"])
    assert.ok(read('app/lib/routes.ts').split('\n').includes(line), line);
});
