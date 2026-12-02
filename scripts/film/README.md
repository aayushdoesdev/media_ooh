# The 3D story film: how it is made

The film on the home page (`public/film/story-*.mp4`, `scene-*.mp4`) is drawn from the website's own 3D city
(`public/journey/`) and finished with FFmpeg. These are the tools. They are not part of the website: nothing here is
served or built.

You need Node 20 or later with `puppeteer-core` (`npm i puppeteer-core` in this folder), Google Chrome (set `CHROME`
to its path if it is not `/usr/bin/google-chrome`), FFmpeg and Python 3.

## Steps

```bash
node serve.mjs &                      # the site's public folder at :8799, the film page at /__film/film.html
node sheet.mjs look.jpg specs.json    # optional: small stills on one sheet, to choose cameras (see "Checking" below)
node render.mjs 1600x900              # every frame of every shot -> frames/s<shot>/fNNNN.jpg (about an hour without a graphics card)
python3 post.py inter 0 1 2 3 4 5     # each shot graded, nearly lossless -> inter/
python3 post.py scenes 0 1 2 3 4 5    # the six looping clips and their stills, wide and square -> site/
python3 post.py hero                  # the whole film, wide and square, its stills and the link-preview picture -> site/
node titles.mjs && python3 post.py full   # optional: a cut to share, with each scene's line and an end card -> share/
cp site/* ../../public/film/          # then raise the ?v= tags in FilmHero.tsx and StoryScroll.tsx
```

`render.mjs` keeps the frames it has already saved, so it can be stopped and started again. To redo one shot, delete
its folder under `frames/` and run `node render.mjs 1600x900 <shot>`.

## What is where

| File | What it does |
|---|---|
| `web/film.js` | Builds the city from `public/journey/` (realism.js, world.js, life.js) at its night level and draws one frame on request. Adds, for the film only: the wet-road reflection, the map pins, the plan lines and brighter vehicle lamps. |
| `web/shots.js` | The six shots: camera path, lens, world time and what happens (pins landing, the creative changing, the train arriving, the plan's lines). Every value is a function of the frame number, so any frame can be drawn again exactly. |
| `web/titles.html`, `titles.mjs` | The title cards of the cut to share, in the website's typefaces. |
| `render.mjs`, `still.mjs`, `sheet.mjs` | Save all frames, one still, or a sheet of small stills. |
| `post.py` | The look (glow, night grade), the loops, the square cuts, the stills and the encodes. |

## Notes

- **World time.** Traffic, the sea and the digital screen follow the time given to each shot (`t0` in `shots.js`).
  Shot 5 starts at 460 s because no vehicle comes near the camera then (`film.nearest(shot, t0)` in the browser
  console of the film page reports the closest approach).
- **Wet roads.** `film.js` draws the city a second time, mirrored about the road, into a half-size picture, and lays
  that picture over the asphalt and footpath surfaces. It is switched off (`wetness: 0`) in the shots where no road is
  near, which saves about a third of their drawing time.
- **Sample campaigns.** Scene 3 asks the city for its three sample campaigns. They are fictional and say so on the
  artwork. Videos are never used on the boards here, so every frame is repeatable.
- **Square cuts.** `SQUARE_X` in `post.py` is where the 900 px window sits in each 1600 px wide shot. A pair of
  values pans the window over the shot: the street scene's cut follows the bridge panel as the camera turns.
- **Checking.** `specs.json` for `sheet.mjs` is a list like `[{"frame": [2, 75]}, {"t": 63, "pos": [-26, 1.8, 49],
  "look": [-27.5, 13, 13], "fov": 40}]`: a shot and frame number, or a free camera.
- With a graphics card (Chrome's own, not SwiftShader) the frames draw many times faster; `render.mjs 1920x1080`
  then gives a full-HD master. Remove the `--use-angle=swiftshader` arguments in `render.mjs` to use it.
