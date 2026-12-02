# v35 brief: shared by the five agents (read all of it before you start)

## The owner's feedback on v34 (1 Dec 2026, 04:04 IST, Hinglish, from his phone)
Verbatim: "Animation more better see this was refrance and what u r giving / And left upper logo of instant replace it
with admedia / And make book campaign section More better / Book my location open marketplace / Make marketplace button
on top.also / Main business campaign hi hai it's / More better camera movement and make it clear easy to load make it
light so that it lods flowless make 5 agent to review and build everything give me the version add more features in
instent ai"

Meaning:
1. The opening animation must be much better, in the spirit of his reference site (below), not what v34 gives.
2. Top-left logo: AD Media OOH's logo instead of the Instant lock-up (Instant stays as the assistant and product name).
3. "Book a Campaign" must be much stronger. **Campaigns are the main business**; moments are secondary.
4. "Book by Location" opens the marketplace (with its map), not the stations page.
5. A Marketplace button in the top bar, visible on phones too.
6. Smoother, better camera movement; clear; light; it must load fast and run without stutter on phones.
7. More features in Instant (the assistant).

He deployed v34 by Netlify drag-and-drop (static copy): https://silver-centaur-cb1999.netlify.app/ . His phone
screenshots: /mnt/user-data/uploads/6fc0e2f3-image.png, f7c4d514-image.png, 2e0956a2-image.png, 67b78a8e-image.png,
edc37c7f-image.png (in the last one the giant screen sits behind the "Book media. Instantly." heading: fix that).

## The reference (his screen recording of shvgvn.com; frames already extracted, do not re-extract)
/home/claude/scratch/v34/ref/sheet-2.jpg and sheet-3.jpg (25 s to 72 s), key-*.jpg, f-12.jpg to f-30.jpg.
PRIVACY: frames before 25 s (sheet-1.jpg, f-01 to f-11) show the owner's browser and recent searches. Never put them,
or anything from them, in a deliverable.
What it does: an orange CRT "BIOS" boot log typed line by line with dot leaders and OK flags ("SYSTEM READY"), a glitch to
a red error screen with a START button, then a full-screen 3D scene rendered entirely as amber ASCII glyphs on black with
CRT curvature, scanlines and vignette (a face made of characters, glowing red eyes, UI buttons also drawn in glyphs, a
green glyph "ENTER" button), glitch/noise transitions, then the site: black, orange accent, bold display type, small
monospace labels, glyph particles (# ; 7 & D) drifting in the background, big orange counters ("8 YEARS", "100+").
One coherent glyph language; every transition is a moment; it loads fast because a simple 3D model looks rich through
the glyph shader.

## Direction for v35 (decided by the main session; do not re-litigate)
- **Opening = "Instant OS"**: a reference-style boot in AD Media's amber, with real catalogue counts and the sourced
  facts as boot lines (instant/facts.ts), a glitch transition, then a light 3D Mumbai (procedural towers, sea front,
  a few billboards; optionally a brief glyph Earth to Mumbai moment) rendered as amber glyphs/LED dots, the camera gliding
  to the giant screen. The giant screen and the visitor's design are the only full-colour things. Then the Instant bar.
  About 7 to 9 seconds, skippable, once per visit, none with reduced motion. The realistic city of v33/v34 stays on the
  "Explore 3D world" page only; the home page must not load journey/world.js, realism.js, life.js, station.js.
- **Campaign first**: the hero bar has two modes, Campaign (default) and Moment. Campaign: "What are you promoting, and
  where?"; the giant screen shows the brand's words; the button plans the campaign (opens the planner). Moment: the v34
  birthday/anniversary/launch/shout-out flow to /moment.
- **Header**: AD Media OOH logo top left (public/brand/admedia-logo.png), a Marketplace button (visible on phones),
  Ask Instant (the Instant mark), My media plan, Menu.
- **Home order**: opening; Plan a campaign (the planner, the strongest section); Book by Location (opens the
  marketplace map; stations with sourced footfall; "near me"); Book a moment; real digital screens; the six steps;
  past work; call-back. Copy stays plain English, honest, short.

## Standing rules (from the owner and the project; breaking one is a failure)
- Never invent data: every listing, rate, photo, coordinate and count comes from the catalogue (or app/data); every
  public figure has its publisher and date (app/data/area-knowledge.json). No reach, impressions or audience numbers.
- Nothing is booked or charged on the site: "Request sent" until AD Media confirms; no one-day prices (rates are monthly,
  AD Media's sheet of 19 Nov 2026). Unverified availability or pricing is labelled.
- The 3D city is illustrative; say so beside every 3D view. No real site photographs inside the 3D scene.
- Existing features keep working (marketplace, plan, stations, Try your ad, 3D world, studio, admin inbox, call-back,
  WhatsApp, /moment, /requests, privacy/terms/credits).
- No paid services or generation (Higgsfield, Firecrawl, image APIs). Network: npm and GitHub only from the shell.
- Never `rm` with wildcards; remove files one by one by name (overwriting is fine). No git commits.
- Do not stop or restart the dev server. Do not touch /home/claude/v33, v34, demo33, demo34, outputs/.
- Accessibility floor: keyboard, visible focus, reduced motion, labels, contrast; 3D frames are aria-hidden with the same
  information in the page.

## Workspace
- App: /home/claude/v35 (vinext = Next on Vite, React 19; Cloudflare Workers + D1). Dev server already running:
  http://localhost:5177 (log /home/claude/scratch/v35/dev-5177.log). Pages: / (home), /moment, /requests, /explore
  (marketplace), /stations, /world, /try, /plan, /contact, /about, /work, /privacy, /terms, /credits, /workspace (admin).
- Type check: `node node_modules/typescript/bin/tsc --noEmit -p .` (in /home/claude/v35; ~20 s).
- Tests: `node --test tests/backend.test.mjs tests/tour.test.mjs tests/market.test.mjs tests/site.test.mjs tests/instant.test.mjs`
  plus your own new test file (add it to package.json "test" only if the main session asks; tell it the file name).
- Screenshots: Python Playwright is installed. WebGL needs `chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])`.
  Software rendering is 5 to 20 times slower than a phone: judge speed by your own frame-time logs and budgets, not by
  wall-clock in screenshots. Use page.screenshot (JPEG, quality 80). Look at every screenshot you take.
- Your scratch folder: /home/claude/scratch/v35/<your-agent-name>/. Lab pages for testing in isolation are allowed under
  app/lab-<name>/page.tsx; delete them (by name) before you report.
- Phones to check: 360x780, 390x844, 412x915 (is_mobile, dpr 2); desktop 1440x900 and 1280x720.

## Code map (what exists)
- Home: app/components/Landing.tsx; opening: app/components/instant/InstantHero.tsx; 3D frame (v34): public/journey/
  index.html?hero with hero.js, creative.js (the design drawing, plain canvas), hero-still.html (no-WebGL still).
  Contract v34: docs/v34-hero-contract.md. Fonts: Archivo (wdth axis), DM Sans, Doto (dot-matrix), served from /fonts.
- Instant: app/components/instant/InstantPanel.tsx (panel, `openInstant(text?)`), search.ts (search mode),
  facts.ts, moments.ts, MomentPage.tsx, RequestsPage.tsx, CreativeCanvas.tsx (loads /journey/creative.js by full URL),
  Steps.tsx, agent.ts (v35 stub: askAgent returns null).
- Catalogue in the browser: `useCatalogue()` from app/components/market/store.ts (PublicSite[] with photos, rate,
  status, lat/lng, coordinateStatus, station, city, format, size, slot/loop); media plan: `usePlan()`, `planActions`;
  model helpers in market/model.ts (money, formatLabel, regionLabel, titleOf, sitePath, distanceKm, areaKeyFor...).
  Counts: `useStationOverview()` from components/StationNetwork.tsx (totals.media, digital, static, station...).
  Area research: app/data/area-knowledge.json (places with profile, audience, traffic figures and sources) and
  market/AreaKnowledge.tsx. Routes: app/lib/routes.ts (ROUTES, exploreType, exploreRegion, exploreStation, briefHref).
  Enquiries API: POST /api/enquiries (app/lib/enquiries.ts: enquiryInput, brief incl. `moment`), admin inbox in
  app/components/Workspace.tsx. Marketplace: app/components/market/Explore.tsx (has list/map views in state).
- Styles: app/noir.css (site shell, tokens --nx-*), app/instant.css (tokens --in-*, helpers, header lock-up, home
  sections, steps, moment, requests), app/instant-hero.css (opening), app/instant-ai.css (panel and planner).
  Palette: Ink #0B0907, Panel #17120E, Cream #F3E8D8, Ash #A8988A, LED amber #FFB547, Ember #FF5A1F; AD Media
  spectrum (logo colours) #22A93A #DBDB00 #F06A00 #E01B24 #DF1482 #6D2683 #2B3A9B #07B2F2.
- Static (Netlify) copy: built by the main session from /home/claude/demo35 (not yet created). It runs without a
  server: every `const SENDS = true;` switch becomes false there, frame URLs become relative, `fetch('/api/…')` is
  answered in the page. So: inside public/ frames use relative paths only; in app code keep any address you add in
  ONE constant line (the static build rewrites exact lines), and tell the main session which lines.

## File ownership (edit only your files; read anything)
- A1 hero (animation): public/instant/** (new light frame), app/components/instant/InstantHero.tsx,
  app/instant-hero.css, public/journey/creative.js (add a "campaign" design), scripts/instant-*.py|mjs (new),
  tests/instant-hero.test.mjs (new). May update assertions about these files in tests/instant.test.mjs.
- A2 instant-ai: app/components/instant/InstantPanel.tsx, search.ts, new planner.ts + CampaignPlanner.tsx (+ any
  new instant/*.ts(x) for its features), app/instant-ai.css, tests/instant-ai.test.mjs (new). May update assertions
  about these files in tests/instant.test.mjs.
- A3 home: app/components/Landing.tsx, app/components/site/SiteChrome.tsx, app/instant.css,
  app/components/market/Explore.tsx (only to open the map from the address, e.g. ?view=map, and ?near=1 if needed),
  app/lib/routes.ts, MomentPage.tsx/RequestsPage.tsx (layout fixes only), tests/home-v35.test.mjs (new). May update
  assertions about these files in tests/site.test.mjs and tests/instant.test.mjs.
- A4 agent-api: app/components/instant/agent.ts, app/api/instant/route.ts (new), app/lib/instant-agent.ts (new,
  server side), netlify/functions/instant.mjs (new), app/privacy/page.tsx and app/terms/page.tsx (Instant sections only),
  tests/instant-agent.test.mjs (new).
- A5 review: no app files. Writes docs/v35-review-*.md and messages.
- Main session: everything else (package.json, layout.tsx, docs/, README, static build, packaging).

## Contracts between agents
- Opening the planner from anywhere: `window.dispatchEvent(new CustomEvent('ad-plan-campaign', { detail: { text } }))`.
  A2's CampaignPlanner listens (prefills from text, scrolls itself into view: it lives in the home page section with
  id="campaign"). A2 exports `openPlanner(text?: string)` doing exactly that, from CampaignPlanner.tsx.
- Opening Instant: `openInstant(text?)` from InstantPanel.tsx (exists).
- The hero (A1) gets `totals` (StationOverview totals or null) and renders the boot with real counts; nothing waits for
  the network: a count shows when it is known, else the line shows without it.
- creative.js designs: birthday, anniversary, launch, shoutout (moments) plus `campaign` (brand words; A1). The booking
  page and moments.ts keep the four moment designs.
- agent.ts (A4) is the only door to the AI; A2 calls `askAgent(turns)` first and falls back to search mode on null.
  The agent returns listing codes only (see the types in agent.ts).
- Home page section ids: #campaign (planner), #location, #moment, #screens, #after, #work, #callback.

## When you finish
Write docs/v35-<your-agent-name>.md (what you built, files, how you checked it, known issues, any exact lines the
static build must rewrite) and reply with a short report: files changed, checks run (tsc, tests, screenshots at which
sizes, frame times), open issues. Keep tsc clean and existing tests passing (update only assertions about your files).
