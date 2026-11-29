/**
 * Suggestions for the "+" (new layer) form: each issuing authority with
 *  - the official documents of the code-reviewed register (`SRC-xx`,
 *    `src/data/documents.ts`), and
 *  - the team's structured requirement sets (`RQ-xxx`, the generated
 *    requirements catalog), so a region can point at the extracted
 *    requirements of the document that applies there.
 * Editors can still type any other authority or document.
 */
import { documentRegister } from "@/data/documents";
import { requirementSetSummaries } from "@/lib/requirements/catalog";
import { authorityNameKey, type DocumentInput } from "./model";

export type SuggestedDocument = Pick<DocumentInput, "titleAr" | "url" | "edition" | "effectiveFrom" | "registerId"> & {
  /** Only for requirement sets: the code (e.g. "T3.1") and how many records were extracted. */
  requirementSet?: { code: string; variant: string | null; requirements: number };
};

export type AuthoritySuggestion = { nameAr: string; documents: SuggestedDocument[] };

const editionLabel = (version: string | null, year: number | null) =>
  [version ? `الإصدار ${version}` : null, year ? String(year) : null].filter(Boolean).join(" — ").slice(0, 80);

export function registerSuggestions(): AuthoritySuggestion[] {
  const byAuthority = new Map<string, AuthoritySuggestion>();
  const entryFor = (issuer: string) => {
    const key = authorityNameKey(issuer);
    const entry = byAuthority.get(key) ?? { nameAr: issuer, documents: [] };
    byAuthority.set(key, entry);
    return entry;
  };

  for (const { document, officialUrl } of documentRegister) {
    if (!document.issuer) continue;
    entryFor(document.issuer).documents.push({
      titleAr: document.title.slice(0, 200),
      url: officialUrl,
      edition: (document.edition.label ?? "").slice(0, 80),
      effectiveFrom: document.edition.effectiveDate,
      registerId: document.id,
    });
  }

  for (const set of requirementSetSummaries()) {
    entryFor(set.issuer).documents.push({
      titleAr: set.title.slice(0, 200),
      // The official link of these editions is not verified yet (see each set's sourceNote).
      url: set.sourceUrl ?? "",
      edition: editionLabel(set.documentVersion, set.editionYear),
      effectiveFrom: set.effectiveFrom,
      registerId: set.id,
      requirementSet: { code: set.code, variant: set.variant, requirements: set.counts.requirements },
    });
  }

  return [...byAuthority.values()];
}
