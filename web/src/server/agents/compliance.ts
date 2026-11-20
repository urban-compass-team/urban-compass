import "server-only";
import { z } from "zod";
import { createHash } from "node:crypto";
import { siteAnalysisSchema, statusSchema } from "../../contracts";
import { publicConflictEvidence } from "../../lib/analyzeSite";
import { citationSchema, publicCitation } from "./evidence";
import { detectIntents, intentSchema, requirementIntent, type Intent } from "./compliance-intents";
import { configuredFragmentModel, selectFragments, topicSchema, type FragmentModel } from "./model";

const inputSchema = z.strictObject({ analysis: siteAnalysisSchema, question: z.string().trim().min(1).max(1000) });
const fragmentSchema = z.strictObject({
  id: z.string(), intents: z.array(intentSchema), text: z.string().min(1),
  citationIds: z.array(z.string()), status: statusSchema,
  applicability: z.enum(["verified", "potential", "demo", "unknown"]),
  disclosure: z.literal("public"),
});
type Fragment = z.infer<typeof fragmentSchema>;

const outputSchema = z.strictObject({
  agent: z.literal("urban-compliance"),
  mode: z.enum(["llm-assisted", "deterministic"]),
  topic: topicSchema,
  intents: z.array(intentSchema),
  fragments: z.array(fragmentSchema),
  answerAr: z.string(),
  gapsAr: z.array(z.string()),
  citations: z.array(citationSchema),
  municipalFacts: z.array(z.strictObject({
    kind: z.enum(["land-use", "building-category", "guide-family"]),
    text: z.string(), sourceUrl: z.url({ protocol: /^https?$/ }),
  })),
  conflicts: z.array(z.strictObject({
    kind: z.enum(["conflicting", "unresolved"]), status: statusSchema, explanationAr: z.string(),
    citations: z.array(citationSchema), finalDeterminationPending: z.boolean(),
    referral: z.strictObject({ authority: z.string(), sourceUrl: z.url({ protocol: /^https?$/ }) }).optional(),
  })),
  designFindings: z.array(z.strictObject({
    kind: z.enum(["non-compliant", "undetermined"]), citation: citationSchema, explanationAr: z.string(),
  })),
});

function stableId(prefix: string, parts: readonly string[]) {
  return `${prefix}:${createHash("sha256").update(JSON.stringify(parts)).digest("hex").slice(0, 24)}`;
}

function composeUrbanComplianceAgent(model: FragmentModel | undefined, carryContext: boolean) {
  let previous: { key: string; intents: Intent[]; citations: string[] } | undefined;
  let sequence = 0;
  return async function urbanComplianceAgent(input: z.input<typeof inputSchema>) {
    const { analysis, question } = inputSchema.parse(input);
    const request = ++sequence;
    const selectedParcel = analysis.site.outcome === "match" ? analysis.site.matches[0] : undefined;
    const key = selectedParcel && JSON.stringify([selectedParcel.id, analysis.projectId, analysis.intendedUse]);
    const sameContext = key && previous?.key === key ? previous : undefined;
    const prior = sameContext?.intents ?? [];
    if (previous && previous.key !== key) previous = undefined;
    const detected = detectIntents(question, prior);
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
    const category = parcel?.buildingCategory;
    const municipalFacts: z.infer<typeof outputSchema>["municipalFacts"] = [];
    if (parcel?.identityStatus === "verified") {
      if (landUse?.status === "verified" && landUse.provenance?.disclosure === "public" && landUse.provenance.url && landUse.valueAr) {
        municipalFacts.push({ kind: "land-use", text: `الاستخدام المسجل: ${landUse.valueAr}.`, sourceUrl: landUse.provenance.url });
      }
      if (category?.status === "verified" && category.provenance.disclosure === "public" && category.provenance.url) {
        municipalFacts.push({ kind: "building-category", text: `فئة البناء المسجلة: ${category.code} — ${category.descriptionAr}.`, sourceUrl: category.provenance.url });
      }
      for (const family of parcel.guideFamilyAssignments ?? []) {
        if (family.status !== "verified" || family.provenance.disclosure !== "public" || !family.provenance.url) continue;
        municipalFacts.push({ kind: "guide-family", text: `تربط بطاقة البلدية القطعة بعائلة دليل ${family.code}.`, sourceUrl: family.provenance.url });
      }
    }
    const showsRecordedCategory = municipalFacts.some(({ kind }) => kind !== "land-use");
    const originalMunicipalFacts = showsRecordedCategory ? municipalFacts.map(({ text }) => text).join("\n") : "";
    const recordLimit = "تحديد الإصدار الحاكم والاشتراطات الرقمية المنطبقة يتطلب أدلة خاصة بهذه القطعة والعمل المقترح.";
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
    const anchors = new Map<Intent, Fragment>();
    const addAnchor = (intent: Intent, text: string, status: Fragment["status"] = "unknown") => {
      anchors.set(intent, fragmentSchema.parse({
        id: `answer:${intent}`, intents: [intent], text, status, applicability: "unknown",
        citationIds: [], disclosure: "public",
      }));
    };
    const details: Fragment[] = [];
    for (const citation of citations) {
      const field = requirementIntent(`${citation.summary} ${citation.conditions ?? ""}`);
      const label = { verified: "بند ثبت انطباقه", potential: "بند محتمل؛ انطباقه غير مؤكد", demo: "مثال توضيحي" }[citation.applicability];
      details.push(fragmentSchema.parse({
        id: stableId("clause", [citation.documentId, citation.editionId, citation.clauseId]),
        intents: ["overview", "requirements", "sources", ...(field ? [field] : [])],
        text: `${label} — ${citation.summary}`, citationIds: [citation.clauseId],
        status: citation.verification, applicability: citation.applicability, disclosure: "public",
      }));
    }
    addAnchor("overview", showsRecordedCategory ? `${recordLimit} ${requirements}` : `${requirements} ${use}`);
    addAnchor("category", showsRecordedCategory ? recordLimit : "لا تتوفر فئة بناء مؤكدة وقابلة للنشر.");
    addAnchor("use", showsRecordedCategory && municipalFacts.some(({ kind }) => kind === "land-use") ? "الاستخدام المسجل لا يثبت السماح بالنشاط المقترح." : use, landUse?.status === "verified" && landUse.provenance?.disclosure === "public" ? "verified" : "unknown");
    addAnchor("requirements", requirements);
    for (const [intent, subject] of [["height", "عدد الأدوار أو الارتفاع المسموح"], ["setbacks", "الارتدادات المطلوبة"]] as const) {
      addAnchor(intent, details.some((detail) => detail.intents.includes(intent) && detail.applicability === "verified")
        ? `توجد بنود مرتبطة بـ${subject} ثبت انطباقها وفق الأدلة المتاحة. راجع نصوصها وشروطها أدناه.`
        : `ما نقدر نؤكد ${subject} لهذه القطعة؛ ما عندنا بند منشور ثبت انطباقه على هذا السؤال.`);
    }
    addAnchor("gaps", gapsAr.join(" "));
    const sourceFollowUp = sameContext && /^(?:طيب[،,]?\s*)?(?:وين مكتوب|وش المصدر|مصدره|ما مصدره)[؟?!\s]*$/.test(question);
    const sourceCitations = sourceFollowUp ? citations.filter(({ clauseId }) => sameContext.citations.includes(clauseId)) : citations;
    addAnchor("sources", sourceCitations.length ? "هذه الإحالات المتاحة للنشر. حالة كل بند توضح هل ثبت انطباقه."
      : "لا تتوفر إحالة منشورة يمكن الاستناد إليها في هذه الإجابة.");
    addAnchor("conflicts", conflicts.length ? "هذه التعارضات أو الاختلافات التي تظهر في الأدلة المتاحة للنشر."
      : "لا توجد نتيجة تعارض تنظيمي قابلة للعرض في الأدلة المتاحة.");
    addAnchor("design", designFindings.length
      ? "هذه نتائج تقييم التصميم المتاحة. مخالفة التصميم لا تعني تعارضًا بين الاشتراطات."
      : "لم يتوفر تقييم منشور يثبت مخالفة التصميم لاشتراط منطبق.");
    addAnchor("referral", conflicts.some((conflict) => conflict.referral)
      ? "الجهات المذكورة أدناه لها دليل منشور على الاختصاص."
      : "ما عندنا دليل منشور يكفي لتحديد جهة مختصة بهذه المسألة. إذا فيه تعارض، فالبت النهائي يحتاج مراجعة.");
    for (const conflict of conflicts) {
      const ids = conflict.citations.map(({ clauseId }) => clauseId);
      details.push(fragmentSchema.parse({
        id: stableId("conflict", [...ids, conflict.kind, conflict.status]),
        intents: ["conflicts", ...(conflict.referral ? ["referral"] : [])],
        text: conflict.referral ? `${conflict.explanationAr} الجهة المشار إليها في الدليل: ${conflict.referral.authority}.`
          : conflict.explanationAr,
        citationIds: ids, status: conflict.status, applicability: conflict.status === "demo" ? "demo" : "potential",
        disclosure: "public",
      }));
    }
    for (const finding of designFindings) {
      details.push(fragmentSchema.parse({
        id: stableId("design", [finding.citation.clauseId, finding.kind]), intents: ["design"],
        text: finding.explanationAr, citationIds: [finding.citation.clauseId],
        status: finding.kind === "non-compliant" ? "verified" : "unknown", applicability: "verified", disclosure: "public",
      }));
    }

    const sourceIds = new Set(sourceCitations.map(({ clauseId }) => clauseId));
    const contextDetails = sourceFollowUp ? details.map((fragment) => fragment.intents.includes("sources") &&
      !fragment.citationIds.some((id) => sourceIds.has(id))
      ? { ...fragment, intents: fragment.intents.filter((intent) => intent !== "sources") } : fragment) : details;
    const unique = [...new Map(contextDetails.map((fragment) => [fragment.id, fragment])).values()];
    const matches = (fragment: Fragment, intents: readonly Intent[]) => fragment.intents.some((intent) => intents.includes(intent));
    const pool = [...anchors.values(), ...unique].filter((fragment) => !detected.length || matches(fragment, detected)).slice(0, 30);
    const allowed = new Map(pool.map((fragment) => [fragment.id, fragment]));
    let intents: Intent[] = detected.length ? detected : ["overview"];
    let ordered: Fragment[] = [];
    let mode: "deterministic" | "llm-assisted" = "deterministic";
    if (model && (!detected.length || detected.length > 1)) {
      const plan = await selectFragments(model, {
        question, requestedIntents: detected, priorIntents: detected.length ? [] : prior,
        fragments: pool.map(({ id, intents, text }) => ({ id, intents, text: text.slice(0, 600) })),
      });
      if (plan && (!detected.length || (plan.intents.length === detected.length && detected.every((intent) => plan.intents.includes(intent)))) &&
          plan.fragmentIds.length > 0 && plan.fragmentIds.every((id) => {
            const fragment = allowed.get(id);
            return fragment && matches(fragment, plan.intents);
          })) {
        ordered = plan.fragmentIds.map((id) => allowed.get(id)!);
        intents = plan.intents;
        mode = "llm-assisted";
      }
    }
    const selected = new Map<string, Fragment>();
    for (const intent of intents) {
      const anchor = anchors.get(intent)!;
      selected.set(anchor.id, anchor);
      // Safety and coverage are server-owned. Use provider ordering only after validating every ID.
      const relevant = [...ordered, ...unique].filter((fragment) =>
        !fragment.id.startsWith("answer:") && fragment.intents.includes(intent));
      const perIntent = [...new Map(relevant.map((fragment) => [fragment.id, fragment])).values()].slice(0, 5);
      for (const fragment of perIntent) selected.set(fragment.id, fragment);
    }
    const fragments = [...selected.values()];
    const selectedIds = new Set(fragments.flatMap(({ citationIds }) => citationIds));
    const first = intents[0];
    const topic = topicSchema.safeParse(first).success ? first :
      first === "referral" ? "conflicts" : "requirements";
    const response = outputSchema.parse({
      agent: "urban-compliance", mode, topic, intents, fragments,
      answerAr: [originalMunicipalFacts, ...fragments.map(({ text }) => text)].filter(Boolean).join("\n"),
      municipalFacts,
      gapsAr, citations: citations.filter(({ clauseId }) => selectedIds.has(clauseId)), conflicts, designFindings,
    });
    if (carryContext && key && request === sequence) previous = { key, intents: [...response.intents], citations: response.citations.map(({ clauseId }) => clauseId) };
    return response;
  };
}

export function createUrbanComplianceAgent(model = configuredFragmentModel()) {
  return composeUrbanComplianceAgent(model, false);
}

/** Create one instance per trusted server conversation. No browser history is accepted. */
export function createComplianceConversation(model = configuredFragmentModel()) {
  return composeUrbanComplianceAgent(model, true);
}

export const urbanComplianceAgent = createUrbanComplianceAgent();
