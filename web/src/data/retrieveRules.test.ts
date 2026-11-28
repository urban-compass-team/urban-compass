import { describe, expect, it } from "vitest"
import sourceDocument from "./fixtures/irqah-source-document.json" with { type: "json" }
import { retrieveRules } from "./retrieveRules"

const documentIds = [sourceDocument.id]

describe("Irqah rule retrieval", () => {
  it("returns five distinct extracts with edition and exact page citations", () => {
    const { clauses } = retrieveRules({ documentIds })
    expect(new Set(clauses.map(({ id }) => id)).size).toBe(5)
    expect(clauses.map(({ citation }) => citation.page)).toEqual([9, 9, 9, 9, 33])
    for (const { citation, locator, provenance, status } of clauses) {
      expect(citation.documentId).toBe(sourceDocument.id)
      expect(citation.editionId).toBe(sourceDocument.edition.id)
      expect(citation.edition).toBe("3.0 (2024)")
      expect(citation.section).toBe(locator.section)
      expect(new URL(citation.url).hash).toBe(`#page=${locator.pdfPage}`)
      expect(citation.url).toBe(provenance.url)
      expect(status).toBe("verified")
    }
  })

  it("filters by category and accepts the residential label from Track 2", () => {
    const { clauses } = retrieveRules({ documentIds, category: "setbacks", use: "سكني" })
    expect(clauses).toHaveLength(5)
    expect(retrieveRules({ documentIds, category: "setbacks", use: " Residential " }).clauses).toEqual(clauses)
    expect(retrieveRules({ documentIds, category: "height", use: "residential" }).clauses).toEqual([])
    expect(retrieveRules({ documentIds, category: "setbacks", use: "commercial" }).clauses).toEqual([])
    expect(retrieveRules({ documentIds, use: "mixed-use" }).clauses).toEqual([])
  })

  it("reports partial coverage even when filters return no clauses", () => {
    const result = retrieveRules({ documentIds, category: "height" })
    expect(result.clauses).toEqual([])
    expect(result.coverage).toEqual([{
      documentId: sourceDocument.id,
      review: {
        overall: "partial",
        setbacks: "partial",
        exceptions: "partial",
        landUse: "unreviewed",
        height: "unreviewed",
        facades: "unreviewed",
        parkingAndAccess: "unreviewed",
      },
    }])
  })

  it("reports unknown documents and handles duplicate or empty requests", () => {
    const result = retrieveRules({ documentIds: [...documentIds, ...documentIds, "SRC-01"] })
    expect(result.clauses).toHaveLength(5)
    expect(result.coverage).toHaveLength(2)
    expect(result.coverage[1]).toEqual({ documentId: "SRC-01", review: null })
    expect(retrieveRules({ documentIds: [] })).toEqual({ clauses: [], coverage: [] })
  })

  it("preserves the frontage band and conditional setback without inventing fixed offsets", () => {
    const { clauses } = retrieveRules({ documentIds })
    const frontage = clauses.find(({ id }) => id.endsWith("main-ground"))
    const generalLeft = clauses.find(({ id }) => id.endsWith("left-upper-general"))
    const conditionalLeft = clauses.find(({ id }) => id.endsWith("left-upper-existing-neighbour"))

    expect(frontage?.summary).toMatch(/at least 30%.*0–2 m/)
    expect(generalLeft?.summary).toContain("supplies no numeric value")
    expect(conditionalLeft?.summary).toContain("under earlier controls require a 2 m setback")
    for (const clause of clauses) {
      expect(clause).not.toHaveProperty("value")
      expect(clause).not.toHaveProperty("parcelApplicability")
    }
  })

  it("keeps caller mutations out of subsequent results", () => {
    const first = retrieveRules({ documentIds })
    first.clauses[0].locator.pdfPage = 1
    expect(retrieveRules({ documentIds }).clauses[0].locator.pdfPage).toBe(9)
  })
})
