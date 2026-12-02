// v40 (Vercel + Neon port, docs/v40-vercel-neon.md): settings come from the host's environment variables (Vercel
// project settings, or .env.local on this computer), and file storage from lib/storage.ts, which keeps the shape the
// routes were written against (put / get with an optional byte range / delete). It used to be Cloudflare's runtime env
// with its D1 and R2 bindings; the database is now db/index.ts (Postgres).
// GOOGLE_MAPS_BROWSER_KEY is optional and browser-visible by design (restrict it by HTTP referrer in Google Cloud).
// It is only a default; the administrator can set or replace the key under Network admin > Marketplace.
import { storage, type Bucket } from "./storage";

type RuntimeEnv = { BUCKET?: Bucket; ADMIN_SETUP_KEY?: string; ADMIN_OWNER_EMAIL?: string; CAMERA_INGEST_KEY?: string; GOOGLE_MAPS_BROWSER_KEY?: string } & Record<string, unknown>;

/** Read at the moment of use, so a setting changed in the host applies on the next request. */
export const runtime: RuntimeEnv = new Proxy({} as RuntimeEnv, {
  get(_target, key) {
    if (typeof key !== "string") return undefined;
    if (key === "BUCKET") return storage();
    const value = process.env[key];
    return value === "" ? undefined : value;
  },
});
