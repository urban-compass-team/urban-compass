import "server-only";
import { z } from "zod";
import { siteAnalysisSchema, statusSchema } from "../../contracts";
import { publicConflictEvidence } from "../../lib/analyzeSite";
import { citationSchema, publicCitation } from "./evidence";
import { configuredTopicModel, routeTopic, topicSchema, type Topic, type TopicModel } from "./model";

const inputSchema = z.strictObject({ analysis: siteAnalysisSchema, question: z.string().trim().min(1).max(1000) });
const outputSchema = z.strictObject({
  agent: z.literal("urban-compliance"),
  mode: z.enum(["llm-assisted", "deterministic"]),
  topic: topicSchema,
  answerAr: z.string(),
  gapsAr: z.array(z.string()),
  citations: z.array(citationSchema),
  conflicts: z.array(z.strictObject({
    kind: z.enum(["conflicting", "unresolved"]), status: statusSchema, explanationAr: z.string(),
    citations: z.array(citationSchema), finalDeterminationPending: z.boolean(),
    referral: z.strictObject({ authority: z.string(), sourceUrl: z.url({ protocol: /^https?$/ }) }).optional(),
  })),
  designFindings: z.array(z.strictObject({
    kind: z.enum(["non-compliant", "undetermined"]), citation: citationSchema, explanationAr: z.string(),
  })),
});

function knownTopic(question: string): Topic | undefined {
  const normalized = question.normalize("NFKC").replace(/[\u064B-\u065F\u0670ـ]/g, "").replace(/[أإآٱ]/g, "ا");
  if (/تعارض|تناقض|يتناقض|تضارب|اللوايح.*مختلف|conflict/i.test(normalized)) return "conflicts";
  if (/استخدام|تجاري|سكني|(?:اقدر|ينفع|مسموح).*(?:افتح|محل|نشاط|مطعم)|activity|commercial|residential|\buse\b/i.test(normalized)) return "use";
  if (/تصميم|مخالف|مطابق|violation|design/i.test(normalized)) return "design";
  if (/ناقص|نقص|مجهول|تحقق|تحتاجون|وش اللي باقي|unknown|missing|gaps/i.test(normalized)) return "gaps";
  if (/اشتراط|ارتداد|ارتفاع|كم لازم ابعد|كم دور|setback|height|requirements/i.test(normalized)) return "requirements";
}

export function createUrbanComplianceAgent(model: TopicModel | undefined = configuredTopicModel()) {
  return async function urbanComplianceAgent(input: z.input<typeof inputSchema>) {
    const { analysis, question } = inputSchema.parse(input);
    let topic = knownTopic(question);
    let mode: "llm-assisted" | "deterministic" = "deterministic";
    if (!topic && model) {
      // The model sees only the question and may select a topic. It cannot supply answer text.
      const selection = await routeTopic(model, question);
      if (selection) {
        topic = selection;
        mode = "llm-assisted";
      }
    }
    topic ??= "overview";
    const citations = analysis.clauses.flatMap((clause) => {
      const citation = publicCitation(analysis, clause);
      return citation ? [citation] : [];
    });
    const byClause = new Map(citations.map((citation) => [citation.clauseId, citation]));
    const projected = publicConflictEvidence(analysis);
    const conflictRecords = analysis.relationships.filter(({ kind }) => kind !== "complementary");
    const conflicts = projected.flatMap(({ citations: refs, ...conflict }, index) => {
      const publicCitations = refs.flatMap(({ clause }) => byClause.get(clause.id) ?? []);
      if (publicCitations.length === 0) return [];
      const relation = conflictRecords[index];
      const referral = publicCitations.length === 2 ? relation.referral : undefined;
      const explanationAr = publicCitations.length === 1 && conflict.status !== "demo"
        ? "يوجد تعارض محتمل قيد المراجعة. الإحالة المرفقة هي المتاحة للنشر."
        : conflict.explanationAr;
      return {
        ...conflict,
        explanationAr,
        citations: publicCitations,
        referral: relation.status === "verified" && referral?.responsibilityEvidence.disclosure === "public" &&
          referral.responsibilityEvidence.url ? { authority: referral.authority, sourceUrl: referral.responsibilityEvidence.url } : undefined,
      };
    });
    const designFindings = analysis.designFindings.flatMap(({ clauseId, kind }) => {
      const citation = byClause.get(clauseId);
      return citation?.applicability === "verified" ? [{ citation, kind, explanationAr: kind === "non-compliant"
        ? "أظهر تقييم التصميم الموثق مخالفة لهذا الاشتراط." : "نتيجة تقييم التصميم غير محسومة." }] : [];
    });
    const parcel = analysis.site.outcome === "match" ? analysis.site.matches[0] : undefined;
    const landUse = parcel?.landUse;
    const use = landUse?.status === "verified" && landUse.provenance?.disclosure === "public" && landUse.valueAr
      ? `الاستخدام المسجل: ${landUse.valueAr}. هذا التصنيف لا يثبت السماح بالنشاط المقترح.`
      : "لم يتوفر تصنيف موثق وقابل للنشر يثبت السماح بالنشاط المقترح.";
    const requirements = citations.some(({ applicability }) => applicability === "verified")
      ? "تتضمن الإحالات أدناه اشتراطات ثبت انطباقها وفق الأدلة المتاحة."
      : "لم يثبت انطباق اشتراط قابل للنشر على القطعة وفق الأدلة المتاحة.";
    const gapsAr: string[] = [];
    if (analysis.site.outcome !== "match") gapsAr.push(analysis.site.outcome === "none"
      ? "لم تُحدد قطعة مطابقة." : "توجد عدة قطع مطابقة.");
    if (parcel && !parcel.geometry) gapsAr.push("حدود القطعة غير مكتملة.");
    if (analysis.verification.documentEdition !== "verified") gapsAr.push("الإصدار التنظيمي الحاكم يحتاج إلى تحقق.");
    if (analysis.verification.geographicApplicability !== "verified" ||
        analysis.guides.some(({ spatial }) => spatial === "unknown" || spatial === "partial")) {
      gapsAr.push("النطاق الجغرافي أو انطباقه على كامل القطعة غير محسوم.");
    }
    if (!analysis.applicableClauseIds?.length) gapsAr.push("لم يثبت انطباق البنود على ظروف القطعة والنشاط.");
    gapsAr.push("السماح بالنشاط المقترح غير مؤكد.");
    const answers: Record<Topic, string> = {
      overview: `${requirements} ${use}`,
      requirements: `${requirements} تُوسم البنود المحتملة والتوضيحية في الإحالات.`,
      use,
      gaps: gapsAr.join(" "),
      conflicts: conflicts.length ? conflicts.map(({ explanationAr }) => explanationAr).join(" ")
        : "لا توجد نتيجة تعارض تنظيمي قابلة للعرض في الأدلة المتاحة.",
      design: designFindings.length ? "تقييم مطابقة التصميم يظهر في نتائج التصميم. التعارض التنظيمي يتعلق بالعلاقة بين البنود."
        : "لم يتوفر تقييم منشور يثبت مخالفة التصميم لاشتراط منطبق.",
    };
    return outputSchema.parse({
      agent: "urban-compliance", mode, topic, answerAr: answers[topic], gapsAr, citations, conflicts, designFindings,
    });
  };
}

export const urbanComplianceAgent = createUrbanComplianceAgent();
