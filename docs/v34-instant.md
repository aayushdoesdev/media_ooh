# v34: Instant by AD Media

Owner's brief, 1 December 2026: position the site as an instant outdoor-media booking platform ("book media
instantly"), keep the marketplace, dark theme, strong 3D; anyone can book a one-time message on a digital screen
(a birthday hoarding for a friend); an assistant named Instant helps find the right media; open with quirky big
facts, enter through a "universe" animation, then Book a Moment, Book a Campaign, Book by Location, the
marketplace and past work; make it look real. Later the same night: a futuristic, Apple-style Instant logo whose
"i" has a multicolour dot in AD Media OOH's colours.

Decisions the owner made when asked: digital screens are "instant", everything else is on request; a request is
confirmed by the team (no payment gateway; AD Media sends a payment link); Claude for the agent and Gemini for
images when the AI is switched on; the brand is "Instant by AD Media"; the entry animation is a dive from space
to Mumbai.

## What changed

| Area | v33 | v34 |
| --- | --- | --- |
| Brand | AD Media OOH | Instant by AD Media: new lock-up in the header and footer, new favicon; AD Media OOH's own logo stays beside it |
| Home page | Scroll tour of the 3D night city, counts, format finder, area cards, call-back | Facts, dive from space, Instant bar with a live giant screen; three ways to book; real screens; the six steps; past work; call-back |
| The scroll tour, format finder, area cards | Home page | "Explore 3D world" page, in the same order |
| Booking a one-time message | Not there | `/moment`: design, wording, a real screen, a day; sent for approval. `/requests`: what was sent from this device |
| Assistant | Not there | Instant panel on every public page, in search mode |
| Enquiry inbox | Briefs and call-backs | Also moment requests (service "Moment booking"), with their details |

## The home page opening

`app/components/instant/InstantHero.tsx` and the 3D frame `public/journey/index.html?hero` (contract:
`docs/v34-hero-contract.md`).

1. **Did you know?** Six figures, one at a time, in the dot-matrix face Doto, each with its source. The figures are
   in `instant/facts.ts`; every public one is in `app/data/area-knowledge.json` with its publisher, date and link,
   and `tests/instant.test.mjs` checks them against that file. The Credits page links every source.
   "69 lakh" adds the Central (38.4 lakh, Apr–Dec 2024) and Western (31 lakh, Sep 2026) figures and says so.
   The owner's "Kalyan 6 lakh" is not a published figure: Kalyan is 2 lakh+ (Aug 2024); 6 lakh+ is Thane.
2. **The dive.** Earth at night, then Mumbai, where AD Media's own listings light up at their catalogue
   coordinates, then the illustrative night city.
3. **Instant asks** "What should Mumbai see tonight?" The giant screen shows the visitor's words as they type.
   "Book this moment" carries the design and the wording to `/moment`.

The intro plays once per visit, has a Skip button, and is not played for reduced motion, a Save-Data or 2g/3g
connection, or a link to a section. The facts run on the page's own clock; if the 3D frame has not started its
dive when they end, the dive is skipped. The frame is hidden from assistive technology; the same facts are in the
page as a list.

## Honest by construction

- Nothing is booked or charged on the website. A moment is a request; AD Media confirms the screen, the exact time
  and the price, then sends a payment link.
- Digital-screen rates are monthly (AD Media's sheet, 19 Nov 2026). No one-day price exists yet, so the page says
  "AD Media quotes it with the approval" instead of showing one.
- Instant runs in **search mode**: `instant/search.ts` matches the visitor's words (place, media type, monthly
  budget, occasion) against the catalogue in the browser and returns listings with the reason for each. The panel
  says no AI agent is switched on. Nothing typed into it leaves the browser.
- The tracker (`/requests`) is a list kept on the device. It says it does not update by itself yet.
- The static copy of the site has no server: its build turns `SENDS` off in `MomentPage.tsx` (as it already does
  for the call-back form), and the request is handed to WhatsApp for the visitor to send.
- The 3D city is illustrative; every view of it says so, and that a preview is not a booking.

## Files

- `app/components/instant/`: `InstantHero.tsx`, `InstantPanel.tsx`, `MomentPage.tsx`, `RequestsPage.tsx`,
  `CreativeCanvas.tsx`, `Steps.tsx`, `facts.ts`, `moments.ts`, `search.ts`
- `app/instant.css`; `app/moment/page.tsx`; `app/requests/page.tsx`
- `app/components/Landing.tsx` (new home), `site/SiteChrome.tsx` (lock-up, Ask Instant, menu), `site/WorldPage.tsx`
- `app/lib/enquiries.ts` (service `moment`, `momentInput`), `app/lib/brief.ts` (moment rows), `db/schema.ts` (type)
- `public/journey/`: hero mode, `space.js`, `creative.js`, `stills/`, `data/site-points.json`, Earth texture
- `public/brand/instant-*`: the logo, drawn by `scripts/instant-logo.py`
- `public/fonts/doto-latin-full-normal.woff2`
- `tests/instant.test.mjs`

No database migration: a moment request is saved in the existing `enquiries` table, with its details in the
`brief` JSON column.

## Needed from AD Media before the AI agent and live status are switched on

1. Short-booking packages for digital screens (a price for a day, an hour, a number of plays).
2. Who approves requests, and how fast.
3. The payment link method.
4. Proof of play: who sends the photo or clip.
5. Each screen's content rules and operating hours, in writing.
6. An API key and a server (Cloudflare, or a Netlify Function) for the agent; a privacy notice update before it
   receives anything a visitor types.
