/**
 * HTTP API for authority layers, independent of Next.js so each handler can be
 * tested with a plain Request and an injected store (see api.test.ts). The
 * route files under `src/app/api/` only forward to these handlers.
 *
 *   GET    /api/layers                         authorities + documents + suggestions (public)
 *   POST   /api/layers                         new authority layer               (editor)
 *   POST   /api/layers/:authorityId/documents  add a document reference          (editor)
 *   GET    /api/regions[?authority=id]         regions with full attributes      (public)
 *   POST   /api/regions                        new region                        (editor)
 *   PATCH  /api/regions/:regionId              update (needs current version)    (editor)
 *   DELETE /api/regions/:regionId              delete                            (editor)
 *   GET    /api/authorities-at?lon=&lat=       authorities covering a point      (public)
 *   GET    /api/requirements-at?lon=&lat=      … with each region's documents and
 *                                              the requirement set behind each   (public)
 *   GET    /api/map/authority-regions          GeoJSON for the public map        (public)
 *   GET|POST|DELETE /api/editor/session        editor sign-in state / in / out
 */
import { z } from "zod";
import {
  authorityInputSchema,
  documentInputSchema,
  regionInputSchema,
  regionPatchSchema,
  type DocumentRef,
  type Region,
} from "@/lib/layers/model";
import { regionsToFeatureCollection } from "@/lib/layers/spatial";
import { registerSuggestions } from "@/lib/layers/suggestions";
import { isRequirementSetId, requirementSet } from "@/lib/requirements/catalog";
import type { EditorAuth, EditorIdentity } from "@/server/auth/editorSession";
import { clientAddress, type RateLimiter } from "@/server/rateLimit";
import { LayerStoreError, type LayerStore } from "./store";

export type StorageKind = "postgres" | "memory" | "unconfigured";

export type LayersApiDeps = {
  /** The configured store, or null when no database is configured (production without DATABASE_URL). */
  store: LayerStore | null;
  auth: EditorAuth;
  loginLimiter: RateLimiter;
  writeLimiter: RateLimiter;
  now?: () => number;
};

const NO_STORE = { "Cache-Control": "no-store" };

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  Response.json(body, { status, headers: { ...NO_STORE, ...headers } });

const fail = (status: number, error: string, message: string, extra: Record<string, unknown> = {}) =>
  json({ error, message, ...extra }, status);

const STORE_ERROR_STATUS = { not_found: 404, duplicate: 409, conflict: 409, invalid: 400 } as const;

function storeFailure(error: unknown): Response {
  if (error instanceof LayerStoreError) return fail(STORE_ERROR_STATUS[error.code], error.code, error.message);
  console.error("[layers] unexpected store error", error);
  return fail(500, "server_error", "Unexpected error; nothing was saved.");
}

function invalid(error: z.ZodError): Response {
  return fail(400, "invalid", "The request does not match the expected shape.", {
    issues: error.issues.slice(0, 20).map(({ path, message }) => ({ path: path.join("."), message })),
  });
}

async function readJson(request: Request): Promise<{ ok: true; value: unknown } | { ok: false; response: Response }> {
  if (!(request.headers.get("content-type") ?? "").toLowerCase().startsWith("application/json")) {
    return { ok: false, response: fail(415, "unsupported_media_type", "Send JSON with Content-Type: application/json.") };
  }
  try {
    return { ok: true, value: await request.json() };
  } catch {
    return { ok: false, response: fail(400, "invalid_json", "The body is not valid JSON.") };
  }
}

/** Browsers always send Origin on writes; a different host means a cross-site request. */
function crossSite(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host !== new URL(request.url).host;
  } catch {
    return true;
  }
}

const sessionInputSchema = z.strictObject({
  name: z.string().trim().min(1).max(40),
  passcode: z.string().min(1).max(200),
});

export const REQUIREMENTS_AT_NOTE =
  "نتائج مرشّحة فقط: حدود النطاقات تقريبية مرسومة يدويًا، والبنود مستخرجة بحالة «جزئي» لم تُراجع على الصفحة الأصلية. " +
  "وقوع نقطة داخل نطاق لا يثبت تصنيف قطعة بعينها ولا انطباق مستند عليها.";

/** What a point lookup shows about a requirement set: enough to cite it, without its records. */
function requirementSetBrief(registerId: string | null) {
  if (!isRequirementSetId(registerId)) return null;
  const set = requirementSet(registerId)!;
  return {
    id: set.id,
    documentId: set.documentId,
    code: set.code,
    variant: set.variant,
    title: set.title,
    issuer: set.issuer,
    documentVersion: set.documentVersion,
    editionYear: set.editionYear,
    geographicScope: set.geographicScope,
    applicabilityNote: set.applicabilityNote,
    humanReviewed: set.humanReviewed,
    counts: set.counts,
  };
}

const documentAtPoint = (document: DocumentRef) => ({
  id: document.id,
  titleAr: document.titleAr,
  url: document.url,
  edition: document.edition,
  status: document.status,
  registerId: document.registerId,
  requirementSet: requirementSetBrief(document.registerId),
});

const pointQuerySchema = z.object({
  lon: z.coerce.number().min(-180).max(180),
  lat: z.coerce.number().min(-90).max(90),
});

export function createLayersApi(deps: LayersApiDeps) {
  const { store, auth } = deps;
  const now = deps.now ?? Date.now;
  const storage: StorageKind = store?.kind ?? "unconfigured";

  /** Every write: editing on, same site, signed in, under the rate limit, storage configured. */
  function guardWrite(request: Request): { editor: EditorIdentity; store: LayerStore } | Response {
    if (!auth.enabled) return fail(503, "editing_disabled", "Editing is not configured on this deployment.");
    if (crossSite(request)) return fail(403, "cross_site", "Cross-site requests are not allowed.");
    const editor = auth.verify(request);
    if (!editor) return fail(401, "unauthorized", "Sign in as an editor first.");
    if (!deps.writeLimiter.allow(clientAddress(request), now())) return fail(429, "rate_limited", "Too many changes; wait a minute.");
    if (!store) return fail(503, "storage_unconfigured", "No database is configured; nothing can be saved.");
    return { editor, store };
  }

  async function write<T>(
    request: Request,
    schema: z.ZodType<T>,
    run: (input: T, editor: EditorIdentity, store: LayerStore) => Promise<Response>,
  ): Promise<Response> {
    const guard = guardWrite(request);
    if (guard instanceof Response) return guard;
    const body = await readJson(request);
    if (!body.ok) return body.response;
    const parsed = schema.safeParse(body.value);
    if (!parsed.success) return invalid(parsed.error);
    try {
      return await run(parsed.data, guard.editor, guard.store);
    } catch (error) {
      return storeFailure(error);
    }
  }

  async function read(run: (store: LayerStore) => Promise<Response>, empty: () => Response): Promise<Response> {
    if (!store) return empty();
    try {
      return await run(store);
    } catch (error) {
      return storeFailure(error);
    }
  }

  return {
    session: {
      async get(request: Request) {
        return json({ editingEnabled: auth.enabled, storage, editor: auth.verify(request) });
      },
      async signIn(request: Request) {
        if (!auth.enabled) return fail(503, "editing_disabled", "Editing is not configured on this deployment.");
        if (crossSite(request)) return fail(403, "cross_site", "Cross-site requests are not allowed.");
        if (!deps.loginLimiter.allow(clientAddress(request), now())) return fail(429, "rate_limited", "Too many attempts; wait a minute.");
        const body = await readJson(request);
        if (!body.ok) return body.response;
        const parsed = sessionInputSchema.safeParse(body.value);
        if (!parsed.success) return invalid(parsed.error);
        if (!auth.checkPasscode(parsed.data.passcode)) return fail(401, "wrong_passcode", "The passcode is not correct.");
        return json({ editor: { name: parsed.data.name } }, 200, { "Set-Cookie": auth.issue(parsed.data.name) });
      },
      async signOut() {
        return json({ editor: null }, 200, { "Set-Cookie": auth.clear() });
      },
    },

    async listLayers() {
      const suggestions = registerSuggestions();
      return read(
        async (active) => json({ storage, authorities: await active.listAuthorities(), suggestions }),
        () => json({ storage, authorities: [], suggestions }),
      );
    },

    createLayer(request: Request) {
      return write(request, authorityInputSchema, async (input, editor, active) =>
        json({ authority: await active.createAuthority(input, editor.name) }, 201));
    },

    addDocument(request: Request, authorityId: string) {
      return write(request, documentInputSchema, async (input, editor, active) =>
        json({ document: await active.addDocument(authorityId, input, editor.name) }, 201));
    },

    async listRegions(request: Request) {
      const authorityId = new URL(request.url).searchParams.get("authority") ?? undefined;
      return read(
        async (active) => json({ storage, regions: await active.listRegions({ authorityId }) }),
        () => json({ storage, regions: [] }),
      );
    },

    createRegion(request: Request) {
      return write(request, regionInputSchema, async (input, editor, active) =>
        json({ region: await active.createRegion(input, editor.name) }, 201));
    },

    updateRegion(request: Request, regionId: string) {
      return write(request, regionPatchSchema, async (patch, editor, active) =>
        json({ region: await active.updateRegion(regionId, patch, editor.name) }));
    },

    async deleteRegion(request: Request, regionId: string) {
      const guard = guardWrite(request);
      if (guard instanceof Response) return guard;
      try {
        await guard.store.deleteRegion(regionId);
        return new Response(null, { status: 204, headers: NO_STORE });
      } catch (error) {
        return storeFailure(error);
      }
    },

    async authoritiesAt(request: Request) {
      const { searchParams } = new URL(request.url);
      const parsed = pointQuerySchema.safeParse({ lon: searchParams.get("lon") ?? undefined, lat: searchParams.get("lat") ?? undefined });
      if (!parsed.success) return invalid(parsed.error);
      const point = parsed.data;
      return read(
        async (active) => json({ storage, point, authorities: await active.authoritiesAt([point.lon, point.lat]) }),
        () => json({ storage, point, authorities: [] }),
      );
    },

    /**
     * Point → authorities → covering regions → the documents linked to each
     * region → the requirement set behind each document (when it has one).
     */
    async requirementsAt(request: Request) {
      const { searchParams } = new URL(request.url);
      const parsed = pointQuerySchema.safeParse({ lon: searchParams.get("lon") ?? undefined, lat: searchParams.get("lat") ?? undefined });
      if (!parsed.success) return invalid(parsed.error);
      const point = parsed.data;
      return read(
        async (active) => {
          const hits = await active.authoritiesAt([point.lon, point.lat]);
          if (hits.length === 0) return json({ storage, point, authorities: [], note: REQUIREMENTS_AT_NOTE });
          const [authorities, regions] = await Promise.all([
            active.listAuthorities(),
            Promise.all(hits.flatMap(({ regions: covering }) => covering.map(({ id }) => active.getRegion(id)))),
          ]);
          const documents = new Map(authorities.flatMap(({ documents: list }) => list).map((document) => [document.id, document]));
          const regionById = new Map(regions.filter((region): region is Region => region !== null).map((region) => [region.id, region]));
          return json({
            storage,
            point,
            note: REQUIREMENTS_AT_NOTE,
            authorities: hits.map(({ authorityId, nameAr, color, regions: covering }) => ({
              authorityId,
              nameAr,
              color,
              regions: covering.flatMap(({ id }) => {
                const region = regionById.get(id);
                if (!region) return [];
                return [{
                  id,
                  nameAr: region.nameAr,
                  status: region.status,
                  geometryPrecision: region.geometryPrecision,
                  documents: region.documentIds.flatMap((documentId) => {
                    const document = documents.get(documentId);
                    return document ? [documentAtPoint(document)] : [];
                  }),
                }];
              }),
            })),
          });
        },
        () => json({ storage, point, authorities: [], note: REQUIREMENTS_AT_NOTE }),
      );
    },

    async mapRegions() {
      const empty = { type: "FeatureCollection", features: [] };
      return read(
        async (active) => {
          const [authorities, regions] = await Promise.all([active.listAuthorities(), active.listRegions()]);
          return json({
            ...regionsToFeatureCollection(regions, authorities),
            metadata: {
              storage,
              generatedAt: new Date(now()).toISOString(),
              authorities: authorities.map(({ id, nameAr, color, regionCount }) => ({ id, nameAr, color, regionCount })),
              note: "Hand-drawn, approximate boundaries; not official or survey-grade.",
            },
          });
        },
        () => json({ ...empty, metadata: { storage, generatedAt: new Date(now()).toISOString(), authorities: [] } }),
      );
    },
  };
}

export type LayersApi = ReturnType<typeof createLayersApi>;
