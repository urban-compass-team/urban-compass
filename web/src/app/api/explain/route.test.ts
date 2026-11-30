import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { demoAgentContext, demoParcelPoint, demoParcels, makeDemoParcel, NO_SCOPES_GAP, pointAgentContext } from "@/data/spatialIdentityDemo";
import { requirementSetSummaries } from "@/lib/requirements/catalog";
import { authorityInputSchema, regionInputSchema } from "@/lib/layers/model";
import { createMemoryStore } from "@/server/layers/memoryStore";
import { setLayersStoreForTests } from "@/server/layers/runtime";
import type { LayerStore } from "@/server/layers/store";
import { TEST_SCENARIO } from "@/test/demoScenario";

vi.mock("server-only", () => ({}));

const { deterministicAnswer, POST, resetExplainGuardsForTests } = await import("./route");

function post(body: unknown, ip = "203.0.113.7") {
  return POST(
    new Request("http://localhost/api/explain", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-forwarded-for": ip },
      body: JSON.stringify(body),
    }),
  );
}

const question = { activity: "residential", question: "ما الاشتراطات المعروضة؟" };

beforeEach(() => {
  resetExplainGuardsForTests();
  setLayersStoreForTests(null);
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("POST /api/explain", () => {
  it("rejects malformed and oversized questions", async () => {
    expect((await post({})).status).toBe(400);
    expect((await post({ activity: "mall", question: "؟" })).status).toBe(400);
    expect((await post({ ...question, question: "س".repeat(301) })).status).toBe(400);
    expect((await post({ ...question, extra: true })).status).toBe(400);
  });

  it("answers about the synthetic parcel named in the request, and rejects one that does not exist", async () => {
    vi.stubEnv("DEEPSEEK_API_KEY", "");
    const response = await post({ ...question, parcelId: "DEMO-P007" });
    expect(response.status).toBe(200);
    expect((await response.json()).answer).toContain("DEMO-P007");
    expect((await post({ ...question, parcelId: "DEMO-P999" })).status).toBe(400);
    expect((await post({ ...question, parcelId: "193" })).status).toBe(400);
  });

  it("answers deterministically when no DeepSeek key is configured", async () => {
    vi.stubEnv("DEEPSEEK_API_KEY", "");
    const response = await post(question);
    expect(response.status).toBe(200);
    const payload = await response.json();
    expect(payload.source).toBe("deterministic");
    expect(payload.answer).toContain("DEMO-P001");
    expect(payload.answer).toContain("توضيحية");
    // Production has no scopes since 28 Nov: say so instead of "inside 0 scopes".
    expect(payload.answer).toContain("لا توجد حاليًا نطاقات");
    expect(payload.answer).not.toContain("داخل 0");
  });

  it("calls DeepSeek server-side with the synthetic context only", async () => {
    vi.stubEnv("DEEPSEEK_API_KEY", "sk-test-123");
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ choices: [{ message: { content: "شرح من النموذج" } }] }), {
        status: 200,
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const payload = await (await post(question)).json();
    expect(payload).toEqual({ answer: "شرح من النموذج", source: "model" });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.deepseek.com/chat/completions");
    expect(init.headers.Authorization).toBe("Bearer sk-test-123");
    const body = JSON.parse(init.body);
    expect(body.model).toBe("deepseek-chat");
    expect(body.max_tokens).toBeLessThanOrEqual(600);
    expect(body.messages[1].content).toContain("سؤال الزائر");
    expect(body.messages[1].content).toContain("DEMO-P001");
    expect(body.messages[0].content).toContain("توضيح");
  });

  it("falls back to the deterministic answer when the upstream call fails", async () => {
    vi.stubEnv("DEEPSEEK_API_KEY", "sk-test-123");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network down")));
    const payload = await (await post(question)).json();
    expect(payload.source).toBe("deterministic");
    expect(payload.answer).toContain("DEMO-P001");
  });

  it("rate-limits repeated requests from one address", async () => {
    vi.stubEnv("DEEPSEEK_API_KEY", "");
    for (let i = 0; i < 5; i += 1) {
      expect((await post(question)).status).toBe(200);
    }
    expect((await post(question)).status).toBe(429);
    // A different address is still served.
    expect((await post(question, "198.51.100.9")).status).toBe(200);
  });

  it("re-derives the point server-side; with no scopes on the map every point is uncovered", async () => {
    vi.stubEnv("DEEPSEEK_API_KEY", "");
    const centre = await (
      await post({ ...question, location: { lat: 24.7136, lon: 46.6753 } })
    ).json();
    expect(centre.source).toBe("deterministic");
    expect(centre.answer).toContain("خارج تغطية");
    expect(centre.answer).toContain("أُزيلت الحدود التوضيحية السابقة");
    expect((await post({ ...question, location: { lat: 999, lon: 0 } })).status).toBe(400);
  });

  it("keys the limit on the last forwarded address, ignoring spoofable prefixes", async () => {
    vi.stubEnv("DEEPSEEK_API_KEY", "");
    for (let i = 0; i < 5; i += 1) {
      expect((await post(question, `10.9.9.${i}, 203.0.113.50`)).status).toBe(200);
    }
    // A fresh random prefix must NOT buy a fresh rate-limit bucket.
    expect((await post(question, "10.1.2.3, 203.0.113.50")).status).toBe(429);
  });
});

describe("deterministicAnswer on the TEST-ONLY legacy scenario", () => {
  it("lists a covered point's scopes with their candidate official documents", () => {
    const answer = deterministicAnswer(pointAgentContext("residential", 24.7136, 46.6753, TEST_SCENARIO));
    expect(answer).toContain("المحور التجاري المركزي");
    expect(answer).toContain("https://www.rcrc.gov.sa");
    expect(answer).toContain("توضيحية");
  });

  it("lists no clauses for a parcel that is not classified residential, and says why", () => {
    const commercial = { ...TEST_SCENARIO, parcel: makeDemoParcel(TEST_SCENARIO.parcel.geometry, "DEMO-P001", "تجاري"), facts: {} };
    const answer = deterministicAnswer(demoAgentContext("residential", commercial));
    expect(answer).toContain("تقع بالكامل داخل");
    expect(answer).not.toContain("اشتراطات توضيحية مرشّحة");
    expect(answer).not.toContain("ص12");
    expect(answer).toContain("متاح حاليًا للقطع المصنّفة سكنية فقط");
  });

  it("states inside and partial scopes for the parcel and its candidate clauses", () => {
    const answer = deterministicAnswer(demoAgentContext("residential", TEST_SCENARIO));
    expect(answer).toContain("تقع بالكامل داخل");
    expect(answer).toContain("تتقاطع جزئيًا");
    expect(answer).toContain("ص12");
  });
});

describe("authority layers in the explain agent", () => {
  const t21 = requirementSetSummaries().find(({ documentId }) => documentId === "WH-T2.1-v4.0")!;
  const ring: [number, number][] = [[46.66, 24.69], [46.70, 24.69], [46.70, 24.73], [46.66, 24.73], [46.66, 24.69]];
  const inside = { ...question, location: { lon: 46.68, lat: 24.71 } };

  async function storeWithZone(zone: [number, number][] = ring): Promise<LayerStore> {
    const store = createMemoryStore();
    const layer = await store.createAuthority(authorityInputSchema.parse({
      nameAr: "الهيئة الملكية لمدينة الرياض", documents: [{ titleAr: t21.title.slice(0, 200), registerId: t21.id }],
    }), "اختبار");
    await store.createRegion(regionInputSchema.parse({
      authorityId: layer.id, nameAr: "مقطع المزارع (تجربة)", geometry: { type: "Polygon", coordinates: [zone] },
      method: "drawn-on-basemap", status: "demo", documentIds: [layer.documents[0].id],
    }), "اختبار");
    return store;
  }

  it("lists the requirement set behind a covering zone in the deterministic answer", async () => {
    vi.stubEnv("DEEPSEEK_API_KEY", "");
    setLayersStoreForTests(await storeWithZone());
    const { answer, source } = await (await post(inside)).json();
    expect(source).toBe("deterministic");
    expect(answer).toContain("داخل نطاقات مرسومة لجهات");
    expect(answer).toContain("مقطع المزارع (تجربة)");
    expect(answer).toContain(`T2.1: ${t21.title}`);
    expect(answer).toContain(`/requirements/${t21.id}`);
    expect(answer).toContain("مرشّحة فقط");
  });

  it("sends the layers, with cited sample requirements, to the model", async () => {
    vi.stubEnv("DEEPSEEK_API_KEY", "test-key");
    setLayersStoreForTests(await storeWithZone());
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ choices: [{ message: { content: "إجابة" } }] }));
    vi.stubGlobal("fetch", fetchMock);
    await post(inside);
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.messages[0].content).toContain("authorityLayers");
    const sent = JSON.parse(body.messages[1].content.split("البيانات (JSON):\n")[1].split("\n\nسؤال الزائر")[0]);
    const set = sent.authorityLayers.authorities[0].regions[0].documents[0].requirementSet;
    expect(set).toMatchObject({ id: t21.id, code: "T2.1", link: `/requirements/${t21.id}` });
    expect(set.sampleRequirements.length).toBeGreaterThan(0);
    expect(set.sampleRequirements[0]).toMatchObject({ id: expect.stringMatching(/^T21-/), evidenceStatus: "partial" });
  });

  it("gives the chat's parcel question the zone requirements that match it", async () => {
    vi.stubEnv("DEEPSEEK_API_KEY", "test-key");
    const { lon, lat } = demoParcelPoint(demoParcels()[0]);
    const d = 0.01;
    setLayersStoreForTests(await storeWithZone([[lon - d, lat - d], [lon + d, lat - d], [lon + d, lat + d], [lon - d, lat + d], [lon - d, lat - d]]));
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ choices: [{ message: { content: "إجابة" } }] }));
    vi.stubGlobal("fetch", fetchMock);
    await post({ activity: "residential", question: "كم عدد المواقف المطلوبة؟", parcelId: demoParcels()[0].id });
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    const sent = JSON.parse(body.messages[1].content.split("البيانات (JSON):\n")[1].split("\n\nسؤال الزائر")[0]);
    expect(sent.parcel.id).toBe(demoParcels()[0].id);
    expect(sent.authorityLayers.focus.categoriesAr).toEqual(["المواقف"]);
    expect(sent.authorityLayers.authorities[0].regions[0].documents[0].requirementSet.sampleRequirements[0].category).toBe("parking");
    expect(sent.gaps).not.toContain(NO_SCOPES_GAP);
  });

  it("keeps the old answer outside every zone and survives a failing store", async () => {
    vi.stubEnv("DEEPSEEK_API_KEY", "");
    setLayersStoreForTests(await storeWithZone());
    const outside = await (await post({ ...question, location: { lon: 46.9, lat: 24.9 } })).json();
    expect(outside.answer).toContain("النقطة المختارة خارج تغطية البيانات الحالية.");
    const broken = { ...createMemoryStore(), authoritiesAt: async () => { throw new Error("db down"); } } as LayerStore;
    setLayersStoreForTests(broken);
    const response = await post(inside);
    expect(response.status).toBe(200);
    expect((await response.json()).answer).toContain("خارج تغطية البيانات الحالية");
  });
});
