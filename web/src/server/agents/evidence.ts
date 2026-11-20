import "server-only";
import { z } from "zod";
import { statusSchema, type Clause, type SiteAnalysis } from "../../contracts";

export const citationSchema = z.strictObject({
  clauseId: z.string(), documentId: z.string(), document: z.string(), issuer: z.string().nullable(),
  editionId: z.string(), edition: z.string().nullable(), printedPage: z.number().nullable(),
  pdfPage: z.number().nullable(), section: z.string().nullable(), url: z.url({ protocol: /^https?$/ }),
  summary: z.string(), conditions: z.string().optional(), exceptions: z.string().nullable().optional(),
  verification: statusSchema,
  applicability: z.enum(["verified", "potential", "demo"]),
});
export type Citation = z.infer<typeof citationSchema>;

export function publicCitation(analysis: SiteAnalysis, clause: Clause): Citation | undefined {
  const document = analysis.documents.find(({ id, edition }) =>
    id === clause.source.documentId && edition.id === clause.source.editionId);
  if (!document || document.edition.provenance?.disclosure !== "public" ||
      clause.provenance?.disclosure !== "public" || !clause.provenance.url) return undefined;
  const guide = analysis.guides.find(({ documentId, editionId }) =>
    documentId === document.id && editionId === document.edition.id);
  if (guide?.method === "official-record" && guide.provenance?.disclosure !== "public") return undefined;
  if (guide?.status === "verified" && guide.spatial === "outside") return undefined;
  const demo = clause.status === "demo" || document.edition.status === "demo" ||
    guide?.status === "demo" || clause.provenance.kind === "demo" ||
    document.edition.provenance.kind === "demo" || guide?.provenance?.kind === "demo" ||
    analysis.site.matches.some(({ identityStatus }) => identityStatus === "demo");
  return citationSchema.parse({
    clauseId: clause.id, documentId: document.id, document: document.title, issuer: document.issuer,
    editionId: document.edition.id, edition: document.edition.label, ...clause.locator,
    url: clause.provenance.url, summary: clause.summary, conditions: clause.conditions, exceptions: clause.exceptions,
    verification: clause.status,
    applicability: demo ? "demo" : analysis.applicableClauseIds?.includes(clause.id) ? "verified" : "potential",
  });
}
