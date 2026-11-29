/** Postgres client factory. No path aliases, so `scripts/db-migrate.ts` can import it under plain Node. */
import postgres, { type Sql } from "postgres";

/** One small pool per server instance; `prepare: false` for Supabase's transaction pooler. */
export function connectPostgres(url: string): Sql {
  const local = /@(localhost|127\.0\.0\.1|\[::1\])[:/]/.test(url);
  return postgres(url, { prepare: false, max: 3, idle_timeout: 20, connect_timeout: 10, ssl: local ? false : "require" });
}
