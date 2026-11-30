/**
 * Server side: the catalog's requirement sets linked to an authority, in the
 * slim shape the map needs. Same records as the «البنود المستخرجة» pages; no copy.
 */
import { linkForAuthority } from "@/data/requirements/authorityLinks";
import { requirementSet, requirementSetSummaries } from "./catalog";
import type { CandidateSet } from "./candidateCheck";

export function candidateSetsForAuthority(authorityId: string): { issuer: string; sets: CandidateSet[] } | null {
  const link = linkForAuthority(authorityId);
  if (!link) return null;
  const sets = requirementSetSummaries()
    .filter(({ issuer }) => issuer === link.issuer)
    .map((summary): CandidateSet => ({
      id: summary.id,
      documentId: summary.documentId,
      code: summary.code,
      variant: summary.variant ?? null,
      title: summary.title,
      issuer: summary.issuer,
      documentVersion: summary.documentVersion ?? null,
      editionYear: summary.editionYear ?? null,
      humanReviewed: summary.humanReviewed,
      developmentTypes: summary.developmentTypes.map(({ id, nameAr }) => ({ id, nameAr })),
      requirements: requirementSet(summary.id)!.requirements.map(({ id, title, category, appliesTo, page, section, conditionText, evidenceStatus }) => ({
        id, title, category, appliesTo, page: page ?? null, section: section ?? null, conditionText, evidenceStatus,
      })),
    }));
  return { issuer: link.issuer, sets };
}
