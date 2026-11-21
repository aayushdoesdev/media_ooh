# v29 — a lighter Metaverse Studio for phones

21 November 2026. Follows v28 (the Metaverse Studio joins the site). Asked for after v28 was opened on a phone:
loading trouble, "make it light". The report did not say which screen, so this release lightens the heaviest one
(the Metaverse Studio) and trims the home page's photos on phones. The 3D city is as in v27.

## Metaverse Studio (`public/metaverse/index.html`)
- **A lighter stage on phones** (`LITE`: phones, and devices with 4 GB of memory or less):
  - starts at the screen's own resolution (it was 1.5×) and rises to 1.25× only while the phone holds about
    56 frames a second; it can drop to 0.6× (was 0.7×);
  - GOD in stone is 36,000 points (was 70,000 on phones), the light dancers 2,400 each (3,400), the effects
    1,600 (2,400), the crowd 2,200 figures (3,400);
  - bloom is worked out at half size;
  - behind the opening card the stage draws a few frames a second, so loading gets the phone;
  - never more than about 60 frames a second on 90 and 120 Hz screens.
- **A lightest stage** (`ULTRA`: phones with 2 GB or less, or `?lite=2`): 0.8× resolution at most, 20,000 statue
  points, fewer effects and crowd again.
- **Loading cannot hang**: if 3D cannot start, the opening card says so; if the giants are slow, Enter opens after
  25 seconds with what has loaded; if the phone's graphics give up, the page reloads itself once into the lightest
  stage, and says so plainly if that fails too. The link back to the website stays in reach.
- **Smaller downloads**: the three images are WebP (137 KB together, were 793 KB as PNG). With the model and the
  libraries the studio now fetches about 0.85 MB before it is ready (was about 1.5 MB).
- `?lite=0` turns the lighter stage off, `?lite=1` or `?lite=2` forces it (useful on a laptop).
- Larger screens are unchanged.

## Home page
- Photo cards ("What we offer", "From our real locations") give phones a size hint of 64vw, so a phone takes the
  800 px copy (60 to 100 KB) rather than the 1600 px original (150 to 325 KB).

## Measured (software rendering, phone profile 412 × 833; only the ratios mean anything)
| | v28 | v29 |
|---|---|---|
| Frame, act I / II / III, at the starting resolution | 900 / 750 / 818 ms | 391 / 391 / 391 ms |
| Starting canvas | 618 × 1249 | 412 × 833 |
| Time until Enter is ready | 5.4 s | 2.5 s |
| Studio files fetched before ready | 1.51 MB | 0.85 MB |

## Looked at and left alone
- The site's photographs (68 MB of the package): re-encoding them saved little and cost visible quality.
- The city's tree and facade textures: already close to their smallest at this quality.
- The Titan model (443 KB as sent): already packed.

## Not tested
- Physical phones, and sound. The numbers above are from software rendering on a server.
