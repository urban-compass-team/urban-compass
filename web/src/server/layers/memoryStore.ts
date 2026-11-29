/**
 * In-memory LayerStore: used by the tests and for local development without a
 * database. Data lives in one server process and is lost on restart, so the
 * store factory never uses it in production.
 */
import {
  authorityNameKey,
  nextLayerColor,
  regionAreaM2,
  type Authority,
  type DocumentInput,
  type DocumentRef,
  type Region,
} from "@/lib/layers/model";
import { authoritiesAt } from "@/lib/layers/spatial";
import { assertDocumentStatus, assertRegionRules, LayerStoreError, type LayerStore } from "./store";

type Options = { now?: () => Date; newId?: () => string };

export function createMemoryStore({ now = () => new Date(), newId = () => crypto.randomUUID() }: Options = {}): LayerStore {
  const authorities = new Map<string, Omit<Authority, "documents" | "regionCount">>();
  const documents = new Map<string, DocumentRef>();
  const regions = new Map<string, Region>();

  const stamp = () => now().toISOString();
  const copy = <T>(value: T): T => structuredClone(value);

  function withRelations(base: Omit<Authority, "documents" | "regionCount">): Authority {
    return {
      ...base,
      documents: [...documents.values()].filter(({ authorityId }) => authorityId === base.id),
      regionCount: [...regions.values()].filter(({ authorityId }) => authorityId === base.id).length,
    };
  }

  function makeDocument(authorityId: string, input: DocumentInput, actor: string): DocumentRef {
    assertDocumentStatus(input.status);
    return { ...input, id: newId(), authorityId, createdBy: actor, createdAt: stamp() };
  }

  function assertDocumentsBelong(authorityId: string, ids: readonly string[]) {
    for (const id of ids) {
      if (documents.get(id)?.authorityId !== authorityId) {
        throw new LayerStoreError("invalid", `document ${id} does not belong to this authority`);
      }
    }
  }

  return {
    kind: "memory",

    async listAuthorities() {
      return copy([...authorities.values()].map(withRelations));
    },

    async createAuthority(input, actor) {
      const key = authorityNameKey(input.nameAr);
      if ([...authorities.values()].some(({ nameAr }) => authorityNameKey(nameAr) === key)) {
        throw new LayerStoreError("duplicate", "an authority layer with this name already exists");
      }
      input.documents.forEach(({ status }) => assertDocumentStatus(status));
      const at = stamp();
      const base = {
        id: newId(),
        nameAr: input.nameAr,
        color: input.color ?? nextLayerColor([...authorities.values()].map(({ color }) => color)),
        createdBy: actor,
        createdAt: at,
        updatedAt: at,
      };
      authorities.set(base.id, base);
      for (const document of input.documents) {
        const created = makeDocument(base.id, document, actor);
        documents.set(created.id, created);
      }
      return copy(withRelations(base));
    },

    async addDocument(authorityId, input, actor) {
      if (!authorities.has(authorityId)) throw new LayerStoreError("not_found", "authority not found");
      const created = makeDocument(authorityId, input, actor);
      documents.set(created.id, created);
      return copy(created);
    },

    async listRegions(filter = {}) {
      return copy([...regions.values()].filter(({ authorityId }) => !filter.authorityId || authorityId === filter.authorityId));
    },

    async getRegion(id) {
      const region = regions.get(id);
      return region ? copy(region) : null;
    },

    async createRegion(input, actor) {
      if (!authorities.has(input.authorityId)) throw new LayerStoreError("not_found", "authority not found");
      assertRegionRules(input);
      assertDocumentsBelong(input.authorityId, input.documentIds);
      const at = stamp();
      const region: Region = {
        ...copy(input),
        id: newId(),
        geometryPrecision: "approximate",
        areaM2: regionAreaM2(input.geometry),
        version: 1,
        createdBy: actor,
        createdAt: at,
        updatedBy: actor,
        updatedAt: at,
      };
      regions.set(region.id, region);
      return copy(region);
    },

    async updateRegion(id, patch, actor) {
      const current = regions.get(id);
      if (!current) throw new LayerStoreError("not_found", "region not found");
      if (current.version !== patch.version) throw new LayerStoreError("conflict", "region was changed by someone else");
      const defined = Object.fromEntries(Object.entries(patch)
        .filter(([key, value]) => key !== "version" && value !== undefined)) as Partial<Region>;
      assertRegionRules(defined);
      if (defined.documentIds) assertDocumentsBelong(current.authorityId, defined.documentIds);
      const next: Region = {
        ...current,
        ...copy(defined),
        areaM2: defined.geometry ? regionAreaM2(defined.geometry) : current.areaM2,
        version: current.version + 1,
        updatedBy: actor,
        updatedAt: stamp(),
      };
      regions.set(id, next);
      return copy(next);
    },

    async deleteRegion(id) {
      if (!regions.delete(id)) throw new LayerStoreError("not_found", "region not found");
    },

    async authoritiesAt(point) {
      return authoritiesAt(point, [...regions.values()], [...authorities.values()].map(withRelations));
    },
  };
}
