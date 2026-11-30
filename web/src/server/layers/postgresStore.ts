/**
 * LayerStore on Postgres + PostGIS (Supabase in production, a PostGIS
 * container in CI). Point lookups use the GiST index on `layers.regions.geom`.
 * Schema: `web/db/migrations/0001_authority_layers.sql`.
 */
import type postgres from "postgres";
import {
  authorityNameKey,
  nextLayerColor,
  regionAreaM2,
  type Authority,
  type DocumentInput,
  type DocumentRef,
  type Region,
  type RegionPolygon,
} from "@/lib/layers/model";
import { groupAuthorityHits } from "@/lib/layers/spatial";
import { connectPostgres } from "./postgresConnection";
import { assertDocumentStatus, assertRegionRules, LayerStoreError, type LayerStore } from "./store";
import { createTimeLimitedStore } from "./timeLimitedStore";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isUuid = (value: string) => UUID.test(value);

/** A client or an open transaction. */
type Db = postgres.ISql;
type Sql = postgres.Sql;

type AuthorityRow = { id: string; name_ar: string; color: string; created_by: string; created_at: Date; updated_at: Date; region_count: number };
type DocumentRow = {
  id: string; authority_id: string; title_ar: string; url: string; edition: string; effective_from: string | null;
  status: DocumentRef["status"]; note: string; register_id: string | null; created_by: string; created_at: Date;
};
type RegionRow = {
  id: string; authority_id: string; name_ar: string; geometry_json: RegionPolygon; method: Region["method"]; status: Region["status"];
  source_title: string; source_url: string; accuracy_note: string; version: number; document_ids: string[];
  created_by: string; created_at: Date; updated_by: string; updated_at: Date;
};

const toDocument = (row: DocumentRow): DocumentRef => ({
  id: row.id, authorityId: row.authority_id, titleAr: row.title_ar, url: row.url, edition: row.edition,
  effectiveFrom: row.effective_from, status: row.status, note: row.note, registerId: row.register_id,
  createdBy: row.created_by, createdAt: row.created_at.toISOString(),
});

const toRegion = (row: RegionRow): Region => ({
  id: row.id, authorityId: row.authority_id, nameAr: row.name_ar, geometry: row.geometry_json,
  method: row.method, status: row.status, sourceTitle: row.source_title, sourceUrl: row.source_url,
  accuracyNote: row.accuracy_note, documentIds: row.document_ids, geometryPrecision: "approximate",
  areaM2: regionAreaM2(row.geometry_json), version: row.version,
  createdBy: row.created_by, createdAt: row.created_at.toISOString(), updatedBy: row.updated_by, updatedAt: row.updated_at.toISOString(),
});

/** Translate database errors into the store's error codes. */
function mapError(error: unknown): never {
  if (error instanceof LayerStoreError) throw error;
  const code = (error as { code?: string }).code;
  if (code === "23505") throw new LayerStoreError("duplicate", "an authority layer with this name already exists");
  if (code === "23514" || code === "22023" || code === "XX000") throw new LayerStoreError("invalid", "rejected by a database rule");
  if (code === "23503") throw new LayerStoreError("invalid", "refers to a record that does not exist");
  throw error;
}

const DOCUMENT_COLUMNS = (sql: Db) => sql`
  id, authority_id, title_ar, url, edition, effective_from::text as effective_from, status, note, register_id, created_by, created_at`;

export function createPostgresStore(sql: Sql): LayerStore {
  async function selectRegions(tx: Db, where: postgres.Fragment) {
    const rows = await tx<RegionRow[]>`
      select r.id, r.authority_id, r.name_ar, r.geometry_json, r.method, r.status, r.source_title, r.source_url,
             r.accuracy_note, r.version, r.created_by, r.created_at, r.updated_by, r.updated_at,
             coalesce((select array_agg(d.document_id::text order by d.position)
                       from layers.region_documents d where d.region_id = r.id), '{}') as document_ids
      from layers.regions r
      ${where}
      order by r.seq`;
    return rows.map(toRegion);
  }

  async function insertDocument(tx: Db, authorityId: string, input: DocumentInput, actor: string) {
    assertDocumentStatus(input.status);
    const [row] = await tx<DocumentRow[]>`
      insert into layers.documents (authority_id, title_ar, url, edition, effective_from, status, note, register_id, created_by)
      values (${authorityId}, ${input.titleAr}, ${input.url}, ${input.edition}, ${input.effectiveFrom}, ${input.status},
              ${input.note}, ${input.registerId}, ${actor})
      returning ${DOCUMENT_COLUMNS(tx)}`;
    return toDocument(row);
  }

  async function assertDocumentsBelong(tx: Db, authorityId: string, ids: readonly string[]) {
    const unique = [...new Set(ids)];
    if (unique.length !== ids.length || !unique.every(isUuid)) throw new LayerStoreError("invalid", "invalid document ids");
    if (unique.length === 0) return;
    const [{ count }] = await tx<{ count: number }[]>`
      select count(*)::int as count from layers.documents where authority_id = ${authorityId} and id = any(${unique}::uuid[])`;
    if (count !== unique.length) throw new LayerStoreError("invalid", "a document does not belong to this authority");
  }

  async function linkDocuments(tx: Db, authorityId: string, regionId: string, ids: readonly string[]) {
    await tx`delete from layers.region_documents where region_id = ${regionId}`;
    if (ids.length === 0) return;
    await tx`insert into layers.region_documents ${tx(ids.map((documentId, position) =>
      ({ authority_id: authorityId, region_id: regionId, document_id: documentId, position })))}`;
  }

  async function loadRegion(tx: Db, id: string) {
    if (!isUuid(id)) return null;
    const [region] = await selectRegions(tx, tx`where r.id = ${id}`);
    return region ?? null;
  }

  return {
    kind: "postgres",

    async listAuthorities() {
      const [authorities, documents] = await Promise.all([
        sql<AuthorityRow[]>`
          select a.id, a.name_ar, a.color, a.created_by, a.created_at, a.updated_at,
                 (select count(*)::int from layers.regions r where r.authority_id = a.id) as region_count
          from layers.authorities a order by a.seq`,
        sql<DocumentRow[]>`select ${DOCUMENT_COLUMNS(sql)} from layers.documents order by seq`,
      ]);
      return authorities.map((row): Authority => ({
        id: row.id, nameAr: row.name_ar, color: row.color, regionCount: row.region_count,
        documents: documents.filter(({ authority_id }) => authority_id === row.id).map(toDocument),
        createdBy: row.created_by, createdAt: row.created_at.toISOString(), updatedAt: row.updated_at.toISOString(),
      }));
    },

    async createAuthority(input, actor) {
      try {
        input.documents.forEach(({ status }) => assertDocumentStatus(status));
        return await sql.begin(async (tx) => {
          await tx`select pg_advisory_xact_lock(hashtext('urban-compass-authority-colours'))`;
          const used = await tx<{ color: string }[]>`select color from layers.authorities`;
          const color = input.color ?? nextLayerColor(used.map(({ color: value }) => value));
          const [row] = await tx<AuthorityRow[]>`
            insert into layers.authorities (name_ar, name_key, color, created_by)
            values (${input.nameAr}, ${authorityNameKey(input.nameAr)}, ${color}, ${actor})
            returning id, name_ar, color, created_by, created_at, updated_at, 0 as region_count`;
          const documents: DocumentRef[] = [];
          for (const document of input.documents) documents.push(await insertDocument(tx, row.id, document, actor));
          return {
            id: row.id, nameAr: row.name_ar, color: row.color, regionCount: 0, documents,
            createdBy: row.created_by, createdAt: row.created_at.toISOString(), updatedAt: row.updated_at.toISOString(),
          };
        });
      } catch (error) {
        mapError(error);
      }
    },

    async addDocument(authorityId, input, actor) {
      if (!isUuid(authorityId)) throw new LayerStoreError("not_found", "authority not found");
      try {
        return await sql.begin(async (tx) => {
          const [exists] = await tx`select 1 from layers.authorities where id = ${authorityId}`;
          if (!exists) throw new LayerStoreError("not_found", "authority not found");
          return insertDocument(tx, authorityId, input, actor);
        });
      } catch (error) {
        mapError(error);
      }
    },

    async listRegions(filter = {}) {
      if (filter.authorityId && !isUuid(filter.authorityId)) return [];
      return selectRegions(sql, filter.authorityId ? sql`where r.authority_id = ${filter.authorityId}` : sql``);
    },

    async getRegion(id) {
      return loadRegion(sql, id);
    },

    async createRegion(input, actor) {
      if (!isUuid(input.authorityId)) throw new LayerStoreError("not_found", "authority not found");
      assertRegionRules(input);
      try {
        return await sql.begin(async (tx) => {
          const [exists] = await tx`select 1 from layers.authorities where id = ${input.authorityId}`;
          if (!exists) throw new LayerStoreError("not_found", "authority not found");
          await assertDocumentsBelong(tx, input.authorityId, input.documentIds);
          // The jsonb column takes the OBJECT (the driver serialises it once); PostGIS takes the text.
          const geometry = JSON.stringify(input.geometry);
          const [{ id }] = await tx<{ id: string }[]>`
            insert into layers.regions (authority_id, name_ar, geometry_json, geom, method, status, source_title, source_url,
                                        accuracy_note, created_by, updated_by)
            values (${input.authorityId}::uuid, ${input.nameAr}, ${tx.json(input.geometry)}::jsonb,
                    ST_SetSRID(ST_GeomFromGeoJSON(${geometry}::text), 4326),
                    ${input.method}, ${input.status}, ${input.sourceTitle}, ${input.sourceUrl}, ${input.accuracyNote}, ${actor}, ${actor})
            returning id`;
          await linkDocuments(tx, input.authorityId, id, input.documentIds);
          return (await loadRegion(tx, id))!;
        });
      } catch (error) {
        mapError(error);
      }
    },

    async updateRegion(id, patch, actor) {
      if (!isUuid(id)) throw new LayerStoreError("not_found", "region not found");
      const { version, ...changes } = patch;
      const defined = Object.fromEntries(Object.entries(changes).filter(([, value]) => value !== undefined)) as Partial<Region>;
      try {
        return await sql.begin(async (tx) => {
          const [current] = await tx<{ version: number }[]>`select version from layers.regions where id = ${id} for update`;
          if (!current) throw new LayerStoreError("not_found", "region not found");
          if (current.version !== version) throw new LayerStoreError("conflict", "region was changed by someone else");
          assertRegionRules(defined);
          const before = (await loadRegion(tx, id))!;
          const next = { ...before, ...defined };
          if (defined.documentIds) await assertDocumentsBelong(tx, before.authorityId, defined.documentIds);
          const geometry = JSON.stringify(next.geometry);
          await tx`
            update layers.regions set
              name_ar = ${next.nameAr}, geometry_json = ${tx.json(next.geometry)}::jsonb,
              geom = ST_SetSRID(ST_GeomFromGeoJSON(${geometry}::text), 4326),
              method = ${next.method}, status = ${next.status}, source_title = ${next.sourceTitle}, source_url = ${next.sourceUrl},
              accuracy_note = ${next.accuracyNote}, version = version + 1, updated_by = ${actor}, updated_at = now()
            where id = ${id}`;
          if (defined.documentIds) await linkDocuments(tx, before.authorityId, id, defined.documentIds);
          return (await loadRegion(tx, id))!;
        });
      } catch (error) {
        mapError(error);
      }
    },

    async deleteRegion(id) {
      if (!isUuid(id)) throw new LayerStoreError("not_found", "region not found");
      const deleted = await sql`delete from layers.regions where id = ${id} returning id`;
      if (deleted.length === 0) throw new LayerStoreError("not_found", "region not found");
    },

    async authoritiesAt([lon, lat]) {
      const rows = await sql<{ authority_id: string; name_ar: string; color: string; region_id: string; region_name_ar: string }[]>`
        select a.id as authority_id, a.name_ar, a.color, r.id as region_id, r.name_ar as region_name_ar
        from layers.regions r join layers.authorities a on a.id = r.authority_id
        where ST_Intersects(r.geom, ST_SetSRID(ST_MakePoint(${lon}::float8, ${lat}::float8), 4326))`;
      return groupAuthorityHits(rows.map((row) => ({
        authorityId: row.authority_id, nameAr: row.name_ar, color: row.color, regionId: row.region_id, regionNameAr: row.region_name_ar,
      })));
    },
  };
}

/**
 * The store production uses: every call is time-limited, and a call that runs
 * past the limit closes the pool so the next call reconnects (timeLimitedStore.ts).
 */
export function openPostgresLayerStore(url: string, options: { timeLimitMs?: number; log?: (message: string) => void } = {}): LayerStore {
  return createTimeLimitedStore({
    ...options,
    open: () => {
      const sql = connectPostgres(url);
      return { store: createPostgresStore(sql), close: () => sql.end({ timeout: 0 }) };
    },
  });
}
