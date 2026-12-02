# v36 home and design polish (design builder)

The owner asked for "poora design polish" (every section's layout, photos, typography, mobile), then at 09:11
"remove unneeded extra content, make it minimalist, to the point" (docs/v36-brief.md, "ADDED 09:11"). I took over the
stopped agent's partial work (SectionHead.tsx, Glyphs.tsx, Landing.tsx, SiteChrome.tsx, noir.css, instant.css after
08:26). It predated the 09:11 decision, so I kept its system (header, corners, glyphs, cards, tokens) and redid the page
to the minimal brief.

## What changed

### Home page (app/components/Landing.tsx, app/instant.css section 4)

**Order.** The opening (A1's) → `#campaign` → `#location` → `#moment` → `#work` → `#callback`: five sections (v35 had seven).
- `#screens` left the home page. Three real screens (digital, not booked, with a photograph and a rate, cheapest first,
  one per place) now sit in `#moment`, with "All 32 digital screens" (live count) linking to the marketplace.
- `#after` left the home page. The six steps stay on /moment (the compact list beside the form), on the "sent" page and
  on My requests.

**One header for every section** (site/SectionHead.tsx): `[0N] KICKER ——`, then a heading of six words or fewer, then at
most one sentence (both rules are tested). The scale is `--in-h2` (clamp 34–64 px; 30–38 px on phones) and the rhythm
is `--in-sec-y` (64–112 px; 44 px on phones). On desktop the heading is on the left and the sentence on the right, on
its baseline. The campaign header is top-aligned, because its counts make the right column the taller one.

| Section | Now | Removed |
|---|---|---|
| `#campaign` | "Put your brand across Mumbai." (one sentence), three live counts, A2's planner, "Or share a brief with the team" | the second "nothing is booked" line: the planner carries the rates' source and "AD Media confirms availability and the price" once |
| `#location` | "Start from the map.", the map button (corners), Media near me, the four station boards (figure, definition, **publisher and date in small type**, listings there), one line "Public estimates, not AD Media’s measurements." | the "more stations" chips; the standing near-me paragraph (the status line appears only while asking or after a refusal) |
| `#moment` | "One message, on a screen." + "…; AD Media confirms the slot and price.", the sample design, "Book a moment" (corners), three screen cards, "All 32 digital screens" | the extra paragraph; the separate screens section |
| `#work` | "Out on the street." + "Each photograph is one of AD Media’s own sites; it is not a case study.", a bento of six (two large tiles), one logo row, "See all 201 photographed sites" | two photographs, the white slab, the logo fine print |
| `#callback` | "Rather talk it through?", one sentence, phone · WhatsApp · email **on one line**, the form | "Share the full brief" (the campaign section has it); the panel's own title |

- **Screen cards**: a 4:3 photograph, a quiet frame, title, place, spec rows (size, plays, listed rate with "AD
  Media’s sheet, 19 Nov 2026" under it), and one action: the title's link covers the card and goes to
  `/moment?screen=CODE` ("Book a moment here"). On phones each card is a compact row, with the photograph on the left.
- **Bento** (desktop): `[1 1][2][3][6 6] / [1 1][4][5][6 6]`. Tablet: one large tile and five small ones. Phone: one
  wide tile over four small ones. Captions sit on the picture (title on up to two lines).
- **Client logos** (site/ClientMarquee.tsx): one row of light 16:9 tiles of one size, logos unaltered.
  - Each file is a square logo on white, and the 16:9 band shows the middle 56 % of its height. I measured every logo's
    artwork: the tallest (Adityaraj) spans 25.5–72 % of the height, inside the 21.9–78.1 % shown, so only white margin
    is cropped.
  - A calm marquee: 80 s per loop, with a hidden second copy for a seamless loop. It moves only while on screen
    (`watch`), stops under a resting pointer or on focus, and has a Pause/Play button (WCAG 2.2.2).
  - With reduced motion it is a still row the visitor can scroll.
- **Call-back**: on desktop the four fields sit in one row, with the consent beside the button. The contact line is
  text links. It stays on one line at every width: a container query switches to "Call · WhatsApp · Email" when the
  column is under 500 px, and each link's name keeps the number or the address. On desktop the column is wider, so the
  number and address show from about 1,100 px up.

**Glyph motif** (site/Glyphs.tsx): 34 amber characters on the page (25 on phones), animated with CSS transform and
opacity only.
- They run only while their section is near the screen (one shared IntersectionObserver) and are absent with reduced
  motion.
- They are absolutely placed in a contained layer, so they cause no layout shift and catch no taps.
- I changed the placement. The partial version let a glyph drift across the call-back sentence. Now they keep to the
  band of padding above each kicker (a short rise that stays inside the band at every width) and to the side gutters.
  On phones they use the gutters only.
- Measured: no visible glyph over any text, photograph or control in about 580 samples at 1440, 1280, 1024, 390 and
  360.

**Bracket corners** (`.in-corners`, one `::before`, no layout shift):
- always on: the map and moment buttons, and the call-back panel;
- on hover and focus: the station boards and the Marketplace button in the bar.

The planner draws its own corners.

**Typography and contrast**:
- Phones: section sentences are 16.5 px, page intros 17 px, and the home form's consent 14.5 px.
- Small print is at least 14 px, in #9d9aa3 or #85858f on the warm black (5.1–7.4 : 1).
- Doto is used only on figures: counts, station figures, rates and step numbers.

**Header, menu, footer** (site/SiteChrome.tsx, instant.css section 2):
- The AD Media logo stays top left, and Marketplace stays in the bar on every size.
- The menu's items are capped at 8.2vw, so none wraps at 360–412 ("Explore 3D world" did).
- The footer keeps the essential links only: Plan a campaign, Marketplace, Book a moment, My requests, Our work, About
  us, Get in touch, then Privacy, Terms, and Credits and map data.
- Explore 3D world, Stations and trains, Try your ad, Metaverse Studio and Client login stay in the menu. LinkedIn is
  on Contact. The "Big ideas" line is gone.

**WhatsApp button**: v35's reading-only exception now applies to the marketplace's list and map only (`.mk-explore`).
A listing and the media plan follow the full rule: before this, the button sat on "Check dates & get a quote".

**`content-visibility: auto`** on `#location`, `#moment`, `#work` and `#callback`, with measured size hints (desktop
640 / 930 / 920 / 650 px; phones 800 / 1090 / 940 / 900 px). Anchors still land (see Checks).

### Inner pages (consistency and trimming, no restructuring)
- **Page headers**: every page now has the same amber monospace kicker with its hairline, then the h1 and the intro.
  - The partial work's inner-page kickers were restyled by `.nx-page-head p` (18.7 px, cream). They are 13 px amber
    now.
  - New kickers: /moment "Digital screens", /requests "Your moments". /work's kicker is now "Past work" (it repeated
    the h1).
- **Intros cut to one sentence where they repeated a disclaimer**:
  - /moment: "Send it for approval; AD Media confirms the slot and the price" went, because the rate line and the send
    note already say it;
  - /requests, /work and /contact, likewise.
- **Marketplace**: `.mk-eyebrow` and `.p-eyebrow` get the same hairline. A listing and the media plan now line up with
  the logo (the site's gutter: 63 px at 1440, was 104). The list column is 20 px from the edge on phones (was 16). The
  listing tabs are at least 44 px wide at 360.
- **Older pages** (Stations and trains, Try your ad): the h1 is on the inner pages' scale (72 px at 1440, was 81).
- **About page logos**: the tiles are now 16:9, like the home row. The partial work's 2:1 tile cleared Adityaraj's
  artwork by 2 px; all 16 logos now show whole (checked at 1440).
- Kept from the partial work: card radius 16 px (14 on phones) shared with the marketplace, the 44 px target fixes, and
  the inner-page h1 scale. The admin workspace is untouched.

## Files
- `app/components/Landing.tsx`: rewritten.
- `app/components/site/SectionHead.tsx`: the partial agent's file, comment updated.
- `app/components/site/Glyphs.tsx`: the partial agent's file; placement rewritten, `watch` exported.
- `app/components/site/ClientMarquee.tsx`: new.
- `app/components/site/SiteChrome.tsx`: footer, corner-guard exception, Marketplace corners.
- `app/components/site/AboutPage.tsx`, `ContactPage.tsx`, `WorkPage.tsx`: kicker and intro.
- `app/components/instant/MomentPage.tsx`, `RequestsPage.tsx`: kicker and intro (layout only).
- `app/lib/routes.ts`: two `MOVED_HOME_SECTIONS` entries.
- `app/instant.css`: tokens, corners, glyphs, header, menu and footer, section 4 rewritten, content-visibility.
- `app/noir.css`: scale, kickers, marketplace alignment, older pages' h1.
- `app/components/market/marketplace.css`: tab width.
- `tests/home-v35.test.mjs`: rewritten for v36, 12 tests. The name is kept, so the list in package.json is unchanged.
- `tests/instant.test.mjs`: home-order assertion only.
- `app/components/market/Explore.tsx`: not changed.

## Checks
- `npx tsc --noEmit -p .`: clean.
- `node --test tests/home-v35.test.mjs tests/site.test.mjs tests/instant.test.mjs`: 28 of 28 pass.
- The whole `npm test` list: 160 tests, 159 pass, 1 skipped (as before), 0 fail.
- eslint on my files: 0 errors (the site-wide `<img>` warnings only).
- Horizontal overflow: none on the home page or any of the 12 inner pages at 360, 390, 412, 1280 and 1440.
- WhatsApp button, scrolled down and up in steps:
  - home at 390×700, 360×780, 412×915, 1280×720 and 1440×900: never shown over anything tappable;
  - /moment, /contact, /requests, /work, /about and /plan at the three phone sizes: never;
  - a listing page at 1280, 1440, 390 and 360: never (it was 1–12 positions before the exception fix).
- Anchors:
  - `/#campaign`, `#location`, `#moment`, `#work`: land 8 px below the header, at 390 and 1440, and stay after
    scrolling up and down.
  - `#callback`: lands at the header's edge (the section's padding keeps the kicker in view).
  - In-page hash jumps land the same with and without content-visibility.
  - `/#screens` lands on `/explore?type=digital`, `/#after` on `/moment`, `/#book` on `/#campaign`.
- Long tasks after start-up, scrolling the whole home page (dev server, so pessimistic): none over 200 ms.
  - Phone at CPU ×4: 1 long task, max 57 ms (88 ms with reduced motion).
  - Desktop with software WebGL: max 110 ms.
- External requests from the home page: 0.
- The "near me" refusal shows its explanation under the buttons; the layout holds at 390.

### Screenshots looked at (scratch/v36/design/shots)
- Home, full page:
  - `v1`–`v3` at 390 and 1440 (during the work);
  - `f1` at 360, 412 and 1280, and `final` at 360, 390, 412, 1280 and 1440;
  - `m1` at 390 and 1440, with motion and WebGL (glyphs and marquee running).
- Home, viewport: campaign (`camp`, `camp2`) at 390, 1440 and 1024; screen cards (`cards`) at 1280, 1024 and 768;
  call-back (`cb`) at 1280, 1440 and 390; near-me refused (`near-denied`) at 390; the menu (`menu`) at 390 and 1440.
- Inner pages (`p0`, `p1` and the sheets `sheet-inner-*`, `sheet-p1-*`) at 360, 390, 412, 1280 and 1440: /moment,
  /requests, /contact, /about, /work, /world, /plan, a listing (ADM-AM-001), /stations, /try.
- Marketplace list and map (`p0v`) at 390 and 1440.

## Page heights (home page; v35 from the owner's view screenshots, v36 measured now)
| Width | v35 | v36 | `#campaign` (A2's planner inside, still changing) | My sections and the footer |
|---|---|---|---|---|
| 360 | 10,920 | 7,949 | 2,861 | location 837, moment 1,130, work 892, call-back 905, footer 543 |
| **390** | **10,820** | **7,830** | 2,735 | 791, 1,092, 938, 911, 519 (4,251 in all) |
| 412 | 10,876 | 7,907 | 2,726 | 779, 1,082, 972, 914, 519 |
| 1280 | 8,733 | 7,396 | 3,318 | 589, 914, 873, 618, 364 |
| 1440 | 9,353 | 7,928 | 3,454 | 634, 960, 955, 651, 374 |

## MOVED_HOME_SECTIONS (app/lib/routes.ts)
These are new. The v35 entries are unchanged (`#contact`, `#stations`, `#services`, `#how`, `#faq`, `#about`,
`#experience`, `#inventory`, `#metaverse`, `#book` → `/#campaign`).
```
  '#screens': exploreType('digital'),   // → /explore?type=digital
  '#after': ROUTES.moment,              // → /moment
```

## For the static (Netlify) copy
- **No new `location.*` use, no new `fetch`, no new `SENDS` switch.** `CallbackForm.tsx`'s `const SENDS = true;` is
  unchanged. The redirect for old links is v35's `location.replace(moved)` in Landing.tsx, unchanged.
- **No new absolute asset paths.** The logo row uses `client-data.ts` (`/brand/clients/*.webp`, as v35), and its second
  copy reuses the same files. The header and footer logos are unchanged.
- **New address lines**, each on one line in `app/lib/routes.ts`. They follow `exploreType` and `ROUTES`, so they need no
  rewrite unless the static copy's marketplace or moment address differs:
  `  '#screens': exploreType('digital'),` and `  '#after': ROUTES.moment,`
- **Smoke check**: the home page no longer has `#screens` or `#after`. The footer no longer links Explore 3D world,
  Stations and trains, Try your ad, Metaverse Studio, Client login or LinkedIn. The section headings changed (see the
  table above).
- React 18: no `inert` prop and no `fetchPriority` in Landing, SiteChrome, ClientMarquee or Glyphs (tested). Container
  queries and `:has()` are CSS only.

## Known issues
- The marketplace's list and map keep v35's reading-only WhatsApp rule (cards and pins run edge to edge, so the full
  rule would hide the button for good there). While a phone visitor reads upward, the button can sit over a card.
- A2's planner is most of the phone page (`#campaign` is 2,735 of 7,830 px at 390) and its bottom keeps about 80 px for
  its sticky bar.
- The planner's small chips are 32–34 px tall on desktop. The rule is `.in-chips-small` in instant.css; A2 uses it
  for mouse sizes, and it is 44 px on phones. The hero's example buttons are 36 px (A1's).
- From 1001 to 1180 px, a screen card's listed rate wraps under its label (kept right-aligned).
- Marketplace pages keep their own heading scale (52 px at 1440, against 72 px on the site's pages).
- /world (not restructured): the city rail buttons draw at 24–34 px with a 44 px invisible target. Photo links in its
  area cards measure 3×2 px until their lazy images load. Both are from v35.
- The budgets (900 KB, 35 requests) need the static copy. My changes remove requests (6 photographs instead of 8, 3
  screens instead of up to 6, no steps) and add none.
- The shared dev server at 5178 was down from 09:13 to 09:17 (machine restart); main restarted it.
