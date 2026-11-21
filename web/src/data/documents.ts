/**
 * Register of REAL official planning documents, built from the team's audited
 * shortlist in docs/research/2026-11-19-official-planning-guides.md.
 *
 * What this register is: titles, issuers, observed editions and OFFICIAL links,
 * plus the geographic scope AS DESCRIBED BY THE PUBLISHER (text only).
 * What it is NOT: proof that any document applies to any parcel, proof of the
 * controlling edition, or a license to republish content. No PDF text or maps
 * are copied here; every entry links to the publisher's own page or file.
 * That is why every edition carries status "partial", never "verified".
 *
 * Graph shape (relational, per the 2026-11-21 team decision §5):
 *   RegisteredDocument --(coveredBy: text scope)--> publisher description
 *   DemoScope.documentIds --(candidate-of)--> RegisteredDocument.id
 */
import { sourceDocumentSchema, type SourceDocument } from "../contracts";

export type RegisteredDocument = {
  document: SourceDocument;
  /** The publisher's own page or file. We link out; we never re-host. */
  officialUrl: string;
  /** Geographic/subject scope exactly as the publisher describes it (summarised). */
  scopeAsPublishedAr: string;
  /** What is still missing before any site-specific use (from the research audit). */
  missingEvidenceAr: string;
};

type Entry = {
  id: string;
  titleAr: string;
  issuerAr: string;
  editionLabel: string | null;
  effectiveDate: string | null;
  officialUrl: string;
  scopeAsPublishedAr: string;
  missingEvidenceAr: string;
};

const entries: Entry[] = [
  {
    id: "SRC-01",
    titleAr: "دليل التصميم العمراني للمحور التجاري المركزي — المجلد الأول",
    issuerAr: "الهيئة الملكية لمدينة الرياض",
    editionLabel: "نسخة 2026 (كما ظهرت على الملف)",
    effectiveDate: null,
    officialUrl: "https://www.rcrc.gov.sa/static/app/uploads/2026/06/Artery_Manual_Volume1_20260619.pdf",
    scopeAsPublishedAr:
      "المحور التجاري المركزي الممتد من طريق العروبة جنوبًا إلى الطريق الدائري الشمالي، ويُقرأ مع المجلد الثاني.",
    missingEvidenceAr: "إثبات رسمي لوقوع أي قطعة داخل الحد، وتصنيفات الواجهات من المجلد الثاني.",
  },
  {
    id: "SRC-02",
    titleAr: "المحور التجاري المركزي — المجلد الثاني (فهرس منشورات الناشر)",
    issuerAr: "الهيئة الملكية لمدينة الرياض",
    editionLabel: null,
    effectiveDate: null,
    officialUrl: "https://www.rcrc.gov.sa/publications/",
    scopeAsPublishedAr: "المخطط التنظيمي وإرشادات المحور الأخضر المصاحبة للمجلد الأول.",
    missingEvidenceAr: "الحصول على الأصل الحالي والتحقق من حدود الخرائط والإصدار وإذن الاقتباس.",
  },
  {
    id: "SRC-03",
    titleAr: "كود وادي حنيفة التطبيقي — القسم T2.2",
    issuerAr: "الهيئة الملكية لمدينة الرياض",
    editionLabel: "الإصدار 4.0 / 2025 (كما ظهر على الغلاف)",
    effectiveDate: null,
    officialUrl: "https://hanifaurbancode.rcrc.gov.sa/wp-content/uploads/2024/10/T2.2.pdf",
    scopeAsPublishedAr: "قسم المزارع الحضرية T2.2 ضمن كود وادي حنيفة العمراني.",
    missingEvidenceAr:
      "إثبات أن قطعة بعينها مصنفة T2.2، والتحقق البصري من الإصدار النافذ وصفحات الجداول. توجد نسخ أقدم (3.0/2024) فلا تُخلط البنود بين الإصدارات.",
  },
  {
    id: "SRC-04",
    titleAr: "كود وادي حنيفة التطبيقي — القسم T4.2 (صفحة الناشر)",
    issuerAr: "الهيئة الملكية لمدينة الرياض",
    editionLabel: "صفحة النشر بتاريخ 2025-04-17",
    effectiveDate: null,
    officialUrl: "https://www.rcrc.gov.sa/publications/t-4-2/",
    scopeAsPublishedAr: "أنماط تطوير وعمارة تعتمد على القسم داخل نطاق كود وادي حنيفة.",
    missingEvidenceAr: "الرمز الرسمي للقطعة المختارة؛ ولا يُستبدل T4.2 بـ T2.2 أو العكس.",
  },
  {
    id: "SRC-05",
    titleAr: "دليل ضوابط ومعايير تخطيط تقسيمات الأراضي بمدينة الرياض",
    issuerAr: "الهيئة الملكية لمدينة الرياض",
    editionLabel: "v1.0 / 2026 (نشر 2026-11-09)",
    effectiveDate: null,
    officialUrl: "https://www.rcrc.gov.sa/static/app/uploads/2026/11/Land_Subdivision_Manual.pdf",
    scopeAsPublishedAr:
      "تقسيمات وإعادة تخطيط الأراضي داخل النطاق العمراني للرياض، مع استثناءات صريحة لمناطق الأكواد الخاصة (وادي حنيفة، المسار الرياضي، المنطقة الصناعية الجنوبية، المناطق التاريخية) — ص8.",
    missingEvidenceAr: "تأكيد النطاق العمراني ووجود أو غياب استثناء كود خاص لموقع بعينه.",
  },
  {
    id: "SRC-06",
    titleAr: "خدمة إصدار اشتراطات البناء — أمانة منطقة الرياض",
    issuerAr: "أمانة منطقة الرياض",
    editionLabel: "صفحة خدمة رسمية",
    effectiveDate: null,
    officialUrl: "https://www.alriyadh.gov.sa/ar/services/40?mainServiceCode=2",
    scopeAsPublishedAr: "خدمة رسمية تصدر نتيجة اشتراطات بناء لقطعة محددة (مدة معلنة: 5 أيام عمل).",
    missingEvidenceAr: "عينة ناتج حقيقية بإذن استخدام مشروع؛ أقوى دليل لكل قطعة إذا توفرت.",
  },
  {
    id: "SRC-08",
    titleAr: "بلدي — الاستعلام عن اشتراطات الأنشطة",
    issuerAr: "وزارة البلديات والإسكان / بلدي",
    editionLabel: null,
    effectiveDate: null,
    officialUrl: "https://apps.balady.gov.sa/LicenseStandard/Default",
    scopeAsPublishedAr: "فئة النشاط والموقع والاشتراطات العامة والخاصة للأنشطة التجارية.",
    missingEvidenceAr:
      "اشتراطات ترخيص النشاط لا تثبت وحدها أن النشاط استخدام أرضٍ مسموح على قطعة بعينها.",
  },
  {
    id: "SRC-09",
    titleAr: "كود البناء السعودي SBC 201",
    issuerAr: "اللجنة الوطنية لكود البناء السعودي",
    editionLabel: "إصدار 2024 مع فهرس التحديثات الرسمي",
    effectiveDate: null,
    officialUrl: "https://www.sbc.gov.sa/ar/BC/Pages/BuildingCode/BCDetails.aspx?codeId=201&year=2024",
    scopeAsPublishedAr: "متطلبات وطنية للسلامة والتصميم والإشغال؛ طبقة تقنية بعد معرفة نوع المشروع.",
    missingEvidenceAr: "لا يُتخذ الكود الوطني دليلًا على تصنيف قطعة أو استخدام أرض مسموح.",
  },
];

const officialPartialProvenance = (url: string, label: string) => ({
  label,
  kind: "official" as const,
  url,
  disclosure: "public" as const,
});

/** The register, validated through the shared contracts at module load. */
export const documentRegister: RegisteredDocument[] = entries.map(
  ({ id, titleAr, issuerAr, editionLabel, effectiveDate, officialUrl, scopeAsPublishedAr, missingEvidenceAr }) => ({
    document: sourceDocumentSchema.parse({
      id,
      title: titleAr,
      issuer: issuerAr,
      edition: {
        id: `${id}-observed`,
        label: editionLabel,
        effectiveDate,
        // "partial": the official source is linked, but the controlling edition,
        // currency and reuse permission are NOT verified (research audit, §5).
        status: "partial",
        provenance: officialPartialProvenance(officialUrl, "رابط رسمي ملاحظ في التدقيق البحثي 2026-11-19"),
      },
    }),
    officialUrl,
    scopeAsPublishedAr,
    missingEvidenceAr,
  }),
);

export const documentById = new Map(documentRegister.map((entry) => [entry.document.id, entry]));
