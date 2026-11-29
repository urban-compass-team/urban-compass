/**
 * Deterministic check of an applicant's proposal against the prepared
 * requirement records. Pure: same inputs, same findings; no model involved.
 *
 * Statuses follow the product document (D1 §7):
 *   applicability: applicable / not-applicable (with reason) / unresolved
 *   outcome of an applicable rule: satisfied / needs-change / missing-input / needs-review
 *
 * The result is advisory. It compares what the applicant DECLARED with records
 * that are still `partial`; it never certifies compliance and never decides
 * which edition governs a parcel.
 */
import {
  activityById, guides, isParcelRule, recordOf, ruleSets,
  type ActivityId, type Check, type Condition, type FieldDef, type FieldId, type GuideInfo, type RuleDef,
} from "@/data/proposal/registry";

export type FieldValue = number | string | null;
export type ProposalValues = Partial<Record<FieldId, FieldValue>>;

export type Applicability = "applicable" | "not-applicable" | "unresolved";
export type Outcome = "satisfied" | "needs-change" | "missing-input" | "needs-review";

export type Measure = {
  field: FieldId;
  labelAr: string;
  value: number;
  unitAr: string;
  /** The limit in words, e.g. «60٪ كحد أقصى». */
  limitAr: string;
  ok: boolean;
  /** How far off, or the margin, in words. */
  detailAr: string;
};

/** What a rule is about: the parcel as it is, or the design the applicant proposes. */
export type FindingScope = "parcel" | "design";

export type Finding = {
  recordId: string;
  scope: FindingScope;
  titleAr: string;
  elementAr: string;
  whyAr: string;
  textAr: string;
  exceptionsAr: readonly string[];
  page: number;
  sectionAr: string;
  evidenceStatus: string;
  applicability: Applicability;
  outcome: Outcome | null;
  reasonAr: string;
  measures: Measure[];
  missingFields: FieldId[];
};

/** What the system is able to check for this parcel and activity. */
export type Coverage =
  | { kind: "ready" }
  /** No guide in the registry names this activity under residential use. */
  | { kind: "no-basis" }
  | { kind: "no-system" }
  | { kind: "no-guide"; systemCode: string }
  | { kind: "type-not-in-guide"; systemCode: string; guideTypesAr: string[] }
  | { kind: "rules-not-prepared"; systemCode: string };

/** How the parcel itself stands against the lot limits of the chosen type. */
export type ParcelSummary = {
  satisfied: number;
  notMet: number;
  missingInput: number;
  total: number;
  /** fails: a limit is not met; incomplete: a fact is missing; meets: every prepared lot limit is met. */
  status: "meets" | "fails" | "incomplete";
};

/** Counts of the DESIGN rules only; the parcel's own facts are in `parcel`. */
export type ProposalSummary = {
  satisfied: number;
  needsChange: number;
  missingInput: number;
  needsReview: number;
  notApplicable: number;
  unresolved: number;
  /** satisfied + needsChange: the rules actually compared with an input. */
  checked: number;
  /** satisfied ÷ checked; null when nothing was checked. */
  ratio: number | null;
  /** Design rules prepared for this activity in this version. */
  prepared: number;
  /** Numeric requirements the guide holds for this development type. */
  numericInGuide: number | null;
  parcel: ParcelSummary;
};

export type ProposalResult = {
  coverage: Coverage;
  source: (GuideInfo["document"] & { humanReviewed: boolean }) | null;
  findings: Finding[];
  summary: ProposalSummary;
};

const emptySummary: ProposalSummary = {
  satisfied: 0, needsChange: 0, missingInput: 0, needsReview: 0, notApplicable: 0, unresolved: 0,
  checked: 0, ratio: null, prepared: 0, numericInGuide: null,
  parcel: { satisfied: 0, notMet: 0, missingInput: 0, total: 0, status: "incomplete" },
};

/** Plain Latin digits, at most two decimals, no thousands separator. */
export const formatNumber = (value: number) => String(Number(value.toFixed(2)));

function normalizeDigits(value: string) {
  return value.replace(/[٠-٩۰-۹]/g, (digit) => String(digit.charCodeAt(0) - (digit <= "٩" ? 0x660 : 0x6f0)))
    .replace(/٫/g, ".");
}

/** Turn what was typed into a value. Empty stays null: a missing input is never zero. */
export function parseFieldValue(field: FieldDef, raw: string): { value: FieldValue; errorAr?: string } {
  const text = normalizeDigits(raw).trim();
  if (!text) return { value: null };
  if (field.kind === "select") {
    return field.options.some(({ value }) => value === text) ? { value: text } : { value: null, errorAr: "اختر من القائمة." };
  }
  if (!/^\d+(\.\d+)?$/.test(text)) return { value: null, errorAr: "اكتب رقماً موجباً." };
  const value = Number(text);
  if (field.integer && !Number.isInteger(value)) return { value: null, errorAr: "اكتب عدداً صحيحاً." };
  if (field.max !== undefined && value > field.max) return { value: null, errorAr: `القيمة لا تتجاوز ${field.max}.` };
  return { value };
}

const numberOf = (values: ProposalValues, field: FieldId) => {
  const value = values[field];
  return typeof value === "number" && Number.isFinite(value) ? value : null;
};

function resolveCondition(condition: Condition | undefined, values: ProposalValues, labelOf: (field: FieldId) => string):
  { applicability: Applicability; reasonAr: string; missing: FieldId[] } {
  if (!condition) return { applicability: "applicable", reasonAr: "", missing: [] };
  const label = labelOf(condition.field);
  if (condition.op === "eq") {
    const value = values[condition.field];
    if (typeof value !== "string") {
      return { applicability: "unresolved", reasonAr: `يتوقف انطباقه على «${label}»، ولم يُحدد بعد.`, missing: [condition.field] };
    }
    return value === condition.value
      ? { applicability: "applicable", reasonAr: `ينطبق لأن «${label}» هو ${condition.labelAr}.`, missing: [] }
      : { applicability: "not-applicable", reasonAr: `لا ينطبق: يخص حالة «${condition.labelAr}»، والمختار غيرها.`, missing: [] };
  }
  const value = numberOf(values, condition.field);
  if (value === null) {
    return { applicability: "unresolved", reasonAr: `يتوقف انطباقه على «${label}»، ولم تُدخل بعد.`, missing: [condition.field] };
  }
  const limit = `${formatNumber(condition.value)} ${condition.unitAr}`;
  const holds = condition.op === "lte" ? value <= condition.value : value > condition.value;
  const relation = value <= condition.value ? "لا تتجاوز" : "تتجاوز";
  return {
    applicability: holds ? "applicable" : "not-applicable",
    reasonAr: `${holds ? "ينطبق" : "لا ينطبق"}: ${label} ${formatNumber(value)} ${condition.unitAr} ${relation} ${limit}.`,
    missing: [],
  };
}

type CheckResult = { measure?: Measure; missing: FieldId[]; noteAr?: string };

function runCheck(check: Check, values: ProposalValues, labelOf: (field: FieldId) => string): CheckResult {
  if (check.kind === "parking-per-unit") {
    const units = numberOf(values, "unitCount");
    const large = numberOf(values, "unitsOver130");
    const spaces = numberOf(values, "parkingCount");
    const missing = ([["unitCount", units], ["unitsOver130", large], ["parkingCount", spaces]] as const)
      .filter(([, value]) => value === null).map(([field]) => field);
    if (units === null || large === null || spaces === null) return { missing };
    if (large > units) {
      return { missing: ["unitsOver130"], noteAr: "عدد الشقق الأكبر من 130 م² يتجاوز عدد الشقق؛ صحّح أحدهما." };
    }
    const required = (units - large) * check.perUnit + large * check.perLargeUnit;
    const ok = spaces >= required;
    return { missing: [], measure: {
      field: "parkingCount", labelAr: labelOf("parkingCount"), value: spaces, unitAr: "موقف",
      limitAr: `${required} موقف كحد أدنى (${units - large} × ${check.perUnit} + ${large} × ${check.perLargeUnit})`,
      ok, detailAr: ok ? `مستوفى بزيادة ${spaces - required}.` : `ينقص ${required - spaces}.`,
    } };
  }

  const value = numberOf(values, check.field);
  if (value === null) return { missing: [check.field] };
  const base = { field: check.field, labelAr: labelOf(check.field), value, unitAr: check.unitAr };
  const unit = check.unitAr;

  if (check.kind === "range") {
    const ok = value >= check.min && value <= check.max;
    const detailAr = ok ? "ضمن المدى." : value < check.min
      ? `أقل من الحد الأدنى بـ ${formatNumber(check.min - value)} ${unit}.`
      : `أعلى من الحد الأقصى بـ ${formatNumber(value - check.max)} ${unit}.`;
    return { missing: [], measure: { ...base, ok, detailAr,
      limitAr: `من ${formatNumber(check.min)} إلى ${formatNumber(check.max)} ${unit}` } };
  }

  const basis = check.basisAr ? ` ${check.basisAr}` : "";
  const isMax = check.kind === "max";
  const ok = isMax ? value <= check.limit : value >= check.limit;
  const gap = Math.abs(value - check.limit);
  let detailAr = ok
    ? (gap === 0 ? "على الحد تماماً." : `مستوفى بهامش ${formatNumber(gap)} ${unit}.`)
    : `${isMax ? "يتجاوز الحد بـ" : "ينقص عن الحد بـ"} ${formatNumber(gap)} ${unit}.`;
  // A percentage of a known area is easier to act on as square metres.
  const whole = check.percentOf ? numberOf(values, check.percentOf) : null;
  if (!ok && whole !== null) detailAr += ` أي نحو ${formatNumber((gap / 100) * whole)} م².`;
  return { missing: [], measure: { ...base, ok, detailAr,
    limitAr: `${formatNumber(check.limit)}${unit === "٪" ? "" : " "}${unit}${basis} كحد ${isMax ? "أقصى" : "أدنى"}` } };
}

function evaluateRule(rule: RuleDef, values: ProposalValues, labelOf: (field: FieldId) => string): Finding {
  const record = recordOf(rule.recordId);
  const scope: FindingScope = isParcelRule(rule) ? "parcel" : "design";
  const base = {
    recordId: rule.recordId, scope, titleAr: record.title, elementAr: rule.elementAr, whyAr: rule.whyAr,
    textAr: record.conditionText, exceptionsAr: "exceptions" in record && record.exceptions ? record.exceptions : [],
    page: record.page, sectionAr: record.section, evidenceStatus: record.evidenceStatus,
  };
  const condition = resolveCondition(rule.when, values, labelOf);
  if (condition.applicability !== "applicable") {
    return { ...base, applicability: condition.applicability, outcome: null, reasonAr: condition.reasonAr,
      measures: [], missingFields: condition.missing };
  }
  if (rule.checks.length === 0) {
    return { ...base, applicability: "applicable", outcome: "needs-review", measures: [], missingFields: [],
      reasonAr: rule.reviewReasonAr ?? "لا يفحص النظام هذا البند آلياً." };
  }
  const results = rule.checks.map((check) => runCheck(check, values, labelOf));
  const measures = results.flatMap(({ measure }) => (measure ? [measure] : []));
  const missingFields = [...new Set(results.flatMap(({ missing }) => missing))];
  const note = results.find(({ noteAr }) => noteAr)?.noteAr;
  // A measured violation is reported even if another input of the same record is still missing.
  const outcome: Outcome = measures.some(({ ok }) => !ok) ? "needs-change"
    : missingFields.length ? "missing-input" : "satisfied";
  const reasonAr = outcome === "missing-input"
    ? note ?? `ينقصه: ${missingFields.map((field) => `«${labelOf(field)}»`).join("، ")}.`
    : `${scope === "parcel" ? "بيان القطعة" : "المدخل"} ${outcome === "needs-change" ? "لا يطابق" : "يطابق"} الحد في هذا البند.`;
  return { ...base, applicability: "applicable", outcome, reasonAr: [condition.reasonAr, reasonAr].filter(Boolean).join(" "),
    measures, missingFields };
}

export function evaluateProposal(input: { systemCode: string | null; activityId: ActivityId; values: ProposalValues }): ProposalResult {
  const activity = activityById(input.activityId);
  const none = (coverage: Coverage): ProposalResult => ({ coverage, source: null, findings: [], summary: emptySummary });

  if (activity.developmentTypeIds.length === 0) return none({ kind: "no-basis" });
  if (!input.systemCode) return none({ kind: "no-system" });
  const systemCode = input.systemCode;
  const guide = guides.find(({ document }) => document.code === systemCode);
  if (!guide) return none({ kind: "no-guide", systemCode });
  const typeIds = guide.developmentTypes.map(({ id }) => id).filter((id) => activity.developmentTypeIds.includes(id));
  if (typeIds.length === 0) {
    return none({ kind: "type-not-in-guide", systemCode, guideTypesAr: guide.developmentTypes.map(({ nameAr }) => nameAr) });
  }
  const ruleSet = ruleSets.find((set) => set.systemCode === systemCode && typeIds.includes(set.developmentTypeId));
  if (!ruleSet) return none({ kind: "rules-not-prepared", systemCode });

  const labels = new Map(activity.fields.map(({ id, labelAr }) => [id, labelAr]));
  const labelOf = (field: FieldId) => labels.get(field) ?? field;
  const findings = ruleSet.rules.map((rule) => evaluateRule(rule, input.values, labelOf));
  // The ratio is about the design. A parcel below a lot limit is reported apart:
  // the applicant cannot fix it by changing what they propose.
  const design = findings.filter(({ scope }) => scope === "design");
  const lot = findings.filter(({ scope }) => scope === "parcel");
  const lotCount = (outcome: Outcome) => lot.filter((finding) => finding.outcome === outcome).length;
  const parcel = {
    satisfied: lotCount("satisfied"), notMet: lotCount("needs-change"), missingInput: lotCount("missing-input"), total: lot.length,
  };
  const countOf = (outcome: Outcome) => design.filter((finding) => finding.outcome === outcome).length;
  const satisfied = countOf("satisfied");
  const needsChange = countOf("needs-change");
  const checked = satisfied + needsChange;
  const stats = (guide.stats as Record<string, { withNumericConstraint: number } | undefined>)[ruleSet.developmentTypeId];

  return {
    coverage: { kind: "ready" },
    source: { ...guide.document, humanReviewed: guide.humanReviewed },
    findings,
    summary: {
      satisfied, needsChange, checked,
      missingInput: countOf("missing-input"),
      needsReview: countOf("needs-review"),
      notApplicable: design.filter(({ applicability }) => applicability === "not-applicable").length,
      unresolved: design.filter(({ applicability }) => applicability === "unresolved").length,
      ratio: checked === 0 ? null : satisfied / checked,
      prepared: design.length,
      numericInGuide: stats?.withNumericConstraint ?? null,
      parcel: {
        ...parcel,
        status: parcel.notMet > 0 ? "fails" : parcel.satisfied === parcel.total ? "meets" : "incomplete",
      },
    },
  };
}

/** The limits that currently govern one field, for the hint under its input. */
export function limitsForField(result: ProposalResult, field: FieldId): { limitAr: string; page: number; recordId: string }[] {
  if (result.coverage.kind !== "ready" || !result.source) return [];
  const set = ruleSets.find(({ documentId }) => documentId === result.source!.id);
  if (!set) return [];
  return set.rules.flatMap((rule) => {
    const finding = result.findings.find(({ recordId }) => recordId === rule.recordId);
    if (!finding || finding.applicability === "not-applicable") return [];
    return rule.checks.flatMap((check) => {
      if (check.kind === "parking-per-unit") {
        return field === "parkingCount"
          ? [{ limitAr: `${check.perUnit} لكل شقة حتى 130 م²، و${check.perLargeUnit} لكل شقة أكبر`, page: finding.page, recordId: rule.recordId }]
          : [];
      }
      if (check.field !== field) return [];
      const unit = check.unitAr === "٪" ? "٪" : ` ${check.unitAr}`;
      const limitAr = check.kind === "range"
        ? `من ${formatNumber(check.min)} إلى ${formatNumber(check.max)}${unit}`
        : `${check.kind === "max" ? "الحد الأقصى" : "الحد الأدنى"} ${formatNumber(check.limit)}${unit}`;
      const when = finding.applicability === "unresolved" ? rule.when : undefined;
      const condition = !when ? "" : when.op === "eq" ? ` (${when.labelAr})`
        : ` (${when.op === "lte" ? "حتى" : "أكبر من"} ${formatNumber(when.value)} ${when.unitAr})`;
      return [{ limitAr: limitAr + condition, page: finding.page, recordId: rule.recordId }];
    });
  });
}
