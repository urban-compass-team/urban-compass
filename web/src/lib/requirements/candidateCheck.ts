/**
 * Candidate requirements of a parcel, and how a proposed project stands against them.
 *
 * Candidates come from the authority regions the parcel lies in (see
 * `authorityLinks.ts`). For each candidate record this module answers two
 * separate questions, deterministically:
 *
 *   1. Does it apply?  applicable / not-applicable / unresolved
 *      (region relation → the guide's section vs the parcel's building system →
 *       the record's development types vs the project type → the rule's own condition)
 *   2. If it applies and the system has a prepared check with its inputs:
 *      does the proposal match it?
 *
 * Client-safe: types and pure functions only, no catalog data.
 * Advisory only: boundaries are approximate, records are `partial`, and the
 * building system of a demo parcel is an assumption.
 */
import type { ActivityId } from "@/data/proposal/registry";
import { ringContains, type Ring } from "@/lib/demoGeometry";
import type { RegionFeatureCollection } from "@/lib/layers/spatial";
import type { Finding } from "@/lib/proposal/evaluate";

export type CandidateRecord = {
  id: string;
  title: string;
  category: string;
  appliesTo: string[];
  page: number | string | null;
  section: string | null;
  conditionText: string;
  evidenceStatus: string;
};

export type CandidateSet = {
  id: string;
  documentId: string;
  code: string;
  variant: string | null;
  title: string;
  issuer: string;
  documentVersion: string | null;
  editionYear: number | null;
  humanReviewed: boolean;
  developmentTypes: { id: string; nameAr: string }[];
  requirements: CandidateRecord[];
};

export type RegionRelation = "inside" | "partial";

export type ParcelRegion = {
  regionId: string;
  regionNameAr: string;
  authorityId: string;
  authorityNameAr: string;
  color: string;
  relation: RegionRelation;
};

/** One authority whose region(s) the parcel lies in, with the sets linked to it. */
export type CandidateGroup = {
  authorityId: string;
  authorityNameAr: string;
  color: string;
  regions: { id: string; nameAr: string; relation: RegionRelation }[];
  sets: CandidateSet[];
};

/**
 * Regions a parcel lies in or crosses. Corners and centre are tested against
 * each region ring, and the region's corners against the parcel, which is
 * enough for small convex parcels and hand-drawn regions.
 */
export function parcelRegions(parcelRing: readonly (readonly number[])[], regions: RegionFeatureCollection | null): ParcelRegion[] {
  if (!regions) return [];
  const corners = parcelRing.slice(0, -1);
  const centre = [
    corners.reduce((sum, [lon]) => sum + lon, 0) / corners.length,
    corners.reduce((sum, [, lat]) => sum + lat, 0) / corners.length,
  ];
  return regions.features.flatMap(({ geometry, properties }) => {
    const polygons = (geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates) as number[][][][];
    const inPolygon = (lon: number, lat: number) =>
      polygons.some(([outer, ...holes]) => ringContains(outer as Ring, lon, lat) && !holes.some((hole) => ringContains(hole as Ring, lon, lat)));
    const inside = [...corners, centre].map(([lon, lat]) => inPolygon(lon, lat));
    const regionCornerInParcel = polygons.some(([outer]) => outer.some(([lon, lat]) => ringContains(parcelRing as Ring, lon, lat)));
    if (!inside.some(Boolean) && !regionCornerInParcel) return [];
    return [{
      regionId: properties.regionId,
      regionNameAr: properties.regionNameAr,
      authorityId: properties.authorityId,
      authorityNameAr: properties.authorityNameAr,
      color: properties.color,
      relation: inside.every(Boolean) && !regionCornerInParcel ? "inside" as const : "partial" as const,
    }];
  });
}

/** Parcel regions grouped by authority, in map order. Sets are attached by the caller. */
export function groupRegionsByAuthority(regions: readonly ParcelRegion[]): Omit<CandidateGroup, "sets">[] {
  const groups = new Map<string, Omit<CandidateGroup, "sets">>();
  for (const region of regions) {
    const group = groups.get(region.authorityId)
      ?? { authorityId: region.authorityId, authorityNameAr: region.authorityNameAr, color: region.color, regions: [] };
    group.regions.push({ id: region.regionId, nameAr: region.regionNameAr, relation: region.relation });
    groups.set(region.authorityId, group);
  }
  return [...groups.values()];
}

export type ItemStatus = "applicable" | "not-applicable" | "unresolved";
/** What the system could do with an applicable record. */
export type ItemCheck = "matched" | "not-matched" | "missing-input" | "needs-review" | "parcel-fact" | "not-checkable";

export type AssessedItem = {
  record: CandidateRecord;
  status: ItemStatus;
  reasonAr: string;
  /** Null unless the record applies. */
  check: ItemCheck | null;
};

export type Counts = { candidates: number; applicable: number; notApplicable: number; unresolved: number; checked: number; matched: number };

export type AssessedSet = { set: CandidateSet; items: AssessedItem[]; counts: Counts };
export type AssessedGroup = Omit<CandidateGroup, "sets"> & { sets: AssessedSet[]; counts: Counts };

export type CandidateAssessment = {
  groups: AssessedGroup[];
  counts: Counts;
  /** applicable ÷ candidates; null when there are no candidates. */
  applicabilityRatio: number | null;
  /** matched ÷ checked; null when no applicable record could be checked. */
  matchRatio: number | null;
};

/** Development-type ids each activity corresponds to in the guides (same as the proposal registry). */
const ACTIVITY_TYPES: Record<ActivityId, readonly string[]> = {
  villa: ["villa", "detached_villa"],
  apartment: ["apartment_residential"],
  hangar: [],
};
const ACTIVITY_LABEL: Record<ActivityId, string> = { villa: "فيلا", apartment: "عمارة سكنية", hangar: "هنجر" };

const SECTION_CODE = /^T\d+(\.\d+)?$/;
/** Variants that only name the guide family, not a narrower scope. */
const FAMILY_VARIANTS = new Set(["Sports Boulevard"]);

type SetScope = { status: "ok" } | { status: Exclude<ItemStatus, "applicable">; reasonAr: string };

/** Does this guide's section cover the parcel at all? Decided from the parcel's building system. */
function setScope(set: CandidateSet, buildingSystem: string | null, relation: RegionRelation): SetScope {
  if (relation === "partial") {
    return { status: "unresolved", reasonAr: "القطعة تتقاطع مع حد النطاق ولا تقع بكاملها داخله." };
  }
  if (!buildingSystem) {
    return { status: "unresolved", reasonAr: "نظام البناء (المقطع) لهذه القطعة غير معروف، فلا يُعرف أي دليل من أدلة الجهة يخصها." };
  }
  // "T5.1-TOD" is a narrower case of section T5.1: compared by its section, never matched outright.
  const section = set.code.split("-")[0];
  if (SECTION_CODE.test(section) && section !== buildingSystem) {
    return { status: "not-applicable", reasonAr: `هذا الدليل للمقطع ${set.code}، ونظام البناء المسجّل للقطعة ${buildingSystem}.` };
  }
  if (set.code === buildingSystem && (!set.variant || FAMILY_VARIANTS.has(set.variant))) return { status: "ok" };
  return {
    status: "unresolved",
    reasonAr: `لهذا الدليل شرط نطاق خاص (${set.variant ?? set.code}) لم يُتحقق منه لهذه القطعة.`,
  };
}

const emptyCounts = (): Counts => ({ candidates: 0, applicable: 0, notApplicable: 0, unresolved: 0, checked: 0, matched: 0 });
const add = (total: Counts, part: Counts) => {
  for (const key of Object.keys(total) as (keyof Counts)[]) total[key] += part[key];
};

export function assessCandidates(input: {
  groups: readonly CandidateGroup[];
  /** Building-system (section) code on the parcel card; null when unknown. */
  buildingSystem: string | null;
  activityId: ActivityId | null;
  /** Findings of the prepared checks, and the catalog document they were prepared from. */
  findings?: readonly Finding[];
  findingsDocumentId?: string | null;
}): CandidateAssessment {
  const { buildingSystem, activityId } = input;
  const findings = new Map((input.findings ?? []).map((finding) => [finding.recordId, finding]));
  const total = emptyCounts();

  const groups = input.groups.map((group): AssessedGroup => {
    const relation: RegionRelation = group.regions.some(({ relation: r }) => r === "inside") ? "inside" : "partial";
    const groupCounts = emptyCounts();
    const sets = group.sets.map((set): AssessedSet => {
      const scope = setScope(set, buildingSystem, relation);
      const typeNames = new Map(set.developmentTypes.map(({ id, nameAr }) => [id, nameAr]));
      const counts = emptyCounts();
      const items = set.requirements.map((record): AssessedItem => {
        counts.candidates += 1;
        const item = ((): AssessedItem => {
          if (scope.status !== "ok") return { record, status: scope.status, reasonAr: scope.reasonAr, check: null };
          if (!activityId) return { record, status: "unresolved", reasonAr: "اختر النشاط ليتحدد انطباق البند على نوع المشروع.", check: null };
          const general = record.appliesTo.includes("all");
          if (activityId === "hangar") {
            return general
              ? { record, status: "unresolved", reasonAr: "لا يذكر الدليل نشاط «هنجر»، فلا يُحسم انطباق أحكامه العامة عليه.", check: null }
              : { record, status: "not-applicable", reasonAr: "البند لأنماط تطوير لا تشمل «هنجر».", check: null };
          }
          if (!general && !record.appliesTo.some((type) => ACTIVITY_TYPES[activityId].includes(type))) {
            const names = record.appliesTo.map((type) => typeNames.get(type) ?? type).join("، ");
            return { record, status: "not-applicable", reasonAr: `البند لنمط: ${names}، والمشروع «${ACTIVITY_LABEL[activityId]}».`, check: null };
          }
          const finding = input.findingsDocumentId === set.documentId ? findings.get(record.id) : undefined;
          // The rule's own condition (e.g. the coverage band for this land area) decides first.
          if (finding && finding.applicability !== "applicable") {
            return { record, status: finding.applicability, reasonAr: finding.reasonAr, check: null };
          }
          const base = general ? "حكم عام في دليل مقطع القطعة." : `البند لنمط «${ACTIVITY_LABEL[activityId]}» في دليل مقطع القطعة.`;
          if (!finding) return { record, status: "applicable", reasonAr: `${base} لا يُفحص آلياً في هذه النسخة.`, check: "not-checkable" };
          const check: ItemCheck = finding.scope === "parcel" && (finding.outcome === "satisfied" || finding.outcome === "needs-change")
            ? "parcel-fact"
            : finding.outcome === "satisfied" ? "matched"
            : finding.outcome === "needs-change" ? "not-matched"
            : finding.outcome === "needs-review" ? "needs-review" : "missing-input";
          return { record, status: "applicable", reasonAr: `${base} ${finding.reasonAr}`, check };
        })();
        if (item.status === "applicable") counts.applicable += 1;
        else if (item.status === "not-applicable") counts.notApplicable += 1;
        else counts.unresolved += 1;
        if (item.check === "matched" || item.check === "not-matched") counts.checked += 1;
        if (item.check === "matched") counts.matched += 1;
        return item;
      });
      add(groupCounts, counts);
      return { set, items, counts };
    });
    add(total, groupCounts);
    return { ...group, sets, counts: groupCounts };
  });

  return {
    groups,
    counts: total,
    applicabilityRatio: total.candidates === 0 ? null : total.applicable / total.candidates,
    matchRatio: total.checked === 0 ? null : total.matched / total.checked,
  };
}
