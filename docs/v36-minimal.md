# v36: closer to the reference, a live campaign planner, and a minimalist site

The owner's request after v35 (1 Dec 2026): "More better". Asked what first, he chose the **opening animation**
(closer to his reference: richer 3D, glitch, camera moves), the **campaign planner** and a **polish of the whole design**.
At 09:11 he added: **"remove unneeded extra content, make it minimalist, to the point"**.

Built by three agents (opening, planner, design) from `docs/v36-brief.md` and reviewed by a fourth (`docs/v36-review-3.md`).
Details: `docs/v36-hero.md`, `docs/v36-instant-ai.md`, `docs/v36-home.md`.

## What changed

| Area | v35 | v36 |
| --- | --- | --- |
| Opening | Amber boot, glitch, glyph Earth, flight to the screen | A heavier CRT boot (thick bloom, scanlines, a slight tube curve, flicker), a broadcast card with **[ ENTER ]** (true words, continues by itself after 1.1 s), then **AD Media OOH's own logo mark as a lit sculpture of glyphs**; the camera flies through the D into an avenue of glyph towers and hoardings, along the promenade lamps and up to the giant screen, in one continuous eased path; a slow orbit once settled; a pull-back and drifting glyphs as you scroll away |
| Hero copy | Heading, two sentences, bar, three examples, links, a long note | Heading, one line, the bar, two examples, one line: "Nothing is booked online; AD Media confirms availability and price." |
| Campaign planner | Fill six steps, press "Plan my campaign" | **Plans live** from the first moment (a starting plan from the default answers); results first; a budget bar by media; a small map of the picks; bigger photo cards; "With ₹X more a month: <a real listing>"; four example briefs; on phones a one-line summary of the answers and a sticky bar with the total and "Request a quote" |
| Home page | Eight sections, many paragraphs | Six: opening, Plan a campaign, Book by location, Book a moment (with three real screens), Past work (six photographs, one logo row), Talk to the team. Each: a kicker, a heading of six words or fewer, one sentence |
| Removed from the home page | | "Real screens" (three of its cards are in Book a moment; all digital screens one tap away), the six steps after a request (on /moment), the "more stations" chips, repeated disclaimers, most footer links (still in the menu) |
| Look | | One section-header system; light amber glyphs drifting across the page (never over text; none with reduced motion); bracket corners on key panels and buttons; larger body text on phones; past work as a bento; client logos as one calm moving row with a pause button |
| Inner pages | | The same kicker, heading and intro; intros that repeated a disclaimer cut; the admin unchanged |
| Phone page height (390 wide) | 10,820 px | about 7,800 px |

Old links still land: `/#screens` opens the digital screens in the marketplace, `/#after` opens /moment.

## Honest by construction (unchanged)

- Every listing, photograph, rate and count comes from AD Media's catalogue. Rates are the sheet's monthly rates
  (19 Nov 2026), shown with their source. The plan never goes above the budget. A listing without a rate is never
  counted as free.
- Map pins are shown as AD Media supplied them and are labelled "not verified".
- Public figures carry their publisher and date and are never added up. There are no reach or audience numbers.
- Nothing is booked or charged online. The opening's city, hoardings and screen are illustrative and say so.

## Speed (phone 390x844, 4G, CPU slowed 4x, cold load of the static copy, gzip as on Netlify)

| | v34 | v35 | v36 |
| --- | --- | --- | --- |
| Requests | 47 | 23 | 21 by the opening (23 with the planner's data after it) |
| Transferred | 1,864 KB | 625 KB | about 630 KB by the opening (about 720 KB with the planner's data after it) |
| First boot line after the HTML | n/a | about 0.45 s | about 0.46 s |
| Instant bar usable | 19.2 s | about 8.6 s | about 9.4 s (the opening is longer; capped at 10 s) |
| Long tasks over 200 ms after start-up | many | none | none |

The planner's first plan waits until the opening has finished, or until the planner is on screen, and is drawn as a
React transition. Without that, it made a 418 ms task in the middle of the boot. The film's own work is about 1.3 ms
a frame (median) on a phone-sized view at CPU x4. Smoothness on a real phone was not measured: the workspace renders
WebGL in software.

## Checks

- `tsc --noEmit` clean; `npm test` (nine files): 160 tests, 159 pass, 1 skipped (needs the supplied workbook).
- Production build: ok.
- Static copy at 1440x900 and 390x844 (`scratch/v36/netlify-check.py`), 21/21 at each size:
  - first boot line, bar usable, no city 3D files, screen clear of the heading;
  - a brief from the opening planned within budget, "50,000 a month" read as the budget, the note when a brief has no
    budget, the quote handed to WhatsApp;
  - Instant in search mode, Book by location opening the map (kept across a reload), a repeat visit skipping the
    opening;
  - no console errors.

## Known limits

- Not tested on physical phones or in Safari. The tube curve is turned off on Safari and every iOS browser, because they
  redraw SVG filters on the CPU.
- On phones the logo sculpture is a band across the middle of the tall picture.
- The planner's map pins respond to touch and mouse. Screen readers get the same information from the numbered cards
  and the places list.
- Instant's AI agent stays off until AD Media adds an API key: on the full site as a runtime secret, or on Netlify
  with the AI-ready package (deployed from Git or the Netlify CLI).
