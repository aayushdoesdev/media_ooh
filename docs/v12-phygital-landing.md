# AD Media OOH v12 — the phygital landing page and stations

Date: 19 November 2026. This release repositions the home page as a **phygital outdoor media studio and marketplace**, adds railway stations as a first-class part of the site, and turns the contact form into a campaign brief. Everything from v11 (marketplace, 3D tour, admin, workspace) and earlier is kept.

Decisions taken by AD Media on 18 November 2026:

| Question | Answer | What the build does |
|---|---|---|
| Wording | Approved | Headline "Phygital outdoor. See the place before you book it." and the support line "Experience the location. Understand the audience potential. Book with confidence." |
| Which name leads | AD Media | "AD Media OOH" is the only name on the site. |
| The 22 station screens at 11 stations | Use them now, edit from the admin later | The list is bundled, and every site's station can be changed in the admin. |
| 40-station kiosk rights | Not answered | Not mentioned anywhere on the site. |
| Bus shelter and street media | Inventory exists, to be added later | Shown as an offering "By enquiry" until listings are added. |

## 1. Where the landing page was

The landing page never left the source: it has been the home page (`/`) of every release, including v11. The live **demo artifact** of 18 November contained only the marketplace and the admin, so the landing page could not be seen there. The updated demo now opens on the landing page.

## 2. The home page, top to bottom

1. **Hero** (the interactive 3D city): eyebrow "PHYGITAL OUTDOOR MEDIA STUDIO", the approved headline and support line, "Explore locations" (→ `/explore`) and "Share your brief" (→ the brief form). Each of the five city chapters has its own button. A permanent label reads "ILLUSTRATIVE 3D CITY · NOT A REAL SITE".
2. **Client strip** (unchanged).
3. **Positioning** (`#about`): what phygital means here, and three promises — experience the location, understand the audience potential, book with confidence.
4. **What we offer** (`#services`): six cards — outdoor hoardings, digital outdoor, railway station media, train media, bus shelters and street media, ATL and BTL support. Each card shows its status from live data: "33 listed", "29 listed", "22 listed at 11 stations", or "By enquiry" / "By brief". Card images are labelled "REAL SITE PHOTOGRAPH", "PORTFOLIO PHOTOGRAPH" or "AI-GENERATED CONCEPT".
5. **How it works** (`#how`): the seven-step journey from brief to report. Each step says whether it is "Available now", done "With our team", or "Planned" (payment, campaign dashboard, reporting).
6. **Stations and trains** (`#stations`): station badges grouped by line (Western, Central, Harbour, Port), each with its Marathi name and its screen count; a badge opens the marketplace filtered to that station. Stations with no listing yet show "Enquire" and pre-fill the brief. A train panel shows a portfolio photograph of in-coach branding, marks the 3D coach preview and line chart as "Planned", and states that the page shows no live train information.
7. **Real inventory**, **studio**, **labels** (what each label on the site means), ground experience, workspace, **FAQ** (10 questions) — kept and updated.
8. **Brief form** (`#contact`): name, email, phone, company, formats (chips), and optional objective, budget range, audience, areas and dates, then a message. The WhatsApp link appears only when a number is set in the admin.

Navigation: Locations · What we offer · Stations and trains · How it works · The studio.

## 3. Stations — how they work

**Default list.** 22 digital screens are tagged to 11 stations, read from the address text in the supplied inventory (`app/data/station-defaults.json`): Dadar 3, Bandra 1, Borivali 3, Bhandup 2, Mulund 1, Thane 1, Diva 3, Kalyan 1, Ambernath 1, Titwala 2, Panvel 4. No database change is needed for this.

**Admin override.** Workspace → Network admin → Inventory → Listing → **Details** has "Railway station" (type or pick from the list) and "Lines this station is on". Saving a station makes it the admin's entry, which always wins over the bundled default. Clearing the field records "not at a station". The marketplace then shows the station on the site card, as a fact on the site page, and as a filter in `/explore` ("Railway station"; address `/explore?station=Dadar`).

**Stations shown for enquiries only.** Workspace → Network admin → Marketplace → "Stations shown for enquiries only" lists stations that have no listing yet but should appear as badges. Default: Prabhadevi, Dahanu Road, Wadala Road, Dronagiri (named in the shared creative). Remove one once its media is listed.

**Names.** Marathi station names come from Wikipedia (CC BY-SA 4.0), credited on `/credits`. Line colours and badge shapes are original to this site and are not any railway's or transport authority's marks.

**What is not claimed.** No live train positions, timetables or crowd figures are shown or implied. No station count beyond the inventory is stated.

## 4. Briefs and the inbox

The home-page form now sends a structured brief with the enquiry. Name, email, a message and at least one format (or "Help me choose") are required; everything else is optional. The budget is a planning range, never a quote. In the admin, Workspace → Network admin → Enquiries shows the brief inside "Read enquiry" (company, objective, audience, areas, formats, budget, dates). The privacy notice describes the new fields (version `2026-11-18-r3`).

## 5. Labels used on the site

| Label | Means |
|---|---|
| REAL SITE PHOTOGRAPH | A photograph from AD Media's supplied catalogue |
| PORTFOLIO PHOTOGRAPH | Past AD Media work; not current availability |
| AI-GENERATED CONCEPT | An illustration, not a real site |
| ILLUSTRATIVE 3D CITY · NOT A REAL SITE | The hero city scene |
| Available now / With our team / Planned | What a visitor can do today, what the team does by hand, what is not built yet |
| Price on request, Availability unconfirmed, unverified, estimated | As in v11 |

## 6. After deploying

1. The deployment applies migration `drizzle/0005_legal_proudstar.sql`: one nullable column, `enquiries.brief`. If it has not run, enquiries still save; the brief is folded into the message text.
2. If production inventory is still empty, run Admin → Inventory → Import (pending since v10).
3. Check the station of each listed site in Listing → Details, and the enquiry-only stations in Admin → Marketplace.
4. Steps from v11 still apply (prepare 3D pins, WhatsApp number, Google key, rates and availability).

## 7. Technical reference

New: `GET /api/marketplace/stations` → `{ stations: [{ name, local, lines, media, digital, static, enquiryOnly }], totals: { media, static, digital, stationMedia, stationsWithMedia }, generatedAt }`.

Changed:
- `GET /api/marketplace/sites`: each site adds `station`, `railLines`, `stationSource` (`admin`, `address` or null).
- `PUT /api/admin/site-meta`: `details.station` (text or null) and `details.railLines`.
- `GET/PUT /api/admin/settings`: `enquiryStations` (up to 40 of `{ name, lines }`).
- `POST /api/enquiries`: optional `brief`; `service` adds `station`, `train`, `street`, `atl-btl`, `several`.
- `GET /api/admin/export`: two new last columns, `railway_station` and `rail_lines`.

Station data lives in each site's source metadata JSON (`station`, `railLines`); no column was added for it.

New files: `app/lib/stations.ts`, `app/lib/station-data.ts`, `app/lib/brief.ts`, `app/data/station-defaults.json`, `app/api/marketplace/stations/route.ts`, `app/components/JourneySteps.tsx`, `app/components/StationNetwork.tsx`, `app/phygital.css`, `drizzle/0005_legal_proudstar.sql`.

## 8. Checks

Passed:
- TypeScript, no errors.
- 74 automated tests (52 backend on real routes with SQLite, including station tagging, export columns, enquiry-only settings, brief storage and the missing-column fallback; 8 tour geometry; 14 marketplace, station and brief rules), run with the supplied workbook.
- Production build.
- Scripted browser runs at desktop and phone sizes: the new home-page journey (stations → filtered marketplace, enquiry-only badge → pre-filled brief, brief sent and shown in the admin inbox, station edited and cleared in the admin), plus the v11 visitor and admin journeys. No console errors.
- No sideways scrolling at 360, 768, 1024, 1280 and 1920 px wide.
- `npm run lint` reports 63 findings, against 61 in v11 and 36 in v10; the two new ones are plain `<a>` links like the rest of the site. The build does not depend on lint.

Not tested: physical phones; the deployment itself; Google Maps (no key); live map tiles and OpenStreetMap from the build environment.

## 9. Still open

- Question 4: the 40-station kiosk rights — whether they are current and may be stated.
- Questions 6–17 of the plan document: train formats and spec sheet, media at the four enquiry-only stations, publishable photographs, Higgsfield budget, acceptance of labelled AI visuals, filming, Google billing, payment gateway, screen software, cameras, the meaning of traffic codes MT and ET, rates and availability.
- Not built yet (phase 2 onward): the realistic 3D hero film and per-site realism, the 3D coach preview, the line chart, bus-shelter and train listings, payment, the campaign dashboard and reports.
