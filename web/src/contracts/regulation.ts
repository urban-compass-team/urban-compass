import { z } from "zod";
import { evidenceSupports, identifierSchema, provenanceSchema, statusSchema } from "./evidence";
import { parcelGeometrySchema } from "./geometry";

export const editionReferenceSchema = z.strictObject({
  documentId: identifierSchema,
  editionId: identifierSchema,
});

export const sourceDocumentSchema = z.strictObject({
  id: identifierSchema,
  title: identifierSchema,
  issuer: identifierSchema.nullable(),
  edition: z.strictObject({
    id: identifierSchema,
    label: identifierSchema.nullable(),
    effectiveDate: z.iso.date().nullable(),
    status: statusSchema,
    provenance: provenanceSchema.nullable(),
  }),
}).refine(({ edition }) => evidenceSupports(edition.status, edition.provenance));

export const clauseSchema = z.strictObject({
  id: identifierSchema,
  source: editionReferenceSchema,
  locator: z.strictObject({
    printedPage: z.int().positive().nullable(),
    pdfPage: z.int().positive().nullable(),
    section: identifierSchema.nullable(),
  }),
  summary: identifierSchema,
  conditions: identifierSchema.optional(),
  exceptions: identifierSchema.nullable().optional(),
  status: statusSchema,
  provenance: provenanceSchema.nullable(),
}).refine(({ status, provenance, locator }) =>
  evidenceSupports(status, provenance) &&
  (status !== "verified" || Object.values(locator).some((value) => value !== null)));

export const coverageAreaSchema = z.strictObject({
  id: identifierSchema,
  source: editionReferenceSchema,
  geometry: parcelGeometrySchema.nullable(),
  status: statusSchema,
  provenance: provenanceSchema.nullable(),
}).refine(({ status, provenance }) => evidenceSupports(status, provenance));

export const applicabilityResultSchema = z.strictObject({
  parcelId: identifierSchema,
  documentId: identifierSchema,
  editionId: identifierSchema.nullable(),
  coverageAreaId: identifierSchema.optional(),
  spatial: z.enum(["inside", "outside", "partial", "unknown"]),
  method: z.enum(["official-record", "polygon-test", "none"]),
  status: statusSchema,
  missingEvidence: z.array(identifierSchema),
  provenance: provenanceSchema.nullable(),
  parcelProvenance: provenanceSchema.nullable().optional(),
}).refine(({ spatial, method, status, provenance, parcelProvenance, editionId }) =>
  (evidenceSupports(status, provenance) ||
    (status === "demo" && parcelProvenance?.kind === "demo")) &&
  (status !== "verified" || parcelProvenance === undefined || parcelProvenance?.kind === "official") &&
  (method !== "none" || spatial === "unknown") &&
  (status !== "verified" || (spatial !== "unknown" && editionId !== null)));

const verifiedAuthorityEvidence = provenanceSchema.refine(({ kind }) => kind === "official");
export const clauseRelationshipSchema = z.strictObject({
  clauseIds: z.tuple([identifierSchema, identifierSchema]),
  kind: z.enum(["complementary", "conflicting", "unresolved"]),
  status: statusSchema,
  explanationAr: identifierSchema.nullable(),
  precedenceRuleId: identifierSchema.nullable(),
  precedenceEvidence: verifiedAuthorityEvidence.nullable(),
  referral: z.strictObject({
    authority: identifierSchema,
    responsibilityEvidence: verifiedAuthorityEvidence,
  }).optional(),
}).refine(({ clauseIds, kind, status, precedenceRuleId, precedenceEvidence }) =>
  clauseIds[0] !== clauseIds[1] &&
  ((precedenceRuleId === null && precedenceEvidence === null) ||
    (kind !== "unresolved" && status === "verified" && precedenceRuleId !== null && precedenceEvidence !== null)));

export type EditionReference = z.infer<typeof editionReferenceSchema>;
export type SourceDocument = z.infer<typeof sourceDocumentSchema>;
export type Clause = z.infer<typeof clauseSchema>;
export type CoverageArea = z.infer<typeof coverageAreaSchema>;
export type ApplicabilityResult = z.infer<typeof applicabilityResultSchema>;
export type ClauseRelationship = z.infer<typeof clauseRelationshipSchema>;
