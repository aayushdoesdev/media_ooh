# v22 — more depth in the opening city, and a Netlify package (20 November 2026)

Request (02:02 IST): "More realistic use higsfild if needed and ten give netifly zip."

## The opening 3D city

- **Sky light between buildings.** The ground of a narrow street, and the lower floors of buildings between tall blocks, see less of the sky, so they get less sky light. v22 adds this. When the city loads, a blurred top-down map of the building heights is made once, about 4.3 m per cell on desktop and 5.5 m on phones (`bakeCitySky` in `public/journey/realism.js`). Every lit material reads it (`citySky`) and dims its ambient and reflected light where the buildings around rise above it, by up to 55%. The sun and its shadows are not changed by this. Photo trees and people in narrow streets are a little darker too. The city gains depth, and its streets read as streets.
- **A calmer sea.** In v21 the waves made bright flecks across the opening view. The waves are now softer (normal strength 0.28, was 0.34), the wind patches are gentler, and the water calms from 110 m (was 160 m). The broad waves still give the sea texture on phones.
- **Opening stills** were rendered again from the new city: `poster-wide.webp` 1600 x 916 (130 KB) and `poster-portrait.webp` 780 x 1560 (61 KB).
- **Cache tags** for the city, its stills and the studio are now `?v=22`. The test from v21 checks that they agree.

## Higgsfield (not done in this release)

The planned next step was seven Higgsfield images for the city: four photographic building facades (housing society, ribbon-glazed tower, glass office tower, balcony block) and three ground textures (asphalt, footpath pavers, lawn). They would replace the painted textures in the code. The plan was GPT Image 2.6 at high quality and 2K, at about 2.75 credits each, or about 19 credits in all (the account has 437). The paid generation was stopped by a permission check: credits are spent only against a budget arpan has stated. Nothing was generated and nothing was spent. With a budget, the textures can be made, cut to repeat seamlessly and fitted to the facade atlas in the same way.

## Netlify package (`AD-Media-OOH-v22-Netlify.zip`)

The full site (server, database, admin sign-in and enquiry inbox) runs on Cloudflare Workers with D1 and R2. It cannot run on Netlify as it stands. The Netlify package is the static version of the site, the same build as the live demo:

- the home page with the 3D city, the stations and the studio;
- the marketplace with all 257 media, photographs, maps, 3D tours and photo mockups;
- the plan and enquiry pages, and the admin demo.

All files sit at the root (`index.html` first). React 18.3.1 and three.js r170 are bundled in `vendor/`, so the site does not depend on cdnjs or jsDelivr. Google Fonts are still loaded from Google. `_headers` adds basic security headers and a one-day cache for photographs and textures, and `404.html` handles unknown addresses.

What a visitor should know, and what the site itself says:

- **Briefs and booking enquiries are not sent.** They are kept in the visitor's own browser, and the pages say so ("demo, not sent").
- **The admin** works on the visitor's own browser copy only. It changes nothing for anyone else.
- The map is a simplified coastline, and the 3D tour uses a stand-in road (as in the demo).

Deploying: in Netlify, choose **Add new site → Deploy manually** and drop the ZIP, or the unzipped folder, onto the page. There is no build command. A custom domain can be added in Netlify's domain settings.

To receive real leads on Netlify, the brief and enquiry forms could later be wired to Netlify Forms. Alternatively, the full site can be deployed on Cloudflare as planned.

**Fix carried into the demo and the package.** The demo's listing pages had been dropping AD Media's sheet facts, so a rate showed as "confirmed 19 Nov 2026" instead of "AD Media sheet, 19 Nov 2026", and package details (boards, trains) were missing. The site itself was correct. The demo now shows the same labels and details as the site.

## Checked

- tsc; 76/76 tests with the supplied workbook; build.
- e2e desktop 14/14 and phone 15/15.
- City renders on desktop (high) and phone (lighter tier); the studio's four views.
- The Netlify folder served from the root of a local server:
  - the demo journey on phone and desktop passes, with no problems and no off-site requests;
  - the city, the studio and listing pages render with the bundled libraries;
  - the listing pages show the sheet labels and package details.
- The live demo was updated.

## Not checked

- A real Netlify deploy (no Netlify account is connected here).
- Physical phones and graphics cards.
