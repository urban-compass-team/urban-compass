/**
 * What the agents are told about authority layers at a point: the covering
 * regions, their documents, and — for documents backed by a requirement set —
 * a short, deterministic sample of its numeric requirements (id, page,
 * constraint), so a model can cite without receiving whole documents.
 *
 * Everything here is a CANDIDATE: regions are approximate, records are
 * `partial`, and nothing proves a parcel's classification.
 */
import { requirementSet, type Requirement } from "@/lib/requirements/catalog";
import { categoryLabel, formatConstraint } from "@/lib/requirements/format";
import type { RequirementsAtPoint } from "@/server/layers/requirementsAt";

/** Categories most asked about; sampled in this order. */
const KEY_CATEGORIES = ["height", "setback", "coverage", "built_area", "lot", "parking", "use", "massing", "fence"] as const;
export const DEFAULT_RECORDS_PER_SET = 12;

export type AgentRequirement = {
  id: string;
  title: string;
  category: string;
  page: number | string | null;
  constraint: string | null;
  appliesTo: string[];
  evidenceStatus: string;
};

export type AgentRequirementSet = {
  id: string;
  code: string;
  variant: string | null;
  title: string;
  issuer: string;
  documentVersion: string | null;
  editionYear: number | null;
  geographicScope: string;
  applicabilityNote: string;
  humanReviewed: boolean;
  totalRequirements: number;
  link: string;
  sampleRequirements: AgentRequirement[];
};

export type AgentLayerContext = {
  note: string;
  authorities: {
    nameAr: string;
    regions: {
      nameAr: string;
      status: string;
      geometryPrecision: "approximate";
      documents: { titleAr: string; edition: string; url: string; requirementSet: AgentRequirementSet | null }[];
    }[];
  }[];
};

function sample(setId: string, limit: number): AgentRequirement[] {
  const set = requirementSet(setId);
  if (!set) return [];
  const names = new Map([...set.developmentTypes, ...set.applicabilityScopes].map(({ id, nameAr }) => [id, nameAr]));
  const rank = (record: Requirement) => {
    const index = (KEY_CATEGORIES as readonly string[]).indexOf(record.category);
    return index < 0 ? KEY_CATEGORIES.length : index;
  };
  const pageOf = (record: Requirement) => (typeof record.page === "number" ? record.page : Number.MAX_SAFE_INTEGER);
  return set.requirements
    .filter((record) => record.constraint !== null && rank(record) < KEY_CATEGORIES.length)
    .sort((a, b) => rank(a) - rank(b) || pageOf(a) - pageOf(b) || a.id.localeCompare(b.id))
    .slice(0, limit)
    .map((record) => ({
      id: record.id,
      title: record.title,
      category: record.category,
      page: record.page,
      constraint: formatConstraint(record.constraint as Parameters<typeof formatConstraint>[0]),
      appliesTo: record.appliesTo.map((id) => (id === "all" ? "الكل" : names.get(id) ?? id)),
      evidenceStatus: record.evidenceStatus,
    }));
}

/** Upper bound on sample requirements across ALL sets at a point, so a zone linked to many sets stays small. */
export const TOTAL_RECORD_BUDGET = 36;

export function agentLayerContext(result: RequirementsAtPoint, maxPerSet = DEFAULT_RECORDS_PER_SET): AgentLayerContext {
  const setCount = result.authorities
    .flatMap(({ regions }) => regions.flatMap(({ documents }) => documents))
    .filter(({ requirementSet }) => requirementSet).length;
  const recordsPerSet = Math.min(maxPerSet, Math.max(2, Math.floor(TOTAL_RECORD_BUDGET / Math.max(1, setCount))));
  return {
    note: result.note,
    authorities: result.authorities.map(({ nameAr, regions }) => ({
      nameAr,
      regions: regions.map((region) => ({
        nameAr: region.nameAr,
        status: region.status,
        geometryPrecision: region.geometryPrecision,
        documents: region.documents.map((document) => ({
          titleAr: document.titleAr,
          edition: document.edition,
          url: document.url,
          requirementSet: document.requirementSet
            ? {
              id: document.requirementSet.id,
              code: document.requirementSet.code,
              variant: document.requirementSet.variant,
              title: document.requirementSet.title,
              issuer: document.requirementSet.issuer,
              documentVersion: document.requirementSet.documentVersion,
              editionYear: document.requirementSet.editionYear,
              geographicScope: document.requirementSet.geographicScope,
              applicabilityNote: document.requirementSet.applicabilityNote,
              humanReviewed: document.requirementSet.humanReviewed,
              totalRequirements: document.requirementSet.counts.requirements,
              link: `/requirements/${document.requirementSet.id}`,
              sampleRequirements: sample(document.requirementSet.id, recordsPerSet),
            }
            : null,
        })),
      })),
    })),
  };
}

/** Scripted Arabic lines (no model): one per document, then up to 3 sample requirements per set. */
export function layerContextLinesAr(context: AgentLayerContext, samplesPerSet = 3): string[] {
  const lines: string[] = [];
  for (const authority of context.authorities) {
    for (const region of authority.regions) {
      lines.push(`• ${authority.nameAr} — نطاق «${region.nameAr}» (حدود تقريبية):`);
      if (region.documents.length === 0) lines.push("  لم يُربط بهذا النطاق مستند بعد.");
      for (const document of region.documents) {
        const set = document.requirementSet;
        if (!set) {
          lines.push(`  - ${document.titleAr}${document.url ? ` — ${document.url}` : ""}`);
          continue;
        }
        const edition = [set.documentVersion && `الإصدار ${set.documentVersion}`, set.editionYear].filter(Boolean).join("، ");
        lines.push(`  - ${set.code}: ${set.title}${edition ? ` (${edition})` : ""} — ${set.totalRequirements} بنداً مستخرجاً بحالة «جزئي»: ${set.link}`);
        for (const record of set.sampleRequirements.slice(0, samplesPerSet)) {
          lines.push(`    · ${categoryLabel(record.category)}: ${record.title}${record.constraint ? ` — ${record.constraint}` : ""} (${record.id}، ص ${record.page ?? "؟"})`);
        }
      }
    }
  }
  return lines;
}
