# v28 — the Metaverse Studio joins the site

21 November 2026. Follows v27 (smaller card, lighter and sharper city on phones). The client copy of the site
now carries the Metaverse Studio, which until now lived only as a separate Claude artifact.

## What changed
- **`public/metaverse/`** is the Metaverse Studio: a three-act virtual show (a rigged 100-foot Titan, GOD in
  stone, light dancers, drones, lasers and a crowd wearing the AD Media OOH logo) with a Studio panel, the
  visitor's own ad on the stage screens, and reel recording. It is served at `/metaverse/index.html`.
  - `index.html`, `img/*` and `models/titan.json` are the artifact's files as supplied (v29 made the images WebP)
    ("AD Media Metaverse Studio", version 1795232819-e283), with three changes to the page: three.js and its
    add-ons load from the site instead of jsDelivr, the brand at the top left links back to the home page, and the
    opening card has a "Back to the AD Media OOH website" link.
  - `vendor/` holds the nine three.js r170 add-on files the page imports (post-processing, shaders,
    OrbitControls) and three.js's MIT licence. three.js itself is the copy the 3D city already uses
    (`/experience/vendor/three.module.js`, r170).
  - `band.webp` is a frame of the show, used on the home page.
- **Home page** (`app/components/Landing.tsx`, `app/v28.css`): a "Metaverse Studio" band after "Try your ad",
  with a button into the studio; "Metaverse" in the header menu; "Metaverse Studio" in the footer.
- Nothing else changed: the 3D city, the card, the stills and every board's own AD Media lines are as in v27.

## Notes
- The studio page still loads its two typefaces (Archivo, Manrope) from Google Fonts, as the rest of the site does
  for its own.
- Saving a recorded reel or a snapshot uses an ordinary download on the website (inside Claude it used the
  artifact's download capability; the page chooses by itself).
- The studio contains flashing light; it says so on its opening card and has "Reduce flashing" under
  Studio → Lights. The home page band repeats the warning.

## Not tested
- Physical phones, and sound: the checks ran in a headless desktop browser with software rendering, with the
  show entered muted. Reel recording was not exercised.
