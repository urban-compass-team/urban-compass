/**
 * The browser client against the REAL API handlers (memory store), through a
 * fetch shim: proves the client and server agree on paths, bodies and errors.
 */
import { describe, expect, it } from "vitest";
import { createEditorAuth } from "@/server/auth/editorSession";
import { createLayersApi } from "@/server/layers/api";
import { createMemoryStore } from "@/server/layers/memoryStore";
import { createRateLimiter } from "@/server/rateLimit";
import { createLayersClient } from "./layersClient";

const PASSCODE = "client passcode 2026";

function connectedClient() {
  const limiter = () => createRateLimiter({ windowMs: 60_000, maxPerWindow: 100, maxPerInstancePerDay: 1_000, maxTrackedAddresses: 10 });
  const api = createLayersApi({
    store: createMemoryStore(),
    auth: createEditorAuth({ passcode: PASSCODE, secret: "c".repeat(40), secure: false }),
    loginLimiter: limiter(),
    writeLimiter: limiter(),
  });
  let cookie = "";
  const fetcher = async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const request = new Request(new URL(String(input), "http://localhost"), {
      ...init, headers: { ...(init.headers as Record<string, string>), cookie },
    });
    const { pathname } = new URL(request.url);
    const method = request.method;
    const [, , resource, id, sub] = pathname.split("/");
    let response: Response;
    if (resource === "editor") response = method === "GET" ? await api.session.get(request) : method === "POST" ? await api.session.signIn(request) : await api.session.signOut();
    else if (resource === "layers" && sub === "documents") response = await api.addDocument(request, id);
    else if (resource === "layers") response = method === "GET" ? await api.listLayers() : await api.createLayer(request);
    else if (resource === "regions" && id) response = method === "PATCH" ? await api.updateRegion(request, id) : await api.deleteRegion(request, id);
    else response = method === "GET" ? await api.listRegions(request) : await api.createRegion(request);
    const setCookie = response.headers.get("set-cookie");
    if (setCookie) cookie = setCookie.split(";")[0];
    return response;
  };
  return createLayersClient(fetcher as typeof fetch);
}

const ring: [number, number][] = [[46.70, 24.70], [46.71, 24.70], [46.71, 24.71], [46.70, 24.71], [46.70, 24.70]];

describe("layers client ↔ API", () => {
  it("signs in, creates a layer with documents, saves, updates and deletes a region", async () => {
    const client = connectedClient();
    expect(await client.session()).toMatchObject({ ok: true, data: { editingEnabled: true, editor: null } });
    expect(await client.signIn("ريم", "wrong")).toEqual({ ok: false, code: "wrong_passcode" });
    expect(await client.signIn("ريم", PASSCODE)).toEqual({ ok: true, data: { name: "ريم" } });

    const layer = await client.createLayer({ nameAr: "جهة", documents: [{ titleAr: "مستند", url: "", edition: "", effectiveFrom: null, status: "partial", note: "", registerId: null }] });
    if (!layer.ok) throw new Error(layer.code);
    expect(layer.data.documents).toHaveLength(1);
    expect(await client.createLayer({ nameAr: "جهة" })).toEqual({ ok: false, code: "duplicate" });

    const document = await client.addDocument(layer.data.id, { titleAr: "مستند ٢" });
    expect(document.ok).toBe(true);

    const created = await client.createRegion({
      authorityId: layer.data.id, nameAr: "نطاق", geometry: { type: "Polygon", coordinates: [ring] },
      method: "drawn-on-basemap", status: "partial", sourceTitle: "", sourceUrl: "", accuracyNote: "", documentIds: [layer.data.documents[0].id],
    });
    if (!created.ok) throw new Error(created.code);
    expect(created.data.documentIds).toEqual([layer.data.documents[0].id]);

    const updated = await client.updateRegion(created.data.id, { version: 1, nameAr: "معدّل" });
    expect(updated).toMatchObject({ ok: true, data: { version: 2 } });
    expect(await client.updateRegion(created.data.id, { version: 1, nameAr: "قديم" })).toEqual({ ok: false, code: "conflict" });

    const regions = await client.regions();
    expect(regions.ok && regions.data.map(({ nameAr }) => nameAr)).toEqual(["معدّل"]);
    expect(await client.deleteRegion(created.data.id)).toEqual({ ok: true, data: undefined });
    expect(await client.signOut()).toEqual({ ok: true, data: null });
    expect(await client.createLayer({ nameAr: "أخرى" })).toEqual({ ok: false, code: "unauthorized" });
  });

  it("gives up on a request that does not answer in time", async () => {
    let signal: AbortSignal | null | undefined;
    const silent = ((_input: RequestInfo | URL, init: RequestInit = {}) => {
      signal = init.signal;
      return new Promise<Response>((_resolve, reject) => init.signal?.addEventListener("abort", () => reject(init.signal?.reason)));
    }) as typeof fetch;
    const started = Date.now();
    expect(await createLayersClient(silent, { timeoutMs: 40 }).regions()).toEqual({ ok: false, code: "timeout" });
    expect(Date.now() - started).toBeLessThan(1_000);
    expect(signal?.aborted).toBe(true);
  });

  it("passes on the server's code when the database did not answer", async () => {
    const unavailable = (async () => Response.json({ error: "unavailable", message: "…" }, { status: 503 })) as typeof fetch;
    expect(await createLayersClient(unavailable).regions()).toEqual({ ok: false, code: "unavailable" });
  });

  it("reports a network failure instead of throwing", async () => {
    const client = createLayersClient((async () => { throw new TypeError("offline"); }) as typeof fetch);
    expect(await client.layers()).toEqual({ ok: false, code: "network" });
  });
});
