// v40: the Postgres migrations in drizzle/ (made by `npm run db:generate`), as statements that each apply one migration
// only once, recorded in the __ad_migrations table. Shared by db/index.ts (the local PGlite database creates its own
// tables) and scripts/db-migrate.mjs (`npm run db:migrate`, for the Neon database).
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

/** @param {string} [folder] @returns {string[]} */
export function migrationStatements(folder = path.join(process.cwd(), "drizzle")) {
  const files = readdirSync(folder).filter(file => file.endsWith(".sql")).sort();
  const blocks = files.map(file => {
    const name = file.replace(/\.sql$/, "");
    if (!/^[\w-]+$/.test(name)) throw new Error(`${file}: unexpected migration file name`);
    const statements = readFileSync(path.join(folder, file), "utf8").split("--> statement-breakpoint").map(part => part.trim()).filter(Boolean);
    if (statements.some(statement => statement.includes("$ad_m$"))) throw new Error(`${file}: unexpected dollar quote`);
    const body = statements.map(statement => `EXECUTE $ad_m$${statement}$ad_m$;`).join("\n    ");
    return `DO $ad_do$ BEGIN\n  IF NOT EXISTS (SELECT 1 FROM __ad_migrations WHERE name = '${name}') THEN\n    ${body}\n    INSERT INTO __ad_migrations (name) VALUES ('${name}');\n  END IF;\nEND $ad_do$;`;
  });
  return ["CREATE TABLE IF NOT EXISTS __ad_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now());", ...blocks];
}
