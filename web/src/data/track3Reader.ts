import { retrieveGuideEvidence } from "./retrieveGuideEvidence"
import relationships from "./fixtures/irqah-clause-relationships.json" with { type: "json" }
import { retrieveRules, type RuleQuery } from "./retrieveRules"

export function relateClauses(clauseIds: readonly string[]) {
  const selectedIds = new Set(clauseIds)
  return relationships
    .filter(({ clauseIds: pair }) => pair.every((id) => selectedIds.has(id)))
    .map((relationship) => structuredClone(relationship))
}

// Track 4's adapter reads flat locator and verification fields.
export const irqahTrack3Reader = {
  retrieveGuideEvidence,
  retrieveRules(query: RuleQuery) {
    const { clauses, coverage } = retrieveRules(query)
    return {
      coverage,
      guideEvidence: retrieveGuideEvidence(query),
      clauses: clauses.map(({ id, source, locator, summary, status, citation }) => ({
        id,
        documentId: source.documentId,
        page: locator.printedPage,
        pdfPage: locator.pdfPage,
        section: locator.section,
        summary,
        // The audited summary carries the conditions and any exception context.
        conditions: summary,
        exceptions: null,
        textVerificationStatus: status,
        citation,
      })),
    }
  },
  relateClauses,
}
