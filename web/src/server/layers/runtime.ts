/**
 * Builds the layers API from the deployment's environment, once per server
 * instance:
 *   DATABASE_URL set                 → Postgres + PostGIS store
 *   else LAYERS_STORE=memory, or dev → in-memory store (lost on restart)
 *   else (production, no database)   → no store: reads are empty, writes 503
 * EDITOR_PASSCODE + EDITOR_SESSION_SECRET switch editing on (see editorSession.ts).
 */
import "server-only";
import { createEditorAuth } from "@/server/auth/editorSession";
import { createRateLimiter } from "@/server/rateLimit";
import { createLayersApi, type LayersApi } from "./api";
import { createMemoryStore } from "./memoryStore";
import { connectPostgres } from "./postgresConnection";
import { createPostgresStore } from "./postgresStore";
import type { LayerStore } from "./store";

const globalCache = globalThis as typeof globalThis & { __ucLayersApi?: LayersApi; __ucLayersMemory?: LayerStore };

function configuredStore(): LayerStore | null {
  const url = process.env.DATABASE_URL;
  if (url) return createPostgresStore(connectPostgres(url));
  if (process.env.LAYERS_STORE === "memory" || process.env.NODE_ENV !== "production") {
    // Kept on globalThis so dev hot reloads do not wipe the drawings.
    globalCache.__ucLayersMemory ??= createMemoryStore();
    return globalCache.__ucLayersMemory;
  }
  return null;
}

export function layersApi(): LayersApi {
  globalCache.__ucLayersApi ??= createLayersApi({
    store: configuredStore(),
    auth: createEditorAuth({
      passcode: process.env.EDITOR_PASSCODE,
      secret: process.env.EDITOR_SESSION_SECRET,
      secure: process.env.NODE_ENV === "production",
    }),
    loginLimiter: createRateLimiter({ windowMs: 60_000, maxPerWindow: 5, maxPerInstancePerDay: 500, maxTrackedAddresses: 2_000 }),
    writeLimiter: createRateLimiter({ windowMs: 60_000, maxPerWindow: 60, maxPerInstancePerDay: 5_000, maxTrackedAddresses: 2_000 }),
  });
  return globalCache.__ucLayersApi;
}

/** Test hook: replace (or with null, reset) the API instance the routes use. */
export function setLayersApiForTests(api: LayersApi | null) {
  globalCache.__ucLayersApi = api ?? undefined;
}
