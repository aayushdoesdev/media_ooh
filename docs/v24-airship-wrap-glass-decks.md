# v24 — site photos from the decks, the city's story, a wrapped train, an AD Media airship and a glass card (20 November 2026)

Request (05:12 IST, with eight PowerPoint decks, a picture of a yellow and black "AMCHI MUMBAI" airship and a screenshot of the Netlify deploy with the hero card circled): "Add this in web site sky with logo in 3d metaverse / And want to create more ooh what do u think and what to right a creative story telling Content on each hording selling outdoor advertising core gol on each what we can do desin this i should feel it gives 3d to life paint train also we do train advertisement to / Suggest I think this can give life to it what u think / This circle box we can do this on Apple glass ui only on 3d modal area all 5 chapter / Take all site image add if new site there create but don't add duplicate place image in right hording please"

No Higgsfield credits were used in v24: the airship, the train wrap, the bridge, the screen and every creative are drawn in code.

## 1. Site photos from the decks

| Deck | Site pictures | Result |
| --- | --- | --- |
| AD_Media_Station_Board_2.pptx | 123 | station boards, pillar boards, station hoardings, subways |
| AD_Media_Digtital_Hoarding_2.pptx | 50 | the digital hoardings (most already had photos) |
| AD_Media_FOB_2.pptx | 32 | FOB LED screens and FOB boards |
| cb8f1765-AD_Media_Train_Inside_LED_TV.pptx | 25 | 19 photos inside Western line trains for TRA-WES-004; its title slide and three slides of figures are not photographs and are not shown |
| 590ffd1d-Ad_Media_Thane_BQS.pptx | 20 | Thane station west bus shelters, lit boxes and gantries |
| 1f297474-AD_Media_CSMT_New_Media.pptx | 8 | CSMT station hoarding and new CSMT media |
| AD_Media_Hoarding_2.pptx, AD_Media_Hoarding_3.pptx | — | the same file twice, repeating the hoarding deck already imported: no new pictures |

Each picture was matched to a media code by the text on its slide, and identical pictures were found by their SHA-256. Photos are stored at up to 1280 px (WebP q76) with an 800 px copy and a 600 px thumbnail.

- **198 photos added**: 171 on 127 listings that had none, 27 on new listings.
- **275 listings** in all (257 before): **201 with a photo, 74 still "Photo awaited"**.
- Every new place was checked against all listings by name and area (CSMT, Mulund, Marine Lines, Chunabhatti, Manikpur, Dadar, Dombivli) so no place is listed twice. Two first drafts (Dadar FOB and Dombivli FOB screens) turned out to be FOB-DDR-001 and FOB-DI-001 and were merged into them.

### New listings (18, provisional codes NEW-…)

These places are in the decks but not in the 19 Nov sheet. They carry the deck's description, size and count where the slide gives them; **no rate and no availability** (the site says to ask AD Media); a map position only where the station is known (CSMT), otherwise none. Each one names its deck and slide, and is flagged "new from deck" for AD Media to confirm or give a sheet code.

| Code | Place |
| --- | --- |
| NEW-CSMT-01 … 04 | CSMT weather shed boards: 50 × 5 back-lit; 20 × 5 back-lit; 20 × 5 non-lit (2); 20 × 4 back-lit (2) |
| NEW-CSMT-05 | CSMT LED pillar boards facing Crawford Market (60 boards) |
| NEW-MLND-01 … 10 | Mulund station: platform boards; pillar boards (photo awaited); platform 1 exit board 12 × 8; west pillar board 15 × 6; boards below the middle FOB 16 × 6 (2); west outside hoardings 10 × 8 (5), 17 × 6.5 (2), 8 × 6; west entry and exit boards 10 × 5 (2); middle FOB boards |
| NEW-MEL-01 | Marine Lines station platform boards |
| NEW-CHB-01 | Chunabhatti station platform boards |
| NEW-VSI-01 | Vasai West, Manikpur, opposite Hanuman Mandir towards DMart (LED; was shown in the presentation only) |

### Not added (6 pictures)

- Vikhroli slide 32: the same picture as slide 31.
- Mulund slide 39 and Diva slide 55: the same picture used for both stations, so it cannot be either (flagged "shared picture" on both).
- Mulund East outside 10 × 10 (slide 48): already listed as ADM-MUM-016 (a 10 × 10 LED).
- Train LED slide 12 (two pictures): the same as slide 6.

Two hoarding-deck pictures stay unassigned as before (Turbhe Janta Market ROB; Kalyan Bypass Road opposite Ritu Hyundai): their captions fit two listed faces.

### Deck and sheet disagree (7, to confirm with AD Media)

STN-CSMT-001 (deck: back-lit glow sign boards; sheet: platform boards on platforms 2–7) · STN-CLA-003 (deck: East entry; sheet: Kurla West) · STN-TUH-002 (deck: "on platform"; the photos show the subway, as the sheet does) · STN-KHAG-003 (deck 18 × 4, sheet 20 × 5) · STN-KHAG-002 (deck 8 × 4, sheet 4 × 4) · FOB-GC-002 (deck 20 boards, sheet 40) · FOB-MDD-001 (deck: one Malad FOB with 40 boards; sheet: 4 FOBs with 160). Each listing carries the note.

### Still "Photo awaited" (74)

42 promotion spaces and 7 train media (no pictures in any deck); stations STN-DDR-003/004, STN-GC-004, STN-DIVA-002, STN-CMBR-006, STN-RAB-002, STN-TUH-003, STN-MANR-003, STN-DRGI-002 … 005; FOBs FOB-NHU-001, FOB-TNA-003, FOB-KYN-002; bus shelters TH-BQS-011 … 014 (their slides have no photo); hoardings ADM-MUM-004/005, ADM-PL-001, ADM-TR-004, ADM-KL-007; NEW-MLND-02.

### After deploying

Sign in as administrator and run **Admin → Inventory → Import** once. It adds the 18 new listings and attaches the new photos to the listings imported earlier (after any photo they already have), without changing anything an administrator has edited; the toast reports how many photos were added. New listings without a sheet row show "deck · slide N (not in the sheet yet)" as their source. The decks themselves are not in the package (they are 15–200 MB each); every photo records its deck file and slide.

Code: `app/lib/inventory-import.ts` (deck-only rows, photo merge for earlier rows), `db/schema.ts`, `app/components/Workspace.tsx` (source line, toast), `app/lib/stations.ts` (Chunabhatti). Tests: a re-import adds missing photos without touching edits; new places are listed once without invented facts.

## 2. The 3D city: AD Media's story

**Story on every board.** In the brand chapters each surface carries its own line about what outdoor does, with the AD Media logo drawn in from `/brand/admedia-logo.png`. The lines make no claim of audience figures.

| Surface | Line |
| --- | --- |
| Big hoarding by the sea front | MUMBAI LOOKS UP. BE WHAT IT SEES. |
| Hoarding over the market | THE CITY. YOUR CANVAS. |
| Bus shelter | EVERY WAIT IS A VIEW. |
| Station panels (alternating) | MOVE WITH THE CITY. / WAIT. LOOK. REMEMBER. |
| New foot-over-bridge, two faces | CAN'T SKIP. CAN'T SCROLL. OUTDOOR IS ALWAYS ON. / EVERY CROSSING SEES YOU. |
| New digital screen (cycles every 6 s) | SEE THE PLACE. BOOK IT RIGHT. / DAY OR NIGHT. ALWAYS ON. / NO SKIP BUTTON. JUST YOUR BRAND. |
| Train coaches | YOUR BRAND RIDES THE CITY. / EVERY STOP, A NEW CROWD. / THIS COULD BE YOUR TRAIN. |

**New formats.**
- A **foot-over-bridge** across the road (z 30): open steel stair towers with a half landing, two flights and handrails, a covered deck with railings, and a 24 m panel on each face, lit at night. It was first placed at z 18 and moved because it blocked the third chapter's view.
- A **digital screen** (16 × 8 m) on the sea front, brighter than the printed boards, cycling three messages; it keeps its own messages in every chapter except the sites chapters.

**The wrapped train.** Each coach of the local train carries a full AD Media wrap: printed film over the body and doors, the windows a shade darker as under perforated film, door outlines and shut lines kept, the AD Media logo at the leading end and a truck-art band along the foot of the yellow and orange coaches. Both sides of a coach are one draw call. The old cream and purple livery is kept under the wrap.

**The airship.** An AD Media airship in the "Amchi Mumbai" taxi livery holds over the sea front in the opening view, drifting a little on the wind, broadside to the camera: a black crown and yellow body, AMCHI MUMBAI in white sticker letters with a black outline, the AD Media logo on a white sticker near the nose, a truck-art band, red tail fins with yellow edges, a gondola styled as a Mumbai local coach on four cables, two engine pods, navigation lights (red to port, green to starboard). By night the envelope glows and a white strobe blinks on the crown. It is a lathe-turned hull with one painted livery texture; the small parts are merged by material (12 draw calls in all). It is illustrative, not a photograph and not a real aircraft.

**The sites chapters.** Each board now shows a different supplied photograph of its own kind, cropped to the board's shape around the board in the photo; none repeats (before, three photos cycled across seven boards).

| Board | Photograph |
| --- | --- |
| Big hoarding | Seawoods, ADM-SW-001 |
| Hoarding over the market | Chunnabhati, ADM-MUM-008 |
| Digital screen | Borivali, ADM-MUM-012 |
| Bus shelter | Thane station west bus shelter, TH-BQS-007 |
| Station panels | pillar boards at Currey Road (STN-CRD-002), Matunga (STN-MRU-002), Bhandup (STN-BND-002), Kurla (STN-CLA-002) |

`public/journey/site-photos.json` lists them with the kind of board each suits and, where useful, the point the crop centres on.

## 3. The glass chapter card

The heading card over the 3D city is liquid glass in all five chapters, after the circled card in the screenshot: the city shows through, blurred (26 px; 16 px on phones), brightened and more saturated, under a light tint, with a bright specular rim (a masked gradient border), a soft inner glow and a large 28 px radius (22 px on phones). By night the glass is smoked and the type turns light (the section now carries `data-night`). The eyebrow is set in dark ink beside its orange rule, and the orange of the headline is a shade deeper, so the text keeps its contrast over the city.

Contrast measured against the glass itself: the card was rendered with its text made transparent in all five chapters, and each text colour was compared with the darkest (by day) or lightest (by night) glass behind it. Worst chapter:

| | Headline | Body | Eyebrow | Orange line (large text) |
| --- | --- | --- | --- | --- |
| Desktop, day | 9.4 : 1 | 5.3 : 1 | 6.8 : 1 | 3.5 : 1 |
| Desktop, night | 8.4 : 1 | 6.5 : 1 | 6.5 : 1 | 4.1 : 1 |
| Phone, day | 11.4 : 1 | (not shown on phones) | 8.2 : 1 | 4.2 : 1 |
| Phone, night | 11.7 : 1 | (not shown on phones) | 9.1 : 1 | 5.7 : 1 |

All meet WCAG AA (4.5 : 1 for text, 3 : 1 for large text). With "reduce transparency" set, or where the browser cannot blur, the card is solid (white by day, deep navy by night). Code: the v24 section at the end of `app/corporate.css`; `data-night` in `app/components/CityJourney.tsx`.

## 4. Ideas for more outdoor media (not built)

Formats AD Media could add to the city next, each with one line: a station-entry gantry over the steps ("YOUR NAME OVER EVERY ENTRY"), a BEST bus wrap moving with the traffic, auto-rickshaw back panels, metro pillar wraps on a viaduct, a mall or airport lightbox interior for the planning chapter, and a rooftop sign lit at night on the tallest tower by the sea. They need AD Media to say which of these it sells.

## Weight and speed

Draw calls in the opening view: desktop 224 (v23) → 243; phones 216 → 240. The airship's parts and both sides of each coach wrap are merged to keep this down.

## Checks

- Type check; 82 tests (3 new: the board photographs are real listing photos, one per board and of the right kind; the city tells the story without figures, wraps the train and flies the airship; the chapter card is glass with solid fallbacks).
- End-to-end on the dev server: desktop 14/14, mobile 15/15 steps.
- The city in all five chapters on desktop (1200 × 690, 1600 × 916) and phone (390 × 844), by day and by night and in the sites chapters; the studio; the home page card in all five chapters, day and night, desktop and phone.
- The opening stills were rendered again (the airship is in them).

## Not changed / still to confirm

- The new listings need AD Media's codes, rates and availability; the 7 deck–sheet differences need an answer.
- The photographs of people in the city (v16) still need AD Media's permission to publish.
- The "Powered by Netlify" badge on the Netlify deploy is added by Netlify (new public projects on its Free plan show it), not by this site. It sits over the hero's "Night view" and "Pause motion" line; turn it off in Netlify under Project configuration → General → Powered by Netlify badge.
