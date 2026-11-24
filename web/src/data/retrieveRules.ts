import setbackEvidence from "./fixtures/track-3-setback-evidence.json" with { type: "json" }

type Evidence = typeof setbackEvidence
type Clause = Evidence["clauses"][number] & {
  uses?: readonly string[]
}
type RegistryEntry = Omit<Evidence, "clauses"> & {
  clauses: readonly Clause[]
}

export type RuleQuery = {
  documentIds: readonly string[]
  category?: string
  use?: string
}

const registry: readonly RegistryEntry[] = [setbackEvidence]

export function retrieveRules(query: RuleQuery, evidence = registry) {
  const documentIds = [...new Set(query.documentIds)]
  const sources = new Map(evidence.map((entry) => [entry.sourceDocument.id, entry]))
  const coverage = documentIds.map((documentId) => ({
    documentId,
    review: sources.get(documentId)?.coverage ?? null,
  }))

  const clauses = documentIds.flatMap((documentId) => {
    const entry = sources.get(documentId)
    if (!entry) return []

    const { sourceDocument } = entry
    return entry.clauses
      .filter((clause) => query.category === undefined || clause.category === query.category)
      .filter((clause) => query.use === undefined || clause.uses === undefined || clause.uses.includes(query.use))
      .map((clause) => {
        if (clause.documentId !== sourceDocument.id || !sourceDocument.url.trim() ||
            !Number.isInteger(clause.page) || clause.page < 1 ||
            !Number.isInteger(clause.pdfPage) || clause.pdfPage < 1) {
          throw new Error(`Missing or invalid citation for clause ${clause.id}`)
        }

        const pageUrl = new URL(sourceDocument.url)
        pageUrl.hash = `page=${clause.pdfPage}`
        return {
          ...clause,
          uses: clause.uses === undefined ? undefined : [...clause.uses],
          useMatch: query.use === undefined ? "not-requested" as const
            : clause.uses === undefined ? "unspecified" as const
            : "matched" as const,
          citation: {
            documentId,
            title: sourceDocument.title,
            edition: sourceDocument.edition,
            url: pageUrl.href,
            page: clause.page,
            section: clause.section,
          },
        }
      })
  })

  return { clauses, coverage: structuredClone(coverage) }
}
