/**
 * A LayerStore whose every call settles within a time limit.
 *
 * Why: on 30 Nov 2026 one warm Vercel instance never answered GET /api/regions
 * (curl waited over 120 s) while other instances answered in 0.4 s. A pooled
 * Postgres socket that dies while an instance is frozen gets no RST, so a query
 * written to it waits forever: `connect_timeout` only covers opening a
 * connection, and `statement_timeout` runs on a server that never saw the query.
 *
 * On a timeout the wrapper closes the whole pool (it cannot tell which socket
 * is dead), the call fails with LayerStoreError("unavailable") (503 in the
 * API), and the next call opens a fresh pool. A call already in flight on the
 * closed pool fails the same way, since its outcome is unknown.
 */
import { LayerStoreError, type LayerStore } from "./store";

export type OpenedStore = { store: LayerStore; close: () => unknown };

export const STORE_CALL_TIME_LIMIT_MS = 8_000;

type Slot = { opened: OpenedStore; closed: boolean };

export function createTimeLimitedStore(options: {
  /** Opens a store on a new pool; `close` ends that pool at once. */
  open: () => OpenedStore;
  timeLimitMs?: number;
  log?: (message: string) => void;
}): LayerStore {
  const limit = options.timeLimitMs ?? STORE_CALL_TIME_LIMIT_MS;
  const log = options.log ?? ((message: string) => console.error(message));
  const unavailable = () =>
    new LayerStoreError(
      "unavailable",
      `The database did not answer within ${limit / 1000} s; the connection was reset. Reload to check what was saved, then try again.`,
    );

  // Opened now, so a client that rejects the configuration fails at startup as before.
  let current: Slot | null = { opened: options.open(), closed: false };
  const kind = current.opened.store.kind;

  function reset(slot: Slot) {
    if (slot.closed) return;
    slot.closed = true;
    if (current === slot) current = null;
    log(`[layers] A database call took longer than ${limit} ms; closed the connection pool, the next call opens a new one.`);
    void Promise.resolve().then(() => slot.opened.close()).catch(() => {});
  }

  async function run<T>(call: (store: LayerStore) => Promise<T>): Promise<T> {
    const slot = (current ??= { opened: options.open(), closed: false });
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_resolve, reject) => {
      timer = setTimeout(() => {
        reset(slot);
        reject(unavailable());
      }, limit);
    });
    try {
      return await Promise.race([call(slot.opened.store), timeout]);
    } catch (error) {
      if (slot.closed && !(error instanceof LayerStoreError)) throw unavailable();
      throw error;
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    kind,
    listAuthorities: () => run((store) => store.listAuthorities()),
    createAuthority: (input, actor) => run((store) => store.createAuthority(input, actor)),
    addDocument: (authorityId, input, actor) => run((store) => store.addDocument(authorityId, input, actor)),
    listRegions: (filter) => run((store) => store.listRegions(filter)),
    getRegion: (id) => run((store) => store.getRegion(id)),
    createRegion: (input, actor) => run((store) => store.createRegion(input, actor)),
    updateRegion: (id, patch, actor) => run((store) => store.updateRegion(id, patch, actor)),
    deleteRegion: (id) => run((store) => store.deleteRegion(id)),
    authoritiesAt: (point) => run((store) => store.authoritiesAt(point)),
  };
}
