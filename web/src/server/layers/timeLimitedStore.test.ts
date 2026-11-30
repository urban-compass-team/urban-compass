import { describe, expect, it } from "vitest";
import { createMemoryStore } from "./memoryStore";
import { LayerStoreError, type LayerStore } from "./store";
import { describeLayerStoreContract } from "./storeContract";
import { createTimeLimitedStore, type OpenedStore } from "./timeLimitedStore";

/** A store whose every call (except the overrides) waits forever, like a query written to a dead socket. */
function hangingStore(overrides: Partial<LayerStore> = {}): LayerStore {
  return new Proxy(overrides as LayerStore, {
    get: (target, key) =>
      key === "kind" ? (target.kind ?? "postgres") : (Reflect.get(target, key) ?? (() => new Promise<never>(() => {}))),
  });
}

/** Hands out the given stores in order, recording how often each was closed. */
function opener(...stores: LayerStore[]) {
  const closed: number[] = [];
  const open = (): OpenedStore => {
    const index = closed.length;
    const store = stores[index];
    if (!store) throw new Error("no more stores to open");
    closed.push(0);
    return { store, close: () => void (closed[index] += 1) };
  };
  return { open, closed };
}

const quiet = () => {};
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describeLayerStoreContract("time-limited memory", async () =>
  createTimeLimitedStore({ open: () => ({ store: createMemoryStore(), close: quiet }), timeLimitMs: 2_000, log: quiet }));

describe("time-limited store", () => {
  it("fails a call that never settles with `unavailable` within the limit, closes the pool and reopens on the next call", async () => {
    const healthy = createMemoryStore();
    const { open, closed } = opener(hangingStore(), healthy);
    const logs: string[] = [];
    const store = createTimeLimitedStore({ open, timeLimitMs: 50, log: (message) => logs.push(message) });

    const started = Date.now();
    const error = await store.listRegions().catch((caught: unknown) => caught);
    expect(Date.now() - started).toBeLessThan(1_000);
    expect(error).toBeInstanceOf(LayerStoreError);
    expect(error).toMatchObject({ code: "unavailable" });
    expect(closed).toEqual([1]);
    expect(logs).toHaveLength(1);

    expect(await store.listRegions()).toEqual([]);
    expect(closed).toEqual([1, 0]);
  });

  it("closes the pool once when several calls hang on it together", async () => {
    const { open, closed } = opener(hangingStore(), createMemoryStore());
    const store = createTimeLimitedStore({ open, timeLimitMs: 30, log: quiet });
    const results = await Promise.allSettled([store.listAuthorities(), store.listRegions(), store.authoritiesAt([46.7, 24.7])]);
    expect(results.map(({ status }) => status)).toEqual(["rejected", "rejected", "rejected"]);
    expect(closed).toEqual([1]);
    expect(await store.listAuthorities()).toEqual([]);
  });

  it("reports `unavailable` for a call cut off by the reset, not the driver's error", async () => {
    let failInFlight: (error: Error) => void = quiet;
    const inFlight = new Promise<never>((_resolve, reject) => { failInFlight = reject; });
    let calls = 0;
    // The first call hangs (and triggers the reset); the second is in flight on the same pool.
    const store = createTimeLimitedStore({
      open: () => ({
        store: hangingStore({ listRegions: () => (calls++ === 0 ? new Promise<never>(() => {}) : inFlight) }),
        close: () => failInFlight(new Error("write CONNECTION_DESTROYED")),
      }),
      timeLimitMs: 40,
      log: quiet,
    });
    const first = store.listRegions().catch((caught: unknown) => caught);
    await pause(20);
    const second = store.listRegions().catch((caught: unknown) => caught);
    expect(await first).toMatchObject({ code: "unavailable" });
    expect(await second).toMatchObject({ code: "unavailable" });
  });

  it("passes store errors through and leaves the pool open after a call that settles in time", async () => {
    const { open, closed } = opener(createMemoryStore());
    const store = createTimeLimitedStore({ open, timeLimitMs: 30, log: quiet });
    await expect(store.getRegion("missing")).resolves.toBeNull();
    await expect(store.deleteRegion("missing")).rejects.toMatchObject({ code: "not_found" });
    await pause(60);
    expect(closed).toEqual([0]);
  });

  it("opens the first store immediately, so a configuration error still surfaces at startup", () => {
    expect(() => createTimeLimitedStore({ open: () => { throw new Error("bad url"); }, log: quiet })).toThrow("bad url");
    expect(createTimeLimitedStore({ open: () => ({ store: hangingStore(), close: quiet }), log: quiet }).kind).toBe("postgres");
  });
});
