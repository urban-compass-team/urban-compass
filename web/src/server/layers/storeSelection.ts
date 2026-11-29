/**
 * Chooses the layer store from the environment. Kept free of `server-only` and
 * of the Postgres client so it can be unit-tested; `runtime.ts` injects the
 * real store factories.
 *
 *   valid DATABASE_URL                → Postgres + PostGIS store
 *   else LAYERS_STORE=memory, or dev  → in-memory store (lost on restart)
 *   else (production, no database)    → no store: reads are empty, writes 503
 *
 * An invalid DATABASE_URL is treated as unset and reported once. Its value is
 * never logged: a misconfigured variable often holds a bare password.
 */
import type { LayerStore } from "./store";

type Env = Readonly<Record<string, string | undefined>>;

export type StoreFactories = {
  postgres: (url: string) => LayerStore;
  memory: () => LayerStore;
  log: (message: string) => void;
};

const POSTGRES_URL = /^postgres(?:ql)?:\/\/\S+$/i;

/** True for a `postgres://` or `postgresql://` connection string. */
export function isPostgresUrl(value: string): boolean {
  return POSTGRES_URL.test(value.trim());
}

const INVALID_URL =
  "[layers] DATABASE_URL is set but is not a postgres:// or postgresql:// connection string; " +
  "layer storage is disabled. Set the full connection string (see .env.example) and redeploy.";
const CLIENT_REJECTED =
  "[layers] The Postgres client could not parse DATABASE_URL; layer storage is disabled. " +
  "URL-encode special characters in the password (see .env.example) and redeploy.";

export function selectLayerStore(env: Env, factories: StoreFactories): LayerStore | null {
  const url = env.DATABASE_URL?.trim() ?? "";
  const fallback = () =>
    env.LAYERS_STORE === "memory" || env.NODE_ENV !== "production" ? factories.memory() : null;

  if (!url) return fallback();
  if (!isPostgresUrl(url)) {
    factories.log(INVALID_URL);
    return fallback();
  }
  try {
    return factories.postgres(url);
  } catch {
    // The client's own error repeats the URL, password included: log a fixed message instead.
    factories.log(CLIENT_REJECTED);
    return fallback();
  }
}
