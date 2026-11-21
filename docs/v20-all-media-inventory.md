# v20 — the complete AD Media inventory, each media once, photos flagged (19 November 2026)

Request (17:41 IST, with `AD_Media_OOH_All_Media_Inventory.xlsx`): "Update inventory all this is remove duplicate only place once this sheet have all. Which not have image flag it we will give u in future. give final one."

Reading taken: the supplied sheet is the complete inventory. Its 62 hoardings and LED screens are the same media codes the website already listed, so they are updated in place, not listed twice. Every other media code becomes one listing. Listings without a photograph say so. Media at the same place share one map pin. Rates and availability come from the sheet and say so.

## The inventory

| Media type (sheet) | Shown on the website as | Listings |
|---|---|---|
| Hoardings (static) | Hoardings | 33 |
| LED screens | Digital | 31 |
| Station media | Station | 119 |
| FOB media | Station (foot over bridge, listed with its station) | included above |
| Train media (exterior and interior) | Train media | 8 |
| Promotion spaces (ATL/BTL at stations) | Promotion space | 42 |
| Thane bus shelters and street media | Bus shelter & street | 24 |
| **Total** | | **257** |

- **No double listings.** Each media code is listed once. The 62 hoardings and LED screens keep their existing records (photos, pins, notes) and take the new sheet's address, size, rate and availability. 195 media are new.
- **Packages stay one listing.** A FOB or train media code that covers several boards or trains in the sheet is one listing with its parts shown ("Boards in this package", "Trains"). The car-shed sheet (Kurla 32, Kalwa 14, Sanpada 29 trains) is shown on the exterior train listings.
- **Sheet fixes, not silent changes.** Code typos are tidied for the website (STN_BA-001 → STN-BA-001; "STN-RAB- 001" to "- 004" → STN-RAB-001 to 004). PA-DDR-001 is used twice in the promotion sheet (row 11, Western line, Dadar skyline FOB; row 34, Central line, Dadar in front of the FOB booking office); the Central line one is shown as **PA-DDR-001-CR** until AD Media gives it its own code. FOB-TNA-001's date "31-11-2026" is not a calendar date, so it shows "confirm with the team". TH-BQS-018's sq.ft (144) does not match 33 × 4. ADM-VS-003's address is taken from the new sheet. All nine are on the workbook's **Checks** tab for AD Media to correct in the master sheet.

## Photographs

57 listings have AD Media's own photographs (the hoardings and screens supplied earlier). **200 listings are flagged "Photo awaited"**: the card and the site page say "Photo awaited · AD Media will add it" instead of showing a stock or generated picture. The workbook's **Photos awaited** tab lists all 200 media codes with a yellow "Photo sent?" column. When photographs arrive, they are added to `public/inventory/photos/` (with `thumb/` and `w800/` copies) and to the listing's record, and the flag goes away.

## Rates and availability

- Every rate shows its basis from the sheet (per month, per board, per train and so on) and the label **"AD Media sheet, 19 Nov 2026"**. 256 of 257 listings have a rate; the one without shows "On request".
- Availability is read as of 19 November 2026, the day the sheet was supplied: "Immediate" or a date on or before that day is **available**; a later date is **booked, free from that date**; "Booked" or "Block" is **booked** (shown as "Blocked" where the sheet says so). The listing shows the sheet's own words. Result: 240 available, 16 booked, 1 to confirm (FOB-TNA-001).
- These are AD Media's figures on that date, not live availability. The administrator can change any listing's rate and status in **Network admin**; an edited listing is never overwritten by a later import.

## Maps and pins

- **223 listings have a pin.** Hoardings and screens keep their pins (two still use address search, as before).
- **Station media.** The station sheet gives coordinates on the first row of each station only. The other rows of that station use the same point and say "Station location, from the sheet": the pin marks the station, not the exact board.
- **Promotion spaces** have no coordinates in their sheet. Those at stations that appear in the station sheet use that station's point; the rest show no pin and are found by station and area.
- **Train media** run on the line and have no fixed place: no pin, and the site page says "Runs on the line, no fixed place".
- Media at the same place share one pin; the map card lists them all.
- `app/lib/stations.ts` now covers about 66 stations (Western, Central, Harbour, Trans-Harbour and Port lines, with Marathi names). Stations not in the directory (for example Pen) are grouped under "Other stations". Station lines come from the public station directory, not the sheet.

## Website changes

- **Marketplace:** a media-type row (All media, Hoardings, Digital, Station, Train, Bus shelter, Promotion). On phones the row scrolls inside itself, and a type opened from a link (for example `/explore?type=street`) is scrolled into view.
- **Site pages:** sheet code, rate basis, availability in the sheet's words, package parts, trains and notes. The 3D tour and the creative mockup appear only for roadside hoardings and screens, where they make sense.
- **Home page:** the offering cards and the station section count from the catalogue: station media, train media listed, street media listed, promotion spaces listed, photos awaited.
- **Data model:** formats `activation` (Promotion space) and `street` (Bus shelter & street) are added; `mapMode` `none` for media with no fixed place; `coordinateStatus` `station` for station-point pins; `photoStatus` and `sheet` facts (asOf, rate basis, availability wording, parts, trains, note) on each listing.

## Also fixed in v20

**The 3D city on the home page fell back to its illustration in v19.** A late v19 edit placed a `//` comment in the middle of a minified line in `public/journey/world.js`, which commented out the rest of that line and stopped the script from loading. The page still worked, but showed the illustrated city instead of the 3D one. The comment is now a `/* */` block, the 3D city draws again (checked on a phone and a desktop), and a new test (`tests/tour.test.mjs`, "every hand-written browser script under public/ parses as a module") fails the build if any browser script under `public/` does not parse.

## Deploying v20

1. Deploy the package as usual (no new migration).
2. Sign in as the administrator and run **Admin → Inventory import** (`POST /api/admin/inventory/import`). The dataset is `ad-media-all-media-2026-11-19`.
   - The 195 new media are added.
   - The 62 hoardings and screens already in the database are refreshed with the sheet's address, rate and availability **only if nobody has edited them** (no rate set and status still "unconfirmed"). An edited listing is kept as it is and counted as skipped.
   - The import reports inserted, refreshed and skipped counts, and is safe to run twice.
3. Open `/explore` and check the counts (257 media) and a few listings of each type.

## Files

- `app/data/inventory-source.json` — schema 2.0, the 257 listings with provenance.
- `supplied-documents/AD-Media-All-Media-Inventory-2026-11-19.xlsx` — AD Media's sheet exactly as supplied (its size and SHA-256 are recorded in `inventory-source.json`).
- `AD_Media_OOH_All_Media_Inventory_FINAL.xlsx` (delivered separately) — Summary (formula counts), All media (257 rows), Photos awaited (200), Checks (9 sheet fixes and 5 notes on how the sheet was read), Car sheds.

## Checked

tsc; 75/75 tests with the supplied workbook (including the new script check); build; e2e desktop 14/14 and phone 15/15; the marketplace and new listing pages at 360 and 390 px (no sideways scrolling); the 3D city on a phone and a desktop; the demo's home page journey on a phone, sites mode, city and studio frames.

## Still open

- Photographs for the 200 listings marked "Photo awaited".
- The nine sheet fixes on the Checks tab.
- Exact board positions inside stations (pins mark the station).
- Rates and availability are AD Media's sheet of 19 November 2026; live availability needs AD Media's booking data.
- Rights to the people photographs used in the 3D city (from v16) still need confirming.
