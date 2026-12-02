# v30 — a film-first, dark website

22 November 2026. Follows v29 (a lighter Metaverse Studio). Asked for: revamp the whole website and make it like
wowmedia.com, with AD Media OOH's brand film attached. Four choices were confirmed before building:

1. **Home page**: the film full screen, then a few short sections. The 3D city moves to its own page.
2. **Film**: used as supplied (square, 1024 px). No paid regeneration; no Higgsfield credits were used.
3. **Dark look**: the whole public site. The administrator's workspace keeps its look.
4. **New pages**: built from real content only. Nothing is invented; what is missing is listed below.

What was taken from the reference site is its structure and feel: a black site led by a film, one statement over
it, a slide-out menu, a "3D world" of its own, a media plan panel, a projects page, an about page and a contact
page. None of its text, pictures, video, logo or code is used. The brand, words, film and photographs are AD Media's.

## What a visitor sees now

| Address | Page | What is on it |
|---|---|---|
| `/` | Home | The brand film, the approved headline over it, two buttons. Then: four live counts and the client logos; six formats as photo tiles; three experiences (3D world, Try your ad, Metaverse Studio); a closing call to send a brief. |
| `/world` | Explore 3D world | The illustrative 3D city of v27, full screen under a see-through header, with its five chapters, Night view and "Skip the tour". Then the way on to the real sites. |
| `/explore`, `/explore/CODE`, `/plan` | Marketplace, listing, media plan | As in v29, in the dark look. The open map is dark. |
| `/work` | Our work | Every listing that has a site photograph (201 today), filtered by media type, 24 at a time. Each picture opens its listing. |
| `/about` | About us | What AD Media sells and where; three promises; the whole film; four steps from brief to street; the six formats; client logos; nine questions. |
| `/contact` | Get in touch | Email, phone, WhatsApp (if set in the admin), city, LinkedIn, and the brief form. |
| `/stations` | Stations and trains | The station badges by line and the train media card (they were a home page section). |
| `/try` | Try your ad | The campaign studio (it was a home page section). |
| `/privacy`, `/terms`, `/credits` | Policies | Same text, brought up to date, inside the site's header and footer. |

Every public page shares one shell (`app/components/site/SiteChrome.tsx`):

- **Header**: logo, "Explore 3D world", "My media plan" with its count, "Menu". Over the film and the 3D city it is
  see-through and turns solid once the page scrolls.
- **Menu**: a panel from the right with Home, Explore media, Explore 3D world, My media plan, Our work, About us,
  Get in touch; then Stations and trains, Try your ad, Metaverse Studio, Client login; then email, phone and city.
- **My media plan**: a panel with the sites in the plan (photo, format, rate, remove), the total of published
  monthly rates, and "Check dates and get a quote". It is the plan the marketplace already kept on the device.
- **Footer**: logo, tagline, the same links, LinkedIn, and the three policy pages.

Old addresses still work: a link to a section of the old home page (`/#contact`, `/#stations`, `/#faq`,
`/#services`, `/#how`, `/#experience`, `/#journey`, `/#inventory`, `/#metaverse`) lands on its new page
(`MOVED_HOME_SECTIONS` in `app/lib/routes.ts`). A station badge or a format tile that used to fill the brief form
on the home page now opens `/contact?format=…&areas=…#brief`, and the form arrives filled in.

## The brand film (`public/film/`, `app/components/site/FilmHero.tsx`)

- The film as supplied is 38 seconds, 1024 × 1024, with sound. Its scenes are illustrative. The home page says so
  under the film ("Brand film. Its scenes are illustrative, not AD Media sites."), and so do the About page, the
  terms and the credits page.
- **The loop on the home page** is the film from 1.1 s to 33.9 s. The first second (a letterboxed frame) and the
  last four (the logo on white, which would flash on a black page) are left out, and the loop fades through black.
  The whole film plays from "Watch the film" and on the About page.
- **Sizes**: `hero-1024.mp4` (7.7 MB) for larger screens, `hero-720.mp4` (4.4 MB) for screens up to 700 px wide,
  `ad-media-ooh-film.mp4` (10.9 MB) for the player. A still (`poster-*.webp`) shows at once and while the film loads.
- **Behaviour**: it starts by itself, muted. "Sound on", "Pause" and "Watch the film" sit at its corner. It stops
  when it is off screen or the tab is hidden. It does not start by itself when the visitor asks for reduced motion
  or data saving, or when the browser refuses (iPhone Low Power Mode, for one): the still stays and a "Play the
  film" button is offered.
- **Wide screens** crop the square film to the screen (the middle band). **Portrait screens** show the whole square
  on top, with the headline under it, so nothing is cut.
- **The headline over the film**: a dark shade sits behind it (from the left and from the bottom of the picture)
  and the heading carries a soft shadow, so it reads over the film's bright scenes as well as its dark ones.
- **To replace the film**, encode new files with the same names. The settings used (read back from the files):

  ```
  # the loop: trim, fade through black, H.264 at CRF 30
  ffmpeg -ss 1.10 -to 33.90 -i film.mp4 \
    -vf "fade=t=in:st=0:d=0.35,fade=t=out:st=32.35:d=0.45,format=yuv420p" \
    -af "afade=t=in:st=0:d=0.35,afade=t=out:st=32.35:d=0.45" \
    -c:v libx264 -preset slow -crf 30 -aq-mode 3 -g 60 -c:a aac -b:a 96k -movflags +faststart hero-1024.mp4
  # the phone loop: the same with scale=720:720 before format=yuv420p, and -b:a 80k
  # the whole film: no trim or fades, -crf 27, -b:a 128k
  ```
  Then bump the `?v=30` tag in `FilmHero.tsx` and `AboutPage.tsx`.

## The dark look (`app/noir.css`)

- One stylesheet, scoped to `.nx` (the root of a public page): true black, warm white text, thin lines, wide
  headings in Archivo, DM Sans for reading. The film's colours appear in the interface only as a thin line (the
  film's progress, the current menu item).
- New components carry `nx-` classes. The marketplace and the older sections (stations, studio, brief form,
  policies) keep their markup and turn dark because their colour tokens are redefined inside `.nx`; the places that
  named a colour outright are fixed one by one in the last part of the file.
- The 3D city keeps the glass card it was tuned with (light by day, smoked by night): its tokens are restored inside
  `.city-journey`.
- Small labels are in sentence case (they were small capitals); headings no longer colour one phrase.
- **Typefaces are served by the site** (`public/fonts/`, six WOFF2 files, SIL Open Font License). No request goes
  to Google Fonts any more; the privacy notice says so, and its version is now `2026-11-22-r1`.
- **The open map is dark**: the default style is OpenFreeMap's "dark" (same tiles and data as before). An
  administrator can still set another style. Pins are white (hoardings) and orange (digital) with a dark edge, so
  they read on a dark or a light map. With a Google key the map asks Google for its dark colour scheme.
- `--nx-top` (0 on the site) is the height of anything a host puts above the site; the static copy uses it for its
  notice bar.
- Full-screen heights are written twice, in `vh` and then in `svh`, so a browser without `svh` still gets a height.

## Kept as they were

The approved headline and line; the 3D city's scenes, chapters and stills; the campaign studio; the Metaverse
Studio; the marketplace's search, filters, listing views (photos, 3D tour, mockup, map, Street View), Area
knowledge, availability calendar, plan and booking enquiry; the brief form and its rules; the administrator's
workspace; every API and the database. Nothing needs importing.

## Removed or moved

- The old home page's sections each have a page now (table above). Its "From our real locations" gallery (six
  sites) is replaced by Our work (every photographed site).
- No longer used and removed: `RealInventory.tsx`, `real-inventory.css`, `Motion.tsx`, `motion.css`,
  `JourneySteps.tsx` (its four steps live in `app/components/site/steps.ts` and show on the About page).
- The header's old links (What we offer, Stations, Let's talk) are in the menu.

## What is said plainly

- The counts on the home page are counts of AD Media's own listings, not audience figures.
- A campaign seen in a site photograph was on that site when the picture was taken; it is not a case study.
- Client logos are a listing, not a testimonial.
- The About page has no founding year, team, awards or case studies: none were supplied.
- The credits page's paragraph on photographs was out of date (it described a detail view that no longer exists and
  "five" listings without a photograph); it now says what the listings show.

## Still needed from AD Media

1. Case studies: brand, sites, dates, what happened, and permission to publish. Our work shows sites until then.
2. Company facts for About: founding year, team and leadership, office address, registrations, awards, memberships.
3. Client quotes, and confirmation that each logo may be shown.
4. A 16:9 cut of the film (1920 px or wider) for a sharper full-screen home page, and a 9:16 cut for phones.
5. Social links other than LinkedIn; a WhatsApp number (Admin → Marketplace, “Map and contact settings”).
6. Already open from earlier releases: the legend for the sheet's traffic codes (MT, ET), measured visibility,
   confirmed map pins, the facing and height of each site, and photographs for the 74 listings that await one.

## Files

New: `app/noir.css`, `app/lib/routes.ts`, `app/components/site/` (`SiteChrome`, `FilmHero`, `Next`, `AboutPage`,
`WorkPage`, `ContactPage`, `StationsPage`, `StudioPage`, `WorldPage`, `offers.ts`, `faqs.ts`, `steps.ts`),
`app/components/Studio.tsx`, the route folders `app/world`, `work`, `about`, `contact`, `stations`, `try`,
`public/film/`, `public/fonts/`, `public/journey/world-night.webp`, `public/studio/still.webp`,
`tests/site.test.mjs`.

Changed: `app/components/Landing.tsx` (rewritten), `app/layout.tsx`, `app/globals.css`, `app/page.tsx`,
`CityJourney.tsx` (links, and the stage starts under an overlay header), `StationNetwork.tsx`, `EnquiryForm.tsx`
(comment), the marketplace's `ui.tsx` (shared header and footer), `Explore.tsx`, `SitePage.tsx`, `PlanPage.tsx`,
`SiteViews.tsx` (labels, footer placement), `MapView.tsx` (dark fallback, Google dark scheme),
`MarketAdmin.tsx` (wording), `app/lib/marketplace.ts` (default map style), `app/lib/enquiries.ts` (notice version),
the three policy pages, `public/metaverse/index.html` (site icon), `public/tour/index.html` and
`public/experience/style.css` (the site's own typefaces), `tests/backend.test.mjs` (default map style),
`package.json` (the new test file).

## Checked

- `npm test`: 91 tests pass (84 from v29, 7 new in `tests/site.test.mjs`). `tsc --noEmit` and `npm run build` pass.
- The production build was started locally and nine pages were compared with the development server: same look.
- A browser run of 18 steps on a desktop and a phone screen size, with no console errors: the film (with and without
  reduced motion), the counts against the catalogue, the menu and its keyboard behaviour, the skip link, old
  addresses, the 3D world, stations, the brief form (prefilled, refused without a format, saved and found in the
  admin inbox), the marketplace, a listing, the plan in the header, panel and plan page, Our work, About, Try your
  ad, the policies, and every link in the header, menu and footer.
- A crawl of 18 pages at both sizes: no console errors, broken pictures, sideways scrolling, unnamed controls,
  pictures without alt text, duplicate ids or empty links; one `h1` on every page.
- The home page at nine moments of the film on a 1440 × 900 screen: the headline reads over every scene.
- The home page at 1920 × 1080, 768 × 1024 and 844 × 390 (a phone on its side): nothing cut or overlapping.
- The static copy (Netlify folder and artifact build): 12 and 11 steps at both sizes, no requests to other sites.

## Not tested

- Physical phones and tablets, Safari, and sound. Screens were emulated in headless Chrome.
- The dark map style drawn on screen: the test machine cannot reach the map server, so only the style's address and
  contents were checked. The fallback (a plain dark panel with pins) was seen.
- Google Maps' dark colour scheme: no key is configured.
- The Netlify host itself: the folder was served by a local stand-in that answers unknown addresses with `404.html`.
- A browser without `svh`: the `vh` lines are there for it, but no such browser was run.

## Not done in this release

The shareable Claude preview page from earlier releases still shows v25. Its v30 build exists and passed the same
steps on a local stand-in for that host, but it was not published: a page is published only after every file in it
has been read, and the 3D code and repainted photographs added in v26 to v29 have not all been read yet. The
Netlify folder is the current static copy.

## After deploying

Nothing to import. The open map turns dark by itself unless an administrator has set a map style of their own
(Admin → Marketplace, “Map and contact settings”, Open map style URL).
