/**
 * Wiring test: every authority-layers route file forwards to the right API
 * handler, including awaited path params. Behaviour itself is tested in
 * src/server/layers/api.test.ts.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/server", async (importOriginal) => ({
  ...await importOriginal<typeof import("next/server")>(),
  connection: async () => {},
}));

const { createEditorAuth } = await import("@/server/auth/editorSession");
const { createRateLimiter } = await import("@/server/rateLimit");
const { createLayersApi } = await import("@/server/layers/api");
const { createMemoryStore } = await import("@/server/layers/memoryStore");
const { setLayersApiForTests } = await import("@/server/layers/runtime");
const layers = await import("./route");
const documents = await import("./[authorityId]/documents/route");
const regions = await import("../regions/route");
const region = await import("../regions/[regionId]/route");
const authoritiesAt = await import("../authorities-at/route");
const mapRegions = await import("../map/authority-regions/route");
const session = await import("../editor/session/route");

const PASSCODE = "wiring passcode 1234";
const limiter = () => createRateLimiter({ windowMs: 60_000, maxPerWindow: 100, maxPerInstancePerDay: 1_000, maxTrackedAddresses: 10 });
const params = <T,>(value: T) => ({ params: Promise.resolve(value) });
const post = (path: string, body: unknown, cookie = "", method = "POST") =>
  new Request(`https://uc.test${path}`, { method, headers: { "content-type": "application/json", cookie }, body: JSON.stringify(body) });

beforeAll(() => {
  setLayersApiForTests(createLayersApi({
    store: createMemoryStore(),
    auth: createEditorAuth({ passcode: PASSCODE, secret: "w".repeat(40), secure: true }),
    loginLimiter: limiter(),
    writeLimiter: limiter(),
  }));
});
afterAll(() => setLayersApiForTests(null));

describe("authority-layers routes", () => {
  it("run a full editor round trip through the route files", async () => {
    const signIn = await session.POST(post("/api/editor/session", { name: "خالد", passcode: PASSCODE }));
    expect(signIn.status).toBe(200);
    const cookie = signIn.headers.get("set-cookie")!.split(";")[0];
    expect((await (await session.GET(new Request("https://uc.test/api/editor/session", { headers: { cookie } }))).json()).editor)
      .toEqual({ name: "خالد" });

    const layer = (await (await layers.POST(post("/api/layers", { nameAr: "جهة" }, cookie))).json()).authority;
    expect((await documents.POST(post(`/api/layers/${layer.id}/documents`, { titleAr: "مستند" }, cookie), params({ authorityId: layer.id }))).status)
      .toBe(201);

    const ring = [[46.70, 24.70], [46.71, 24.70], [46.71, 24.71], [46.70, 24.71], [46.70, 24.70]];
    const created = await regions.POST(post("/api/regions", {
      authorityId: layer.id, nameAr: "نطاق", geometry: { type: "Polygon", coordinates: [ring] }, method: "drawn-on-basemap", status: "partial",
    }, cookie));
    const { id } = (await created.json()).region;
    expect((await region.PATCH(post(`/api/regions/${id}`, { version: 1, nameAr: "ب" }, cookie, "PATCH"), params({ regionId: id }))).status).toBe(200);

    expect((await (await layers.GET()).json()).authorities[0]).toMatchObject({ id: layer.id, regionCount: 1 });
    expect((await (await regions.GET(new Request("https://uc.test/api/regions"))).json()).regions).toHaveLength(1);
    expect((await (await authoritiesAt.GET(new Request("https://uc.test/api/authorities-at?lon=46.705&lat=24.705"))).json()).authorities[0].nameAr)
      .toBe("جهة");
    expect((await (await mapRegions.GET()).json()).features).toHaveLength(1);

    expect((await region.DELETE(new Request(`https://uc.test/api/regions/${id}`, { method: "DELETE", headers: { cookie } }), params({ regionId: id }))).status)
      .toBe(204);
    expect((await session.DELETE()).headers.get("set-cookie")).toMatch(/Max-Age=0/);
  });
});
