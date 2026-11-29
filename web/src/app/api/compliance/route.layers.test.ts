/**
 * The compliance agent and authority layers: candidate requirement sets at the
 * parcel's reference point travel BESIDE the grounded answer, never inside it.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import card from "@/data/fixtures/parcel-001.json";
import { authorityInputSchema, regionInputSchema } from "@/lib/layers/model";
import { requirementSetSummaries } from "@/lib/requirements/catalog";
import { createMemoryStore } from "@/server/layers/memoryStore";
import { setLayersStoreForTests } from "@/server/layers/runtime";
import type { LayerStore } from "@/server/layers/store";

vi.mock("server-only", () => ({}));
vi.mock("@/server/agents/model", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/server/agents/model")>(),
  configuredFragmentModel: () => undefined,
}));

const { POST } = await import("./route");

const input = { planNumber: "3164", parcelNumber: "193", question: "ما الارتدادات المذكورة في دليل الفلل الكبيرة؟" };
const submit = () => POST(new Request("http://localhost/api/compliance", { method: "POST", body: JSON.stringify(input) }));

const { longitude, latitude } = card.referencePoint!;
const around = (d: number): [number, number][] => [
  [longitude - d, latitude - d], [longitude + d, latitude - d], [longitude + d, latitude + d], [longitude - d, latitude + d], [longitude - d, latitude - d],
];
const t31 = requirementSetSummaries().find(({ documentId }) => documentId === "WH-T3.1-v4.0")!;

async function storeWithZoneAroundParcel(): Promise<LayerStore> {
  const store = createMemoryStore();
  const layer = await store.createAuthority(authorityInputSchema.parse({
    nameAr: "الهيئة الملكية لمدينة الرياض", documents: [{ titleAr: t31.title.slice(0, 200), registerId: t31.id }],
  }), "اختبار");
  await store.createRegion(regionInputSchema.parse({
    authorityId: layer.id, nameAr: "مقطع الفلل الكبيرة (تجربة)", geometry: { type: "Polygon", coordinates: [around(0.002)] },
    method: "drawn-on-basemap", status: "demo", documentIds: [layer.documents[0].id],
  }), "اختبار");
  return store;
}

afterEach(() => setLayersStoreForTests(undefined));

describe("compliance agent with authority layers", () => {
  it("returns the candidate requirement sets at the parcel beside an unchanged grounded answer", async () => {
    setLayersStoreForTests(createMemoryStore());
    const plain = await (await submit()).json();
    expect(plain.authorityLayers).toMatchObject({ authorities: [] });

    setLayersStoreForTests(await storeWithZoneAroundParcel());
    const withLayers = await (await submit()).json();
    expect(withLayers.answerAr).toBe(plain.answerAr);
    expect(withLayers.citations).toEqual(plain.citations);
    const set = withLayers.authorityLayers.authorities[0].regions[0].documents[0].requirementSet;
    expect(set).toMatchObject({ id: t31.id, code: "T3.1", link: `/requirements/${t31.id}`, humanReviewed: false });
    expect(set.sampleRequirements.length).toBeGreaterThan(0);
    expect(withLayers.authorityLayers.note).toContain("مرشّحة");
  });

  it("answers normally with null layers when the store fails or is not configured", async () => {
    setLayersStoreForTests({ ...createMemoryStore(), authoritiesAt: async () => { throw new Error("db down"); } } as LayerStore);
    const failed = await submit();
    expect(failed.status).toBe(200);
    expect((await failed.json()).authorityLayers).toBeNull();

    setLayersStoreForTests(null);
    expect((await (await submit()).json()).authorityLayers).toMatchObject({ authorities: [] });
  });
});
