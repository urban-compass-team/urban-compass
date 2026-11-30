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
import { questionFocus, termsMatched, type QuestionFocus } from "./questionFocus";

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
  /** The requirement's own wording, only for records chosen because they match the question. */
  text?: string;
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
  /** Set when the requirements were chosen by the question's topic; null for the default sample. */
  focus: { categoriesAr: string[]; matchedRequirements: number; note: string } | null;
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

const TEXT_LIMIT = 220;
const FOCUS_NOTE =
  "اختيرت البنود المرفقة لأنها تطابق موضوع سؤال الزائر أولاً، ثم أُكملت بعينة ثابتة؛ ما لم يُرفق لم يُفحص.";

function sample(setId: string, limit: number, focus: QuestionFocus | null = null): AgentRequirement[] {
  const set = requirementSet(setId);
  if (!set) return [];
  const names = new Map([...set.developmentTypes, ...set.applicabilityScopes].map(({ id, nameAr }) => [id, nameAr]));
  const rank = (record: Requirement) => {
    const index = (KEY_CATEGORIES as readonly string[]).indexOf(record.category);
    return index < 0 ? KEY_CATEGORIES.length : index;
  };
  const pageOf = (record: Requirement) => (typeof record.page === "number" ? record.page : Number.MAX_SAFE_INTEGER);
  const byDefaultOrder = (a: Requirement, b: Requirement) => rank(a) - rank(b) || pageOf(a) - pageOf(b) || a.id.localeCompare(b.id);
  const fallback = set.requirements
    .filter((record) => record.constraint !== null && rank(record) < KEY_CATEGORIES.length)
    .sort(byDefaultOrder);

  // Question first: a category match counts 2, each question word in the title or text counts 1.
  const scored = focus
    ? set.requirements
      .map((record) => ({
        record,
        score: (focus.categories.includes(record.category) ? 2 : 0) + termsMatched(focus.terms, record.title, record.conditionText),
      }))
      .filter(({ score }) => score >= 2)
      .sort((a, b) => b.score - a.score || byDefaultOrder(a.record, b.record))
      .map(({ record }) => record)
    : [];
  const matched = new Set(scored.map(({ id }) => id));
  const chosen = [...scored, ...fallback.filter(({ id }) => !matched.has(id))].slice(0, limit);

  return chosen.map((record) => ({
    id: record.id,
    title: record.title,
    category: record.category,
    page: record.page,
    constraint: record.constraint === null ? null : formatConstraint(record.constraint as Parameters<typeof formatConstraint>[0]),
    appliesTo: record.appliesTo.map((id) => (id === "all" ? "الكل" : names.get(id) ?? id)),
    evidenceStatus: record.evidenceStatus,
    ...(matched.has(record.id) && record.conditionText
      ? { text: record.conditionText.length > TEXT_LIMIT ? `${record.conditionText.slice(0, TEXT_LIMIT)}…` : record.conditionText }
      : {}),
  }));
}

/** Upper bound on sample requirements across ALL sets at a point, so a zone linked to many sets stays small. */
export const TOTAL_RECORD_BUDGET = 36;

/**
 * `question` (optional): the visitor's question. When it names a topic (height,
 * parking, fences, …) the matching requirements of each linked set come first,
 * with their wording; otherwise the default sample is unchanged.
 */
export function agentLayerContext(
  result: RequirementsAtPoint,
  maxPerSet = DEFAULT_RECORDS_PER_SET,
  question?: string,
): AgentLayerContext {
  const detected = question ? questionFocus(question) : null;
  const focus = detected && detected.categories.length > 0 ? detected : null;
  const setCount = result.authorities
    .flatMap(({ regions }) => regions.flatMap(({ documents }) => documents))
    .filter(({ requirementSet }) => requirementSet).length;
  const recordsPerSet = Math.min(maxPerSet, Math.max(2, Math.floor(TOTAL_RECORD_BUDGET / Math.max(1, setCount))));
  const context: AgentLayerContext = {
    note: result.note,
    focus: null,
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
              sampleRequirements: sample(document.requirementSet.id, recordsPerSet, focus),
            }
            : null,
        })),
      })),
    })),
  };
  if (focus) {
    const matchedRequirements = context.authorities
      .flatMap(({ regions }) => regions.flatMap(({ documents }) => documents))
      .flatMap(({ requirementSet }) => requirementSet?.sampleRequirements ?? [])
      .filter(({ text, category }) => text !== undefined || focus.categories.includes(category)).length;
    context.focus = { categoriesAr: focus.categories.map(categoryLabel), matchedRequirements, note: FOCUS_NOTE };
  }
  return context;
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
