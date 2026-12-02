# v40: Vercel + Neon (3 Dec 2026)

The site no longer needs Cloudflare. It builds with plain `next build` and runs on Vercel, with:

| Before (v38/v39)                         | Now (v40)                                                        |
| ---------------------------------------- | ---------------------------------------------------------------- |
| vinext (Next on Vite) → Cloudflare Worker | `next build` / `next start` (Vercel)                             |
| D1 (SQLite) database                      | Postgres: **Neon** (`DATABASE_URL`); PGlite on this computer      |
| R2 file storage                           | **Vercel Blob** (`BLOB_READ_WRITE_TOKEN`); `.data/uploads` locally |
| "Sign in with ChatGPT" (Sites headers)    | Administrator password + signed session cookie                  |
| Settings from the Worker's env            | Environment variables (`process.env`)                            |

## Settings (Vercel → Project → Settings → Environment Variables)

| Name                    | Needed  | What it is                                                                  |
| ----------------------- | ------- | --------------------------------------------------------------------------- |
| `DATABASE_URL`          | yes     | Neon connection string (`postgresql://…?sslmode=require`)                   |
| `BLOB_READ_WRITE_TOKEN` | yes     | Added by Vercel when Blob storage is connected to the project               |
| `ADMIN_PASSWORD`        | yes     | The password for `/login`                                                    |
| `SESSION_SECRET`        | yes     | A random string of 32 or more characters; changing it signs everyone out   |
| `BLOB_ACCESS`           | no      | `public` only if the Blob store was created public; default `private` (every file is served through the site) |
| `ADMIN_OWNER_EMAIL`     | no      | Email shown for the administrator (default `admin@admedia.local`)            |
| `ANTHROPIC_API_KEY`     | no      | Turns on Instant's AI agent                                                 |
| `GOOGLE_MAPS_BROWSER_KEY`, `CAMERA_INGEST_KEY`, `ADMIN_SETUP_KEY` | no | As before                         |

Without `DATABASE_URL` or `BLOB_READ_WRITE_TOKEN` on Vercel, the pages still load. The data APIs answer
"not connected" (500), and uploads answer 503.

## First deploy

1. Connect Blob storage to the Vercel project (Storage → Blob). Add the other settings above.
2. Create the tables in Neon once: put `DATABASE_URL=…` in `.env.local` and run `npm run db:migrate`. Run it again after
   any new migration; migrations already applied are skipped. They are recorded in the `__ad_migrations` table.
3. Deploy. Sign in at `/login`, then go to **Workspace → Network admin**, choose **Import inventory**, and upload the opening video if you want one.

## On this computer

`npm run dev` (port 5173) or `npm run build && npm start` (port 3000). `.env.local` holds `ADMIN_PASSWORD` and
`SESSION_SECRET` (gitignored). With no `DATABASE_URL`, the database is PGlite (Postgres inside the Node process) in
`.data/pglite`, and it creates its own tables on first use. With no Blob token, uploads go to `.data/uploads`. Delete
`.data/` to start over.

## What changed in the code

- `db/schema.ts`: Postgres tables (`pgTable`). JSON text became `jsonb`, 0/1 flags became `boolean`, and `real` became
  `double precision`. New migrations are in `drizzle/` (`0000_init_postgres.sql`). The old SQLite migrations are kept in
  `drizzle-sqlite/`.
- `db/index.ts`: `getDb()` connects to Neon over HTTP (`drizzle-orm/neon-http`), or to PGlite locally or in tests. The D1-only
  `.get()`, `.all()` and `.run()` calls became `.then(first)` or plain `await`. The three hand-written statements (the enquiry
  and booking rate caps, and the public photo check) are Postgres SQL. `db/migrations.mjs` is shared by the app and
  `scripts/db-migrate.mjs`.
- `app/lib/storage.ts`: Vercel Blob or local disk, with the same `put`/`get` (byte ranges)/`delete` the routes used with R2, plus `head`.
- **Sign-in** (`app/chatgpt-auth.ts`, `app/api/auth/login`, `app/api/auth/logout`, `app/login/LoginForm.tsx`):
  - The `oai-authenticated-user-*` headers are no longer read. Off ChatGPT Sites, anyone could send them.
  - The cookie is `ad_session`: HMAC-SHA256 signed, HttpOnly, SameSite=Lax, and lasts 7 days.
  - Signing in records the administrator as the workspace owner.
  - Only the administrator signs in. Visitors browse and send enquiries without an account, so the client
    shortlist and proposals features are effectively admin-only now.
- **Large uploads** (`app/lib/direct-upload.ts`, `app/lib/upload-client.ts`, `app/api/admin/blob-upload`):
  - Vercel refuses request bodies over about 4.5 MB, so files over 4 MB go from the browser straight to Blob, under a name the server allowed.
  - The upload route then checks the stored bytes the same way it checks a form upload, and deletes the file if it fails.
  - Smaller files, and any upload when Blob isn't connected, still go as forms.
- `app/lib/http.ts` (`sameOrigin`): the browser's Origin is also accepted when it matches the Host header, because behind a proxy
  `request.url` can name a different host. Other origins are still refused.
- Privacy page: hosting providers and sign-in described as they are now.
- Tests: the backend tests run against PGlite with the new migrations, and test users carry signed session cookies. New tests cover:
  - forged, altered and expired sessions;
  - login and logout;
  - direct-upload registration;
  - the proxy origin check.

## Not changed / left in place

- The enquiry and booking caps (3 per email per hour) use one SQL statement. On Neon, two requests arriving at exactly the same moment
  could both pass. It is a spam brake, not a guarantee.
- Checked against the real Neon database (sign-in, inventory import, enquiry, opening video) as well as locally.

## Home page changes and cleanup (3 Dec 2026, after the first preview)

- Hero: the line "Nothing is booked online; AD Media confirms availability and price." is gone (the planner and the
  call-back still say it).
- Plan a campaign: no counts beside the heading. The planner is shorter: no Goal, station picker or How long; the
  five busiest regions (plus any chosen) and Near me; the first 3 listings with "Show all N listings".
- Start from the map: the station footfall cards became a live map of the listings (`app/components/instant/HomeMap.tsx`):
  every listing with a pin on the Mumbai coast, coloured by media type, with a highlight that moves between photographed
  places while the map is on screen. Reduced motion: still. The public footfall figures stay in the planner and on Credits.
- Opening video: it now plays to its end (it was cut at 30 seconds). Up to 90 seconds of playback, counted on the
  video's own clock; the page scrolls during it, and the video pauses while the hero is off screen and resumes on return.
- Upload errors in words: on Vercel without Blob connected, a file over about 4.5 MB is explained before it is sent
  (it used to fail with "413 Content Too Large"), and a 413 from any upload is explained too. A computer that uses the
  shared Neon database without `BLOB_READ_WRITE_TOKEN` now refuses uploads with a message, because the file would have
  been saved on that computer only while the shared database pointed the live site at it.
- Private Blob stores: files are stored with private access and read with the store's token (new Vercel Blob stores are
  private; the first version assumed public and failed with "Cannot use public access on a private store").
- Opening video reliability: the opening is skipped if its first frame is not ready in time, and on Vercel every byte
  went through a function, so on a cold start it sometimes was. Now `/api/hero/video/<id>` redirects to a signed Blob
  CDN address (6 hours; the redirect is cached for one), uploads are made "fast start" in the browser first
  (`app/lib/faststart.ts`: the index moved in front of the video, no re-encoding), and an uploaded video gets 6 s
  past the boot instead of 2.4 s. The opening still plays once per visit (per tab); `?opening` shows it again.
- One message, on a screen: the design sits in a screen bezel, with the four occasions as tabs (they cycle until one is
  picked) and three steps beside it.
- Removed: the Cloudflare/vinext files (`worker/`, `vite.config.ts`, `cloudflare-env.d.ts`, `wrangler.local.json`,
  `.openai/`, `examples/d1/`), the ChatGPT Sites connector runtime (`lib/connector*`, `components/connector-error.tsx`,
  `scripts/vite/`, `scripts/connector-preview/`), the old install/run scripts, unused components and their CSS
  (CinematicJourney, CinematicAtmosphere, HeroScene, VisualGallery) and `public/hero`, `public/cinematic`,
  `public/city-gallery`, `public/visuals`. Packages removed: vinext, vite, wrangler, the Cloudflare and Vite plugins,
  react-server-dom-webpack, json-rpc-2.0, raw-body. `esbuild` is now a direct dev dependency (the tests use it).
