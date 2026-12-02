# v36 brief: "More better": the opening, the campaign planner, and a polish of the whole design

Shared brief for the agents building v36. Main session integrates, builds the static copy and packages.

## The owner's request (1 Dec 2026, 06:42, after v35)

"More better". Asked what to improve first, he chose three of four options (not the Instant AI one):

1. **Opening animation**: closer to his reference: richer 3D, glitch, camera moves.
2. **Campaign planner**: a stronger booking flow, design and results.
3. **Poora design polish**: every section's layout, photos, typography and mobile.

Read `docs/v35-instant-os.md`, `docs/v35-hero.md`, `docs/v35-instant-ai.md`, `docs/v35-home.md` and
`docs/v35-review-2.md` for where v35 stands.

## Workspace

- Source: **/home/claude/v36** (a copy of v35 as delivered; v35 stays untouched).
- Dev server: http://localhost:5178/ serves /home/claude/v36. Don't restart or stop it; tell main if it dies. For your own
  static or timing tests, use your own port (not 5177, 5178 or 8795).
- Reference recording: the owner's screen recording of shvgvn.com. Use **only frames after 25 s**:
  `scratch/v35/hero/ref-f12-30.jpg` and `scratch/v34/ref/key-*.jpg`. **Never open, copy or use `scratch/v34/ref/f-01`
  to `f-11`, `sheet-1.jpg` or anything before 25 s**: they show the owner's own browser and searches.
- Scratch: `/home/claude/scratch/v36/<your-name>/`.

## Standing rules (breaking one is a failure)

- Never invent data. Listings, photos, rates and counts come from the catalogue. Public figures come from
  `app/data/area-knowledge.json`, with publisher and date, and are never added into "reach". No impressions or audience
  numbers.
- Label what is unverified. Rates are AD Media's monthly sheet rates (19 Nov 2026). Availability and map pins are as
  supplied. Nothing is booked or charged online: AD Media confirms availability and the price.
- No real site photos inside 3D or glyph scenes; real photos stay in cards. 3D scenes are illustrative and say so.
- Don't copy the reference's character, words, logo or fake "virus/hacked" alerts. Take only its treatment: CRT boot,
  glyph-drawn 3D, glitch, brackets, ember on warm black.
- Preserve existing features. Keep `tsc` clean and every test passing; update only the assertions about your own
  files. Use no new fonts, heavy libraries, paid generation or external requests. Respect reduced motion. Keyboard
  and focus must work.
- Budgets (home page, phone, 4G, CPU x4, static copy): ≤ 900 KB and ≤ 35 requests. First amber boot line ≤ 0.5 s
  after the HTML. Instant bar usable ≤ 10 s. No long task over 200 ms after start-up. The still path (reduced motion,
  Save-Data, 2g/3g) fetches zero 3D code. Opening code ≤ 150 KB raw.
- The static (Netlify) copy rewrites exact lines. Keep any address or switch you add on one constant line, and list
  those lines in your report.

## 1. The opening (A1): closer to the reference

Study the reference frames again (after 25 s only). What its opening has that ours has less of:
- **CRT glow**: thick orange bloom on the boot text, scanlines, slight barrel curve, flicker, a strong vignette, and
  chromatic split on the glitches.
- **A dramatic interstitial** after "SYSTEM READY": a full-screen colour moment with a big glyph button
  ("START"/"ENTER"). Ours should say something true and ours, for example a red-to-amber broadcast card with
  [ ENTER ]. It continues by itself after about a second; a tap continues at once. No fake alerts.
- **One big hero object drawn in dense, lit glyphs**, central and close (the reference uses a face with glowing eyes).
  Suggestion: AD Media's own logo mark as a 3D glyph sculpture, lit, turning, its sash in AD Media's colours, which the
  camera flies through into the city. A1 chooses the object.
- **Camera**: one continuous cinematic path with eased acceleration. Use only deliberate glitch cuts. Swoop low between
  glyph towers past glyph hoardings, then rise to the giant screen. Once settled: a slow orbit or sway, and a pull-back
  linked to scrolling as the visitor leaves the hero.
- **Glyphs that drift** out of the hero as it scrolls away. (Page-wide glyph accents are A3's; see section 3.)
- Optional, if time allows: sound off by default behind a small toggle, with procedural WebAudio boot beeps, typing
  ticks and glitch noise (no audio files).

Keep:
- the true boot lines and counts;
- the campaign/moment bar and its contract, Skip from the first line, once per visit, and the 10 s cap;
- the screen never behind the heading;
- the still path, the budgets, and the label "Illustrative".

## 2. The campaign planner (A2): a stronger flow and results

- **Plan live**: the result updates as the inputs change (debounced), with no button to press first. A starting plan is
  visible at once, labelled as made from the default answers ("Change anything; the plan follows").
- **Results first**:
  - Desktop: compact controls in a sticky column (chip rows, the two sliders) beside the result.
  - Phone: a one-line summary of the answers ("₹3 lakh a month · 1 month · All areas · Instant chooses ·
    Edit") that opens the controls, with the result right below. A sticky bar carries the monthly total and
    "Request a quote".
- **Show the plan, not only list it**:
  - a budget bar split by media type, labelled;
  - a small map drawn in SVG from `public/journey/data/coast.json` (Natural Earth, public domain) with the picks' pins.
    Use only listings with usable coordinates, and label it "Map pins as supplied by AD Media; some are not verified";
  - bigger photo cards with code, sheet cost, source and the reasons.
- **One honest stretch suggestion**: "With ₹X more a month: <a real listing that would fit>".
- **Presets**: three or four example briefs as chips that fill the form and plan at once.
- **Keep everything v35 has**:
  - swap, remove and fill; add all to the media plan;
  - print; the map link; near me;
  - the quote request (SENDS) and WhatsApp;
  - prefill from the hero, the event and `?plan=`;
  - the assumed-budget note; "Ask about"; per-board costs; sources and dates.
- Planning stays under 10 ms.

## 3. Polish of the whole design (A3)

- **Home sections**: one section-header system (kicker, heading, one-line intro), the same scale, spacing and
  alignment everywhere. Tighter vertical rhythm, especially on phones (the page is about 10,800 px tall at 390 wide).
- **The glyph motif across the page**: a light decorative layer of drifting amber glyphs (a few dozen characters, CSS
  transforms or one small canvas), and bracket corners on key panels and buttons, like the reference's [ ]. It stops
  off screen and is absent with reduced motion. No layout shift.
- **Typography**: body 16 to 17 px on phones with at least 4.5:1 contrast; consistent weights; Doto for figures only.
- **Photos**:
  - real-site cards with one aspect ratio, a subtle frame and a clear caption hierarchy;
  - past work as a bento grid with a few larger tiles;
  - client logos without the full white slab (light tiles of one size, or a marquee; logos unaltered).
- **Cards and actions**: one primary action per card; tidy spec rows; the six steps as a timeline on desktop and
  compact on phones; the same buttons and links everywhere (white pill primary, ghost secondary, underlined text links).
- **Header, menu and footer**: a final polish.
- **Inner pages, consistency only** (no restructuring): marketplace list and map, listing page, media plan, moment,
  requests, contact, about, work, 3D world. Align page headers, card borders and radius, buttons and type scale
  (noir.css, app/components/market/marketplace.css, instant.css). Leave the admin unchanged.
- **Start-up cost** (A5's P2): consider `content-visibility: auto` with size hints on home sections below the
  opening, if anchors still land correctly.
- Check every page at 360, 390, 412, 1280 and 1440: no sideways overflow, touch targets ≥ 44 px.

## File ownership (edit only your files; read anything)

- **A1 hero**: public/instant/**, app/components/instant/InstantHero.tsx, app/instant-hero.css,
  public/journey/creative.js, scripts/instant-*, tests/instant-hero.test.mjs.
- **A2 instant-ai**: app/components/instant/CampaignPlanner.tsx, planner.ts, plan-link.ts, places.ts, converse.ts,
  search.ts, InstantPanel.tsx, app/instant-ai.css, tests/instant-ai.test.mjs.
- **A3 home and design**: app/components/Landing.tsx, app/components/site/** (SiteChrome, AboutPage, ContactPage,
  CallbackForm and the other site pages' layout only), app/instant.css, app/noir.css,
  app/components/market/marketplace.css, app/components/market/Explore.tsx (layout only),
  app/components/instant/MomentPage.tsx and RequestsPage.tsx (layout only), tests/home-v35.test.mjs (or a new
  tests/home-v36.test.mjs).
- **A5 review**: no app files. Writes docs/v36-review-*.md and messages main.
- **Main**: everything else (layout.tsx, page.tsx, package.json, docs, privacy/terms, the static build, packaging).

All three builders may update assertions about their own files in tests/instant.test.mjs and tests/site.test.mjs.

## Contracts (unchanged unless agreed through main)

- The planner opens with `openPlanner(text?)` and the `'ad-plan-campaign'` event (plan-link.ts).
- `openInstant(text?)` opens the panel.
- The hero receives `totals`.
- Home section ids: #campaign, #location, #moment, #screens, #after, #work, #callback.
- The page-to-frame messages are in docs/v35-hero.md. Changes are A1's, and must stay backward compatible within
  InstantHero.

## When you finish

Write `docs/v36-<your-name>.md`: what changed, before/after screenshots you looked at (sizes), measurements, the exact
lines the static build must rewrite, and known issues. Send main a short report.

## ADDED 09:11: minimalist, to-the-point content (the owner: "remove unneeded extra content, make it minimalist, to the point")

This overrides anything above that adds text. Fewer words, fewer sections, more air. Decisions:

- **Home order (A3)**: opening → #campaign (the planner) → #location → #moment → #work → #callback.
  - **#screens** leaves the home page. At most 3 real-screen cards fold into #moment, with "All digital screens".
  - **#after** (the six steps) leaves the home page; it stays on /moment.
  - Keep old links working: `#screens` → the digital screens in the marketplace, `#after` → /moment
    (MOVED_HOME_SECTIONS). Tell main the new mapping for the static copy.
- **Every section**: a kicker, a heading of 6 words or fewer, and at most one sentence. No second paragraph, no
  repeated disclaimers.
- **#location**: map button, Near me and the four station boards. Drop the "more stations" chips (the marketplace
  has them). One line for the figure note.
- **#work**: at most 6 photos in the bento and one logo row.
- **#callback**: a short heading, the form, and phone/WhatsApp/email on one line.
- **Footer**: the essential links only.
- **Hero (A1)**: heading, one short line, the bar, at most two examples, and one honesty line ("Nothing is booked
  online; AD Media confirms availability and price."). The illustrative label stays, kept short. The boot's own lines
  stay (they are the animation).
- **Planner (A2)**:
  - terse labels;
  - the "How Instant plans" list leaves the default view (a collapsed "How it picks" at most);
  - one combined line for the rates source and "not a booking";
  - no other explanatory paragraphs.
- **Inner pages (A3)**: trim paragraphs that repeat the same disclaimer. Don't restructure.
- **Never cut the honesty essentials**:
  - the rate source and date wherever a rate shows;
  - "AD Media confirms availability and the price" once on each booking path;
  - "Illustrative" on 3D;
  - each figure's source and date (small type is fine);
  - the unverified map-pin label;
  - the privacy consent on forms.
