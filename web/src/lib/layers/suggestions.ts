/**
 * Suggestions for the "+" (new layer) form, taken from the code-reviewed
 * document register (`src/data/documents.ts`): each issuing authority with the
 * official documents the register already holds for it. Editors can still type
 * any other authority or document.
 */
import { documentRegister } from "@/data/documents";
import { authorityNameKey, type DocumentInput } from "./model";

export type AuthoritySuggestion = {
  nameAr: string;
  documents: Pick<DocumentInput, "titleAr" | "url" | "edition" | "effectiveFrom" | "registerId">[];
};

export function registerSuggestions(): AuthoritySuggestion[] {
  const byAuthority = new Map<string, AuthoritySuggestion>();
  for (const { document, officialUrl } of documentRegister) {
    if (!document.issuer) continue;
    const key = authorityNameKey(document.issuer);
    const entry = byAuthority.get(key) ?? { nameAr: document.issuer, documents: [] };
    entry.documents.push({
      titleAr: document.title,
      url: officialUrl,
      edition: (document.edition.label ?? "").slice(0, 80),
      effectiveFrom: document.edition.effectiveDate,
      registerId: document.id,
    });
    byAuthority.set(key, entry);
  }
  return [...byAuthority.values()];
}
