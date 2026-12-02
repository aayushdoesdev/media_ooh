# v39: the same opening and highlights, calmer, and less on the page (2 December 2026)

The request on v38: tone down the motion (it was too much) and cut content that is not needed, while keeping the opening
film and the highlight animations, toned down and rearranged. Nothing is invented; the film stays labelled
"Illustrative"; nothing is booked online.

## What changed

**The opening (boot -> fade -> film -> hero)**
- The boot is shorter (it ends 1.4 s after the page starts loading instead of 2.6 s, at least 0.9 s once shown) and
  steady: no barrel curve (the SVG displacement filter) and no flicker. Its lines are unchanged and still true.
- The broadcast card (colour bars, [ ENTER ]) and the glitch tear are gone. The boot fades out in 0.28 s while the film
  fades in behind it.
- The film is 5 s instead of 6 (`TIME.film` in `public/instant/film.js`); the logo still builds itself in the first
  1.55 s. The bar opens at 60% of the film (was 72%) and is always usable within 7 s (was 10 s). The hold on the giant
  screen is 0.4 s (was 0.65 s) and the handoff 0.7 s (was 0.9 s).
- Fewer glyphs drift out of the hero as it scrolls away (8 instead of 18), fainter and travelling less far.
- The frame is addressed `?v=39` (`index.html`, `film.js`, `mark.js`) so browsers fetch the shorter film.

**The rest of the page: the same highlights, quieter**
- Each section still comes in once as it reaches the screen, but as a short soft rise (12 px, about 0.5 s): no mask
  wipe on the heading, a smaller stagger for the station boards and the photographs. The kicker's line still draws.
- Figures still decode, faster (0.45 s instead of 0.76 s). The moment design still types its message, faster.
- The header logo's light-up is a gentle glow (no white flash, no scale).
- No drifting glyphs in the sections (decoration only).
- Reduced motion and Save-Data are unchanged: no film, no entrances, nothing moves.

**Less content**
- The campaign planner shows no "Try an example" chips (the hero has its own two examples) and no "With ₹X more a
  month" stretch card. The planner's logic for both stays in `planner.ts`.
- The "Or share a brief with the team" link under the planner is gone: the call-back section at the bottom of the page
  is the way to talk to the team.
- The menu no longer lists "Try your ad" (the legacy studio) or "Metaverse Studio". Their addresses still work.

## Files

- `app/components/instant/InstantHero.tsx`, `app/instant-hero.css`, `public/instant/film.js`, `public/instant/index.html`
- `app/components/Landing.tsx`, `app/instant.css`, `app/components/site/Decode.tsx`
- `app/components/instant/CampaignPlanner.tsx`, `app/components/site/SiteChrome.tsx`
- Tests: `tests/instant-hero.test.mjs`, `tests/home-v35.test.mjs`, `tests/instant-ai.test.mjs`, `tests/instant.test.mjs`

## Not done or not checked

- Not tested on physical phones or in Safari.
- Two tests were already failing before v39 and still fail: the /world check (the WhatsApp button in the shared footer)
  and a Windows path bug in the public-scripts parse test. Two others that failed before v39 now pass.

## Home opening: chosen in the admin

Network admin -> **Home opening** (new tab) chooses what the home page plays before the hero:

- **Built-in film**: the illustrative 3D city opening above (the default, still labelled "Illustrative").
- **Your video**: an MP4 (H.264) or WebM the administrator uploads, up to 40 MB. It plays muted and inline behind the
  same boot, fade, bar and handoff. The bar opens at 60% of the video, or after 7 seconds at the latest. When the video
  ends (or after 30 seconds) it fades into the clean hero. No "Illustrative" label, because it is the company's own footage.
- **No opening**: the clean hero at once, with no boot.

Uploading makes the video the opening straight away. Replacing it deletes the old file, and removing it switches back
to the film. Repeat visits, reduced motion, Save-Data, slow connections and links to a section still skip any opening.

- Saved in `app_settings` under the key `hero`; the video goes to file storage (R2, `hero/<id>.<ext>`) with a `files`
  row. No migration needed.
- APIs: `GET/PUT/DELETE /api/admin/hero` (administrator), `POST /api/admin/hero/video` (administrator, multipart
  `file`), and `GET /api/hero/video/<id>` (public). The public route serves only the current video and supports byte
  ranges.
- Files: `app/lib/hero.ts`, `app/api/admin/hero/`, `app/api/hero/video/[id]/route.ts`, `app/lib/uploads.ts`
  (`validateVideo`), `app/page.tsx`, `Landing.tsx`, `InstantHero.tsx`, `instant-hero.css`,
  `app/components/market/HeroAdmin.tsx`, `admin.css`, `Workspace.tsx`.
- `next.config.ts`: vinext caps every multipart POST at the server-action body limit (1 MB by default) before routing.
  That cap had also blocked `/api/uploads` files over 1 MB. It is now 41 MB; each route keeps its own smaller limit.
- Not checked: Safari or iPhone playback of uploaded videos, and the 40 MB upload against Cloudflare's request limits in
  production.

### Home opening: a library, saved explicitly (later the same day)

The owner uploaded a video but could not "save" it (the upload had gone live at once), and wanted to be able to go
back to the original after checking. So:

- Uploading adds the video to a library (the last 6 are kept; the live one is never dropped) and selects it in the
  panel with a preview. **The site changes only on "Save and make live".** A "Not saved yet" line names what the home
  page still plays.
- The film, each uploaded video and "No opening" are one list. Going back to the film or an earlier video means
  selecting it and saving. Each video has its own Remove; removing the live one goes back to the film.
- "Watch on the home page" opens `/?opening`, which replays the live opening even if this browser has already seen it
  this session (reduced motion still skips it).
- The settings now hold `{ mode, current, videos }`; the first shape (`{ mode, video }`) is read as a library of one.
  The APIs are `PUT /api/admin/hero {mode, videoId}` and `DELETE /api/admin/hero?id=`. Upload returns `uploaded`.

## Two new home sections and a new order (3 Dec 2026)

Asked for: "add some section so that the changes are visible and also shuffle the section more". Home page order now:

1. The opening (unchanged)
2. **01 Media we run** (`#formats`, new): the six media families (hoardings, digital, station, train, bus shelter,
   promotion). Each tile shows its count, read live from the catalogue, and one of that family's own site photographs,
   and links to the marketplace filtered to it. A family with no photograph yet (promotion) gets a plain tile.
3. 02 Plan a campaign
4. **03 How it works** (`#how`, new): three steps (send a brief; AD Media confirms the sites, the dates and the price;
   the ad goes up on the agreed sites and dates), with "Nothing is booked or charged online".
5. 04 Book by location
6. 05 Past work (moved up)
7. 06 Book a moment (moved down)
8. 07 Talk to the team

No new figures: the counts are the catalogue's own, and the steps restate how the site already works. Files:
`Landing.tsx`, `instant.css` (`.in-formats-grid`, `.in-format*`, `.in-how-steps`, `.in-how-n`; the moment page's own
`.in-steps` is untouched), `tests/home-v35.test.mjs`, `tests/instant.test.mjs`.

Also fixed: ten files had been saved with Windows line endings by an earlier edit, which made two CSS checks fail.
They are back to LF.
