/**
 * Runs the shared LayerStore contract against a real Postgres + PostGIS.
 * Needs TEST_DATABASE_URL (CI starts a PostGIS service container). The
 * database is wiped between tests, so NEVER point it at a real project.
 */
import net from "node:net";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { applyMigrations } from "./migrations";
import { connectPostgres } from "./postgresConnection";
import { createPostgresStore, openPostgresLayerStore } from "./postgresStore";
import { describeLayerStoreContract } from "./storeContract";

const url = process.env.TEST_DATABASE_URL;

/**
 * A TCP proxy to the database that can go silent: while `silent`, it forwards
 * nothing either way but keeps every socket open, so the client sees no error
 * and no RST, as with a pooled connection that died while a serverless
 * instance was frozen.
 */
async function silenceableProxy(target: URL) {
  const sockets = new Set<net.Socket>();
  const state = { silent: false };
  const server = net.createServer((client) => {
    const upstream = net.connect(Number(target.port || 5432), target.hostname);
    for (const socket of [client, upstream]) {
      sockets.add(socket);
      socket.on("error", () => {});
      socket.on("close", () => {
        sockets.delete(socket);
        client.destroy();
        upstream.destroy();
      });
    }
    client.on("data", (chunk) => void (state.silent || upstream.write(chunk)));
    upstream.on("data", (chunk) => void (state.silent || client.write(chunk)));
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const proxied = new URL(target);
  proxied.hostname = "127.0.0.1";
  proxied.port = String((server.address() as net.AddressInfo).port);
  return {
    url: proxied.toString(),
    state,
    close: () => {
      for (const socket of sockets) socket.destroy();
      return new Promise<void>((resolve) => server.close(() => resolve()));
    },
  };
}

if (!url) {
  describe.skip("LayerStore contract: postgres (set TEST_DATABASE_URL to run)", () => {
    it("needs a PostGIS database", () => {});
  });
} else {
  const sql = connectPostgres(url);
  beforeAll(async () => {
    await applyMigrations(sql, path.resolve(__dirname, "../../../db/migrations"));
  });
  afterAll(async () => {
    await sql.end({ timeout: 5 });
  });

  describeLayerStoreContract("postgres", async () => {
    await sql`truncate layers.region_documents, layers.regions, layers.documents, layers.authorities restart identity cascade`;
    return createPostgresStore(sql);
  });

  describe("production Postgres store on a connection that goes silent", () => {
    it("fails within the time limit, then reconnects once the network answers again", async () => {
      const proxy = await silenceableProxy(new URL(url));
      const store = openPostgresLayerStore(proxy.url, { timeLimitMs: 500, log: () => {} });
      try {
        expect(Array.isArray(await store.listAuthorities())).toBe(true);

        proxy.state.silent = true;
        const started = Date.now();
        await expect(store.listRegions()).rejects.toMatchObject({ code: "unavailable" });
        expect(Date.now() - started).toBeLessThan(3_000);

        proxy.state.silent = false;
        expect(Array.isArray(await store.listRegions())).toBe(true);
      } finally {
        await proxy.close();
      }
    });
  });
}
