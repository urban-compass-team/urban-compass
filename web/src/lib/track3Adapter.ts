import {
  clauseRelationshipSchema, clauseSchema, type Clause, type ClauseRelationship, type SourceDocument,
} from "../contracts";

type RetrievedClause = {
  id: string;
  documentId: string;
  page: number;
  pdfPage: number;
  section: string;
  conditions: string;
  exceptions: string | null;
  summary: string;
  textVerificationStatus: string;
  citation: { documentId: string; edition: string; url: string; page: number; section: string };
};

export type Track3Reader = {
  retrieveRules(query: { documentIds: readonly string[]; use: string }): {
    clauses: readonly RetrievedClause[];
    coverage: readonly { documentId: string; review: { overall: string } | null }[];
  };
  relateClauses(clauseIds: readonly string[]): readonly unknown[];
};

function citationMatches(sourceUrl: string, citationUrl: string, pdfPage: number) {
  try {
    const source = new URL(sourceUrl);
    const citation = new URL(citationUrl);
    if (citation.hash !== `#page=${pdfPage}`) return false;
    source.hash = "";
    citation.hash = "";
    return source.href === citation.href;
  } catch {
    return false;
  }
}

export function readTrack3(reader: Track3Reader, documents: readonly SourceDocument[], intendedUse: string) {
  const clauses: Clause[] = [];
  const relationships: ClauseRelationship[] = [];
  const gaps: string[] = [];
  if (!documents.length) return { clauses, relationships, gaps };

  for (const documentId of new Set(documents.map(({ id }) => id))) {
    try {
      const result = reader.retrieveRules({ documentIds: [documentId], use: intendedUse });
      if (!result.coverage.some((entry) => entry.documentId === documentId && entry.review?.overall === "verified")) {
        gaps.push(`مراجعة بنود الدليل غير مكتملة: ${documentId}.`);
      }
      for (const row of result.clauses) {
        const editions = documents.filter(({ id, edition }) =>
          id === documentId && edition.label !== null && edition.label === row.citation.edition);
        const document = editions.length === 1 ? editions[0] : undefined;
        if (!document || row.documentId !== documentId || row.citation.documentId !== documentId ||
            row.citation.page !== row.page || row.citation.section !== row.section) {
          gaps.push(`تعذر مطابقة مرجع البند مع إصدار الدليل: ${row.id}.`);
          continue;
        }
        const provenance = document.edition.provenance;
        if (provenance?.kind === "official" &&
            (!provenance.url || !citationMatches(provenance.url, row.citation.url, row.pdfPage))) {
          gaps.push(`رابط إحالة البند لا يطابق مصدر الإصدار: ${row.id}.`);
          continue;
        }
        const status = provenance?.kind === "demo" ? "demo" :
          row.textVerificationStatus === "verified" && provenance?.kind !== "official" ? "unknown" : row.textVerificationStatus;
        const parsed = clauseSchema.safeParse({
          id: JSON.stringify([documentId, document.edition.id, row.id]),
          source: { documentId, editionId: document.edition.id },
          locator: { printedPage: row.page, pdfPage: row.pdfPage, section: row.section },
          conditions: row.conditions, exceptions: row.exceptions, summary: row.summary, status,
          provenance: provenance && { ...provenance, url: row.citation.url },
        });
        if (!parsed.success) {
          gaps.push(`إحالة بند غير صالحة: ${row.id}.`);
          continue;
        }
        clauses.push(parsed.data);
      }
    } catch {
      gaps.push(`تعذر استرجاع أو التحقق من بنود الدليل: ${documentId}.`);
    }
  }

  const stable = clauses.filter((clause) => clauses.filter(({ id }) => id === clause.id).length === 1);
  if (stable.length !== clauses.length) gaps.push("توجد بنود مكررة؛ يلزم التحقق من هويتها.");
  const byOriginal = new Map<string, Clause[]>();
  for (const clause of stable) {
    const original: string = JSON.parse(clause.id)[2];
    byOriginal.set(original, [...byOriginal.get(original) ?? [], clause]);
  }
  if (byOriginal.size === 0) return { clauses: stable, relationships, gaps };
  try {
    for (const raw of reader.relateClauses([...byOriginal.keys()])) {
      // Parse only evidence fields. Internal case data and unverified precedence/referrals never cross this boundary.
      if (!raw || typeof raw !== "object") continue;
      const row = raw as Record<string, unknown>;
      const ids = Array.isArray(row.clauseIds)
        ? row.clauseIds.map((id) => typeof id === "string" && byOriginal.get(id)?.length === 1 ? byOriginal.get(id)?.[0].id : undefined)
        : [];
      const parsed = clauseRelationshipSchema.safeParse({
        clauseIds: ids, kind: row.kind, status: row.status,
        explanationAr: null, precedenceRuleId: null, precedenceEvidence: null,
      });
      if (parsed.success) relationships.push(parsed.data);
      else gaps.push("تعذر ربط علاقة تنظيمية ببندين ذوي إصدار موثق.");
    }
  } catch {
    gaps.push("تعذر استرجاع العلاقات بين البنود.");
  }
  return { clauses: stable, relationships, gaps };
}
