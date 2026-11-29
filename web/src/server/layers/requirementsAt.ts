/**
 * Point → authorities → covering regions → the documents linked to each
 * region → the requirement set behind each document (when it has one).
 *
 * One implementation shared by GET /api/requirements-at and the agents
 * (/api/explain, /api/compliance), so they always agree on what is a
 * candidate at a point.
 */
import type { DocumentRef, Region } from "@/lib/layers/model";
import { isRequirementSetId, requirementSet } from "@/lib/requirements/catalog";
import type { LayerStore } from "./store";

export const REQUIREMENTS_AT_NOTE =
  "نتائج مرشّحة فقط: حدود النطاقات تقريبية مرسومة يدويًا، والبنود مستخرجة بحالة «جزئي» لم تُراجع على الصفحة الأصلية. " +
  "وقوع نقطة داخل نطاق لا يثبت تصنيف قطعة بعينها ولا انطباق مستند عليها.";

export type Point = { lon: number; lat: number };

/** What a point lookup shows about a requirement set: enough to cite it, without its records. */
export function requirementSetBrief(registerId: string | null) {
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

export type RequirementSetBrief = NonNullable<ReturnType<typeof requirementSetBrief>>;

const documentAtPoint = (document: DocumentRef) => ({
  id: document.id,
  titleAr: document.titleAr,
  url: document.url,
  edition: document.edition,
  status: document.status,
  registerId: document.registerId,
  requirementSet: requirementSetBrief(document.registerId),
});

export type RequirementsAtPoint = {
  storage: "postgres" | "memory" | "unconfigured";
  point: Point;
  note: string;
  authorities: {
    authorityId: string;
    nameAr: string;
    color: string;
    regions: {
      id: string;
      nameAr: string;
      status: Region["status"];
      geometryPrecision: "approximate";
      documents: ReturnType<typeof documentAtPoint>[];
    }[];
  }[];
};

/** Never throws for "no store": without a database the answer is empty and says so. */
export async function requirementsAtPoint(store: LayerStore | null, point: Point): Promise<RequirementsAtPoint> {
  const storage = store?.kind ?? "unconfigured";
  const empty: RequirementsAtPoint = { storage, point, note: REQUIREMENTS_AT_NOTE, authorities: [] };
  if (!store) return empty;
  const hits = await store.authoritiesAt([point.lon, point.lat]);
  if (hits.length === 0) return empty;
  const [authorities, regions] = await Promise.all([
    store.listAuthorities(),
    Promise.all(hits.flatMap(({ regions: covering }) => covering.map(({ id }) => store.getRegion(id)))),
  ]);
  const documents = new Map(authorities.flatMap(({ documents: list }) => list).map((document) => [document.id, document]));
  const regionById = new Map(regions.filter((region): region is Region => region !== null).map((region) => [region.id, region]));
  return {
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
  };
}
