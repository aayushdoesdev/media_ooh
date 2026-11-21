import { env } from "cloudflare:workers";
// GOOGLE_MAPS_BROWSER_KEY is optional and browser-visible by design (restrict it by HTTP referrer in Google Cloud).
// It is only a default; the administrator can set or replace the key under Network admin > Marketplace.
type RuntimeEnv = { DB?: D1Database; BUCKET?: R2Bucket; ADMIN_SETUP_KEY?: string; ADMIN_OWNER_EMAIL?: string; CAMERA_INGEST_KEY?: string; GOOGLE_MAPS_BROWSER_KEY?: string };
export const runtime = env as RuntimeEnv;
