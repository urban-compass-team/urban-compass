/**
 * Apply database migrations: `npm run db:migrate`.
 * Reads DATABASE_URL from the environment or from web/.env.local; the value is
 * never printed. Safe to run more than once.
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { applyMigrations } from "../src/server/layers/migrations.ts";
import { connectPostgres } from "../src/server/layers/postgresConnection.ts";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set (add it to web/.env.local or the environment).");
  process.exit(1);
}

const sql = connectPostgres(url);
try {
  const directory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../db/migrations");
  const applied = await applyMigrations(sql, directory);
  console.log(applied.length ? `Applied: ${applied.join(", ")}` : "Database is up to date.");
} finally {
  await sql.end({ timeout: 5 });
}
