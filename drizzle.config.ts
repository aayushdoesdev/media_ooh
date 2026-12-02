import { defineConfig } from "drizzle-kit";

// v40 (Vercel + Neon port): Postgres. New migrations go to ./drizzle (npm run db:generate after a schema change) and are
// applied with `npm run db:migrate` (DATABASE_URL = the Neon connection string). The SQLite migrations the site had on
// Cloudflare D1 are kept, for the record only, in ./drizzle-sqlite.
export default defineConfig({
  out: "./drizzle",
  schema: "./db/schema.ts",
  dialect: "postgresql",
  ...(process.env.DATABASE_URL ? { dbCredentials: { url: process.env.DATABASE_URL } } : {}),
});
