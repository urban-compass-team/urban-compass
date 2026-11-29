/**
 * TEST-ONLY scenario: the six illustrative scopes, fictional documents, demo
 * clauses and constraints that were on the public map until 28 Nov 2026.
 * They were removed from production because the boundaries did not match
 * actual boundaries; they live here only so UI, agent and 3D behaviour stay
 * tested independently of whatever real scopes are added later.
 */
import {
  clauseSchema,
  geometryConstraintSchema,
  sourceDocumentSchema,
  type Clause,
} from "@/contracts";
import { demoProvenance, makeDemoParcel, makeDemoScope, type DemoClause, type DemoData } from "@/data/spatialIdentityDemo";
import legacy from "./fixtures/legacy-demo-scopes.json";

const editionFor = (documentId: string) => ({ documentId, editionId: `${documentId}-ed-1` });

const documents = [
  { id: "demo-doc-a", title: "الدليل التوضيحي لاشتراطات البناء العامة", issuer: "جهة التخطيط التوضيحية (أ)" },
  { id: "demo-doc-b", title: "الدليل التوضيحي للمركز العمراني", issuer: "جهة التصميم العمراني التوضيحية (ب)" },
  { id: "demo-doc-c", title: "الاشتراطات التوضيحية للمناطق المجاورة للأودية", issuer: "جهة الأودية والبيئة التوضيحية (ج)" },
].map(({ id, title, issuer }) =>
  sourceDocumentSchema.parse({
    id,
    title,
    issuer,
    edition: { id: editionFor(id).editionId, label: "نسخة توضيحية 1", effectiveDate: null, status: "demo", provenance: demoProvenance },
  }),
);

const scopes = [
  { id: "demo-scope-a", nameAr: "جهة التخطيط التوضيحية (أ)", roleAr: "اشتراطات البناء العامة", color: "#2f6b55", demoDocumentId: "demo-doc-a", sourceDocumentId: "demo-doc-a", candidateDocumentIds: ["SRC-06", "SRC-09"] },
  { id: "demo-scope-b", nameAr: "جهة التصميم العمراني التوضيحية (ب)", roleAr: "كثافة ونسب البناء في المركز", color: "#8a5a00", demoDocumentId: "demo-doc-b", sourceDocumentId: "demo-doc-b", candidateDocumentIds: ["SRC-05"] },
  { id: "demo-scope-c", nameAr: "جهة الأودية والبيئة التوضيحية (ج)", roleAr: "حماية المناطق المجاورة للأودية", color: "#7c3aed", demoDocumentId: "demo-doc-c", sourceDocumentId: "demo-doc-c", candidateDocumentIds: ["SRC-03", "SRC-04"] },
  { id: "demo-scope-d", nameAr: "نطاق توضيحي مستوحى من وصف المحور التجاري المركزي", roleAr: "تصميم عمراني للمحور (من طريق العروبة إلى الدائري الشمالي كما وصفه الناشر)", color: "#0e7490", demoDocumentId: null, sourceDocumentId: "SRC-01", candidateDocumentIds: ["SRC-01", "SRC-02"] },
  { id: "demo-scope-e", nameAr: "نطاق عام توضيحي — وسط الرياض", roleAr: "أدلة عامة: تقسيمات الأراضي، كود البناء، خدمة الاشتراطات", color: "#64748b", demoDocumentId: null, sourceDocumentId: "SRC-05", candidateDocumentIds: ["SRC-05", "SRC-09", "SRC-06", "SRC-08"] },
  { id: "demo-scope-f", nameAr: "نطاق توضيحي مستوحى من كود وادي حنيفة", roleAr: "أكواد قطاعات الوادي (T2.2 وT4.2 وغيرها)", color: "#be185d", demoDocumentId: null, sourceDocumentId: "SRC-03", candidateDocumentIds: ["SRC-03", "SRC-04"] },
].map((meta) => makeDemoScope(meta, legacy.scopes[meta.id as keyof typeof legacy.scopes]));

const clause = (id: string, documentId: string, printedPage: number, summary: string): Clause =>
  clauseSchema.parse({
    id,
    source: editionFor(documentId),
    locator: { printedPage, pdfPage: null, section: null },
    summary,
    status: "demo",
    provenance: demoProvenance,
  });

const clauses: DemoClause[] = [
  { clause: clause("demo-clause-a-general", "demo-doc-a", 5, "يُقدَّم طلب الترخيص مرفقًا بمخططات معمارية موقّعة من مكتب معتمد (نص توضيحي)."), appliesTo: "all", noteAr: null },
  { clause: clause("demo-clause-a-setback", "demo-doc-a", 12, "ارتداد أمامي لا يقل عن 3 أمتار للمباني السكنية (قيمة توضيحية)."), appliesTo: "residential", noteAr: null },
  { clause: clause("demo-clause-a-height", "demo-doc-a", 14, "الارتفاع الأقصى للمباني السكنية 8 أمتار بما يعادل دورين (قيمة توضيحية)."), appliesTo: "residential", noteAr: null },
  { clause: clause("demo-clause-b-coverage", "demo-doc-b", 27, "نسبة البناء القصوى 60٪ من مساحة القطعة داخل نطاق المركز (قيمة توضيحية)."), appliesTo: "residential", noteAr: null },
  { clause: clause("demo-clause-b-commercial", "demo-doc-b", 31, "تخضع الأنشطة التجارية، ومنها المطاعم، لاشتراطات تشغيل إضافية قبل الترخيص (نص توضيحي)."), appliesTo: "restaurant", noteAr: "إتاحة النشاط التجاري على القطعة غير معروفة؛ اختيار النشاط لا يعني السماح به." },
  { clause: clause("demo-clause-c-wadi", "demo-doc-c", 9, "يُمنع البناء ضمن مسافة حماية من حد الوادي عندما تقع القطعة داخل النطاق (نص توضيحي دون قيمة محددة)."), appliesTo: "all", noteAr: "القطعة تتقاطع جزئيًا مع هذا النطاق، فانطباق الاشتراط غير محسوم." },
];

const constraints = [
  { id: "demo-constraint-setback", clauseId: "demo-clause-a-setback", kind: "setback", value: 3, unit: "m", edgeRole: "front" },
  { id: "demo-constraint-height", clauseId: "demo-clause-a-height", kind: "max_height", value: 8, unit: "m", edgeRole: null },
  { id: "demo-constraint-coverage", clauseId: "demo-clause-b-coverage", kind: "coverage", value: 60, unit: "percent", edgeRole: null },
].map((constraint) =>
  geometryConstraintSchema.parse({ ...constraint, streetNameAr: null, conditions: [], status: "demo", provenance: demoProvenance }),
);

/**
 * The parcel sits where it did when these scopes were drawn around it (central
 * Riyadh). It is classified residential (an invented value) with an assumed
 * building system, because requirements, 3D and the project check are offered
 * for residential parcels only.
 */
export const TEST_SCENARIO: DemoData = {
  parcel: makeDemoParcel(legacy.parcel, "DEMO-P001", "سكني"),
  neighbours: [],
  facts: { "DEMO-P001": { building: "vacant", existingFloors: null, streetWidthM: null, corner: false, buildingSystem: "T3.1" } },
  scopes,
  documents,
  clauses,
  constraints,
};
