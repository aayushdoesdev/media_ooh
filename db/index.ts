// v40 (Vercel + Neon port, docs/v40-vercel-neon.md): the database is Postgres.
//  * With DATABASE_URL (on Vercel, or a Neon branch on this computer): Neon's serverless driver, over HTTP. Its tables
//    come from `npm run db:migrate` (drizzle/), run once per database and after each new migration.
//  * Without it, on this computer: PGlite, Postgres in this process, kept in .data/pglite (gitignored). It creates its
//    own tables from drizzle/ on first use, so `npm run dev` works with no account.
//  * The tests hand in their own blank database (setTestDb).
// Every route keeps using getDb() and Drizzle's query builder; a query that wants one row ends in .then(first).
import { mkdirSync } from "node:fs";
import path from "node:path";
import { neon } from "@neondatabase/serverless";
import { drizzle as neonDrizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import { PGlite } from "@electric-sql/pglite";
import { drizzle as pgliteDrizzle } from "drizzle-orm/pglite";
import type { SQL } from "drizzle-orm";
import * as schema from "./schema";
import { migrationStatements } from "./migrations.mjs";

export type Db = NeonHttpDatabase<typeof schema>;

/** The first row of a query's result (undefined if there is none): `await db.select()...where(...).then(first)`. */
export const first = <T>(rows: T[]): T | undefined => rows[0];

/** A hand-written statement's first row (INSERT ... SELECT ... RETURNING and the like). */
export async function queryOne<T>(statement: SQL): Promise<T | undefined> {
  const result = await getDb().execute(statement) as unknown as { rows: T[] };
  return result.rows[0];
}

let cached: { key: string; db: Db } | null = null;
let testDb: Db | null = null;
/** For the tests only: use this database (null: back to normal). */
export function setTestDb(db: unknown) { testDb = db as Db | null; }

export function getDb(): Db {
  if (testDb) return testDb;
  const url = process.env.DATABASE_URL || "";
  if (cached?.key === url) return cached.db;
  if (url) cached = { key: url, db: neonDrizzle(neon(url), { schema }) };
  else if (process.env.VERCEL) throw new Error("The database is not connected: set DATABASE_URL (the Neon connection string) in the Vercel project.");
  else cached = { key: url, db: localDb() };
  return cached.db;
}

/** The migrations in drizzle/ as one script (see db/migrations.mjs); each is applied once. PGlite runs statements in the
 * order they are sent, so queries sent right after it wait for it. */
export function migrationScript(folder?: string): string { return migrationStatements(folder).join("\n"); }

/** PGlite, with the same query builder type as Neon (and Neon's db.batch, run one statement after another). */
export function pgliteDb(client: PGlite): Db {
  const db = pgliteDrizzle(client, { schema }) as unknown as Db & { batch?: unknown };
  db.batch = (async (queries: PromiseLike<unknown>[]) => {
    const results: unknown[] = [];
    for (const query of queries) results.push(await query);
    return results;
  }) as Db["batch"];
  return db;
}

// One PGlite per process: `next dev` re-runs this module on edits, and a second PGlite on the same folder would fail.
const local = globalThis as typeof globalThis & { __adPglite?: PGlite };
function localDb(): Db {
  if (!local.__adPglite) {
    const folder = path.join(process.cwd(), ".data", "pglite");
    mkdirSync(folder, { recursive: true });
    local.__adPglite = new PGlite(folder);
    local.__adPglite.exec(migrationScript()).catch(error => console.error("[db] local migrations failed:", error));
  }
  return pgliteDb(local.__adPglite);
}
