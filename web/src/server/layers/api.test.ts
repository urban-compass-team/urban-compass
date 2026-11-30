import { beforeEach, describe, expect, it } from "vitest";
import { createEditorAuth } from "@/server/auth/editorSession";
import { createRateLimiter } from "@/server/rateLimit";
import { createLayersApi, type LayersApi } from "./api";
import { createMemoryStore } from "./memoryStore";
import type { LayerStore } from "./store";
import { createTimeLimitedStore } from "./timeLimitedStore";

const BASE = "https://uc.test";
const PASSCODE = "team passcode 2026";
const auth = createEditorAuth({ passcode: PASSCODE, secret: "x".repeat(40), secure: true });
const limiter = () => createRateLimiter({ windowMs: 60_000, maxPerWindow: 100, maxPerInstancePerDay: 10_000, maxTrackedAddresses: 100 });

const square = (lon: number, lat: number, size = 0.01): [number, number][] => [
  [lon, lat], [lon + size, lat], [lon + size, lat + size], [lon, lat + size], [lon, lat],
];

function make(store: LayerStore | null = createMemoryStore(), overrides: Partial<Parameters<typeof createLayersApi>[0]> = {}) {
  return createLayersApi({ store, auth, loginLimiter: limiter(), writeLimiter: limiter(), ...overrides });
}

function request(path: string, init: { method?: string; body?: unknown; cookie?: string; origin?: string; contentType?: string } = {}) {
  const headers: Record<string, string> = {};
  if (init.body !== undefined) headers["content-type"] = init.contentType ?? "application/json";
  if (init.cookie) headers.cookie = init.cookie;
  if (init.origin) headers.origin = init.origin;
  return new Request(`${BASE}${path}`, {
    method: init.method ?? "GET",
    headers,
    body: init.body === undefined ? undefined : typeof init.body === "string" ? init.body : JSON.stringify(init.body),
  });
}

async function signIn(api: LayersApi, name = "خالد") {
  const response = await api.session.signIn(request("/api/editor/session", { method: "POST", body: { name, passcode: PASSCODE } }));
  expect(response.status).toBe(200);
  return response.headers.get("set-cookie")!.split(";")[0];
}

const body = async (response: Response) => response.json();

describe("editor session endpoints", () => {
  it("reports whether editing is enabled and who is signed in", async () => {
    const api = make();
    expect(await body(await api.session.get(request("/api/editor/session"))))
      .toEqual({ editingEnabled: true, storage: "memory", editor: null });
    const cookie = await signIn(api);
    expect((await body(await api.session.get(request("/api/editor/session", { cookie })))).editor).toEqual({ name: "خالد" });
  });

  it("refuses a wrong passcode, a cross-site sign-in and too many attempts", async () => {
    const api = make(createMemoryStore(), {
      loginLimiter: createRateLimiter({ windowMs: 60_000, maxPerWindow: 2, maxPerInstancePerDay: 100, maxTrackedAddresses: 10 }),
    });
    const wrong = await api.session.signIn(request("/api/editor/session", { method: "POST", body: { name: "س", passcode: "nope" } }));
    expect(wrong.status).toBe(401);
    expect(wrong.headers.get("set-cookie")).toBeNull();
    const crossSite = await api.session.signIn(request("/api/editor/session", {
      method: "POST", origin: "https://evil.example", body: { name: "س", passcode: PASSCODE },
    }));
    expect(crossSite.status).toBe(403);
    await api.session.signIn(request("/api/editor/session", { method: "POST", body: { name: "س", passcode: "nope" } }));
    const limited = await api.session.signIn(request("/api/editor/session", { method: "POST", body: { name: "س", passcode: PASSCODE } }));
    expect(limited.status).toBe(429);
  });

  it("signs out by clearing the cookie", async () => {
    const response = await make().session.signOut();
    expect(response.headers.get("set-cookie")).toMatch(/Max-Age=0/);
  });
});

describe("write protection", () => {
  it("rejects writes without a session, from another site, or with the wrong content type", async () => {
    const api = make();
    const cookie = await signIn(api);
    expect((await api.createLayer(request("/api/layers", { method: "POST", body: { nameAr: "جهة" } }))).status).toBe(401);
    expect((await api.createLayer(request("/api/layers", { method: "POST", body: { nameAr: "جهة" }, cookie, origin: "https://evil.example" }))).status).toBe(403);
    expect((await api.createLayer(request("/api/layers", { method: "POST", body: "nameAr=x", cookie, contentType: "text/plain" }))).status).toBe(415);
    expect((await api.createLayer(request("/api/layers", { method: "POST", body: "{", cookie }))).status).toBe(400);
  });

  it("says plainly when editing or storage is not configured", async () => {
    const disabled = createLayersApi({
      store: createMemoryStore(), auth: createEditorAuth({ passcode: undefined, secret: undefined, secure: true }),
      loginLimiter: limiter(), writeLimiter: limiter(),
    });
    const response = await disabled.createLayer(request("/api/layers", { method: "POST", body: { nameAr: "جهة" } }));
    expect(response.status).toBe(503);
    expect((await body(response)).error).toBe("editing_disabled");

    const noStore = make(null);
    const cookie = await signIn(noStore);
    const unconfigured = await noStore.createLayer(request("/api/layers", { method: "POST", body: { nameAr: "جهة" }, cookie }));
    expect(unconfigured.status).toBe(503);
    expect((await body(unconfigured)).error).toBe("storage_unconfigured");
  });

  it("rate-limits writes per address", async () => {
    const api = make(createMemoryStore(), {
      writeLimiter: createRateLimiter({ windowMs: 60_000, maxPerWindow: 1, maxPerInstancePerDay: 100, maxTrackedAddresses: 10 }),
    });
    const cookie = await signIn(api);
    expect((await api.createLayer(request("/api/layers", { method: "POST", body: { nameAr: "أ" }, cookie }))).status).toBe(201);
    expect((await api.createLayer(request("/api/layers", { method: "POST", body: { nameAr: "ب" }, cookie }))).status).toBe(429);
  });
});

describe("layers, documents and regions", () => {
  let api: LayersApi;
  let cookie: string;
  beforeEach(async () => {
    api = make();
    cookie = await signIn(api, "ريم");
  });

  async function createLayer(nameAr: string, documents: unknown[] = []) {
    const response = await api.createLayer(request("/api/layers", { method: "POST", body: { nameAr, documents }, cookie }));
    expect(response.status).toBe(201);
    return (await body(response)).authority;
  }

  async function createRegion(authorityId: string, ring = square(46.70, 24.70), extra: object = {}) {
    return api.createRegion(request("/api/regions", {
      method: "POST", cookie,
      body: { authorityId, nameAr: "نطاق", geometry: { type: "Polygon", coordinates: [ring] }, method: "traced-from-image", status: "partial", ...extra },
    }));
  }

  it("lists layers publicly with register suggestions, and records who created them", async () => {
    await createLayer("الهيئة الملكية لمدينة الرياض", [{ titleAr: "دليل", url: "https://www.rcrc.gov.sa/publications/" }]);
    const listed = await body(await api.listLayers());
    expect(listed.storage).toBe("memory");
    expect(listed.authorities[0]).toMatchObject({ nameAr: "الهيئة الملكية لمدينة الرياض", createdBy: "ريم", regionCount: 0 });
    expect(listed.suggestions.length).toBeGreaterThan(0);
    expect(listed.suggestions[0].documents[0]).toMatchObject({ registerId: expect.stringMatching(/^SRC-\d+$/) });
  });

  it("returns 400 with issues for invalid input and 409 for a duplicate layer", async () => {
    const bad = await api.createLayer(request("/api/layers", { method: "POST", body: { nameAr: "" }, cookie }));
    expect(bad.status).toBe(400);
    expect((await body(bad)).issues[0].path).toBe("nameAr");
    await createLayer("أمانة منطقة الرياض");
    expect((await api.createLayer(request("/api/layers", { method: "POST", body: { nameAr: "امانة منطقة الرياض" }, cookie }))).status).toBe(409);
  });

  it("adds documents to a layer and 404s for an unknown layer", async () => {
    const layer = await createLayer("جهة");
    const added = await api.addDocument(request(`/api/layers/${layer.id}/documents`, { method: "POST", body: { titleAr: "مستند" }, cookie }), layer.id);
    expect(added.status).toBe(201);
    expect((await body(added)).document).toMatchObject({ titleAr: "مستند", authorityId: layer.id, status: "partial" });
    expect((await api.addDocument(request("/api/layers/x/documents", { method: "POST", body: { titleAr: "م" }, cookie }), "x")).status).toBe(404);
  });

  it("creates, lists, updates and deletes regions", async () => {
    const layer = await createLayer("جهة");
    const created = await createRegion(layer.id);
    expect(created.status).toBe(201);
    const region = (await body(created)).region;
    expect(region).toMatchObject({ geometryPrecision: "approximate", version: 1, createdBy: "ريم" });

    const listed = await body(await api.listRegions(request(`/api/regions?authority=${layer.id}`)));
    expect(listed.regions.map(({ id }: { id: string }) => id)).toEqual([region.id]);

    const patch = (version: number) => api.updateRegion(request(`/api/regions/${region.id}`, {
      method: "PATCH", cookie, body: { version, nameAr: "معدّل" },
    }), region.id);
    const updated = await patch(1);
    expect(updated.status).toBe(200);
    expect((await body(updated)).region).toMatchObject({ nameAr: "معدّل", version: 2 });
    expect((await patch(1)).status).toBe(409);

    const removed = await api.deleteRegion(request(`/api/regions/${region.id}`, { method: "DELETE", cookie }), region.id);
    expect(removed.status).toBe(204);
    expect((await api.deleteRegion(request(`/api/regions/${region.id}`, { method: "DELETE", cookie }), region.id)).status).toBe(404);
  });

  it("refuses verified status and self-intersecting shapes", async () => {
    const layer = await createLayer("جهة");
    expect((await createRegion(layer.id, undefined, { status: "verified" })).status).toBe(400);
    const bowtie: [number, number][] = [[46.70, 24.70], [46.71, 24.71], [46.71, 24.70], [46.70, 24.71], [46.70, 24.70]];
    const response = await createRegion(layer.id, bowtie);
    expect(response.status).toBe(400);
    expect((await body(response)).message).toContain("self_intersecting");
  });

  it("answers which authorities cover a point, and validates the point", async () => {
    const rcrc = await createLayer("الهيئة الملكية لمدينة الرياض");
    const amana = await createLayer("أمانة منطقة الرياض");
    await createRegion(rcrc.id, square(46.70, 24.70));
    await createRegion(amana.id, square(46.705, 24.705));
    const both = await body(await api.authoritiesAt(request("/api/authorities-at?lon=46.707&lat=24.707")));
    expect(both.point).toEqual({ lon: 46.707, lat: 24.707 });
    expect(both.authorities.map(({ nameAr }: { nameAr: string }) => nameAr).sort())
      .toEqual(["أمانة منطقة الرياض", "الهيئة الملكية لمدينة الرياض"].sort());
    expect((await body(await api.authoritiesAt(request("/api/authorities-at?lon=46.9&lat=24.9")))).authorities).toEqual([]);
    expect((await api.authoritiesAt(request("/api/authorities-at?lon=abc&lat=24.7"))).status).toBe(400);
    expect((await api.authoritiesAt(request("/api/authorities-at?lat=24.7"))).status).toBe(400);
  });

  it("serves the public map as GeoJSON with authority names and colours", async () => {
    const layer = await createLayer("جهة");
    await createRegion(layer.id);
    const collection = await body(await api.mapRegions());
    expect(collection.type).toBe("FeatureCollection");
    expect(collection.features[0].properties).toMatchObject({ authorityNameAr: "جهة", color: layer.color, geometryPrecision: "approximate" });
    expect(collection.metadata).toMatchObject({ storage: "memory", authorities: [{ id: layer.id, regionCount: 1 }] });
  });
});

describe("a database that stops answering", () => {
  /** Every call waits forever, like a query written to a socket that died while the instance was frozen. */
  const hanging = (): LayerStore => new Proxy({} as LayerStore, {
    get: (_target, key) => (key === "kind" ? "postgres" : () => new Promise<never>(() => {})),
  });

  it("answers 503 within the time limit instead of hanging, and the next request gets a fresh pool", async () => {
    const stores = [hanging(), createMemoryStore()];
    const closed: number[] = [];
    const api = make(createTimeLimitedStore({
      open: () => {
        const index = closed.push(0) - 1;
        return { store: stores[index], close: () => void (closed[index] += 1) };
      },
      timeLimitMs: 50,
      log: () => {},
    }));

    const started = Date.now();
    const stuck = await api.listRegions(request("/api/regions"));
    expect(Date.now() - started).toBeLessThan(1_000);
    expect(stuck.status).toBe(503);
    expect(stuck.headers.get("cache-control")).toBe("no-store");
    expect(await body(stuck)).toMatchObject({ error: "unavailable" });
    expect(closed).toEqual([1]);

    const next = await api.listRegions(request("/api/regions"));
    expect(next.status).toBe(200);
    expect(await body(next)).toEqual({ storage: "postgres", regions: [] });
    expect(closed).toEqual([1, 0]);
  });

  it("answers a write with 503 too, and the agents' point lookup fails instead of hanging", async () => {
    const api = make(createTimeLimitedStore({ open: () => ({ store: hanging(), close: () => {} }), timeLimitMs: 30, log: () => {} }));
    const cookie = await signIn(api);
    const write = await api.createLayer(request("/api/layers", { method: "POST", body: { nameAr: "جهة" }, cookie }));
    expect(write.status).toBe(503);
    expect((await api.requirementsAt(request("/api/requirements-at?lon=46.7&lat=24.7"))).status).toBe(503);
  });
});

describe("reads without a database", () => {
  it("return empty, labelled results instead of failing", async () => {
    const api = make(null);
    expect(await body(await api.listLayers())).toMatchObject({ storage: "unconfigured", authorities: [] });
    expect(await body(await api.listRegions(request("/api/regions")))).toEqual({ storage: "unconfigured", regions: [] });
    expect(await body(await api.authoritiesAt(request("/api/authorities-at?lon=46.7&lat=24.7"))))
      .toMatchObject({ storage: "unconfigured", authorities: [] });
    expect((await body(await api.mapRegions())).features).toEqual([]);
  });

  it("never caches API responses", async () => {
    expect((await make().listLayers()).headers.get("cache-control")).toBe("no-store");
  });
});

describe("requirements at a point", () => {
  it("returns each covering region's documents with the requirement set behind them", async () => {
    const { requirementSetSummaries } = await import("@/lib/requirements/catalog");
    const t21 = requirementSetSummaries().find(({ documentId }) => documentId === "WH-T2.1-v4.0")!;
    const api = make();
    const cookie = await signIn(api);
    const created = await api.createLayer(request("/api/layers", {
      method: "POST", cookie,
      body: {
        nameAr: "الهيئة الملكية لمدينة الرياض",
        documents: [
          { titleAr: t21.title.slice(0, 200), registerId: t21.id },
          { titleAr: "مستند بلا بنود مستخرجة", url: "https://www.rcrc.gov.sa/publications/" },
        ],
      },
    }));
    const layer = (await body(created)).authority;
    const [withSet, plain] = layer.documents;
    await api.createRegion(request("/api/regions", {
      method: "POST", cookie,
      body: {
        authorityId: layer.id, nameAr: "نطاق المزارع (تجربة)", geometry: { type: "Polygon", coordinates: [square(46.70, 24.70)] },
        method: "traced-from-image", status: "demo", documentIds: [withSet.id, plain.id],
      },
    }));

    const result = await body(await api.requirementsAt(request("/api/requirements-at?lon=46.705&lat=24.705")));
    expect(result.note).toContain("مرشّحة");
    expect(result.authorities).toHaveLength(1);
    const [region] = result.authorities[0].regions;
    expect(region).toMatchObject({ nameAr: "نطاق المزارع (تجربة)", status: "demo", geometryPrecision: "approximate" });
    expect(region.documents).toHaveLength(2);
    expect(region.documents[0].requirementSet).toMatchObject({
      id: t21.id, documentId: "WH-T2.1-v4.0", code: "T2.1", humanReviewed: false,
      counts: { requirements: t21.counts.requirements },
    });
    expect(region.documents[0].requirementSet.requirements).toBeUndefined();
    expect(region.documents[1].requirementSet).toBeNull();
  });

  it("is empty outside every region, rejects a bad point, and works without a database", async () => {
    const api = make();
    expect((await body(await api.requirementsAt(request("/api/requirements-at?lon=46.9&lat=24.9")))).authorities).toEqual([]);
    expect((await api.requirementsAt(request("/api/requirements-at?lon=x&lat=1"))).status).toBe(400);
    expect(await body(await make(null).requirementsAt(request("/api/requirements-at?lon=46.7&lat=24.7"))))
      .toMatchObject({ storage: "unconfigured", authorities: [] });
  });
});
