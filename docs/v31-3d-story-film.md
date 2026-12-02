# v31 — a 3D story film and a scroll story on the home page

22 November 2026. Follows v30 (the film-first, dark website). Asked for: "Make video into 3D animation, use GPU
Blender DaVinci in MCP Higgsfield. Use website complete storytelling way 3D animation." Four choices were confirmed
before building:

1. **Route**: the free one (Higgsfield's hosted Blender), with no credits spent.
2. **Film**: a new 3D story film that tells AD Media's story in six scenes.
3. **Website**: a scroll story on the home page: the 3D film on top, then each scene's clip with one line, then the
   marketplace and the brief. Every other page stays as in v30.
4. **Look**: Mumbai by night, cinematic: glowing hoardings and screens, wet roads, a light haze.

## What happened to the chosen route

The free hosted Blender was tested first, and it could not make this film:

- It runs Blender 5.2 on two processor cores with no graphics card. One 1280 × 720 frame took 58 to 87 seconds. The
  film is 900 frames, so it would have taken 15 to 20 hours there, in operations of five minutes each.
- Its files could not be brought into this workspace (its storage is not reachable from here), so nothing made there
  could go into the website's package.
- Blender on a rented graphics card (from 71 credits an hour) and DaVinci Resolve on a rented box need credits. The
  account held 0.76. **No Higgsfield credits were spent.**

So the film was made the free way that works: it is drawn frame by frame from the website's own 3D city (three.js,
software rendering, three to six seconds a frame at 1600 × 900), then graded and cut with FFmpeg. AD Media was told
before the work went on. An empty project, "AD Media OOH - 3D story film (night Mumbai)", is left in the Higgsfield
account; it holds nothing.

## The film

Thirty seconds, six scenes of five seconds, 30 frames a second, 1600 × 900, no sound.

| Scene | What it shows | Leads to |
|---|---|---|
| 1. The city is the medium. | The city from the sea by night: the skyline, the moon, the airship, lamps on the water. | `/world` |
| 2. Find the right site. | Six map pins land on the formats along the sea front. | `/explore` |
| 3. See it before you book it. | The hoarding from the promenade; its creative changes four times. | `/try` |
| 4. Ride with the commute. | The local train, wrapped, pulls in beside the camera. | `/stations` |
| 5. Build one plan. | From above: lines join the pins into one plan. | `/plan` |
| 6. Go live on the street. | Down on the wet coastal road, under the bridge panel, towards the hoarding. | `/contact#brief` |

It is the same illustrative city as Explore 3D world, at its night level, with four things added for the film only
(they live in the film tools, not in the 3D world's own files, which are unchanged):

- **Wet roads.** The city is drawn a second time, mirrored, at half size; road and footpath surfaces show that
  mirror image, blurred along the view and broken up by the asphalt's grain, stronger at low angles and in puddles.
- **Map pins and plan lines** over the six formats (scenes 2 and 5).
- **Brighter vehicle lamps.**
- **The grade** (FFmpeg): a glow around lights at two sizes, a night colour curve, a soft vignette, fine grain.

What the film shows, said plainly:

- It is a 3D animation of an illustrative city. It does not show AD Media's sites. The home page says so under the
  film and under the story; so do the terms and the credits page.
- The boards carry AD Media's own lines. In scene 3 the hoarding also shows the three sample campaigns the site
  already carries (Aster, Tideline, Daybreak). They are fictional, and each says "Fictional demo campaign" on its
  artwork.
- No audience figure appears anywhere in it.

### Files (`public/film/`)

| File | What it is | Size |
|---|---|---|
| `story-1600.mp4` | The film for wide screens (1600 × 900). Fades in from black and out to black, so it loops. | 8.1 MB |
| `story-720.mp4` | A square cut (720 × 720) for portrait screens. Each scene has its own crop; the street scene's crop follows the bridge panel. | 3.1 MB |
| `scene-1.mp4` … `scene-6.mp4` | Each scene as a 4.5-second loop at 1600 × 900. Its last half second dissolves into its first. | 0.7 to 1.7 MB each (6.7 MB in all) |
| `scene-1-sq.mp4` … `scene-6-sq.mp4` | The same loops, square (720 × 720). | 0.3 to 0.7 MB each (3.1 MB in all) |
| `story-poster.webp`, `story-poster-sq.webp` | The still behind the headline: the first scene just after it fades in. | |
| `scene-N.webp`, `scene-N-sq.webp` | Each scene's still: the frame its loop starts on. | |
| `story-og.jpg` | The picture a shared link shows (1200 × 675): the hoarding with "Mumbai looks up. Be what it sees." | |
| `ad-media-ooh-film.mp4`, `poster-1024.webp` | AD Media's brand film and its still, unchanged from v30. | 10.9 MB |

Removed: `hero-1024.mp4`, `hero-720.mp4`, `poster-720.webp`, `poster-wide.jpg` (v30's loop of the brand film and its
stills), `public/journey/world-night.webp` and `public/studio/still.webp` (pictures of a home page section that is gone).

A cut to share is delivered beside the packages (`AD-Media-OOH-3D-story-film.mp4`: 33 seconds, 1600 × 900, 10.5 MB,
no sound). Each scene carries its line, and an end card with the logo, the headline and info@admediaooh.com follows.
The website does not use it.

### Making it again

The tools are in `scripts/film/` (see its README): a small page that loads the city's own modules and draws any frame
on request, the shot list, a script that saves every frame, and the FFmpeg steps. They need Node, Chrome and FFmpeg.
With a graphics card the same frames draw in a fraction of the time, and at a larger size.

## The home page

- **The film** opens the page behind the approved headline (`FilmHero.tsx`). It is silent, so the Sound button is
  gone; Pause stays. "Watch the brand film" opens AD Media's own film in the player, whole and with its sound, as
  before. The brand film also stays on the About page.
- **The story** follows (`StoryScroll.tsx`): "From a brief to the street." and the six scenes, one under the other.
  Each fills the width with its clip, and carries its number, one line, and a button to the page it leads to.
  - One clip plays at a time: the scene most in view. The others rest.
  - Every scene has a "Pause the clips" button, which stops or starts them all.
  - With reduced motion or data saving on, or when the browser will not start a clip by itself, the scenes are
    stills and the button reads "Play the clips". No clip is fetched until then.
  - Portrait screens show each scene's square cut with its words under it.
- **Then, as before**: the network counted today with the client logos, the six formats, and the call to send a brief.
- **Gone from the home page**: v30's section of three tiles (3D world, Try your ad, Metaverse Studio). Scenes 1 and 3
  lead to the first two. The Metaverse Studio keeps its place in the menu and the footer.
- A shared link shows a frame of the 3D film.

Every other page is as in v30. Nothing needs importing after deploying.

## Limits

- The film is stylised 3D drawn by the processor, not a photoreal render. At 1600 × 900 it is softer than full HD on a
  large screen.
- It has no sound.
- A scene's loop resets with a half-second dissolve every 4.5 seconds.
- The cars and the bus are simple models; the film keeps them at a distance.
- On wide screens the film runs behind the headline, so at moments one of its boards passes behind the words (the
  bridge panel in scene 6 most of all). The left of the film is darkened for that; the story below shows every scene
  in the clear.

## Still needed from AD Media

1. If a Blender or photoreal version is wanted: Higgsfield credits for a rented graphics card (71 to 98 credits an
   hour for the two smallest; this film would take roughly 150 to 300, an estimate), and a way to bring the files back
   (Higgsfield's storage is not reachable from the workspace that packages the site); or Blender on a computer of
   AD Media's own. The shot list in `scripts/film/` says what each scene needs.
2. A soundtrack, if the film is to be shared with sound.
3. Everything listed in `docs/v30-film-first-dark-site.md` is still open (case studies, company facts, client quotes
   and logo confirmation, social links and a WhatsApp number, the MT/ET legend, measured visibility, confirmed pins,
   facing and height, photographs for 74 listings).

## Files

New: `app/components/site/StoryScroll.tsx`, `scripts/film/`, the film files above, `docs/v31-3d-story-film.md`.

Changed: `app/components/site/FilmHero.tsx`, `app/components/Landing.tsx`, `app/noir.css` (the story's styles; the
three tiles' styles removed), `app/page.tsx` (link preview), `app/components/site/faqs.ts`, `app/terms/page.tsx`,
`app/credits/page.tsx` (wording), `public/film/README.md`, `tests/site.test.mjs`.

## Checked

- `npx tsc --noEmit` passes. `npm test`: 91 tests pass (the film test checks every film file, its size, the wording
  and the six scenes). `npm run build` passes.
- The whole site walked through in headless Chrome at desktop (1440 × 900) and phone (390 × 800) sizes: 20 steps
  each, all pass. For the home page that covers: the film starts by itself, muted, and can be paused; the story has
  six scenes and each leads to a real page; with reduced motion no clip is fetched and the button reads "Play the
  clips"; with motion only the scene in view plays; the button pauses them all.
- The static copy walked through the same way, as the artifact build (11 steps) and as the Netlify folder (12 steps),
  at both sizes: all pass, and nothing is requested from another site.
- Looked at: four frames of every scene after grading; the square cut of every scene; the shareable film on a
  contact sheet; the top of the home page at the middle of each scene (1440 × 900); the home page on a tablet
  (768 × 1024), a phone on its side (844 × 390) and a full-HD screen.
- The source package was unpacked and checked again (types, tests, build).

## Not tested

- Physical phones and tablets, Safari. Screens were emulated in headless Chrome.
- The film on a slow connection.
- Everything listed as not tested in v30 (the dark map drawn on screen, Google's dark scheme, the Netlify host itself).
