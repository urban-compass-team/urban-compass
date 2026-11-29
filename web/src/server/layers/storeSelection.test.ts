import { describe, expect, it, vi } from "vitest";
import { createMemoryStore } from "./memoryStore";
import type { LayerStore } from "./store";
import { isPostgresUrl, selectLayerStore } from "./storeSelection";

// A value shaped like a bare database password: what a misconfigured
// DATABASE_URL looked like in production. It must never reach the logs.
const SECRET = "NotAUrl-s3cret-Value";
const VALID_URL = "postgresql://postgres.abc:p%40ss@aws-0-eu-central-1.pooler.supabase.com:6543/postgres";

function setup(env: Record<string, string | undefined>, postgres?: (url: string) => LayerStore) {
  const postgresStore = createMemoryStore();
  const memoryStore = createMemoryStore();
  const deps = {
    postgres: vi.fn(postgres ?? (() => postgresStore)),
    memory: vi.fn(() => memoryStore),
    log: vi.fn(),
  };
  const store = selectLayerStore(env, deps);
  const logged = deps.log.mock.calls.map((args) => args.join(" ")).join("\n");
  return { store, deps, postgresStore, memoryStore, logged };
}

describe("isPostgresUrl", () => {
  it("accepts postgres:// and postgresql:// connection strings", () => {
    expect(isPostgresUrl(VALID_URL)).toBe(true);
    expect(isPostgresUrl("postgres://user:pw@localhost:5432/db")).toBe(true);
  });

  it("rejects a bare password, other schemes and blanks", () => {
    expect(isPostgresUrl(SECRET)).toBe(false);
    expect(isPostgresUrl("https://example.com/db")).toBe(false);
    expect(isPostgresUrl("postgres://")).toBe(false);
    expect(isPostgresUrl("   ")).toBe(false);
  });
});

describe("selectLayerStore", () => {
  it("uses Postgres for a valid DATABASE_URL", () => {
    const { store, deps, postgresStore, logged } = setup({ NODE_ENV: "production", DATABASE_URL: VALID_URL });
    expect(store).toBe(postgresStore);
    expect(deps.postgres).toHaveBeenCalledWith(VALID_URL);
    expect(logged).toBe("");
  });

  it("disables storage in production for an invalid DATABASE_URL, without logging its value", () => {
    const { store, deps, logged } = setup({ NODE_ENV: "production", DATABASE_URL: SECRET });
    expect(store).toBeNull();
    expect(deps.postgres).not.toHaveBeenCalled();
    expect(logged).toContain("DATABASE_URL");
    expect(logged).not.toContain(SECRET);
  });

  it("falls back to the in-memory store in development for an invalid DATABASE_URL", () => {
    const { store, memoryStore, logged } = setup({ NODE_ENV: "development", DATABASE_URL: SECRET });
    expect(store).toBe(memoryStore);
    expect(logged).toContain("DATABASE_URL");
    expect(logged).not.toContain(SECRET);
  });

  it("survives a Postgres client that rejects the URL, without logging the value or the client's error", () => {
    const tricky = `postgresql://user:${SECRET}@host/db`;
    const { store, logged } = setup({ NODE_ENV: "production", DATABASE_URL: tricky }, (url) => {
      throw new TypeError(`Invalid URL: ${url}`);
    });
    expect(store).toBeNull();
    expect(logged).toContain("DATABASE_URL");
    expect(logged).not.toContain(SECRET);
  });

  it("treats a blank DATABASE_URL as unset", () => {
    const { store, deps, logged } = setup({ NODE_ENV: "production", DATABASE_URL: "  " });
    expect(store).toBeNull();
    expect(deps.postgres).not.toHaveBeenCalled();
    expect(logged).toBe("");
  });

  it("keeps the existing behaviour without a database", () => {
    expect(setup({ NODE_ENV: "production" }).store).toBeNull();
    const forced = setup({ NODE_ENV: "production", LAYERS_STORE: "memory" });
    expect(forced.store).toBe(forced.memoryStore);
    const dev = setup({ NODE_ENV: "development" });
    expect(dev.store).toBe(dev.memoryStore);
  });
});
