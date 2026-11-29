/**
 * Builds the layers API from the deployment's environment, once per server
 * instance. The store is chosen by `selectLayerStore` (Postgres for a valid
 * DATABASE_URL, else in-memory in development, else none in production; an
 * invalid DATABASE_URL is ignored and reported without its value).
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
import { selectLayerStore } from "./storeSelection";

const globalCache = globalThis as typeof globalThis & {
  __ucLayersApi?: LayersApi;
  __ucLayersMemory?: LayerStore;
  /** undefined = not chosen yet; null = no store configured. */
  __ucLayersStore?: LayerStore | null;
};

function configuredStore(): LayerStore | null {
  return selectLayerStore(process.env, {
    postgres: (url) => createPostgresStore(connectPostgres(url)),
    // Kept on globalThis so dev hot reloads do not wipe the drawings.
    memory: () => (globalCache.__ucLayersMemory ??= createMemoryStore()),
    log: (message) => console.error(message),
  });
}

/** The one store per server instance, shared by the layers API and the agents. */
export function layersStore(): LayerStore | null {
  if (globalCache.__ucLayersStore === undefined) globalCache.__ucLayersStore = configuredStore();
  return globalCache.__ucLayersStore;
}

/** Test hook: the store the agents read (undefined resets to the configured one). */
export function setLayersStoreForTests(store: LayerStore | null | undefined) {
  globalCache.__ucLayersStore = store;
}

export function layersApi(): LayersApi {
  globalCache.__ucLayersApi ??= createLayersApi({
    store: layersStore(),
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
