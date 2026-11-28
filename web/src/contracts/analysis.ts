import { z } from "zod";
import { identifierSchema, statusSchema, summarizeVerification, verificationSchema } from "./evidence";
import { applicabilityResultSchema, clauseRelationshipSchema, clauseSchema, sourceDocumentSchema } from "./regulation";
import { siteResolutionSchema } from "./site";

export const designFindingSchema = z.strictObject({
  kind: z.enum(["non-compliant", "undetermined"]),
  clauseId: identifierSchema,
  explanationAr: identifierSchema,
});

export const siteAnalysisSchema = z.strictObject({
  projectId: identifierSchema.optional(),
  intendedUse: identifierSchema.optional(),
  landUsePermissibility: z.literal("unknown").optional(),
  applicableClauseIds: z.array(identifierSchema).optional(),
  site: siteResolutionSchema,
  guides: z.array(applicabilityResultSchema),
  documents: z.array(sourceDocumentSchema),
  clauses: z.array(clauseSchema),
  relationships: z.array(clauseRelationshipSchema),
  designFindings: z.array(designFindingSchema),
  verification: verificationSchema,
  overall: statusSchema,
  gaps: z.array(identifierSchema),
}).superRefine((analysis, ctx) => {
  const { site, guides, documents, clauses, relationships, verification, overall, designFindings } = analysis;
  function reject(path: string, message: string) {
    ctx.addIssue({ code: "custom", path: [path], message });
  }
  const parcel = site.outcome === "match" ? site.matches[0] : undefined;
  const documentFor = (documentId: string, editionId: string | null) =>
    documents.find(({ id, edition }) => id === documentId && edition.id === editionId);
  const guideFor = ({ source }: z.infer<typeof clauseSchema>) =>
    guides.find(({ documentId, editionId }) => documentId === source.documentId && editionId === source.editionId);
  const verifiedForSite = (clause: z.infer<typeof clauseSchema>) => {
    const guide = guideFor(clause);
    return parcel?.identityStatus === "verified" && clause.status === "verified" &&
      documentFor(clause.source.documentId, clause.source.editionId)?.edition.status === "verified" &&
      guide?.spatial === "inside" && guide.status === "verified";
  };

  if (verification.parcelIdentity !== (parcel?.identityStatus ?? "unknown") ||
      overall !== summarizeVerification(verification)) {
    reject("overall", "Summary must match the verification dimensions and site identity");
  }
  if ((verification.documentEdition === "verified" && (!documents.length || documents.some(({ edition }) => edition.status !== "verified"))) ||
      (verification.clauseCitation === "verified" && (!clauses.length || clauses.some(({ status }) => status !== "verified"))) ||
      (verification.geographicApplicability === "verified" && (!parcel || !guides.length || guides.some(({ status }) => status !== "verified")))) {
    reject("verification", "Verified dimensions require supporting records");
  }
  const hasDemo = (statuses: string[]) => statuses.includes("demo");
  if ((hasDemo(documents.map(({ edition }) => edition.status)) && !["demo", "conflicting"].includes(verification.documentEdition)) ||
      (hasDemo(clauses.map(({ status }) => status)) && !["demo", "conflicting"].includes(verification.clauseCitation)) ||
      (hasDemo(guides.map(({ status }) => status)) && !["demo", "conflicting"].includes(verification.geographicApplicability))) {
    reject("verification", "Demo evidence must remain visible in the verification dimensions");
  }
  const documentKeys = documents.map(({ id, edition }) => JSON.stringify([id, edition.id]));
  const guideKeys = guides.map(({ documentId, editionId }) => JSON.stringify([documentId, editionId]));
  if (new Set(documentKeys).size !== documents.length || new Set(guideKeys).size !== guides.length ||
      new Set(clauses.map(({ id }) => id)).size !== clauses.length) {
    reject("documents", "Documents, guide assessments, and clause references must be unique");
  }
  if (guides.some(({ parcelId, documentId, editionId }) =>
    parcel?.id !== parcelId || (editionId !== null && !documentFor(documentId, editionId)))) {
    reject("guides", "Guide assessment must reference the selected parcel and its known document edition");
  }
  if (clauses.some(({ source }) => !documentFor(source.documentId, source.editionId))) {
    reject("clauses", "Each clause must reference a known document edition");
  }
  for (const relationship of relationships) {
    const linked = clauses.filter(({ id }) => relationship.clauseIds.includes(id));
    const demo = parcel?.identityStatus === "demo" || linked.some((clause) =>
      clause.status === "demo" || guideFor(clause)?.status === "demo" ||
      documentFor(clause.source.documentId, clause.source.editionId)?.edition.status === "demo");
    if (linked.length !== 2 || (demo && relationship.status !== "demo") ||
        ((relationship.kind === "conflicting" || relationship.precedenceRuleId !== null) &&
          relationship.status === "verified" && !linked.every(verifiedForSite))) {
      reject("relationships", "Relationships require cited clauses and official conflicts require verified site evidence");
    }
  }
  if (analysis.applicableClauseIds?.some((id) => !clauses.some((clause) => clause.id === id && verifiedForSite(clause)))) {
    reject("applicableClauseIds", "Applicable clauses require verified site evidence");
  }
  if (designFindings.some(({ clauseId, kind }) =>
    !clauses.some((clause) => clause.id === clauseId && (kind !== "non-compliant" || verifiedForSite(clause))))) {
    reject("designFindings", "Design non-compliance requires a verified applicable clause");
  }
});

export type DesignFinding = z.infer<typeof designFindingSchema>;
export type SiteAnalysis = z.infer<typeof siteAnalysisSchema>;
