# v35 home: the header, the home page and the location path (agent A3)

Owner's feedback, 1 Dec 2026 (docs/v35-brief.md): AD Media's logo top left instead of the Instant lock-up; "Book a
Campaign" much stronger, because campaigns are the main business; "Book by Location" opens the marketplace with its
map; a Marketplace button in the top bar, on phones too.

## What changed

| Area | v34 | v35 |
| --- | --- | --- |
| Top left | Instant icon + wordmark, "by AD Media OOH" on wide screens only | AD Media OOH's logo (`/brand/admedia-logo-96.webp`, 237x96, 9.8 KB), linking home ("AD Media OOH, home") |
| Header bar | Ask Instant, Explore 3D world, My media plan, Menu | **Marketplace** (white pill, visible from 360 px), Ask Instant (the Instant mark), My media plan, Menu. Explore 3D world moved to the menu and footer |
| Menu | Home, Book a moment, Explore media, … | **Plan a campaign** (`/#campaign`), **Marketplace**, Book a moment, My media plan, Explore 3D world, Our work, About us, Get in touch; Home moved to the smaller list |
| Footer | Instant lock-up and AD Media logo | AD Media logo, then the Instant lock-up with "Instant is AD Media's booking assistant"; links start with Plan a campaign, Marketplace |
| Home order | opening, "Three ways to book" (moment first), real screens, steps, work, call-back | opening, **#campaign**, **#location**, #moment (smaller), #screens, #after, #work, #callback |
| Book by Location | "Pick a station" to /stations | "Open the marketplace map" to `/explore?view=map`; station boards open `/explore?station=…`; "Media near me" opens `/explore?near=1` |
| Marketplace | list or map in state only | reads `?view=map` and `?near=1` and keeps them in the address; new sort "Nearest to me" |
| WhatsApp button | could sit on chips, card details and links | steps aside while the visitor scrolls down, and never stays on top of anything tappable; room for it at the end of every page |

## The home page (app/components/Landing.tsx, styles in app/instant.css section 4)

1. **The opening** is A1's `InstantHero`, given `totals={totals}` (StationOverview totals, or null until the
   marketplace answers). Nothing else of the opening is in this file.
2. **#campaign, Plan a campaign** (the strongest section): an LED kicker, the page's biggest heading after the
   opening ("Put your brand across Mumbai."), one plain paragraph, three live counts from the catalogue (media
   listed, photographed on site, railway stations; a dash until the marketplace answers, no number typed by hand),
   then A2's `<CampaignPlanner/>` at full width, then "Or share a brief with the team" and the line that nothing is
   booked or charged online. A warm panel with a faint LED dot field sets it apart from the black sections.
   The v34 campaign starters ("Hoardings in Navi Mumbai under ₹1 lakh" …) are gone: the planner does that job.
3. **#location, Book by Location**: "Open the marketplace map" (`/explore?view=map`) and "Media near me"; four
   station boards with the sourced footfall (Thane, CSMT, Borivali, Kalyan: figure, definition, publisher and date,
   and how many listings are at that station), then the eight other stations with the most listings as chips
   (Mulund, Dadar, Dombivli, Ghatkopar, Kurla, Chembur, Badlapur, Diva today; counted live). The line "Station
   figures are public estimates … not AD Media's measurements" stays.
4. **#moment, Book a moment**: one row, a smaller heading, the button to /moment and the sample design.
5. **#screens**, **#after**, **#work**, **#callback**: as in v34, with ids added. The screens row on phones now snaps
   each card to the page margin (`scroll-padding-inline`), so a card never sits against the screen's edge.

Old addresses still land: v34's `/#book` goes to `/#campaign` (`MOVED_HOME_SECTIONS`), also when a link on the page
changes the address (a `hashchange` listener).

## "Near me"

`app/lib/routes.ts`: `locate()` asks the browser for the position, only ever from a tap (the home page's "Media near
me", the marketplace's "Use my location" or its Sort list). The position is rounded to about 100 m and kept in this
tab's sessionStorage (`admedia.near`); it is never put in an address or sent anywhere. A refusal, an unsupported
browser or a timeout each get a plain sentence that offers the map or a station instead (`SPOT_FAILURE`).

The marketplace with `?near=1` sorts nearest first when it has a position, says "Nearest first, from your location
(it stays on this device). Closest: Thane, under 1 km away. Distances use the catalogue's map pins.", and puts sites
without a pin last. Without a position it shows a "Use my location" button and asks nothing on load.

## The WhatsApp button (SiteChrome.tsx `useCornerGuard`, every public page)

It hides (sets `html[data-wa-away]`) while the visitor scrolls down to read, comes back when they scroll up or reach
the end, and is never left on top of a link, button, label, field or chip: a 5x5 grid of points around it is
hit-tested (a single line of text cannot slip between the points), a few times a second while the page moves, once
when it stops, and once a second for content that moves by itself. It is measured without the 14 px slide it makes
while hiding (otherwise it flickered on and off over a link). A keyboard user who has reached it keeps it. On the
marketplace only the reading rule applies (its lists are links from edge to edge). Every page's footer has room
below the legal links for it.

## Files

- `app/components/Landing.tsx` (rewritten), `app/components/site/SiteChrome.tsx` (header, menu, footer, corner guard)
- `app/instant.css` (section 2 header and footer, section 4 home sections, the marketplace's near-me note)
- `app/components/market/Explore.tsx` (`?view=map`, `?near=1`, "Nearest to me"; everything else unchanged)
- `app/lib/routes.ts` (`exploreMap`, `exploreNear`, `HOME_SECTIONS`, `readSpot`, `locate`, `SPOT_FAILURE`, `#book`)
- `tests/home-v35.test.mjs` (new, 8 tests); `tests/instant.test.mjs` (only the home-order and header assertions)
- MomentPage.tsx and RequestsPage.tsx: looked at 360, 412 and 1440; no layout problem found, not changed.

## How it was checked

- With A1's new opening in place the home page loads none of the v34 city scripts (world.js, realism.js, life.js,
  station.js), not the 56 KB logo, and no file under two addresses.
- `tsc --noEmit` clean; eslint: no errors in my files. Tests: backend, tour, market, site, instant and home-v35: 108 tests, 105 pass, 1 skipped
  (as before), 2 fail on A1's files after A1's new opening landed (the frame address and creative.js's list of
  designs, now including `campaign`); A1 updates those.
- Screenshots (Playwright, JPEG) of the home page at 360x780, 390x844, 412x915, 390x700, 412x700 (the owner's view
  under Netlify's bar), 1280x720 and 1440x900: no horizontal overflow at any size; every header control is 44x44 on
  phones (the bar ends at 347 px of 360). The same header on /plan, /world, /stations, a listing page, /privacy,
  /contact, /work, /about, /try and /requests at 360: identical, no overflow, no page errors.
- Keyboard: Tab reaches Skip to content, the logo, Marketplace, Ask Instant, My media plan, Menu, each with a visible
  outline. The menu closes when "Plan a campaign" is chosen on the home page, and the section lands below the header.
- WhatsApp: scrolled down and up in steps (about 530 positions on the home page across 1440x900, 1280x720, 390x700,
  412x700 and 360x780, plus /moment and /contact): the button was never shown over something tappable.
- Marketplace: `/explore?view=map` opens on the map on a phone (main `data-view=map`), the List button drops
  `view=map` from the address; `?near=1` asks nothing on load; with a position (Thane) the first cards are Thane's;
  a refusal shows the explanation and "Try again". Map view and filters survive Back and Forward (from a listing
  page back to `/explore?type=digital&view=map`, the map is open again).
- Screens row: at 360, 390 and 412, at every resting position the fully visible card is 20 px from the edge
  (52 px at the end of the row).

## For the static (Netlify) copy

No new `SENDS` switch and no new `fetch` in my files ("near me" uses the browser only). Addresses I added, each on
one line in `app/lib/routes.ts`:

```
export const exploreMap = () => `${ROUTES.explore}?view=map`;
export const exploreNear = () => `${ROUTES.explore}?near=1`;
export const HOME_SECTIONS = { campaign: '/#campaign', location: '/#location', moment: '/#moment' } as const;
```

`exploreMap`/`exploreNear` follow `ROUTES.explore`; `HOME_SECTIONS` has `/` written in (rewrite it if the static
copy's home is not `/`). New asset path in `SiteChrome.tsx`: `/brand/admedia-logo-96.webp` (header);
`/brand/admedia-logo.png` and `/brand/instant-lockup.svg` stay in the footer (lazy).

## Known issues and notes

- The opening is A1's: the review's "giant screen behind the H1" item and the opening's look are there.
- The page title in `app/page.tsx` (main's) still leads with "Book Outdoor Media"; a campaign-first suggestion is in
  the hand-back report.
