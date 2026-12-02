# Current release: the opening film is back, a better logo entry, a clean hero, a fully animated page (v38)

v38 follows the owner's note of 1 December 2026 on the live v36/v37: "Add this animation which u have removed and logo
entry animation more better. Give me best version. Fully animated", with the choice "Animation wapas, hero clean".

- **The opening film is back**: the Instant OS boot (one more true line, "OPENING FILM (ILLUSTRATIVE)"), the [ ENTER ]
  card, the glitch and the 6 s glyph film, labelled "Illustrative".
- **A better logo entry**: AD Media's "AD" mark builds itself in the first 1.55 s. A dark imprint of the mark stands
  against the lit city; its cells spiral in from the edges, A before D, and each flashes white as it locks, then shows
  its own colour. Then the flight through the D to the giant screen.
- **A clean hero after the film**: the flat preview screen takes over exactly where the giant screen is, the city fades
  and the film's frame is removed (nothing left running). Repeat visits, reduced motion, Save-Data, slow connections
  and section links get the clean hero at once and fetch no 3D code. The bar is usable within 10 s on a slow phone
  (about 9.4 s measured, Fast 4G, CPU x4).
- **The whole page animated, once**: sections come in as they reach the screen (headings rise from a mask, lines draw,
  boards and photographs arrive one after another), figures decode to their true values, the moment design types its
  message, the glyph motif is back, and the header logo lights up as the hero opens. None of it with reduced motion.
- Kept: everything in v37 (the 3D world page stays removed). Rates keep their source and date; nothing is booked online.

Nothing to import after deploying (no database migration). Details: [docs/v38-animated.md](docs/v38-animated.md).

# Previous release: no 3D city, minimal content (v37)

v37 follows the owner's note of 1 December 2026 on v36: "More better minimalist content remove 3d city".

- **No 3D city anywhere**: the home page's glyph city and the "Explore 3D world" page are gone (old /world links open the
  marketplace map). The home page loads no WebGL or 3D code.
- **A shorter opening**: the Instant OS boot shows AD Media's own counts only, then the [ ENTER ] card; the bar is usable
  at about 4 s (was about 9 s).
- **A flat preview screen** beside the bar (above it on phones) powers on and shows the visitor's words on the campaign
  or moment design as they type.
- **Less on the page**: no decorative glyphs, one-sentence section intros, Book a moment as one band, and the campaign
  planner's map, places and "how it picks" folded into one disclosure, with compact listing rows. Phone page about
  6,600 px (was about 7,800).
- Kept: the marketplace and its map, the planner, Instant, Book a moment, past work, the call-back form, the per-listing
  3D tour, Try your ad and the Metaverse Studio. Rates keep their source and date; nothing is booked online.

Nothing to import after deploying (no database migration). Details: [docs/v37-minimal.md](docs/v37-minimal.md).

# Previous release: closer to the reference, a live campaign planner, a minimalist site (v36)

v36 follows the owner's notes of 1 December 2026 on v35: "More better" (the opening, the campaign planner and a polish of
the whole design), then "remove unneeded extra content, make it minimalist, to the point".

- **The opening, closer to his reference**: a heavier CRT boot (thick glow, scanlines, a slight tube curve), a broadcast
  card with [ ENTER ], then AD Media OOH's own logo mark as a lit sculpture of amber glyphs. The camera flies through the
  D into an avenue of glyph towers and hoardings and up to the giant screen in one smooth path, and pulls back as you
  scroll away.
- **The campaign planner plans live**: a starting plan is there at once and follows every change. It shows a budget bar
  by media, a small map of the picks, bigger photo cards, one "with ₹X more a month" suggestion (a real listing) and four
  example briefs. On phones, one summary line and a sticky "Request a quote" bar.
- **Minimalist**: six home sections (opening, Plan a campaign, Book by location, Book a moment, Past work, Talk to the
  team), each with a short heading and one sentence. The real screens moved into Book a moment and the six steps to
  /moment. The phone page went from about 10,800 px to about 7,800 px.
- **One look**: section headers, drifting glyphs, bracket corners, larger text on phones, a past-work bento, a calm logo
  row; inner pages aligned; the admin unchanged.
- Rates keep their source and date, map pins say "not verified", nothing is booked or charged online.

Nothing to import after deploying (no database migration). Details: [docs/v36-minimal.md](docs/v36-minimal.md).

# Previous release: Instant OS. Campaign first, AD Media's logo, a light opening (v35)

v35 follows the owner's feedback of 1 December 2026 on v34. Five agents built and reviewed it in parallel.

- **AD Media OOH's logo top left**, and a **Marketplace** button in the top bar on every screen size. Instant stays
  as "Ask Instant" and in the footer.
- **A new, light opening, "Instant OS"**: a typed amber boot with the catalogue's real counts and four sourced
  public figures, one glitch, then a short film in amber glyphs (Earth at night to Mumbai, where AD Media's listings
  light up, then one smooth flight to an illustrative giant screen). Plain WebGL2, about 33 KB of code gzipped: the
  home page no longer loads three.js or the realistic city (that stays on "Explore 3D world").
- **Campaign first.** The opening's bar asks "What are you promoting, and where?" and fills the new **campaign
  planner** on the home page: goal, places, monthly budget, duration, media. It picks real listings within the budget
  at AD Media's monthly sheet rates, explains each pick, lets you swap, remove, fill, add all to your media plan, print,
  see the places on the map, and request a quote.
- **Book by location** opens the marketplace map; "Media near me" sorts by distance (asked on a tap, never sent).
- **Instant** keeps the conversation (follow-ups, chips such as Cheaper, Near me, Plan this as a campaign), explains a
  media code, compares up to three listings, shows sourced figures for the places, takes voice input and gives each
  search a link.
- **Instant's AI agent** (Claude) is built and **off**: it starts answering when `ANTHROPIC_API_KEY` is set on the
  server. It can name only catalogue listings; Instant falls back to search mode whenever it is off or slow. On
  Netlify a dropped folder cannot run functions, so there are two packages: the drag-and-drop one (search mode) and an
  AI-ready one (`netlify/functions/instant.mjs` beside the site, deployed from Git or with the Netlify CLI).
- Nothing is booked or charged on the website; AD Media confirms availability and the price.

Nothing to import after deploying (no database migration). Details: [docs/v35-instant-os.md](docs/v35-instant-os.md);
the agent: [docs/v35-instant-agent.md](docs/v35-instant-agent.md); the opening's contract:
[docs/v35-hero.md](docs/v35-hero.md).

# Previous release: Instant by AD Media, book outdoor media instantly (v34)

v34 follows the owner's brief of 1 December 2026: the site becomes **Instant by AD Media**, an instant booking
front for AD Media OOH's media. The marketplace, the plan, the stations page, "Try your ad" and the admin tools
stay as they are.

- **A new home page.** Big public facts about Mumbai, each with its source; a dive from Earth at night down to
  Mumbai, where AD Media's own listings light up; then the 3D night city, where Instant asks "What should Mumbai
  see tonight?" and a giant screen shows your words as you type. Below: Book a Moment, Book a Campaign, Book by
  Location, the marketplace, real digital screens, the six steps after you send, past work, and the call-back form.
- **Book a moment** (`/moment`): a one-time message on a digital screen. Pick a design, type the message, choose a
  real screen and a day, send it for approval. It lands in the enquiry inbox as a "Moment booking"; the static copy
  hands it to WhatsApp. `/requests` lists what was sent from the device.
- **Instant**, the assistant, on every public page. It runs in search mode: it matches your words against the
  catalogue in your browser and says why each listing fits. No AI model is switched on, and the panel says so.
- **A logo.** The "i" of Instant is a screen on a pole; its dot carries the colours of the AD Media OOH logo.
- The scroll tour of the 3D city, the format finder and the area cards moved to "Explore 3D world".
- Nothing is booked or charged on the website. Rates are AD Media's listed monthly rates; a one-day price is
  quoted with the approval.

Nothing to import after deploying (no database migration). Details: [docs/v34-instant.md](docs/v34-instant.md);
the page-to-3D contract: [docs/v34-hero-contract.md](docs/v34-hero-contract.md).

# Previous release: the home page opens with the 3D city at night, and stays short (v33)

v33 follows the owner's brief of 30 November 2026: the home page works like the live site's scroll-driven 3D city,
at night only, the six-scene story is gone, and the rest of the page is minimal. Five reviews (animation, night
look, research, landing content, performance and accessibility) shaped it.

- **The 3D city at night** opens the home page: one flight forward and down, from the sea front to a hoarding, the
  street at eye level, the local pulling in and a station platform, with a slow drift while each view holds. It
  fades out as the next section rises over it. Night stills while it loads; bloom and a film-like grade on larger
  screens; a fix for a city that opened after dark but stayed in evening light.
- **After the city, four short sections**: "That city is an illustration. These sites are real." (live counts and
  client logos), formats (the marketplace's six family counts, which add up to the total), areas, and the call-back
  form.
- **Removed**: the film hero, the six-scene story and its film files, the second block of numbers, the quote buttons
  on tiles and cards.
- Accessibility and speed: "Skip the tour" first and instant, named chapter buttons on phones, one stable top
  heading, a denser night card, a shorter tour, module preloads, a lighter phone renderer.
- Every city and studio file carries the cache tag `v=33`.

Nothing to import after deploying. Details: [docs/v33-night-city-home.md](docs/v33-night-city-home.md).

# Previous release: the home page leads with what is listed, how to ask for it, and WhatsApp (v32)

v32 updates the home page after two reference sites from AD Media's client (an outdoor operator's area-by-area
locations and an agency's media finder with counts). Only the structure follows them.

- **The six formats with live counts**: each with a big number from the marketplace, a link to its sites and a
  "Get a quote" button.
- **"Our home ground."**: a card for each region with 10 or more listings (Mumbai, Thane – Kalyan, Navi Mumbai on
  30 November), with photographs of listed sites, counts by format, the places with the most listings and a link to
  that region in the marketplace. Smaller regions are listed under it.
- **A call-back form** (name, phone, company, email) at the foot of the page, saved in the enquiry inbox. In the
  static copy it opens WhatsApp with the details instead. The hero's second button is now "Get a quote".
- **WhatsApp on every public page**, on AD Media's contact number (+91 99203 74688, confirmed on WhatsApp) unless
  another is saved in Marketplace settings.
- The 3D film stays on top; the six-scene story now follows the inventory. Privacy notice version 2026-11-30-r1.

Nothing to import after deploying. Details: [docs/v32-home-inventory-callback-whatsapp.md](docs/v32-home-inventory-callback-whatsapp.md).

# Previous release: a 3D story film and a scroll story on the home page (v31)

v31 turns the home page into a story told on scroll, around a new 3D film.

- **The 3D story film**: thirty seconds, six scenes, of the website's own illustrative city by night: the city from the sea, map pins landing on the formats, a creative changing on the hoarding, the wrapped local pulling in, a plan drawn between the sites, and the wet coastal road. It opens the home page behind the approved headline. It is silent.
- **The scroll story**: under the film, "From a brief to the street." Each of the six scenes fills the width with its clip, one line and a button to its page (3D world, marketplace, Try your ad, Stations and trains, My media plan, the brief). One clip plays at a time; every scene has a "Pause the clips" button; with reduced motion or data saving the scenes are stills.
- **AD Media's brand film** (v30's opening film) plays whole, with its sound, from "Watch the brand film" and on the About page.
- **How the film was made**: Higgsfield's free hosted Blender was tried first. It has no graphics card (about a minute a frame) and its files could not be brought into the package, so the film is drawn frame by frame from the site's 3D city with three.js and graded with FFmpeg. The tools are in `scripts/film/`. **No Higgsfield credits were used.**
- The film is a 3D animation of an illustrative city. It does not show AD Media's sites, and the page says so.
- Every other page is as in v30.

Nothing to import after deploying. Details: [docs/v31-3d-story-film.md](docs/v31-3d-story-film.md). Not tested on physical phones or in Safari.

# Previous release: a film-first, dark website (v30)

v30 revamps the public site after the reference AD Media chose (wowmedia.com): a black site led by AD Media OOH's own brand film. Only the structure and feel follow the reference; the brand, words, film and photographs are AD Media's.

- **Home page**: the brand film full screen with the approved headline over it, then four live counts and the client logos, the six formats as photo tiles, three experiences (3D world, Try your ad, Metaverse Studio) and a call to send a brief.
- **One shell on every public page**: a header with "Explore 3D world", "My media plan" and "Menu"; a slide-out menu; a media plan panel; a footer.
- **New pages**: Explore 3D world (`/world`, the 3D city full screen), Our work (`/work`, every photographed site), About us (`/about`), Get in touch (`/contact`, with the brief form), Stations and trains (`/stations`), Try your ad (`/try`). Old links to home-page sections land on the new pages.
- **Dark look** on the marketplace, listings, the plan and the policy pages too. The open map is dark. The administrator's workspace is unchanged.
- **The film**: a 33-second loop of the supplied film (7.7 MB, or 4.4 MB on phones), muted, with Sound, Pause and "Watch the film". It waits for the visitor under reduced motion, data saving or when the browser refuses autoplay. The page says that the film's scenes are illustrative.
- **Typefaces are served by the site** (Archivo, DM Sans, Manrope); no request goes to Google Fonts.
- Nothing is invented: no case studies, team or company facts are shown until AD Media supplies them (the list is in the release note).

Nothing to import after deploying. No Higgsfield credits were used. Details: [docs/v30-film-first-dark-site.md](docs/v30-film-first-dark-site.md). Not tested on physical phones, in Safari, or with sound.

# Previous release: a lighter Metaverse Studio for phones (v29)

v29 makes the Metaverse Studio light enough for phones: it starts at a lower resolution and rises when the phone keeps up, draws fewer points, and can no longer hang on its opening card (it says so if 3D cannot start, and reloads into a lightest stage if the phone's graphics give up). Its images are WebP. On the home page, phones take the 800 px photo copies. Each frame of the studio costs about half of v28's on a phone profile (software rendering). Details: [docs/v29-lighter-metaverse-studio.md](docs/v29-lighter-metaverse-studio.md). Not tested on physical phones or with sound.

# Previous release: the Metaverse Studio joins the site (v28)

v28 adds the Metaverse Studio to the website itself: a three-act virtual show (a 100-foot Titan, GOD in stone, light dancers, drones, lasers and a crowd wearing the AD Media OOH logo) at `/metaverse/index.html`, with a band on the home page, a header link and a footer link. three.js and its add-ons are served from the site. Everything else is v27. Details: [docs/v28-metaverse-studio.md](docs/v28-metaverse-studio.md). Not tested on physical phones or with sound.

# Previous release: a smaller card, and a lighter, sharper city on phones (v27)

v27 follows the first look at v26 on a phone (the static copy on Netlify): the chapter card was too big, a host badge covered two buttons, and the 3D city lagged.

- **Smaller card on phones**: about a quarter of the screen, down from over a third. One short line of copy per chapter; the opening chapter keeps its approved headline and line.
- **Phone fixes**: Night, Pause and Skip are pills at the top; nothing of ours sits in the bottom-right corner, where hosts such as Netlify's free plan put a badge. No strip of page under the city when the browser's bar slides away.
- **Lighter city on phones**: each frame costs 43 to 58 % less than in v26 (software rendering, by shot), from a formula for the sky's light, less geometry and no live blur behind the card.
- **Sharper city on phones**: up to twice the screen's points where the phone keeps up, full-size facade and road photos, a 2048 px train wrap and shadow map.
- **Stills on phones**: a still of each chapter, by day and by night, shows at once and while the live city loads, and stands in for it on slow connections, with data saving or reduced motion, or on a phone that cannot keep up ("Live 3D" loads the city anyway).
- **Format tags** over each shot (Hoarding, Train wrap, Platform panel and so on).
- Every board still shows AD Media's own lines in every chapter.

Nothing to import after deploying. Details: [docs/v27-smaller-card-lighter-phone-city.md](docs/v27-smaller-card-lighter-phone-city.md). Not tested on physical phones.

# Previous release: one story on every board, a city that tells it, and the review's quick wins (v26)

v26 follows a three-part review of the site (animation, design, content) and the request to keep the same story on every hoarding in every chapter and to make the site look realistic.

- **One story on every board.** The boards no longer switch to the demo campaigns between chapters: every hoarding, bridge panel, bus shelter and platform panel keeps AD Media's own lines throughout. The demo campaigns load only if something asks for them.
- **Five shots, one subject each.** The hoarding chapter frames "MUMBAI LOOKS UP" at about 40% of the frame (it was about 2%); the train chapter watches a five-coach local pull in and stop at the platform; the station chapter stands on the platform while the panels light up one by one; the last chapter rises over the district as night falls and the city lights up. Longer lenses from further back look like photography; no moment changes an ad.
- **Pacing.** Each chapter holds, then moves; the card fades between chapters instead of cutting; a five-step chapter rail and a "Skip the tour" link; reduced motion cuts between shots instead of flying; phones load the live city after the page settles. Night is now a level, so the Night view button eases into night too.
- **Home page quick wins.** A proof strip of AD Media's own live counts (275 listed media, 63 stations, 256 with a published rate, 201 with a photograph) above the logos; real site photographs instead of the two AI concepts; copy brought up to date (train and street media are listed); four honest steps in How it works; station lines that fold; "On the ground" and the workspace teaser off the home page; a plain-words title. About 16.5 desktop screens and 25 phone screens long, from about 19 and 30.
- **Look and accessibility.** The darker red for buttons and small text (5.4:1; the brand red failed AA), 12 px minimum labels, 44 px controls on phones, visible form borders, one focus colour. Camera date stamps were painted out of 31 site photographs and a watermark cropped off one.
- **Studio and marketplace.** The driver's view keeps the hoarding in sight; on phones a listing shows its rate, size and quote button right under the photographs; "Check dates & get a quote" instead of "Book".
- **Fixed.** After a lost WebGL context the city never fell back to its illustration (`world.dispose()` referred to a list removed in v25).

Nothing to import after deploying. Details: [docs/v26-one-story-realistic-city-quick-wins.md](docs/v26-one-story-realistic-city-quick-wins.md).

# Previous release: Area knowledge on every listing, an evening city, campaign-only boards and a bug sweep (v25)

v25 adds an **Area knowledge** section to every listing page. It covers the place, its audience (TG), the published daily figures, an honest visibility line and the crowd pullers nearby.

- **Coverage.** All 275 listings, through 77 researched places.
- **Daily figures.** Station footfall, boarding or vehicle counts, each with its definition, date and a link to its source (31 public sources, researched on 20 Nov 2026). A figure that describes the wider road or line is labelled as such. Where nothing is published, the card says so.
- **Visibility.** Shown as "not measured", with the sheet's facts and a note that measured impressions are for AD Media to supply. No figure is invented.

The 3D city's boards now carry campaign creatives only (brand, daybreak, launch, living). Site photographs stay in the marketplace.

The day view became an early evening:
- a lower, warmer sun with long shadows and a blue fill in the shade;
- a deeper blue sky with a warm-to-cool horizon and gold-edged clouds;
- a blue-grey evening haze, a few lit rooms, and finer shadows (a 4096 px map on the full tier).

The bug sweep fixed:
- the phone listing tabs (Map and Street View were off screen; all five now fit, and the chosen tab stays visible);
- keyboard support for those tabs;
- a dark stripe that the evening sun's baked city shadows drew on the sea;
- a missing robots.txt.

No Higgsfield credits were used. Details: [docs/v25-area-knowledge-evening-bug-fixes.md](docs/v25-area-knowledge-evening-bug-fixes.md).

# Previous release: site photos from the decks, the city's story, a wrapped train, an AD Media airship and a glass card (v24)

v24 takes the site pictures from AD Media's eight presentation decks: 198 photos are added (171 on 127 listings that had none, 27 on new ones), and 18 places that are in the decks but not in the sheet are listed once each with provisional NEW- codes, no rate and no availability (275 listings, 201 with a photo, 74 still "Photo awaited"). Duplicate pictures, places already listed and seven deck–sheet differences are reported, not guessed. In the opening 3D city every board now tells a line of AD Media's story ("MUMBAI LOOKS UP. BE WHAT IT SEES.", "EVERY WAIT IS A VIEW.", …; no audience figures); a foot-over-bridge with panels and a sea-front digital screen join the formats; the local train carries a full AD Media wrap; an AD Media airship in the "Amchi Mumbai" taxi livery holds over the city and glows at night; and in the sites chapters each board shows a different supplied photograph of its own kind. The chapter card over the city is liquid glass in all five chapters (smoked by night, solid with reduced transparency). No Higgsfield credits were used. After deploying, run Admin → Inventory → Import once. Full notes: [docs/v24-airship-wrap-glass-decks.md](docs/v24-airship-wrap-glass-decks.md)

## Previous release: flamingos, boats and a night view in the opening city (v23)

v23 brings the home page's opening 3D city to life and gives it a night. Greater flamingos feed on a tidal mudflat in front of the sea wall and a flock wheels over the bay; black kites circle over the city; Koli fishing boats ride the water. The buildings, roofs, roads, footpaths, lawns and the mudflat use photographic textures made with an image generator (Higgsfield) for this illustrative city — they are not photographs of real places — with the painted textures kept as the fallback. A new **Night view** button beside "Pause motion" shows the same city after dark: lit windows, the lamps along the sea front (a "Queen's Necklace") with their reflections on the water, lit hoardings and boats, a moon and the city's glow. The opening stills were rendered again. `AD-Media-OOH-v23-Netlify.zip` holds the static version for drag-and-drop deployment on Netlify (enquiries there are kept in the visitor's browser, not sent). See `docs/v23-flamingos-boats-night.md`.

## Previous release: more depth in the opening city, and a Netlify package (v22)

v22 gives the opening 3D city more depth: streets and lower floors between tall blocks now get less sky light (a blurred building-height map made once on load), and the sea is calmer. The opening stills were rendered again. A separate `AD-Media-OOH-v22-Netlify.zip` holds the static version of the site (the same build as the live demo, with React and three.js bundled) for drag-and-drop deployment on Netlify; on it, briefs and enquiries stay in the visitor's browser, as the pages say. The full site still deploys to Cloudflare. Higgsfield textures were planned but not generated: credits are spent only against a stated budget. See docs/v22-city-depth-and-netlify.md.

## Previous release: a more realistic opening 3D city (v21)

v21 makes the home page's opening 3D city look more real: a stronger late-afternoon sun with true-colour tone mapping; long sun shadows across the surrounding city (worked out once at load into a shadow-height map, so streets, roofs and lower floors fall into shade); four building styles with reflective glass, a room behind every window, weathering, setback crowns, cornices and busy roofs; towers gathered in clusters so the skyline steps up with distance; a sea with natural waves, wind patches, turbid shallows and foam on the tetrapods; and a muted lawn. The opening stills were re-rendered to match, and the campaign studio's street gets the same buildings. It remains an illustrative city. See docs/v21-realistic-opening-city.md.

## Previous release: the complete AD Media inventory, each media once (v20)

v20 loads AD Media's all-media sheet of 19 November 2026 as the complete inventory: 257 media (33 hoardings, 31 screens, 119 station and FOB media, 8 train media, 42 promotion spaces, 24 bus shelters and street media). The 62 hoardings and screens already listed are updated in place, so every media code appears once; media at one place share a map pin. 200 listings without a photograph say "Photo awaited". Rates and availability come from the sheet and are labelled "AD Media sheet, 19 Nov 2026". The marketplace gains a media-type row, and site pages show the sheet's rate basis, availability wording, package parts and trains. v20 also fixes the v19 home page, where a script error left the 3D city on its illustrated fallback. After deploying, run Admin → Inventory import once. See docs/v20-all-media-inventory.md.

## Previous release: smoother on phones, a better opening city (v19)

v19 makes phones smoother and the opening better. The 3D city and the studio choose their drawing resolution from how the device keeps up; on phones the sun's shadows are drawn once (traffic and the train carry soft contact shadows), the page shows a still of the opening view at once and fades to the live city when it has drawn, and there is no live blur behind the header or menu. The opening city has late-afternoon light, a clear sky and a short glide into the first view. Photographs are lighter (thumbnail, 800-pixel copy and original through srcset; WebP brand photos), three.js is the minified build, and touch screens get press feedback. See docs/v19-phones-and-opening.md.

## Previous release: the campaign studio on a Mumbai road (v18)

v18 makes the home page's campaign studio relatable: "See your ad on the road. Before you book it." The engineered hoarding now stands beside an illustrative six-lane Mumbai road with sky, haze, buildings, trees, people and moving traffic (built with the city's realism layer), with four views: the road and the hoarding, the creative face on, eye level from the far footpath, and a driver's view rolling towards it; at night the face, floodlights, street lamps and windows light up. A new "Your ad" button puts the visitor's own artwork on the hoarding (drawn in their browser only, never uploaded). The "Honest by design" section is removed. Details: [docs/v18-studio-street.md](docs/v18-studio-street.md).

## Previous release: a corporate look (v17)

v17 replaces the playful v13 "Phygital Pop" look with a calm corporate design across the public site, at AD Media's request: white and light-grey sections with two deep navy bands and a navy footer; one accent, the red-orange of the AD MEDIA wordmark; Manrope headings and DM Sans text at readable sizes; white cards with thin borders, small radii and soft shadows; no doodles, wavy edges, black outlines, offset shadows or tilted badges. The product tags on the offer photos stay large and readable; form fields are 16 px (no zoom on iPhone); only two font families load. The 3D studio's hotspots and the 3D tour's controls follow the same style. Content, features, the 3D city and the scroll motion are unchanged. The look lives in `app/corporate.css` (colour and font tokens at the top). Details: [docs/v17-corporate-look.md](docs/v17-corporate-look.md).

## Previous release: photo trees and people, Mumbai buildings, a smoother city (v16)

v16 uses the ten reference images AD Media supplied on 19 November 2026. In the home page's 3D city, trees, palms and people (including the station commuters) are now cut-out photographs that turn to face the camera and cast shadows in their own shape; the district's buildings follow the two building photographs (a beige housing society with terracotta bands, grills, a balcony bay and stilt parking, and a white and green tower on a parking podium); and a white tempo joins the traffic. The city is lighter on phones: 283 → 195 draw calls, steady frame pacing on 120 Hz screens, shadows redrawn every other frame on the lighter tier, merged road meshes, and shaders compiled before the first frame. Fixed: vehicles popping at the ends of the road, a tree blocking the third view, layout thrashing in the stacking offer cards, and refs written during render. The Higgsfield 3D models are still not included (their files cannot be downloaded into this build environment). Details: [docs/v16-photo-city.md](docs/v16-photo-city.md).

## Previous release: scroll motion and bold product tags (v15)

v15 adds scroll motion to the home page's "This is AD Media OOH" and "What we offer" sections, after reference recordings supplied by AD Media: headings clear from a blur word by word; on phones the six offer cards stick and stack as you scroll and the three promise cards slide across on their own; on larger screens the cards rise in. Each offer photo carries its name in a bold tag (OUTDOOR HOARDINGS, DIGITAL OUTDOOR, …) and the listing status is a large tag (33 LISTED, …). Everything rests in place under "reduce motion". Full notes: [docs/v15-section-motion.md](docs/v15-section-motion.md).

## Previous release: a cleaner hero and a realistic 3D city (v14)

v14 takes every circle, pill and control off the home page's 3D city (chapter buttons, daylight/pause/reset buttons, the creative dropdown, the top and bottom pills and the caption card). Only the heading card stays (at the bottom and smaller on phones) with one plain line: "ILLUSTRATIVE 3D CITY · NOT A REAL SITE" and a "Pause motion" text button. Chapters still change on scroll, arrow keys and swipe; billboard creatives now change with the chapter. The city itself is rebuilt to look real: a sky with clouds and haze, sun and soft shadows, a sea wall with tetrapods and a promenade, textured roads with lane lines, a black-and-yellow median and kerbs, footpaths and zebra crossings, plastered buildings with grills, sunshades, AC units and rooftop water tanks, cars, kaali-peeli taxis, autos and buses, leaf-card trees and palms, and a street grid of blocks fading to the horizon. Still an invented, labelled city; no map tiles, scans or paid generation. Full notes: [docs/v14-real-city.md](docs/v14-real-city.md).

## Previous release: the "Phygital Pop" visual refresh (v13, replaced by the corporate look in v17)

v13 is a visual refresh of the public site — warm cream, vibrant orange, cobalt and sky blue with mustard accents; oversized chunky headings; black outlines, crisp offset shadows, pill buttons, playful badges, wavy section edges and original Mumbai/OOH doodles (a local train, billboard, pin, arrow, ticket, taxi). Each hero slide had its own backdrop colour, blended as you scroll and passed to the 3D city (v14 replaces that backdrop with a real sky and removes the hero pills). Layout, 3D scenes, camera moves, scroll transitions, hotspots and booking are untouched. The whole look lives in `app/pop.css`, scoped to `html.pop`. Full notes: [docs/v13-visual-refresh.md](docs/v13-visual-refresh.md).

---

# Previous release: the phygital landing page and stations (v12)

v12 repositions the home page as a **phygital outdoor media studio and marketplace** and adds railway stations and campaign briefs. Nothing from v11 or earlier was removed. The full guide is in [docs/v12-phygital-landing.md](docs/v12-phygital-landing.md).

**Home page.** New headline "Phygital outdoor. See the place before you book it." over the existing 3D city (now labelled "ILLUSTRATIVE 3D CITY · NOT A REAL SITE"), then positioning and three promises, six offering cards whose status comes from live data ("33 listed", "29 listed", "22 listed at 11 stations", or "By enquiry"), a seven-step journey marked "Available now", "With our team" or "Planned", station badges by line, a train-media panel, a labels guide, the FAQ and a campaign brief form.

**Stations.** 22 screens at 11 stations are tagged from the inventory's address text. The administrator can change any site's station and lines (Listing → Details) and list stations that have no media yet as "Enquire" badges (Marketplace settings). The marketplace gains a station filter (`/explore?station=Dadar`) and a station fact on each site page. No live train data is shown or implied.

**Briefs.** The home-page form sends formats, objective, budget range, audience, areas and dates with the enquiry; the admin inbox shows them.

**Deploying.** Migration `drizzle/0005_legal_proudstar.sql` adds one nullable column (`enquiries.brief`). Without it, enquiries still save and the brief is folded into the message.

**Validation.** TypeScript; 74 tests; production build; scripted browser runs at desktop and phone sizes; no sideways scrolling from 360 to 1920 px.

---

# Previous release: the media marketplace (v11)

v11 adds a public, mobile-first media-booking marketplace to the v10 website. Nothing from v10 was removed: the landing page and city journey, campaign studio, signed-in workspace, shortlist and proposals, concept drive, traffic insights, contact form and inventory import all work as before. The full guide, including the administrator's step-by-step and the API table, is in [docs/v11-marketplace.md](docs/v11-marketplace.md).

**For visitors, without signing in.** `/explore` shows every listed site on a map and in a list, with search and filters for format, region, size, lighting, availability and price. `/explore/<media code>` has photographs, an approximate 3D tour (aerial, drive and walk cameras; time of day, date and sun; clear, haze, overcast and rain; image or video artwork on the face), a mockup of the visitor's artwork on the real site photograph, the map, Street View, an availability calendar and a **Book / request a quote** action. `/plan` compares up to 30 sites, takes campaign dates and sends one booking enquiry with a reference number. The plan and the artwork stay on the visitor's device.

**For the administrator.** Workspace → Network admin gains **Bookings** (inbox, stages, notes, hold or book the dates), **Marketplace** (map key, WhatsApp number, 3D context preparation, CSV export) and a **Listing** action on every inventory row (price and availability with confirmation dates and a calendar, photographs with a corner-marking tool for the mockup, 3D direction and height with a live preview, map pin confirmation, catalogue details).

**Honesty rules, enforced in code and tests.** The supplied inventory has no rates, availability, facing direction or height, and none is invented. A blank rate reads "Price on request"; a rate without a confirmation date reads "unverified". "Available" appears only when the administrator sets it; an empty calendar is never shown as availability. Every map pin reads "unverified" until confirmed. The 3D tour is labelled an approximate scene, and it states which inputs are from the inventory, confirmed, estimated or assumed. Changing a price, status or pin clears its old confirmation date.

**Maps.** The default is MapLibre GL JS with OpenFreeMap tiles and OpenStreetMap data, with no key. Adding a Google Maps browser key in the admin screen (or the `GOOGLE_MAPS_BROWSER_KEY` runtime variable) switches the map and Street View to Google. No Google imagery or 3D model is stored or copied. The 3D surroundings come from OpenStreetMap (ODbL), fetched once per map pin by the administrator and saved in D1.

**Deploying.** Migration `drizzle/0004_flippant_inertia.sql` is additive (four nullable columns, four new tables). After deploying: import the catalogue if production is still empty, then run Marketplace → "Prepare missing pins", then enter rates, availability and placements as they are confirmed.

**Validation.** TypeScript; 66 tests (47 real-route/SQLite backend tests including the byte-equal workbook round trip, 8 for the tour's geometry and sun position, 11 for availability wording, map grouping and mockup perspective); production build; scripted browser runs of the visitor journey and every administrator screen at desktop and phone sizes; a load check of every existing page.

**Not verified.** No Google key was supplied, so the Google Map and Street View code has not run against the live service. The build environment could not reach OpenFreeMap or OpenStreetMap servers, so live tiles and live 3D context were not seen; their fallbacks and stand-in data were. Nothing was tested on a physical phone. The package was not deployed from here. The 73 mockup corner marks are drafts made by eye. Booking enquiries are saved to the inbox only; no email or message is sent automatically.

---

# Previous release: real inventory and interactive city (v10)

This release replaces the v9 cinematic film entry with the five-view Three.js CityJourney. It supports scroll camera travel, bounded orbit, day/evening, moving train/cars, billboard video, real source photographs and an honestly labelled SVG fallback. Bold DM Sans headings and photo-first inventory preserve the AD Media palette.

The original workbook contains 62 unique media codes (29 digital, 33 static), with 63 source units. The two supplied presentations contain 93 slides. Photos were extracted without generated edits; 57 media codes have attributable photographs, five do not. Seven ambiguous photographs are withheld from assignment. An uncoded Vasai presentation entry remains separate. There are no invented rates, availability, elevations or camera counts. Vashi ADM-VS-003 has a copied Byculla pin; its map uses address search. Parel ADM-MUM-002 has a landmark-name conflict and also defaults to address search. Source dimensions are labelled inferred feet, not surveyed metres.

`app/data/inventory-source.json` holds provenance and the reconciled source. The administrator-only `/api/admin/inventory/import` imports bundled source data once, using media codes and stable IDs, without overwriting later edits or user records. It records import receipts. Full inventory requires login; `/api/inventory/public` reveals six selected photo summaries. Source PDF/XLSX files are private R2 downloads under `/api/documents`; only the administrator can upload them (25MB/file).

The optional ADMIN_OWNER_EMAIL bootstrap checks trusted host identity and only claims an empty owner slot; an existing administrator remains authoritative. Native Sites identity is required on this host. Keep ADMIN_SETUP_KEY and CAMERA_INGEST_KEY in runtime secrets, never source. Migration 0003 changes schema only; inventory rows are imported through the authorized app flow.

Validation: TypeScript; 35 real-route/SQLite tests including idempotent concurrent import, owner isolation, schema migration, private documents, and byte-equal round-trip of the supplied workbook. Browser QA covers responsive layouts and the real production import/upload flow.

Remaining inputs: confirmed GPS for disputed sites, current rates/availability, survey/drone measurements and authored models for accurate per-site building geometry, and the camera counting/display-CMS integrations. Google Maps links locate sites; they do not provide measured 3D models. No actual CCTV feed or screen synchronisation is implied.

The sections below document earlier releases and retained source assets. They are historical when they describe a different entry or gallery.

---

# AD Media OOH — v9

AD Media's full brand website and authenticated outdoor-advertising workspace, built with React 19, Vinext, Cloudflare D1 and R2. Version 9 opens with a full-window OOH → train → street film journey, followed by client logos, format details, a 60-image visual gallery, an interactive campaign studio, FAQs and a working enquiry form. The studio and Palm Beach driving experience are illustrative, not surveyed digital twins.

## Pages and access

| Route | Purpose |
| --- | --- |
| `/` | Brand website: services, studio, portfolio, gallery, FAQs and contact form |
| `/privacy` | Current data-handling notice |
| `/terms` | Website and nonbinding enquiry terms |
| `/credits` | Visual provenance and licensed-model attribution |
| `/login` | Branded entry to native Sign in with ChatGPT |
| `/workspace` | Signed-in catalogue, shortlist, proposal briefs, traffic insights and administrator tools |
| `/drive` | Signed-in Palm Beach concept drive and creative preview |
| `/model?url=...` | Signed-in viewer for uploaded or bundled GLB models |

Hosted identity comes from the Sites platform through `app/chatgpt-auth.ts`. Sign-in uses a normal, top-level navigation; the platform owns `/signin-with-chatgpt`, `/signout-with-chatgpt` and `/callback`. No separate password database is used. Every signed-in client can read active inventory; shortlists and proposals belong to their authenticated user ID. Mutation permissions are checked on the server.

To assign the administrator, configure `ADMIN_SETUP_KEY` as a strong random runtime secret, sign in as the intended owner, open the workspace account menu, choose **Set up owner access**, and enter that setup code. A database singleton makes the grant atomic; the first visitor is never automatically made administrator. A later claim cannot transfer ownership.

## Inventory and files

The administrator can add or edit locations and map cameras under **Network admin**. Measurements are in feet; `rate` is the displayed amount in INR (monthly for hoardings and screens; the listing shows the sheet's rate basis for other media), or `null` for “On request”. Supported formats are `static`, `digital`, `unipole`, `station`, `transit` (train media), `activation` (promotion space), `street` (bus shelter and street media) and `other`; statuses are `available`, `booked`, `maintenance`, `inactive`, `unconfirmed`. Inactive records are hidden from client catalogue and traffic reads.

[docs/hoarding-import-template.csv](docs/hoarding-import-template.csv) contains the exact writable location field names. It is a collection template; there is no bulk CSV importer yet. Use the administrator form or `POST /api/sites` to create records. The server generates `id`, `createdAt`, `updatedAt` and the derived `isDemo` flag; do not submit those on creation. Updates use `PUT /api/sites` with `id` and changed writable fields. Empty optional asset URLs and rates should be `null` in JSON.

Image and model upload buttons use `POST /api/uploads`, multipart field `file`, with a 25 MiB limit. JPG, PNG, WebP and binary glTF 2.0 (`.glb`) are accepted after MIME/signature checks. SVG and other active documents are rejected. R2 holds the bytes; D1 holds file metadata. Returned `/api/files/{id}` URLs require sign-in and can be viewed by workspace members. Uploaded models open in the separate model viewer; they do not automatically rebuild the driving corridor.

Six clearly marked `demo-` locations are catalogue examples, never seeded as actual inventory. They appear when the catalogue is empty or when `GET /api/sites?examples=1` is requested. Example shortlists and briefs can be saved, but a live camera must be mapped to a real saved location. Proposals are saved briefs, not bookings, signed orders or messages sent to a sales team.

## API and camera integration

Workspace endpoints use native authenticated identity. The public enquiry submission endpoint is the exception. `GET /api/me` can return `{ "user": null, "role": null }` before sign-in.

| Endpoint | Access and behavior |
| --- | --- |
| `POST /api/enquiries` | Public contact-form submission; validated and saved in D1 |
| `GET /api/enquiries` | Administrator-only, paginated enquiry inbox |
| `GET /api/me` | Current user and server-derived role |
| `GET /api/sites` | Signed-in catalogue |
| `POST`, `PUT /api/sites` | Administrator inventory changes |
| `GET`, `POST /api/shortlist` | Current user's selection; POST `{siteId, selected}` |
| `GET`, `POST /api/proposals` | Current user's saved briefs |
| `GET /api/traffic` | Signed-in measured totals, minute buckets and camera status |
| `POST /api/cameras` | Administrator mapping `{siteId, name, externalId}` |
| `POST /api/admin/claim` | Signed-in owner setup `{key}` |
| `POST /api/uploads` | Administrator file upload |
| `GET /api/files/{id}` | Signed-in file delivery |
| `POST /api/ingest` | Machine endpoint protected by `CAMERA_INGEST_KEY` |

### Public enquiries

The contact form posts JSON to `POST /api/enquiries`:

```json
{
  "name": "Campaign contact",
  "email": "contact@example.com",
  "phone": "",
  "service": "hoardings",
  "message": "We would like to discuss locations and dates for our campaign.",
  "privacyConsent": true,
  "website": ""
}
```

Services are `hoardings`, `transit`, `digital`, `3d-experience` or `other`. Name is 2–100 characters; email is validated and normalized; phone is optional and must contain 7–15 digits if provided; message is 20–3,000 characters. Consent must be `true`, the hidden `website` honeypot must stay empty, and the whole request is limited to 16 KiB. A database-enforced limit accepts at most three submissions per normalized email per hour, including concurrent requests; it stores no additional IP address or browser fingerprint for that limit.

Success is `201` with `{enquiry:{id,createdAt},message}`. This confirms database storage only: no email is sent and no booking is made. The form retains entered details after an error, supports retry, and focuses its status message after submission. Do not send real personal data when exercising the public form for QA.

The administrator reads requests under **Workspace → Network admin → Enquiries**. `GET /api/enquiries` returns `{enquiries,nextCursor}`, up to 50 newest-first records; pass the returned cursor as `?cursor=...` for older records. It rejects anonymous and non-administrator readers. Records include the acknowledged privacy-notice version and submission time; the inbox provides refresh and expandable messages, not automatic responses or a booking workflow.

### Camera events

Configure `CAMERA_INGEST_KEY` as a separate strong runtime secret. The external camera processor sends `Content-Type: application/json` and `Authorization: Bearer <CAMERA_INGEST_KEY>` to `/api/ingest`. A private Site additionally requires the platform's authorized service-access mechanism, when available; a browser session is not a substitute for machine access. Do not change the Site's audience simply to bypass authentication.

Example shape only—replace timestamps with the actual, complete observation minute before sending:

```json
{
  "eventId": "camera-001-20261118T103000Z-north",
  "cameraExternalId": "camera-001",
  "direction": "northbound",
  "intervalStart": "2026-11-18T10:30:00.000Z",
  "intervalEnd": "2026-11-18T10:31:00.000Z",
  "counts": {
    "car": 12,
    "motorcycle": 8,
    "bus": 1,
    "truck": 2,
    "auto_rickshaw": 3,
    "bicycle": 0,
    "other": 0
  }
}
```

- Register `cameraExternalId` first through the camera mapping form. Each report covers exactly one 60-second UTC minute, aligned to minute boundaries, for one camera and direction.
- All seven counts must be explicit integers from 0 to 100,000. Send zero only when the interval was observed and the class had no crossings; omit a report during an unobserved interval.
- Timestamps may cover the preceding seven days, with at most two minutes of future clock skew. Buffer reports during connectivity loss, preserve their original capture intervals, and retry with the same event ID and payload.
- Exact retries return success with `duplicate: true`. Reusing an event ID with different data, or resubmitting its camera/direction/minute under a new ID, returns `409`. No retry increments totals twice.
- `GET /api/traffic` defaults to the preceding 24 hours and accepts ISO `from`, `to`, and optional `siteId`; a query spans at most seven days. Only complete reports inside the window contribute. At most 10,000 minute buckets are returned, with `bucketsTruncated` indicated; totals still cover the full window.
- No observations produces `totals: null`, never fabricated zero traffic. Measured zeros remain zeros. A camera is shown connected only when both received and captured timestamps are recent, within three minutes; this is feed freshness, not an independent camera-health probe.

Counts represent **vehicle passages**, not unique people, reach, viewability or advertising impressions. Multiple cameras may observe the same vehicle. No face or number-plate identification is implemented.

## Runtime, migrations and checks

`.openai/hosting.json` declares D1 binding `DB` and R2 binding `BUCKET`. Set `ADMIN_SETUP_KEY` and `CAMERA_INGEST_KEY` through the native Sites runtime-secret controls. Keep actual values out of source, browser code, hosting manifests and documentation.

The schema is in `db/schema.ts`. Generated migrations are `drizzle/0000_chief_leopardon.sql`, `drizzle/0001_silent_vermin.sql` and `drizzle/0002_awesome_switch.sql` (enquiries), with their Drizzle metadata. Native Sites deployment applies pending production migrations. Do not rewrite applied migrations or create schema during requests. For a schema change, run `npm run db:generate`, inspect the generated SQL, and include it in the next deployment. Local preview databases are separate and require their own pending migrations; never replay already applied SQL.

From the checkout, with dependencies installed:

```sh
npx tsc --noEmit --pretty false
node --test tests/backend.test.mjs
npm run build
```

The backend test suite was validated with Node 24.22.1. Its 23 tests execute real handlers and Drizzle queries against the generated SQLite schema; hosted identity and D1/R2 transports are mocked. It covers authorization, owner-claim races, per-user isolation, ingestion validation/idempotency, missing-versus-zero observations, protected uploads, public enquiry validation, administrator inbox access, concurrent submission caps and stable pagination. The Sites workflow owns production source packaging and deployment; a local build alone does not publish.

## Real deployment inputs still needed

Supply verified hoarding records, coordinates, measurements, prices and site photos before representing the examples as sellable inventory. For a measured road reconstruction, supply original drone footage plus survey/control measurements, hoarding placement/orientation and ground-level references; the current corridor cannot substantiate precise visibility or sightline claims.

The camera detector/tracker is not deployed by this application. A production processor must ingest authorized camera footage, detect agreed vehicle classes, track directional line crossings and submit the minute reports above. Validate against manually counted day/night, rain and congested footage before setting an accuracy target. Keep RTSP URLs and camera credentials in that processor's secure configuration, not the catalogue or browser. A browser live-video preview would require a separate authenticated streaming gateway.

Creative previews in the 3D experience do not synchronize physical display hardware. A future real-time billboard integration needs the display operator's CMS/player API and confirmed media schedules.


## Gallery and campaign studio

The gallery uses the supplied pack of **60 AI-generated, location-inspired concepts**. These are not photographs of verified or bookable inventory. The interface labels them accordingly. `app/components/visual-data.ts` provides titles, categories and paths; `public/visuals/full/` and `public/visuals/thumb/` contain optimized WebP views and thumbnails. `public/visuals/SOURCES.txt` records provenance. Search, category filters, load-more controls and an accessible lightbox operate on this collection. The separate “On the ground” section uses existing portfolio imagery under `public/brand/`; a depicted campaign is not evidence of current availability or endorsement.

The interactive process in `/#experience` embeds `/studio/index.html`. WebGL-capable browsers display a genuine Three.js billboard structure with camera movement. Browsers without WebGL display a matched **Blender-rendered** day/night scene. A perspective-mapped browser media surface and foreground occlusion retain image/video creative switching in the render fallback; its camera remains fixed. Both modes support the four workflow hotspots, AD Media/Auto/Living creative selection, day/evening and pause. A poster remains available when video playback is blocked, and hidden-tab handling pauses media.

Retain these authored assets in the source repository:

- `source-assets/studio-scene.blend`: editable Blender scene.
- `source-assets/render_billboard.py`, `render_night.py`, `render_foreground.py`: render sources.
- `source-assets/billboard-projection.json`: camera and billboard projection metadata.
- `source-assets/studio-readme.md`: renderer details, rebuilding instructions and parent/iframe message contract.
- `public/studio/billboard-day.jpg`, `billboard-night.jpg`, `billboard-foreground.png`, `studio.js` and `index.html`: browser-ready studio.

The original Palm Beach experience remains available after login at `/drive`, with its assets under `public/experience/`. Earlier miniature-city assets remain under `public/journey/`; they are not the current landing hero. None of these scenes certify engineering specifications or measured views of actual inventory. Camera hotspots explain the workflow; they are not a live CCTV feed.


## Brand assets and previous image viewer

The homepage uses bold DM Sans typography, a solid readable navigation bar, restrained translucent media controls, the supplied AD Media identity and 16 client logos sourced from the official Strato website. Native page scrolling connects the film chapters to services, portfolio, studio and enquiry sections.

The previous v7 hero, retained at `public/city-gallery/`, is a photographic spatial journey: 12 curated supplied concepts are mapped onto Three.js image planes, with camera transitions, gesture navigation and a CSS 3D fallback. It does not reconstruct geographic geometry. The full gallery contains all 60 concepts, with six shown initially, filters, search, expanded viewing and keyboard navigation. The single prominent hero marketing action is “Plan your campaign”; navigation, gallery controls and form submission remain available.

### Asset replacement

- `app/components/client-data.ts` and `public/brand/clients/`: official client logos with provenance.
- `app/components/visual-data.ts`, `public/visuals/`: all 60 supplied AI concepts, labelled as such. Replace with verified site photography when available; do not relabel AI concepts as actual inventory.
- `public/city-gallery/data.js`: previous v7 gallery image order, descriptions and mobile crop positions.
- `public/studio/`: real Blender-rendered day/night backgrounds with perspective-mapped live video and a Three.js model when WebGL2 is available.
- `source-assets/`: packed Blender scene and reproducible render/projection scripts. These source files are not publicly served.
- `app/components/Landing.tsx`: editorial copy, services and FAQ.
- `app/components/EnquiryForm.tsx`: real public enquiry submission.

### Handover limitations

The source package contains application source, migrations, optimized production images, model sources and build scripts. It does not contain dependencies, credentials, live customer data or runtime databases. Install dependencies with `npm ci` (or the bundled install script in the Sites environment), then use `npm run dev` / `npm run build`. The production backend targets Cloudflare Workers with D1 and R2; this is not a static Netlify drag-and-drop package. Native ChatGPT identity is provided by the hosted Sites environment; a different host requires an equivalent authentication adapter.

To activate real-world operations, add verified inventory, provide measured road/drone inputs, map an external camera counter to the ingestion API, and connect the display operator's CMS for actual screen synchronisation. Transactional enquiry emails are not configured; saved enquiries are available in the administrator inbox. Team portraits/names and verified performance case studies were not supplied, so none are fabricated.


## Version 9 living-city journey

`app/components/CinematicJourney.tsx` and `app/cinematic-journey.css` replace the framed image carousel with three full-viewport film chapters: outdoor hoardings, local trains, and street advertising. Ordinary vertical scrolling moves between chapters; the chapter dock, arrows, horizontal swipe and keyboard arrows provide direct navigation. A compact 76px desktop / 64px mobile header reserves its own space above the sticky film.

The browser plays `/cinematic/media/ooh.mp4`, `train.mp4` and `street.mp4`, with matching JPG posters. Only the active visible scene plays. Hidden tabs, offscreen scenes, explicit pause, reduced-motion preferences and data-saving preferences stop automatic motion. Reduced-motion and data-saving visitors see posters until they choose Play. Failed or blocked media keeps its poster and offers a retry. The final chapter links directly to the enquiry form. Its forward-only street clip holds its final frame and offers Replay, avoiding a visible backward reset of traffic.

The films are illustrative hybrid Blender scenes: modeled foreground elements and camera/transport animation against supplied image backplates. They are not live camera feeds, real-time navigable reconstructions or measured digital twins. See `source-assets/cinematic/` for authored scene files, render scripts and the final production notes. The earlier live Three.js campaign studio and signed-in concept drive remain available.

The detailed `Car Concept` model is by Eric Chadwick / Darmstadt Graphics Group GmbH (2024), licensed CC-BY-4.0. Preserve `source-assets/cinematic/assets/` license notices and the public `/credits` attribution when distributing or adapting the project.

Version 9 adds authored road and platform wear, more detailed coastal architecture and materials, improved vehicle lighting, and small scene-specific motion. The playback dock shows actual elapsed video time. Distant OOH birds are a lightweight SVG atmosphere layer aligned to the rendered image; they are not part of a navigable 3D simulation. Explicit pause, buffering, visibility and motion preferences govern their movement.

The campaign studio now receives viewport visibility from its parent. It pauses media offscreen and redraws its WebGL scene only for camera motion, changing video or invalidated content. Returning from the browser back-forward cache resumes visibility checks without using a disposed renderer.
