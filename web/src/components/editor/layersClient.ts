/**
 * Browser client for the authority-layers API (src/server/layers/api.ts).
 * Every call resolves to `{ ok: true, data }` or `{ ok: false, code }` and
 * never throws, so the editor can show an Arabic message for each failure.
 * A request that gets no answer within `timeoutMs` is aborted (`timeout`).
 */
import type { Authority, AuthorityInput, DocumentInput, DocumentRef, Region, RegionInput, RegionPatch } from "@/lib/layers/model";
import type { AuthoritySuggestion } from "@/lib/layers/suggestions";

export type Result<T> = { ok: true; data: T } | { ok: false; code: string };
export type Storage = "postgres" | "memory" | "unconfigured";
export type SessionInfo = { editingEnabled: boolean; storage: Storage; editor: { name: string } | null };

type Fetch = typeof fetch;

/** Longer than the server's 8 s database limit, so its 503 normally arrives first. */
export const REQUEST_TIMEOUT_MS = 15_000;

export function createLayersClient(fetcher: Fetch = (...args) => fetch(...args), { timeoutMs = REQUEST_TIMEOUT_MS } = {}) {
  async function call<T>(path: string, init: RequestInit = {}, pick: (body: never) => T = (body) => body as T): Promise<Result<T>> {
    const signal = AbortSignal.timeout(timeoutMs);
    try {
      const response = await fetcher(path, {
        ...init,
        signal,
        cache: "no-store",
        credentials: "same-origin",
        headers: init.body ? { "Content-Type": "application/json" } : undefined,
      });
      if (response.status === 204) return { ok: true, data: undefined as T };
      const body = await response.json().catch(() => null);
      if (signal.aborted) return { ok: false, code: "timeout" };
      if (!response.ok) return { ok: false, code: (body as { error?: string } | null)?.error ?? "generic" };
      return { ok: true, data: pick(body as never) };
    } catch {
      return { ok: false, code: signal.aborted ? "timeout" : "network" };
    }
  }
  const send = (method: string, body: unknown): RequestInit => ({ method, body: JSON.stringify(body) });

  return {
    session: () => call<SessionInfo>("/api/editor/session"),
    signIn: (name: string, passcode: string) =>
      call("/api/editor/session", send("POST", { name, passcode }), (body: { editor: { name: string } }) => body.editor),
    signOut: () => call("/api/editor/session", { method: "DELETE" }, () => null),
    layers: () => call<{ storage: Storage; authorities: Authority[]; suggestions: AuthoritySuggestion[] }>("/api/layers"),
    createLayer: (input: Partial<AuthorityInput> & { nameAr: string }) =>
      call("/api/layers", send("POST", input), (body: { authority: Authority }) => body.authority),
    addDocument: (authorityId: string, input: Partial<DocumentInput> & { titleAr: string }) =>
      call(`/api/layers/${encodeURIComponent(authorityId)}/documents`, send("POST", input), (body: { document: DocumentRef }) => body.document),
    regions: () => call("/api/regions", {}, (body: { regions: Region[] }) => body.regions),
    createRegion: (input: RegionInput) => call("/api/regions", send("POST", input), (body: { region: Region }) => body.region),
    updateRegion: (id: string, patch: RegionPatch) =>
      call(`/api/regions/${encodeURIComponent(id)}`, send("PATCH", patch), (body: { region: Region }) => body.region),
    deleteRegion: (id: string) => call<void>(`/api/regions/${encodeURIComponent(id)}`, { method: "DELETE" }),
  };
}

export type LayersClient = ReturnType<typeof createLayersClient>;
