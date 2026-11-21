import clauses from "./fixtures/irqah-clauses.json" with { type: "json" }
import sourceDocument from "./fixtures/irqah-source-document.json" with { type: "json" }

export type RuleQuery = {
  documentIds: readonly string[]
  category?: string
  use?: string
}

// Tracks clause audit coverage, independently of any query filters.
const review = {
  overall: "partial",
  setbacks: "partial",
  exceptions: "partial",
  landUse: "unreviewed",
  height: "unreviewed",
  facades: "unreviewed",
  parkingAndAccess: "unreviewed",
} as const

// All five audited extracts are from the Large Villas guide.
const residentialUses = new Set(["residential", "سكني"])

function citeClause(clause: typeof clauses[number]) {
  const { printedPage, pdfPage, section } = clause.locator
  if (
    clause.source.documentId !== sourceDocument.id ||
    clause.source.editionId !== sourceDocument.edition.id ||
    !Number.isInteger(printedPage) || printedPage < 1 ||
    !Number.isInteger(pdfPage) || pdfPage < 1 ||
    !section.trim()
  ) {
    throw new Error(`Missing or invalid citation for clause ${clause.id}`)
  }

  const url = new URL(sourceDocument.edition.provenance.url)
  url.hash = `page=${pdfPage}`
  if (url.href !== clause.provenance.url) {
    throw new Error(`Missing or invalid citation for clause ${clause.id}`)
  }

  return {
    documentId: sourceDocument.id,
    title: sourceDocument.title,
    editionId: sourceDocument.edition.id,
    edition: sourceDocument.edition.label,
    page: printedPage,
    pdfPage,
    section,
    url: url.href,
  }
}

// Returns guide extracts. The caller must establish applicability to a plot separately.
export function retrieveRules({ documentIds, category, use }: RuleQuery) {
  const requestedIds = [...new Set(documentIds)]
  const useMatches = use === undefined || residentialUses.has(use.trim().toLowerCase())

  return {
    clauses: requestedIds.includes(sourceDocument.id) && useMatches
      ? clauses
          .filter((clause) => category === undefined || clause.category === category)
          .map((clause) => ({ ...structuredClone(clause), citation: citeClause(clause) }))
      : [],
    coverage: requestedIds.map((documentId) => ({
      documentId,
      review: documentId === sourceDocument.id ? { ...review } : null,
    })),
  }
}
