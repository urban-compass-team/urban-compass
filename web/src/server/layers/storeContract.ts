/**
 * Behavioural contract for every LayerStore implementation. Each store's test
 * file calls `describeLayerStoreContract` with a factory that returns a fresh,
 * EMPTY store; the same expectations then hold for memory and Postgres.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { authorityInputSchema, documentInputSchema, regionInputSchema, type RegionInput } from "@/lib/layers/model";
import { authoritiesAt } from "@/lib/layers/spatial";
import { LayerStoreError, type LayerStore } from "./store";

const box = (lon: number, lat: number, size = 0.01): [number, number][] => [
  [lon, lat], [lon + size, lat], [lon + size, lat + size], [lon, lat + size], [lon, lat],
];

const authority = (nameAr: string, documents: unknown[] = []) => authorityInputSchema.parse({ nameAr, documents });

function regionInput(authorityId: string, ring = box(46.70, 24.70), extra: Partial<RegionInput> = {}): RegionInput {
  return regionInputSchema.parse({
    authorityId,
    nameAr: "نطاق",
    geometry: { type: "Polygon", coordinates: [ring] },
    method: "drawn-on-basemap",
    status: "partial",
    ...extra,
  });
}

async function expectCode(promise: Promise<unknown>, code: LayerStoreError["code"]) {
  await expect(promise).rejects.toBeInstanceOf(LayerStoreError);
  await expect(promise).rejects.toMatchObject({ code });
}

export function describeLayerStoreContract(name: string, makeStore: () => Promise<LayerStore>) {
  describe(`LayerStore contract: ${name}`, () => {
    let store: LayerStore;
    beforeEach(async () => {
      store = await makeStore();
    });

    it("starts empty", async () => {
      expect(await store.listAuthorities()).toEqual([]);
      expect(await store.listRegions()).toEqual([]);
    });

    describe("authorities", () => {
      it("creates a layer with its documents, an id, a colour and audit fields", async () => {
        const created = await store.createAuthority(
          authority("الهيئة الملكية لمدينة الرياض", [{ titleAr: "دليل المحور", url: "https://www.rcrc.gov.sa/publications/", registerId: "SRC-02" }]),
          "خالد",
        );
        expect(created).toMatchObject({ nameAr: "الهيئة الملكية لمدينة الرياض", regionCount: 0, createdBy: "خالد" });
        expect(created.id).toBeTruthy();
        expect(created.color).toMatch(/^#[0-9a-f]{6}$/i);
        expect(created.documents).toHaveLength(1);
        expect(created.documents[0]).toMatchObject({
          titleAr: "دليل المحور", authorityId: created.id, status: "partial", registerId: "SRC-02", createdBy: "خالد",
        });
        expect(Date.parse(created.createdAt)).not.toBeNaN();
        expect(await store.listAuthorities()).toEqual([created]);
      });

      it("gives each new layer a different colour unless one is chosen", async () => {
        const first = await store.createAuthority(authority("جهة أ"), "t");
        const second = await store.createAuthority(authority("جهة ب"), "t");
        expect(second.color).not.toBe(first.color);
        const chosen = await store.createAuthority(authorityInputSchema.parse({ nameAr: "جهة ج", color: "#123456" }), "t");
        expect(chosen.color).toBe("#123456");
      });

      it("refuses a second layer for the same authority, however it is spelled", async () => {
        await store.createAuthority(authority("أمانة منطقة الرياض"), "t");
        await expectCode(store.createAuthority(authority("  امانة  منطقة الرياض "), "t"), "duplicate");
      });

      it("adds a document reference to an existing layer only", async () => {
        const created = await store.createAuthority(authority("جهة"), "t");
        const document = await store.addDocument(created.id, documentInputSchema.parse({ titleAr: "مستند", edition: "1446" }), "ريم");
        expect(document).toMatchObject({ authorityId: created.id, titleAr: "مستند", edition: "1446", createdBy: "ريم" });
        expect((await store.listAuthorities())[0].documents.map(({ id }) => id)).toEqual([document.id]);
        await expectCode(store.addDocument("00000000-0000-4000-8000-000000000000", documentInputSchema.parse({ titleAr: "x" }), "t"), "not_found");
      });

      it("never stores an editor-entered document as verified", async () => {
        const created = await store.createAuthority(authority("جهة"), "t");
        const tampered = { ...documentInputSchema.parse({ titleAr: "x" }), status: "verified" as never };
        await expectCode(store.addDocument(created.id, tampered, "t"), "invalid");
      });
    });

    describe("regions", () => {
      it("creates an approximate region with area, version 1 and audit fields", async () => {
        const layer = await store.createAuthority(authority("جهة"), "t");
        const region = await store.createRegion(regionInput(layer.id), "نوره");
        expect(region).toMatchObject({
          authorityId: layer.id, nameAr: "نطاق", status: "partial", method: "drawn-on-basemap",
          geometryPrecision: "approximate", version: 1, createdBy: "نوره", updatedBy: "نوره",
        });
        expect(region.geometry.coordinates[0]).toEqual(box(46.70, 24.70));
        // ~1.0 km × ~1.1 km in Riyadh.
        expect(region.areaM2).toBeGreaterThan(1_000_000);
        expect(region.areaM2).toBeLessThan(1_300_000);
        expect(await store.getRegion(region.id)).toEqual(region);
        expect((await store.listAuthorities())[0].regionCount).toBe(1);
      });

      it("rejects an unknown authority, bad geometry, a verified status and another layer's documents", async () => {
        const layer = await store.createAuthority(authority("جهة"), "t");
        const other = await store.createAuthority(authority("جهة أخرى", [{ titleAr: "مستند آخر" }]), "t");
        await expectCode(store.createRegion(regionInput("00000000-0000-4000-8000-000000000000"), "t"), "not_found");
        const bowtie: [number, number][] = [[46.70, 24.70], [46.71, 24.71], [46.71, 24.70], [46.70, 24.71], [46.70, 24.70]];
        await expectCode(store.createRegion(regionInput(layer.id, bowtie), "t"), "invalid");
        await expectCode(store.createRegion({ ...regionInput(layer.id), status: "verified" as never }, "t"), "invalid");
        await expectCode(store.createRegion(regionInput(layer.id, undefined, { documentIds: [other.documents[0].id] }), "t"), "invalid");
      });

      it("links a region to its own layer's documents", async () => {
        const layer = await store.createAuthority(authority("جهة", [{ titleAr: "أ" }, { titleAr: "ب" }]), "t");
        const ids = layer.documents.map(({ id }) => id);
        const region = await store.createRegion(regionInput(layer.id, undefined, { documentIds: [ids[1]] }), "t");
        expect(region.documentIds).toEqual([ids[1]]);
      });

      it("filters regions by authority, in creation order", async () => {
        const a = await store.createAuthority(authority("أ"), "t");
        const b = await store.createAuthority(authority("ب"), "t");
        const r1 = await store.createRegion(regionInput(a.id), "t");
        const r2 = await store.createRegion(regionInput(b.id, box(46.72, 24.72)), "t");
        const r3 = await store.createRegion(regionInput(a.id, box(46.74, 24.74)), "t");
        expect((await store.listRegions()).map(({ id }) => id)).toEqual([r1.id, r2.id, r3.id]);
        expect((await store.listRegions({ authorityId: a.id })).map(({ id }) => id)).toEqual([r1.id, r3.id]);
      });

      it("updates with optimistic concurrency and bumps the version", async () => {
        const layer = await store.createAuthority(authority("جهة"), "t");
        const region = await store.createRegion(regionInput(layer.id), "t");
        const moved = box(46.71, 24.71);
        const updated = await store.updateRegion(region.id, {
          version: 1, nameAr: "اسم جديد", geometry: { type: "Polygon", coordinates: [moved] },
        }, "سارة");
        expect(updated).toMatchObject({ nameAr: "اسم جديد", version: 2, updatedBy: "سارة", createdBy: "t" });
        expect(updated.geometry.coordinates[0]).toEqual(moved);
        await expectCode(store.updateRegion(region.id, { version: 1, nameAr: "قديم" }, "t"), "conflict");
        await expectCode(store.updateRegion("00000000-0000-4000-8000-000000000000", { version: 1 }, "t"), "not_found");
        const bowtie: [number, number][] = [[46.70, 24.70], [46.71, 24.71], [46.71, 24.70], [46.70, 24.71], [46.70, 24.70]];
        await expectCode(store.updateRegion(region.id, { version: 2, geometry: { type: "Polygon", coordinates: [bowtie] } }, "t"), "invalid");
        expect((await store.getRegion(region.id))?.version).toBe(2);
      });

      it("deletes a region", async () => {
        const layer = await store.createAuthority(authority("جهة"), "t");
        const region = await store.createRegion(regionInput(layer.id), "t");
        await store.deleteRegion(region.id);
        expect(await store.getRegion(region.id)).toBeNull();
        expect((await store.listAuthorities())[0].regionCount).toBe(0);
        await expectCode(store.deleteRegion(region.id), "not_found");
      });

      it("returns copies, so callers cannot change stored data by mutation", async () => {
        const layer = await store.createAuthority(authority("جهة"), "t");
        const region = await store.createRegion(regionInput(layer.id), "t");
        region.nameAr = "تغيير خارجي";
        region.geometry.coordinates[0][0][0] = 0;
        expect((await store.getRegion(region.id))?.nameAr).toBe("نطاق");
        expect((await store.getRegion(region.id))?.geometry.coordinates[0][0][0]).toBe(46.70);
      });
    });

    describe("authoritiesAt", () => {
      it("matches the shared spatial function for inside, overlapping and outside points", async () => {
        const rcrc = await store.createAuthority(authority("الهيئة الملكية لمدينة الرياض"), "t");
        const amana = await store.createAuthority(authority("أمانة منطقة الرياض"), "t");
        await store.createRegion(regionInput(rcrc.id, box(46.70, 24.70), { nameAr: "المحور" }), "t");
        await store.createRegion(regionInput(amana.id, box(46.705, 24.705), { nameAr: "قطاع الوسط" }), "t");
        await store.createRegion(regionInput(rcrc.id, box(46.706, 24.706, 0.002), { nameAr: "داخلي" }), "t");
        const [authorities, regions] = await Promise.all([store.listAuthorities(), store.listRegions()]);
        for (const point of [[46.707, 24.707], [46.702, 24.702], [46.712, 24.712], [46.80, 24.80]] as [number, number][]) {
          expect(await store.authoritiesAt(point)).toEqual(authoritiesAt(point, regions, authorities));
        }
        expect((await store.authoritiesAt([46.707, 24.707])).map(({ authorityId }) => authorityId).sort())
          .toEqual([amana.id, rcrc.id].sort());
      });
    });
  });
}
