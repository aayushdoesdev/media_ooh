# v32 — the home page leads with what is listed, how to ask for it, and WhatsApp

30 November 2026. Follows v31 (the 3D story film and the scroll story).

## What was asked

AD Media's client liked the site but asked for the landing page to be updated, after two reference sites:
mediawisse.com (an outdoor hoarding operator in Dombivli) and excellentpublicity.com (a media buying agency in
Ahmedabad). Choices confirmed before building:

1. **Base**: the v31 dark film version.
2. **From the references**: area-wise sites with counts, a format grid with counts, a WhatsApp button and a short
   call-back form. (A hero of real hoarding photographs was offered and not chosen: the 3D film stays on top.)
3. **WhatsApp number**: +91 99203 74688, which AD Media confirmed is on WhatsApp.

Only the structure follows the two references. No words, pictures or numbers were taken from them.

On 30 November the live link, add-media-ooh.netlify.app, was still running v29 (the light version). v30 and v31 had
not been deployed there.

## The home page now, in order

1. **The 3D film** behind the approved headline (v31). Its second button is now **"Get a quote"**, which goes to the
   call-back form. The full brief is one link from that form.
2. **"Every journey. A different canvas."** The six formats, each with a big live count from the marketplace, a link
   to its sites and a "Get a quote" button. On 30 November: 33 hoardings, 32 screens, 226 station media at 63
   stations, 8 train media, 24 street media and 42 promotion spaces. Station media counts everything at a station, so
   a screen at a station is counted twice (under digital outdoor too); a note under the grid says so.
3. **"Our home ground."** Every region with 10 or more listings gets a card. On 30 November: Mumbai 121, Thane –
   Kalyan 84, Navi Mumbai 53. Each card has:
   - four photographs of listed sites in that region (roadside formats first, different places where possible), each
     opening its listing;
   - the count by format;
   - the places with the most listings;
   - "View N sites", which opens the marketplace filtered to that region;
   - "Get a quote";
   - how many of its listings have a photograph.

   The smaller regions are listed under "Also listed", each opening the marketplace on that region. Every count is
   worked out from the catalogue when the page loads, so it changes with the inventory.
4. **"The network, counted today."** and the client logos (v30).
5. **The story in six scenes** (v31), now after the inventory.
6. **"Tell us who you want to reach. We'll find where."** Phone, WhatsApp and email, a link to the full brief, and the
   call-back form.

### "Get a quote"

Every format and region has the button. It scrolls to the call-back form, puts the cursor in the first field and
notes above the fields what the quote is for (for example "About: Digital outdoor"). The note can be removed.

### The call-back form

Name, phone, company (optional) and email, plus the privacy acknowledgement.

- **On the deployed site** it is saved in the enquiry inbox, like the briefs, with the same limit of three an hour per
  email address. It is filed under the format's topic, under "several" for a region and under "other" otherwise. The
  message reads, for example, "Call-back request from the home page. About: Mumbai. Please call +91 …", and the
  company is kept with it. After saving, the visitor can also send the same details on WhatsApp.
- **In the static copy** (the Netlify package), which has no server, the button reads "Send on WhatsApp". It opens
  WhatsApp with the details filled in, and offers email instead. Nothing is stored, so it asks no privacy
  acknowledgement and the email is optional. The build switches this with one line (`const SENDS = true;` in
  `CallbackForm.tsx`).

## WhatsApp on every public page

- A green **WhatsApp** button sits in the bottom-right corner of every public page: home, marketplace, listings, the
  plan, About, Contact, Stations and the rest. It opens WhatsApp with a short message the visitor can edit before
  sending. The website sends nothing itself.
- On the home page it steps aside while the film or the story scenes fill the bottom of the screen, because their own
  buttons sit in that corner. In the marketplace it sits above the plan bar, the listing page's bottom bar and the
  map's credit line.
- **The number**: the one saved in Admin → Marketplace settings, otherwise AD Media's contact number (919920374688).
  Until v31 the WhatsApp links showed only when a number was saved; now an empty setting means the contact number.
- The icon is a plain chat bubble with the word "WhatsApp", not WhatsApp's logo.

## Privacy notice

New version **2026-11-30-r1**. It now describes the call-back form (what it stores and where) and the WhatsApp button
(the visitor sends the message; WhatsApp's own terms apply).

## Files

- New: `app/components/site/HomeInventory.tsx` (format grid and region cards), `app/components/site/CallbackForm.tsx`,
  `app/components/site/WhatsApp.tsx` (the button and the shared number lookup), `app/lib/whatsapp.ts`, this note.
- Changed: `app/components/Landing.tsx` (order of sections), `app/components/site/FilmHero.tsx` ("Get a quote"),
  `app/components/site/SiteChrome.tsx` (WhatsApp in the shared footer), `app/components/site/ContactPage.tsx`,
  `app/components/site/offers.ts` (each format's count and enquiry topic), `app/lib/routes.ts` (`exploreRegion`),
  `app/lib/marketplace.ts` (default number), `app/components/market/MarketAdmin.tsx` (settings wording),
  `app/privacy/page.tsx`, `app/lib/enquiries.ts` (notice version), `app/noir.css`, `tests/site.test.mjs`,
  `tests/backend.test.mjs`.

Nothing to import after deploying.

## Checked

- `npx tsc --noEmit` passes. `npm test`: 92 tests pass (a new one covers the home page order, the live counts, the
  call-back form's switch, the WhatsApp number and the privacy notice). `npm run build` passes.
- The whole site walked through in headless Chrome at desktop (1440 × 900) and phone (390 × 800) sizes: 24 steps
  each, all pass. New steps:
  - the six format counts equal the catalogue's;
  - each region card's counts and photographs belong to that region, and its link opens the marketplace with the same
    number of sites;
  - "Get a quote" brings the form into view with the note and the cursor;
  - the call-back form refuses a missing phone, saves a request that then appears in the inbox as sent, and offers
    WhatsApp;
  - the WhatsApp button is hidden over the film and the story and shown elsewhere, on every page.
- The static copy walked through as the artifact build (14 steps) and as the Netlify folder (15 steps), at both sizes:
  all pass, nothing requested from another site. Its call-back form opens WhatsApp with AD Media's number and the
  details.
- Looked at: the new sections at desktop, tablet (768 × 1024) and phone sizes; the WhatsApp button on the
  marketplace, the map and a listing; the whole home page on a phone.

## Limits and not tested

- The counts are AD Media's listings, not audience figures, and the page says so.
- There are no testimonials or case studies: none have been supplied.
- The static copy's forms still do not send. Its call-back goes out only if the visitor sends the WhatsApp message or
  the email.
- Not tested: physical phones and tablets, Safari, the live Netlify site itself.

## Still needed from AD Media

1. Two or three client quotes, with permission to publish them, if testimonials are wanted.
2. Photographs for the 74 listings without one.
3. Everything still open in `docs/v30-film-first-dark-site.md` and `docs/v31-3d-story-film.md`.
