import {
  evidenceSupports, provenanceSchema, siteAnalysisSchema, siteResolutionSchema, summarizeVerification,
  type ApplicabilityResult, type Clause, type CoverageArea, type DesignFinding, type Provenance,
  type SiteAnalysis, type SiteResolution, type SourceDocument, type Status, type Verification,
} from "../contracts";
import { checkApplicability } from "./applicability";
import { readTrack3, type Track3Reader } from "./track3Adapter";

type ConditionEvidence = {
  parcelId: string;
  intendedUse: string;
  clauseId: string;
  conditionId: string;
  provenance: Provenance;
};

type DesignAssessment = ConditionEvidence & {
  result: "non-compliant" | "undetermined";
};

type SiteAnalysisEvidence = {
  coverageAreas: readonly CoverageArea[];
  documents: readonly SourceDocument[];
  track3: Track3Reader;
  conditions?: readonly ConditionEvidence[];
  designAssessments?: readonly DesignAssessment[];
};

const referenceKey = (documentId: string, editionId: string | null) => JSON.stringify([documentId, editionId]);

function weakest(statuses: readonly Status[]): Status {
  return (["conflicting", "demo", "unknown", "partial", "verified"] as const)
    .find((status) => statuses.includes(status)) ?? "unknown";
}

function officialEvidence(provenance: Provenance) {
  const parsed = provenanceSchema.safeParse(provenance);
  return parsed.success && evidenceSupports("verified", parsed.data);
}

/** Bind the evidence snapshot once. Each call analyzes a validated resolution and requested use. */
export function createSiteAnalyzer(evidence: SiteAnalysisEvidence) {
  return function analyzeSite(resolution: SiteResolution, intendedUse: string): SiteAnalysis {
    const site = siteResolutionSchema.parse(resolution);
    const parcel = site.outcome === "match" ? site.matches[0] : undefined;
    const use = intendedUse.trim();
    const gaps = ["لم يُتحقق من السماح بالاستخدام المقترح لهذه القطعة."];
    const documents: SourceDocument[] = [];
    const guides: ApplicabilityResult[] = [];
    if (!parcel) gaps.push(site.outcome === "ambiguous"
      ? "توجد عدة قطع مطابقة؛ اختر قطعة واحدة قبل تحديد الاشتراطات."
      : "لا توجد قطعة مطابقة في البيانات المتاحة.");

    if (parcel && !evidence.coverageAreas.length && !parcel.guideFamilyAssignments?.length) gaps.push("لا تتوفر أدلة نطاق جغرافي للأدلة التنظيمية.");
    if (parcel && !parcel.geometry) gaps.push("حدود القطعة غير متاحة.");
    if (parcel && parcel.landUse.status !== "verified") gaps.push("تصنيف استخدام الأرض غير موثق لهذه القطعة.");
    if (!use) gaps.push("الاستخدام المقترح غير محدد.");

    if (parcel) {
      const assessments = new Map<string, ApplicabilityResult>();
      for (const area of evidence.coverageAreas) {
        let result = checkApplicability(parcel, area);
        const matching = evidence.documents.filter(({ id, edition }) => id === result.documentId && edition.id === result.editionId);
        if (matching.length !== 1) {
          const message = `تعذر تحديد إصدار الدليل: ${result.documentId} / ${result.editionId}.`;
          gaps.push(...result.missingEvidence, message);
          result = { ...result, editionId: null, spatial: "unknown", method: "none",
            status: result.status === "demo" ? "demo" : matching.length > 1 ? "conflicting" : "unknown",
            missingEvidence: [...result.missingEvidence, message] };
        } else if (!documents.includes(matching[0])) {
          documents.push(matching[0]);
        }

        const key = referenceKey(result.documentId, result.editionId);
        const previous = assessments.get(key);
        if (previous) {
          const message = `توجد سجلات نطاق متعددة؛ يلزم توحيدها قبل التقييم: ${result.documentId}.`;
          gaps.push(message);
          const demo = previous.status === "demo" || result.status === "demo";
          const representative = result.status === "demo" ? result : previous;
          assessments.set(key, {
            ...representative, spatial: "unknown", method: "none",
            status: demo ? "demo" : weakest([previous.status, result.status, "unknown"]),
            missingEvidence: [...new Set([...previous.missingEvidence, ...result.missingEvidence, message])],
          });
        } else {
          assessments.set(key, result);
        }
      }
      for (const family of parcel.guideFamilyAssignments ?? []) {
        if (family.status !== "verified" && family.status !== "demo") continue;
        const matching = evidence.documents.filter(({ id }) => id === family.familyId);
        const editionIds = [...new Set(matching.map(({ edition }) => edition.id))];
        for (const editionId of editionIds.length ? editionIds : [null]) {
          const key = referenceKey(family.familyId, editionId);
          if (assessments.has(key)) continue;
          const documentsForEdition = matching.filter(({ edition }) => edition.id === editionId);
          const document = documentsForEdition.length === 1 ? documentsForEdition[0] : undefined;
          const ref = document ? editionId : null;
          const candidateKey = referenceKey(family.familyId, ref);
          if (assessments.has(candidateKey)) continue;
          if (document && !documents.includes(document)) documents.push(document);
          assessments.set(candidateKey, {
            parcelId: parcel.id, documentId: family.familyId, editionId: ref,
            method: "official-record", spatial: "unknown", status: family.status === "demo" ? "demo" : "unknown",
            provenance: family.provenance, parcelProvenance: parcel.provenance,
            missingEvidence: ["يثبت سجل القطعة الارتباط بعائلة الدليل فقط؛ يلزم إثبات الإصدار الحاكم وانطباق البند."],
          });
        }
      }
      guides.push(...assessments.values());
    }
    for (const guide of guides) {
      gaps.push(...guide.missingEvidence);
      if (guide.spatial === "partial") gaps.push(`القطعة تتقاطع جزئيًا مع نطاق الدليل: ${guide.documentId}.`);
      if (guide.spatial === "unknown") gaps.push(`لم يُحسم النطاق الجغرافي للدليل: ${guide.documentId}.`);
    }

    const guideFor = (clause: Clause) => guides.find(({ documentId, editionId }) =>
      documentId === clause.source.documentId && editionId === clause.source.editionId);
    const candidates = documents.filter(({ id, edition }) =>
      guides.some((guide) => guide.documentId === id && guide.editionId === edition.id &&
        (guide.spatial !== "outside" || guide.status !== "verified")));
    const retrieved = readTrack3(evidence.track3, use ? candidates : [], use);
    gaps.push(...retrieved.gaps);
    const { clauses } = retrieved;
    const clauseById = new Map(clauses.map((clause) => [clause.id, clause]));
    const documentFor = (clause: Clause) => documents.find(({ id, edition }) =>
      id === clause.source.documentId && edition.id === clause.source.editionId);
    const confirms = (entry: ConditionEvidence) =>
      entry.parcelId === parcel?.id && entry.intendedUse === use &&
      entry.conditionId.trim().length > 0 && officialEvidence(entry.provenance);
    const conditionsFor = (clauseId: string) =>
      (evidence.conditions ?? []).filter((entry) => entry.clauseId === clauseId && confirms(entry));
    const applicable = clauses.filter((clause) => {
      const guide = guideFor(clause);
      return parcel?.identityStatus === "verified" && clause.status === "verified" &&
        documentFor(clause)?.edition.status === "verified" && guide?.status === "verified" &&
        guide.spatial === "inside" && conditionsFor(clause.id).length > 0;
    });
    const applicableClauseIds = applicable.map(({ id }) => id);
    if (!applicable.length) gaps.push("لا توجد بنود موثقة ثبت انطباقها على القطعة والاستخدام المقترح.");
    for (const clause of clauses) {
      if (!applicableClauseIds.includes(clause.id)) gaps.push(`لم يثبت انطباق البند ${clause.id} على القطعة والاستخدام المقترح.`);
    }

    const relationships = retrieved.relationships.map((relationship) => {
      const [a, b] = relationship.clauseIds.map((id) => clauseById.get(id)!);
      const demo = parcel?.identityStatus === "demo" || relationship.status === "demo" || [a, b].some((clause) =>
        clause.status === "demo" || guideFor(clause)?.status === "demo" || documentFor(clause)?.edition.status === "demo");
      const sameCondition = conditionsFor(a.id).some(({ conditionId }) =>
        conditionsFor(b.id).some((entry) => entry.conditionId === conditionId));
      const established = relationship.status === "verified" &&
        relationship.clauseIds.every((id) => applicableClauseIds.includes(id)) && sameCondition;
      if (demo) return { ...relationship, status: "demo" as const, explanationAr: "علاقة توضيحية بين بنود تجريبية." };
      if (relationship.kind === "conflicting" && !established) {
        gaps.push("يلزم إثبات انطباق البندين على القطعة وفي الظروف نفسها.");
        return { ...relationship, kind: "unresolved" as const, status: weakest([relationship.status, "unknown"]),
          explanationAr: "تعارض محتمل. لم يثبت انطباق البندين في الظروف نفسها، والبت التنظيمي النهائي معلق." };
      }
      if (relationship.kind === "conflicting" || relationship.kind === "unresolved") {
        gaps.push("البت التنظيمي النهائي معلق؛ لم تُحسم أولوية التطبيق.");
        return { ...relationship, explanationAr: relationship.kind === "conflicting"
          ? "توجد أحكام متعارضة للقطعة وفي الظروف نفسها. لم تُحسم أولوية التطبيق، والبت التنظيمي النهائي معلق."
          : "العلاقة بين البندين غير محسومة، والبت التنظيمي النهائي معلق." };
      }
      return relationship;
    });

    const designFindings: DesignFinding[] = [];
    for (const assessment of evidence.designAssessments ?? []) {
      if (!confirms(assessment) || !applicableClauseIds.includes(assessment.clauseId) ||
          !conditionsFor(assessment.clauseId).some(({ conditionId }) => conditionId === assessment.conditionId)) continue;
      designFindings.push({ clauseId: assessment.clauseId, kind: assessment.result,
        explanationAr: assessment.result === "non-compliant"
          ? "أظهر التقييم الموثق أن التصميم لا يطابق هذا الاشتراط." : "نتيجة تقييم التصميم غير محسومة." });
    }

    const verification: Verification = {
      parcelIdentity: parcel?.identityStatus ?? "unknown",
      documentEdition: weakest([...documents.map(({ edition }) => edition.status),
        ...guides.filter(({ editionId }) => editionId === null).map(({ status }) => status)]),
      clauseCitation: weakest(clauses.map(({ status }) => status)),
      clauseApplicability: applicable.length === 0 ? "unknown" :
        applicable.length === clauses.length ? "verified" : "partial",
      geographicApplicability: weakest(guides.map(({ status, spatial }) =>
        status === "verified" && spatial === "partial" ? "partial" : status)),
    };
    return siteAnalysisSchema.parse({
      site, intendedUse: use || undefined, landUsePermissibility: "unknown", applicableClauseIds,
      guides, documents, clauses, relationships, designFindings, verification,
      overall: summarizeVerification(verification), gaps: [...new Set(gaps)],
    });
  };
}

/** Public conflict evidence only. Keep raw analysis at the trusted consumer boundary. */
export function publicConflictEvidence(analysis: SiteAnalysis) {
  return analysis.relationships.flatMap(({ clauseIds, kind, status }) => {
    if (kind === "complementary") return [];
    const citations = clauseIds.flatMap((id) => {
      const clause = analysis.clauses.find((entry) => entry.id === id);
      const document = analysis.documents.find((entry) =>
        entry.id === clause?.source.documentId && entry.edition.id === clause.source.editionId);
      if (clause?.provenance?.disclosure !== "public" || document?.edition.provenance?.disclosure !== "public") return [];
      return [{ clause, document }];
    });
    const explanationAr = status === "demo" ? "تعارض توضيحي." :
      kind === "conflicting" && status === "verified"
        ? "تشير الأدلة إلى أحكام متعارضة في الظروف نفسها. أولوية التطبيق والبت التنظيمي النهائي معلّقان."
        : "تعارض محتمل. انطباق البنود أو أولوية تطبيقها غير محسوم، والبت التنظيمي النهائي معلّق.";
    return [{ kind, status, explanationAr, citations,
      finalDeterminationPending: status !== "demo" }];
  });
}
