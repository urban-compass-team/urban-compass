/**
 * Applies `web/db/migrations/*.sql` in name order, once each, recording them in
 * `layers.schema_migrations`. Used by `npm run db:migrate` and by the Postgres
 * store tests. Kept free of path aliases so Node can run it directly.
 */
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import type { Sql } from "postgres";

export async function applyMigrations(sql: Sql, directory: string): Promise<string[]> {
  const files = (await readdir(directory)).filter((name) => /^\d{4}_[a-z0-9_]+\.sql$/.test(name)).sort();
  await sql.unsafe(`
    create schema if not exists layers;
    create table if not exists layers.schema_migrations (
      name text primary key,
      applied_at timestamptz not null default now()
    );
  `);
  const applied: string[] = [];
  for (const name of files) {
    await sql.begin(async (tx) => {
      await tx`select pg_advisory_xact_lock(hashtext('urban-compass-migrations'))`;
      const [done] = await tx`select 1 from layers.schema_migrations where name = ${name}`;
      if (done) return;
      await tx.unsafe(await readFile(path.join(directory, name), "utf8"));
      await tx`insert into layers.schema_migrations (name) values (${name})`;
      applied.push(name);
    });
  }
  return applied;
}
