// v40: `npm run db:migrate` creates or updates the tables in the Neon database named by DATABASE_URL (read from the
// environment, or from .env.local). Safe to run again: a migration already applied is skipped.
import { existsSync, readFileSync } from "node:fs";
import { neon } from "@neondatabase/serverless";
import { migrationStatements } from "../db/migrations.mjs";

if (!process.env.DATABASE_URL && existsSync(".env.local")) {
  const line = readFileSync(".env.local", "utf8").split(/\r?\n/).find(text => /^\s*DATABASE_URL\s*=/.test(text));
  if (line) process.env.DATABASE_URL = line.replace(/^\s*DATABASE_URL\s*=\s*/, "").replace(/^(['"])(.*)\1$/, "$2").trim();
}
const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set. Put the Neon connection string in .env.local (DATABASE_URL=postgresql://...) or the environment.");
  process.exit(1);
}
const sql = neon(url);
const statements = migrationStatements();
for (const statement of statements) await sql.query(statement);
const applied = await sql.query("SELECT name, applied_at FROM __ad_migrations ORDER BY name");
console.log(`Database is up to date (${statements.length - 1} migration file(s)):`);
for (const row of applied) console.log(`  ${row.name}  applied ${new Date(row.applied_at).toISOString()}`);
