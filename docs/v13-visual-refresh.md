> **Superseded by v17** (docs/v17-corporate-look.md): the playful look described here was replaced by a corporate design at AD Media's request; `app/pop.css` and the doodles were removed.

# AD Media OOH v13 — "Phygital Pop" visual refresh

Date: 19 November 2026. A visual refresh of the public site, inspired by the colours, type and playful UI of youthfestival.srmd.org, with original Mumbai/OOH accents. Layout, 3D scenes, camera moves, scroll transitions, hotspots, booking and admin logic are unchanged. Everything from v12 and earlier is kept.

## Design system

| Token | Value | Used for |
|---|---|---|
| Cream | `#F8F1E4` | Page background, header, cards on colour |
| Orange | `#F25A38` | Primary buttons (black text), accents, the studio and contact sections |
| Cobalt | `#2F5BD3` | Station and ground sections, footer, active tabs, focus ring |
| Sky blue | `#8CB6F0` | Offer and labels sections, selected chips, status badges |
| Mustard | `#F2B632` (`#F6CF5F` for large areas) | Eyebrow badges, tickets, the workspace section |
| Ink | `#111111` | Outlines (2px), offset shadows, text |

- **Type:** display headings in Bricolage Grotesque 800 (oversized, tight), body in DM Sans, Marathi station names in Baloo 2. Loaded from Google Fonts in `app/globals.css`.
- **Shapes:** 2px black outlines; crisp offset shadows (4–9px, black, cobalt or orange); pill buttons and chips; 18–28px card radii; wavy section edges with a black crest line; ticket-shaped labels.
- **Motion:** buttons and cards lift 2–3px on hover and press down on click; a few doodles float or run. All of it stops under "reduce motion".
- **Accents:** original SVG doodles in `app/components/PopDoodles.tsx` — a local train, a billboard, a map pin, a hand-drawn arrow, a ticket, a kaali-peeli taxi and a spark. Decorative only (hidden from screen readers, never clickable), mostly hidden on phones, and never placed over a 3D scene.

## Where it applies

- **Home page:** header and menu, the hero card and controls, every section (cream / sky / cobalt / orange / mustard bands, full width at any screen size), offering, inventory and journey cards, station badges, the train panel, labels guide, FAQ, the 3D studio frame and its hotspots, the brief form, footer.
- **Marketplace:** header, search, filters, segmented controls, date fields, cards, map pins and legend, site page tabs, booking side card, sticky booking bar, plan page, shortlist tray, footer.
- **3D site tour:** its overlay controls (camera modes, tabs, panels, buttons, sliders) in `public/tour/tour.css`. The scene itself is unchanged.
- **Policy pages and the client sign-in page.**
- The admin workspace keeps its own look.

## The hero: a colour per slide

> Superseded in v14 ([docs/v14-real-city.md](v14-real-city.md)): the 3D city now has a real sky instead of the chapter colour, and the pills, ticket and controls over it are gone.

Each of the five city chapters has a backdrop tone: cream, sky blue, mustard, coral and cobalt. As the visitor scrolls, the page blends the two nearest tones (`toneAt()` in `CityJourney.tsx`) and sends the colour to the 3D city frame, which uses it for the sky and an unlit ground plane; a shadow catcher keeps the miniature's real shadows. The city's lights, materials and proportions are unchanged, and evening mode keeps its dark backdrop. The copy sits in an outlined card, and the small labels (including "ILLUSTRATIVE 3D CITY · NOT A REAL SITE", now a ticket) sit in pills so they stay readable over any part of the scene. The old colour wash over the left of the city is removed.

## How it is built

- `app/pop.css`: one layer over the existing styles, every rule scoped to `html.pop` (set in `app/layout.tsx`). Removing the `pop` class restores the v12 look. Section colours come from classes such as `pop-bg-sky pop-wave-sky` on each section.
- Full-width colour bands use `border-image` outsets, so sections keep their 1800px content width with colour to both edges and no sideways scrolling.
- Changed 3D files: `public/journey/scene.js` and `world.js` (backdrop tone, unlit ground, shadow catcher), `public/studio/index.html` (hotspot and label styling). Cache versions bumped to `v=13` where files changed.

## Checks

Passed: TypeScript; 74 automated tests; production build; the scripted browser journeys (home page, marketplace booking, admin) at desktop and phone sizes; no sideways scrolling at 360, 768, 1024, 1280, 1920 and 2200 px; lint findings unchanged from v12 in the changed files; text contrast computed for every colour pair: body text is 5.1:1 or better (black on orange 5.7, on sky 9.1, on mustard 12.6, on cream 16.8; white on cobalt 5.9); white on orange (3.3) and mustard on cobalt (3.2) appear only in large headings, which meets the large-text level.

Not tested: physical phones; the deployment itself; the Google Fonts download from the build environment (the screenshots used local copies of the same fonts).

## Phase 2

The phase 2 work announced on 19 November (line chart, 3D coach preview, 3D realism, hero film storyboard) was paused for this refresh and has not been built yet. No Higgsfield credits were spent.
