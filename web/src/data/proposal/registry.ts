/**
 * Applicant proposal registry: activities, their input fields, and which
 * requirement records each input is checked against.
 *
 * Everything here is DATA. Adding an activity or a rule means adding an entry;
 * the form (`ProjectProposal`) and the evaluator (`lib/proposal/evaluate`) read
 * these tables and contain no activity-specific branches.
 *
 * Numeric limits are read from the copied requirement records
 * (`rule-records.json`, guarded by its parity test). The few limits that the
 * source keeps only in prose are written here and pinned to that prose by
 * `registry.test.ts`.
 *
 * Not regulatory authority: every record is `partial` (machine-extracted, not
 * human-reviewed) and the controlling edition for a parcel is unresolved.
 */
import extract from "./rule-records.json" with { type: "json" };

export type FieldId =
  | "landAreaM2"
  | "frontageM"
  | "coveragePercent"
  | "floors"
  | "upperAnnexPercentOfGround"
  | "upperAnnexPercentOfLand"
  | "frontShareWithin2mPercent"
  | "rearSetbackM"
  | "sideSetbackM"
  | "parkingCount"
  | "openSpaceType"
  | "unitCount"
  | "smallestUnitM2"
  | "unitsOver130";

export type FieldDef = {
  id: FieldId;
  labelAr: string;
  helpAr?: string;
  unitAr?: string;
  /**
   * A fact of the parcel itself (its area, its frontage), not a design choice.
   * It is read from the parcel card when the card holds it, shown apart from
   * the project inputs, and kept out of the match ratio.
   */
  parcelFact?: true;
} & (
  | { kind: "number"; integer?: boolean; max?: number }
  | { kind: "select"; options: readonly { value: string; labelAr: string }[] }
);

export type ActivityId = "villa" | "apartment" | "hangar";

export type ActivityDef = {
  id: ActivityId;
  labelAr: string;
  /** Development-type ids this activity corresponds to in the guides. Empty: no guide names it. */
  developmentTypeIds: readonly string[];
  fields: readonly FieldDef[];
};

const percent = { kind: "number", unitAr: "٪", max: 100 } as const;
const metres = { kind: "number", unitAr: "م" } as const;
const count = { kind: "number", integer: true } as const;

const landArea: FieldDef = { id: "landAreaM2", labelAr: "مساحة الأرض", kind: "number", unitAr: "م²", parcelFact: true };
const frontage: FieldDef = { id: "frontageM", labelAr: "عرض القطعة على الشارع الرئيسي", ...metres, parcelFact: true };
const coverage: FieldDef = {
  id: "coveragePercent", labelAr: "نسبة البناء (التغطية)", ...percent,
  helpAr: "مسقط الدور الأرضي ÷ مساحة الأرض، شاملة الملاحق الأرضية.",
};
const floors: FieldDef = { id: "floors", labelAr: "عدد الأدوار الكاملة", ...count, helpAr: "بدون الملحق العلوي." };
const frontShare: FieldDef = {
  id: "frontShareWithin2mPercent", labelAr: "الارتداد الأمامي (الشارع) — الدور الأرضي", ...percent,
  helpAr: "كم بالمئة من طول الواجهة الرئيسية ارتدادها بين صفر و2 م؟",
};
const parking: FieldDef = { id: "parkingCount", labelAr: "عدد المواقف داخل حد الملكية", ...count };

export const activities: readonly ActivityDef[] = [
  {
    id: "villa",
    labelAr: "فيلا",
    developmentTypeIds: ["villa", "detached_villa"],
    fields: [
      landArea, frontage, coverage, floors,
      { id: "upperAnnexPercentOfGround", labelAr: "الملحق العلوي", ...percent,
        helpAr: "نسبته من مساحة الدور الأرضي. اكتب 0 إذا لا يوجد ملحق." },
      frontShare,
      { id: "rearSetbackM", labelAr: "الارتداد الخلفي — الأدوار العلوية", ...metres },
      { id: "sideSetbackM", labelAr: "الارتداد الجانبي (الجار، الواجهة اليمنى) — الأدوار العلوية", ...metres },
      parking,
    ],
  },
  {
    id: "apartment",
    labelAr: "عمارة سكنية",
    developmentTypeIds: ["apartment_residential"],
    fields: [
      landArea, frontage,
      { id: "openSpaceType", labelAr: "نوع الفراغ المفتوح", kind: "select",
        helpAr: "يحدد الحد الأقصى لنسبة البناء.",
        options: [{ value: "courtyard", labelAr: "فناء داخلي" }, { value: "yard", labelAr: "حوش" }] },
      coverage, floors,
      { id: "upperAnnexPercentOfLand", labelAr: "الملاحق العلوية (خدمات مشتركة)", ...percent,
        helpAr: "نسبتها من مساحة الأرض. اكتب 0 إذا لا توجد." },
      frontShare,
      { id: "rearSetbackM", labelAr: "الارتداد الخلفي — كل الأدوار", ...metres },
      { id: "sideSetbackM", labelAr: "الارتداد الجانبي (الجيران) — أقل الجانبين، كل الأدوار", ...metres },
      { id: "unitCount", labelAr: "عدد الشقق", ...count },
      { id: "smallestUnitM2", labelAr: "مساحة أصغر شقة", kind: "number", unitAr: "م²" },
      { id: "unitsOver130", labelAr: "عدد الشقق الأكبر من 130 م²", ...count },
      parking,
    ],
  },
  // No residential guide in the repository names this activity, so it has no
  // fields: there is nothing to check an input against. It stays selectable so
  // the applicant is told so instead of finding the option missing.
  { id: "hangar", labelAr: "هنجر", developmentTypeIds: [], fields: [] },
];

export type Check =
  | { kind: "max" | "min"; field: FieldId; limit: number; unitAr: string; percentOf?: FieldId; basisAr?: string }
  | { kind: "range"; field: FieldId; min: number; max: number; unitAr: string }
  /** One space per unit up to 130 m², two per larger unit (T41-APT-PARK-COUNT). */
  | { kind: "parking-per-unit"; perUnit: number; perLargeUnit: number };

export type Condition =
  | { field: FieldId; op: "lte" | "gt"; value: number; unitAr: string }
  | { field: FieldId; op: "eq"; value: string; labelAr: string };

export type RuleDef = {
  recordId: string;
  /** The design element the rule governs, in the applicant's words. */
  elementAr: string;
  /** Why this rule shows up for this activity. */
  whyAr: string;
  when?: Condition;
  /** Empty: the system does not evaluate this rule; it goes to a specialist. */
  checks: readonly Check[];
  reviewReasonAr?: string;
};

export type RuleSet = {
  /** Building-system code on the parcel card. */
  systemCode: string;
  developmentTypeId: string;
  documentId: string;
  rules: readonly RuleDef[];
};

type SourceRecord = (typeof extract.guides)[number]["records"][number];
const records = new Map<string, SourceRecord>(extract.guides.flatMap(({ records }) => records.map((r) => [r.id, r] as const)));

export function recordOf(recordId: string): SourceRecord {
  const record = records.get(recordId);
  if (!record) throw new Error(`Unknown requirement record: ${recordId}`);
  return record;
}

/** Build a check straight from the record's structured constraint, so the limit cannot drift from the source. */
function fromRecord(recordId: string, field: FieldId, unitAr: string, extra: { percentOf?: FieldId; basisAr?: string } = {}): Check {
  const constraint = recordOf(recordId).constraint as { comparator: string; value: number; valueMax?: number } | null;
  if (constraint?.comparator === "max" || constraint?.comparator === "min") {
    return { kind: constraint.comparator, field, limit: constraint.value, unitAr, ...extra };
  }
  if (constraint?.comparator === "range" && constraint.valueMax !== undefined) {
    return { kind: "range", field, min: constraint.value, max: constraint.valueMax, unitAr };
  }
  throw new Error(`Record ${recordId} has no max/min/range constraint`);
}

export const ruleSets: readonly RuleSet[] = [
  {
    systemCode: "T3.1",
    developmentTypeId: "villa",
    documentId: "WH-T3.1-v4.0",
    rules: [
      { recordId: "T31-LOT-AREA", elementAr: "قطعة الأرض", whyAr: "يحدد أصغر أرض يُسمح عليها بنمط الفلة في هذا المقطع.",
        checks: [fromRecord("T31-LOT-AREA", "landAreaM2", "م²")] },
      { recordId: "T31-LOT-FRONT", elementAr: "واجهة القطعة", whyAr: "يحدد أقل عرض للقطعة على الشارع الرئيسي.",
        checks: [fromRecord("T31-LOT-FRONT", "frontageM", "م")] },
      { recordId: "T31-COV-SMALL", elementAr: "مسقط الدور الأرضي", whyAr: "نسبة البناء التي أدخلتها تُقارن بحد التغطية لشريحة مساحة أرضك.",
        when: { field: "landAreaM2", op: "lte", value: 2500, unitAr: "م²" },
        checks: [fromRecord("T31-COV-SMALL", "coveragePercent", "٪", { percentOf: "landAreaM2" })] },
      { recordId: "T31-COV-LARGE", elementAr: "مسقط الدور الأرضي", whyAr: "نسبة البناء التي أدخلتها تُقارن بحد التغطية لشريحة مساحة أرضك.",
        when: { field: "landAreaM2", op: "gt", value: 2500, unitAr: "م²" },
        checks: [fromRecord("T31-COV-LARGE", "coveragePercent", "٪", { percentOf: "landAreaM2" })] },
      { recordId: "T31-FLOORS", elementAr: "عدد الأدوار", whyAr: "يحدد أقصى عدد للأدوار الكاملة؛ الملحق العلوي يُحسب في بند مستقل.",
        checks: [fromRecord("T31-FLOORS", "floors", "دور")] },
      { recordId: "T31-ANNEX-UPPER", elementAr: "الملحق العلوي", whyAr: "يحدد أقصى مساحة للملحق العلوي فوق الدورين.",
        checks: [fromRecord("T31-ANNEX-UPPER", "upperAnnexPercentOfGround", "٪", { basisAr: "من مساحة الدور الأرضي" })] },
      { recordId: "T31-SB-MAIN-GF", elementAr: "الواجهة الرئيسية — الدور الأرضي", whyAr: "الارتداد الأمامي في هذا الدليل نسبة من طول الواجهة، لا مسافة واحدة.",
        checks: [fromRecord("T31-SB-MAIN-GF", "frontShareWithin2mPercent", "٪", { basisAr: "من طول الواجهة ضمن صفر–2 م" })] },
      { recordId: "T31-SB-REAR-UP", elementAr: "الواجهة الخلفية — الأدوار العلوية", whyAr: "ينظّم بُعد الأدوار العلوية عن الحد الخلفي.",
        checks: [fromRecord("T31-SB-REAR-UP", "rearSetbackM", "م")] },
      { recordId: "T31-SB-SIDE2-UP", elementAr: "الواجهة الجانبية 2 (اليمنى) — الأدوار العلوية", whyAr: "ينظّم بُعد الأدوار العلوية عن الجار الأيمن.",
        checks: [fromRecord("T31-SB-SIDE2-UP", "sideSetbackM", "م")] },
      { recordId: "T31-SB-SIDE1", elementAr: "الواجهة الجانبية 1 (اليسرى)", whyAr: "ينظّم البناء على الحد الأيسر، وله حالات خاصة عند وجود جار قائم.",
        checks: [],
        reviewReasonAr: "صياغة الدليل تحتمل قراءتين (البناء على الصامت «يجب» أم «يُسمح»)، ولها حالة خاصة عند وجود جار قائم (ص 33). لا يحسمها النظام آلياً." },
      { recordId: "T31-PARKING", elementAr: "المواقف", whyAr: "يحدد أقل عدد من المواقف داخل حد الملكية.",
        checks: [fromRecord("T31-PARKING", "parkingCount", "موقف")] },
    ],
  },
  {
    systemCode: "T4.1",
    developmentTypeId: "apartment_residential",
    documentId: "WH-T4.1-v3.0",
    rules: [
      { recordId: "T41-APT-LOT-A", elementAr: "قطعة الأرض", whyAr: "يحدد أصغر أرض يُسمح عليها بنمط العمارة.",
        checks: [fromRecord("T41-APT-LOT-A", "landAreaM2", "م²")] },
      { recordId: "T41-APT-LOT-W", elementAr: "واجهة القطعة", whyAr: "يحدد أقل وأكبر عرض للقطعة على الشارع الرئيسي.",
        checks: [fromRecord("T41-APT-LOT-W", "frontageM", "م")] },
      { recordId: "T41-APT-COV-CY", elementAr: "مسقط الدور الأرضي", whyAr: "حد نسبة البناء يتبع نوع الفراغ المفتوح الذي اخترته.",
        when: { field: "openSpaceType", op: "eq", value: "courtyard", labelAr: "فناء داخلي" },
        checks: [fromRecord("T41-APT-COV-CY", "coveragePercent", "٪", { percentOf: "landAreaM2" })] },
      { recordId: "T41-APT-COV-HOSH", elementAr: "مسقط الدور الأرضي", whyAr: "حد نسبة البناء يتبع نوع الفراغ المفتوح الذي اخترته.",
        when: { field: "openSpaceType", op: "eq", value: "yard", labelAr: "حوش" },
        checks: [fromRecord("T41-APT-COV-HOSH", "coveragePercent", "٪", { percentOf: "landAreaM2" })] },
      { recordId: "T41-APT-FLOORS", elementAr: "عدد الأدوار والملاحق العلوية", whyAr: "يحدد أقل وأكثر عدد للأدوار، ونسبة الملاحق العلوية.",
        checks: [
          fromRecord("T41-APT-FLOORS", "floors", "دور"),
          // The 10% is stated in the record's prose only; pinned by registry.test.ts.
          { kind: "max", field: "upperAnnexPercentOfLand", limit: 10, unitAr: "٪", basisAr: "من مساحة الأرض" },
        ] },
      { recordId: "T41-APT-SB-MAIN", elementAr: "الواجهة الرئيسية — الدور الأرضي", whyAr: "الارتداد الأمامي في هذا الدليل نسبة من طول الواجهة، لا مسافة واحدة.",
        checks: [fromRecord("T41-APT-SB-MAIN", "frontShareWithin2mPercent", "٪", { basisAr: "من طول الواجهة ضمن صفر–2 م" })] },
      { recordId: "T41-APT-SB-REAR", elementAr: "الواجهة الخلفية — كل الأدوار", whyAr: "ينظّم بُعد المبنى عن الحد الخلفي.",
        checks: [fromRecord("T41-APT-SB-REAR", "rearSetbackM", "م")] },
      { recordId: "T41-APT-SB-SIDE", elementAr: "الواجهات الجانبية — كل الأدوار", whyAr: "ينظّم بُعد المبنى عن الجيران من الجهتين.",
        checks: [fromRecord("T41-APT-SB-SIDE", "sideSetbackM", "م")] },
      { recordId: "T41-APT-RES-DEF", elementAr: "الوحدات السكنية", whyAr: "تعريف العمارة السكنية في الدليل: عدد الوحدات ومساحة أصغرها.",
        checks: [
          fromRecord("T41-APT-RES-DEF", "unitCount", "وحدة"),
          // The 100 m² is stated in the record's prose only; pinned by registry.test.ts.
          { kind: "min", field: "smallestUnitM2", limit: 100, unitAr: "م²" },
        ] },
      { recordId: "T41-APT-PARK-COUNT", elementAr: "المواقف", whyAr: "عدد المواقف المطلوب يتبع عدد الشقق ومساحاتها.",
        // 1 and 2 spaces, threshold 130 m²: prose of the record; pinned by registry.test.ts.
        checks: [{ kind: "parking-per-unit", perUnit: 1, perLargeUnit: 2 }] },
    ],
  },
];

export type GuideInfo = (typeof extract.guides)[number];
export const guides: readonly GuideInfo[] = extract.guides;

/** Ids of the fields that describe the parcel rather than the design. */
export const parcelFactIds: ReadonlySet<FieldId> = new Set(
  activities.flatMap(({ fields }) => fields.filter(({ parcelFact }) => parcelFact).map(({ id }) => id)),
);

/**
 * A rule about the parcel itself: every one of its checks reads a parcel fact.
 * Such a rule cannot be met by changing the design.
 */
export const isParcelRule = (rule: RuleDef): boolean =>
  rule.checks.length > 0 && rule.checks.every((check) => check.kind !== "parking-per-unit" && parcelFactIds.has(check.field));

export const activityById = (id: ActivityId) => activities.find((activity) => activity.id === id)!;
