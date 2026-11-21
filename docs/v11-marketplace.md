# AD Media OOH v11 — the media marketplace

This release adds a public, mobile-first marketplace on top of the v10 website. A visitor can find a site, compare it, preview their own artwork on it, pick dates and send a booking enquiry without signing in. The administrator manages prices, availability, photographs, 3D placement and enquiries from the existing workspace.

Everything that existed in v10 is still there: the landing page and city journey, the campaign studio, the signed-in workspace with shortlist and proposals, the Palm Beach concept drive, traffic insights, camera mapping, the contact form and its inbox, and the inventory import.

## 1. The visitor journey

| Step | Where | What happens |
| --- | --- | --- |
| Discover | `/explore` | Map and list side by side (a List / Map switch on phones). Search by area, landmark or media code. Filters: format, region, size band, lighting, availability, "has a published price" and a maximum rate. Filters are kept in the address bar, so a filtered view can be shared. |
| Look closely | `/explore/<media code>` | Photographs, an approximate 3D tour, a mockup on the real photograph, the map, and Street View. Specifications carry a label saying where each value came from. An availability calendar shows dates the team has marked. |
| Preview artwork | on the site page | Add an image or video once; it appears in the 3D tour and on the site photograph, and follows the visitor from site to site. The file never leaves the device. The page says how the artwork's shape compares with the face (for example a 2 : 1 design on a 1 : 1 hoarding). |
| Compare | `/plan` | Up to 30 sites side by side: format, size, lighting, screen details, price and availability for the chosen dates. |
| Choose dates and enquire | `/plan` | One form sends the sites and dates. The visitor gets a reference such as `BK-261118-7F3K2Q` and, if a number is configured, a button that opens WhatsApp with the plan filled in. |

The plan is kept in the browser (local storage), so no account is needed and nothing reaches the server until the enquiry is sent.

### The 3D tour

- Three cameras: **Aerial** (orbit and zoom), **Drive** (along the approach road, on the left of the carriageway) and **Walk** (on foot beside the road). Moving between them is animated.
- **Light**: a time-of-day slider with presets, and a date. The sun's height and direction are calculated for the site's coordinates.
- **Weather**: clear, haze, overcast and rain. These are visual presets, not a forecast or live weather.
- **Creative**: the visitor's image or video, or one of three fictional sample campaigns; Fill or Fit. Digital screens can play the artwork as one slot in the catalogue's loop (for example 10 seconds in every 60).
- **Insights**: estimates read from the scene — how far back along the approach the face comes into view, how long it is in view at a chosen speed, and the letter height needed to be read from that distance.
- A "What is real in this view" panel lists every input and whether it is from the inventory, confirmed by AD Media, estimated or assumed.
- Devices without WebGL get the photographs, the mockup and the map instead. On slow devices the tour lowers its own quality.

### The real-photo mockup

The visitor's artwork is fitted in perspective to the display in a supplied site photograph, and can be saved as an image with a caption burnt in. 73 photographs have corner marks, covering 55 of the 62 sites.

## 2. What is real, what is estimated

| Shown to visitors | Source | Label |
| --- | --- | --- |
| Name, address, format, size, lighting, screen resolution and loop | Supplied inventory workbook | "Catalogue". The size unit is labelled "inferred" because the workbook gives none. |
| Photographs | Supplied presentations | "Site photograph"; the capture date and campaign shown are not verified. |
| Map pin | Supplied inventory | "Source map pin, unverified" until the administrator confirms it, then "Map pin verified" with the date. |
| Price | Administrator | Blank shows "Price on request". With a price: "unverified", or "confirmed <date>". |
| Availability | Administrator | "Availability unconfirmed" until set. "Available" is shown only when the administrator marks it. An empty calendar is never presented as availability. |
| Roads and buildings in 3D | OpenStreetMap | "Approximate scene". Façades, lamps, vehicles and weather are generic. |
| Direction the display faces | Not in the inventory | Estimated from the nearest mapped road and labelled so, until the administrator enters a compass bearing. |
| Height above the ground | Not in the inventory | A typical height is assumed and labelled so, until the administrator enters it. |
| Corners of the display in a photograph | Marked by eye for this release | "Draft alignment" until the administrator confirms or re-marks them. |
| Visibility distance, time in view, letter height | Calculated from the approximate scene | "Estimates" — not a survey and not audience figures. |

The supplied inventory contains **no rates, no availability, no facing direction and no height** for any site. None has been invented.

## 3. Administrator guide

Sign in as the owner and open **Workspace → Network admin**. Two tabs are new and each inventory row has a new **Listing** action.

### After the first deployment

1. **Inventory → Import** the supplied catalogue, if production has not been imported yet (this was still pending at v10 handover).
2. **Marketplace → 3D context → Prepare missing pins.** Your browser fetches the roads and buildings around each of the 37 map pins from OpenStreetMap, one at a time, and saves them. Until this is done each visitor's browser fetches them itself, or shows a simplified scene.
3. **Marketplace → Map and contact settings.** Optionally add a WhatsApp number and a Google Maps key (see section 4).
4. For each site, open **Listing** and work through the four sections below as information becomes available.

### Listing → Price & availability

- **Monthly rate** and **Rate confirmed on**. Changing the rate clears the old confirmation date, here and in the older "Edit" form.
- **Availability** (unconfirmed, available, booked, maintenance, inactive) and **Availability checked on**. Inactive hides the site from the public marketplace.
- **Booked, held and maintenance dates**: date ranges with a private note. Visitors see the dates and the type, never the note. Past entries are not published.
- A "Visitors will see" line shows the exact public wording before you save.

### Listing → Photos & mockup

- Add photographs (JPG, PNG or WebP). Large images are reduced to 2000 px and given a card thumbnail in your browser before upload. The first photograph is the cover.
- **Mark corners / Adjust corners**: drag four numbered handles onto the corners of the printed or lit area. A magnifier appears while dragging, and arrow keys nudge a selected corner. A test card shows how artwork will sit.
- **Use these corners** marks them confirmed; the public label changes from "draft alignment" to plain "Artwork mockup". **No mockup on this photo** switches the mockup off for that photograph. **Use the supplied draft** returns to the bundled marks.
- An uploaded photograph is public only while it is attached to a listed site.

### Listing → 3D placement

- **Direction the face points**: a compass bearing, where 0 is north and 90 is east. Empty keeps the road estimate.
- **Height above the ground** in feet, to the bottom edge of the face.
- **Preview in 3D** shows the typed values in the tour before saving, marked "unsaved preview".
- **Map pin** and **Pin confirmed on**. Moving a pin clears its old confirmation. A pin withheld for review (Vashi ADM-VS-003) can be corrected and confirmed here.

### Listing → Details

Area, media type, lighting, traffic direction, quantity, screen resolution, slot and loop length, and a tick box to confirm that the catalogue size is in feet.

### Bookings

Every enquiry with its reference, contact, dates, sites and message. Move it through **New → Contacted → Quoted → Confirmed → Closed**, keep a private note, reply by email or WhatsApp, and put the dates on the calendar with **Hold these dates** or **Mark booked** (applied to every site in the enquiry; pressing twice does not duplicate).

Enquiries are saved here only. The website does not send email or WhatsApp messages by itself.

### Marketplace

Map and contact settings, the 3D context tool, and **Download CSV** — every site with price, availability, verification dates, pin and placement. Text cells that begin with `=`, `+`, `-` or `@` are neutralised for spreadsheets.

## 4. Maps and Google

The default map uses MapLibre GL JS with OpenFreeMap tiles (OpenStreetMap data). It needs no key and no account. If the detailed style cannot be loaded the map falls back to a basic OpenStreetMap layer, and then to pins on a plain background, with a notice.

To switch to Google:

1. In Google Cloud, enable the **Maps JavaScript API** and create a **browser** API key.
2. Restrict the key to this website's address (HTTP referrer). A browser key is visible to visitors by design; the restriction is what protects it.
3. Paste it into **Marketplace → Google Maps browser key**, or set the runtime variable `GOOGLE_MAPS_BROWSER_KEY`. A key saved in the admin screen takes priority.
4. Optionally add a **Map ID** for your own styling.

With a key, the map and the Street View tab use Google. If Google rejects the key, the site returns to the open map by itself. Without a key, the Street View tab offers a link that opens Google Maps at the site's pin.

No Google imagery, tiles or 3D models are copied or stored by this website. Google's Photorealistic 3D Tiles are **not** used: whether Google offers them for Mumbai could not be confirmed, and they may only be displayed through Google's own renderer under its terms.

## 5. Technical reference

### New routes

| Route | Access | Purpose |
| --- | --- | --- |
| `/explore`, `/explore/<code>`, `/plan` | Public | Marketplace pages |
| `/tour/index.html?code=<code>` | Public | The 3D tour as a standalone page (also embedded on site pages) |
| `GET /api/marketplace/sites` | Public, cached 60 s | Listed sites with only public fields |
| `GET /api/marketplace/config` | Public, cached 60 s | Map engine, WhatsApp number, contact details |
| `GET /api/marketplace/context?code=` | Public | Saved 3D context for a site's pin, or 404 |
| `POST /api/bookings` | Public | Save a booking enquiry; three per email per hour |
| `GET`, `PUT /api/bookings` | Administrator | Inbox, status and note |
| `GET /api/media/<id>` | Public | An uploaded image, only while attached to a listed site |
| `GET`, `POST`, `DELETE /api/admin/availability` | Administrator | Calendar entries |
| `GET`, `PUT /api/admin/settings` | Administrator | Marketplace settings |
| `PUT /api/admin/site-meta` | Administrator | Photographs, corner marks and catalogue details |
| `GET`, `PUT`, `DELETE /api/admin/context` | Administrator | Saved 3D context per map pin |
| `GET /api/admin/export` | Administrator | Inventory CSV |

`PUT /api/sites` accepts four new optional fields: `headingDeg`, `rateVerifiedAt`, `availabilityVerifiedAt` and `coordinatesVerifiedAt`.

### Database

Migration `drizzle/0004_flippant_inertia.sql` is additive: four nullable columns on `sites` and four new tables (`availability_blocks`, `booking_requests`, `app_settings`, `site_contexts`). It does not rewrite or delete existing rows. The Sites deployment applies it as a pending migration.

### Files

| Path | Contents |
| --- | --- |
| `app/components/market/` | Marketplace pages, map, site views, plan, and the administrator screens |
| `app/lib/marketplace.ts`, `bookings.ts`, `site-context.ts` | Public projection, booking validation, 3D context format |
| `public/tour/` | The 3D tour: `geo.js` (geometry, sun, placement, estimates), `scene.js` (the Three.js world), `tour.js` (controls) |
| `app/data/photo-quads.json` | Bundled draft corner marks for 73 photographs |
| `tests/backend.test.mjs`, `tour.test.mjs`, `market.test.mjs` | 47 + 8 + 11 tests |

### Checks

```sh
npx tsc --noEmit --pretty false
AD_MEDIA_TEST_WORKBOOK=supplied-documents/AD-Media-Inventory.xlsx node --test tests/backend.test.mjs
node --test tests/tour.test.mjs tests/market.test.mjs
npm run build
```

## 6. What was tested, and what was not

Tested for this release:

- Type check, 66 automated tests and the production build.
- The visitor journey from site page to saved enquiry, and every administrator screen, driven in headless Chrome at 1440 px and at a 390 px phone size with touch input.
- Every existing page still loads without errors at desktop and phone widths.

**Not tested, and why:**

- **Google Maps and Street View.** No key was supplied. That code follows Google's documentation and has not run against the live service.
- **Live map tiles and live OpenStreetMap queries.** The build environment cannot reach those servers. The fallbacks were verified, and the 3D scene was verified with stand-in data in OpenStreetMap's format. The first real check is after deployment: open `/explore`, then run "Prepare missing pins".
- **Real phones.** Checked in an emulated phone viewport with a software renderer, not on iOS Safari or Android hardware. Frame rate on real devices is unmeasured.
- **Deployment.** This package is source. It was not deployed from here.

## 7. Inputs still needed

- Current rates and availability for all 62 sites.
- The direction each display faces and its height, or a site visit to record them.
- Confirmation of the map pins. All 61 usable pins are unverified; 18 pins are shared by two or more sites (37 distinct pins); Vashi ADM-VS-003 has no usable pin; Parel ADM-MUM-002 has a landmark conflict.
- Photographs for ADM-MUM-004, ADM-MUM-005, ADM-PL-001, ADM-TR-004 and ADM-KL-007.
- A decision on which screen is which in the two photographs shared by ADM-MUM-009 and ADM-MUM-010, so they can be marked.
- A review of the 73 draft corner marks.
- A legend for the catalogue's traffic codes (MT, ET).
- A Google Maps key and a WhatsApp number, if wanted.
- An email or messaging service if enquiries should notify the team automatically.
- Survey or drone data if a measured, photoreal reconstruction of a site is required. Nothing in this release claims that.
