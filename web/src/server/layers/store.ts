/**
 * Storage boundary for authority layers. Routes and UI depend on this
 * interface only; `memoryStore` (tests, local development) and `postgresStore`
 * (Supabase Postgres + PostGIS) implement it, and `storeContract.ts` runs the
 * same behavioural tests against both.
 */
import {
  EDITOR_STATUSES,
  validateRegionGeometry,
  type Authority,
  type AuthorityHit,
  type AuthorityInput,
  type DocumentInput,
  type DocumentRef,
  type Position,
  type Region,
  type RegionInput,
  type RegionPatch,
  type RegionPolygon,
} from "@/lib/layers/model";

/** `unavailable`: the database did not answer in time (see timeLimitedStore.ts). */
export type LayerStoreErrorCode = "not_found" | "duplicate" | "conflict" | "invalid" | "unavailable";

export class LayerStoreError extends Error {
  constructor(readonly code: LayerStoreErrorCode, message: string) {
    super(message);
    this.name = "LayerStoreError";
  }
}

export interface LayerStore {
  readonly kind: "memory" | "postgres";
  /** Authorities in creation order, each with its documents and region count. */
  listAuthorities(): Promise<Authority[]>;
  createAuthority(input: AuthorityInput, actor: string): Promise<Authority>;
  addDocument(authorityId: string, input: DocumentInput, actor: string): Promise<DocumentRef>;
  /** Regions in creation order. */
  listRegions(filter?: { authorityId?: string }): Promise<Region[]>;
  getRegion(id: string): Promise<Region | null>;
  createRegion(input: RegionInput, actor: string): Promise<Region>;
  /** Fails with `conflict` when `patch.version` is not the stored version. */
  updateRegion(id: string, patch: RegionPatch, actor: string): Promise<Region>;
  deleteRegion(id: string): Promise<void>;
  /** Authorities whose regions contain the point (see `lib/layers/spatial.ts` for semantics). */
  authoritiesAt(point: Position): Promise<AuthorityHit[]>;
}

/** Domain checks every store runs before writing, whatever the caller validated. */
export function assertRegionRules(fields: { geometry?: RegionPolygon; status?: string }) {
  if (fields.geometry) {
    const check = validateRegionGeometry(fields.geometry);
    if (!check.ok) throw new LayerStoreError("invalid", `geometry: ${check.reason}`);
  }
  if (fields.status !== undefined && !(EDITOR_STATUSES as readonly string[]).includes(fields.status)) {
    throw new LayerStoreError("invalid", `status: ${fields.status} is not allowed for hand-drawn regions`);
  }
}

export function assertDocumentStatus(status: string) {
  if (!(EDITOR_STATUSES as readonly string[]).includes(status)) {
    throw new LayerStoreError("invalid", `status: ${status} is not allowed for editor-entered documents`);
  }
}
