# v36 review, pass 3 (A5): blockers and should-fixes only

Written 1 Dec 2026 by A5, against the static copy `/home/claude/scratch/v36/netlify` (8805 plain, 8806 gzip) and the v36
source. This was a quick, focused pass of about 20 minutes. Scripts are in `/home/claude/scratch/v35/review/`
(`layout_check.py`, `measure_home.py`, `min_audit.py`, `planner_check36.py`, `behave_check.py`), with results in `out/v36-*`.

## Verdict
**No blockers and no should-fixes.** Everything on main's list passes on the static copy. Both should-fixes from pass 2
are resolved:
- "50,000 a month" is now understood, and a brief with no budget shows the assumed-budget note.
- The film is no longer near-black: the flight frames average 21 to 27 brightness out of 255 with highlights of 72 to 91
  (v35: about 10, and 23 to 29).

## 1. Minimalism and honesty essentials (390x844, each section measured in view)

| Section | Kicker | Heading (words) | Sentences | Result |
| --- | --- | --- | --- | --- |
| Hero | (none) | "Book media. Instantly." (3) | one line, the honesty line "Nothing is booked online; AD Media confirms availability and price.", and the label "ILLUSTRATIVE 3D CITY" | as briefed |
| #campaign | 01 PLAN A CAMPAIGN | "Put your brand across Mumbai." (5) | 1 | pass |
| #location | 02 BOOK BY LOCATION | "Start from the map." (4) | 1, plus the one-line figure note "Public estimates, not AD Media's measurements." | pass |
| #moment | 03 BOOK A MOMENT | "One message, on a screen." (5) | 1 ("…AD Media confirms the slot and price."); 3 screen cards | pass |
| #work | 04 PAST WORK | "Out on the street." (4) | 1, plus the logo-row label | pass |
| #callback | 05 TALK TO THE TEAM | "Rather talk it through?" (4) | 1 | pass |

**Home order:** opening, #campaign, #location, #moment, #work, #callback. The footer has only the essential links
(10).

**Repeated text on the home page** (text of all sections):
- "Nothing is booked", "Illustrative", "public estimates" and "not verified" each appear once.
- "AD Media confirms…" appears 3 times, once per booking path (hero/campaign, moment, quote).
- The sheet date appears beside every rate (9 times), as required.

**Inner pages:** none repeats a disclaimer except the legal pages (terms, credits), where repetition is expected. All
13 load with their heading and no console errors.

**Essentials present:**
- Rate source and date on each card and on the stretch ("AD Media's sheet, 19 Nov 2026").
- Figure sources and dates on all four station boards (for example "Swarajya, May 2026").
- The map-pin label "Map pins as supplied by AD Media; not verified."
- "Illustrative" on the 3D view.
- Consent on the forms: required in the server build (CampaignPlanner.tsx line 768, CallbackForm.tsx line 100). It is
  hidden only in the static copy, where nothing is sent and the visitor sends the WhatsApp message themselves.

## 2. The opening
Screenshots: `out/sheet-v36-seq-phone.jpg` and `out/sheet-v36-seq-desktop.jpg`.
- **390x844 and 1440x900:**
  - The boot has curved corners, glow and only true lines, ending in "SYSTEM READY".
  - The `[ ENTER ]` card has the AD Media spectrum bars, "AD MEDIA OOH" and "275 MEDIA · 63 STATIONS · MUMBAI", with no
    alerts. It moves on by itself after about 1.1 s.
  - Then comes AD Media's mark as a colourful glyph sculpture, the camera flight between lit glyph towers with
    "ILLUSTRATIVE 3D CITY" in the corner, and the settled screen typing the brand words.
- **The screen stays clear of the heading at all seven sizes,** on first and repeat visits. Gap from screen to H1:
  360x780 37 px, 390x700 24, 390x844 58, 412x700 24, 412x915 95. On desktop the screen sits right of the H1.
- **Skip and repeat visits:** Skip is visible throughout, and a repeat visit opens at once.
- **Still path (Fast 3G) and reduced motion:** the frame is `?still` with no film.js, mark.js, earth.js or three.js.
  With reduced motion the bar is usable 0.52 s after first paint.
- **Flashing:** the one bright card is a single dark-bright-dark change of about 1.5 s, under three flashes a second.
  None with reduced motion.
- **Timings:** main measured the first boot line 0.46 s after the HTML and the bar usable at 9.4 s, both within budget.

## 3. The planner (static copy, phone, plus desktop)
- **It plans live:** a plan is drawn on arrival (5 listings, ₹2,98,000 a month at the default ₹3 lakh).
- **The phone answers line** ("Your answers: ₹3 lakh a month · 1 month · All areas · Instant chooses") with Edit works:
  Edit opens the controls, and "Show the plan" closes them and moves focus to the answers.
- **The sticky bar** shows "₹2,98,000 a month · 5 listings · Request a quote" at 777 to 844 px while the plan is in view.
- **The budget bar** adds up exactly (₹1,50,000 + 63,000 + 45,000 + 40,000 = ₹2,98,000, with ₹2,000 left), and the
  widths are proportional.
- **The map** has 5 pins for 5 listings, all with catalogue coordinates, and the not-verified label.
- **The stretch** is a real listing, TRA-WES-004 at ₹60,000. "With ₹58,000 more" is exact (₹2,000 left + ₹58,000), and it
  carries the sheet date.
- **Presets** stay within budget: ₹1,44,500 / 1.5 lakh; ₹2,95,000 / 3 lakh; ₹4,80,000 / 5 lakh.
- **Every code is in the catalogue.**
- **The quote** in the static copy goes to WhatsApp, with no POST and "Nothing is booked or charged."

## 4. The design pass
- **Overflow:** none at 360, 390, 412, 1280 or 1440.
- **Header:** every target is at least 44x44 with visible focus, and Marketplace is visible at 360.
- **Glyph layer:** z-index -1, no pointer events, placed in bands. The probe found no glyph over text or controls at 390;
  at 1440 one glyph sits behind an image-only tile in #work, which is harmless.
- **WhatsApp button:** covers nothing at 360x780, 390x700 or 412x915.
- **Old links:** `#screens` lands on the marketplace with the digital filter; `#after` opens /moment; `#book` lands on
  the planner.
- **Book by Location** opens the map, and the static copy now keeps `#explore?view=map` in the address.
- **Keyboard:** during the opening, Tab never lands on an invisible control.
- **Tests and inner pages:** 160 tests (159 pass, 1 skipped, 0 fail); every inner page loads without errors.

## Notes (not blockers or should-fixes)
- **Photo thumbnails on Fast 3G.** The total is 864 KB in 27 requests, still under the 900 KB budget. Six photo thumbs of
  26 to 61 KB each (about 276 KB) load right after first paint, because Chrome's lazy-load distance on slow connections
  reaches the sections below the hero. Smaller thumbs (about 15 KB at 320 px) would cut that by about two-thirds.
- **`#moment` and `#work` in the static copy** are page names (the moment page and the work page), not home-section
  anchors. Both lead to the right content.
