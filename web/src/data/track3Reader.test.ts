import { describe, expect, it } from "vitest"
import sourceDocument from "./fixtures/irqah-source-document.json" with { type: "json" }
import { retrieveRules } from "./retrieveRules"
import { irqahTrack3Reader, relateClauses } from "./track3Reader"

const query = { documentIds: [sourceDocument.id], use: "سكني" }

describe("Irqah Track 4 reader", () => {
  it("supplies the adapter's locator fields with the original citations and coverage", () => {
    const original = retrieveRules(query)
    const adapted = irqahTrack3Reader.retrieveRules(query)
    expect(adapted.coverage).toEqual(original.coverage)
    expect(adapted.clauses).toHaveLength(5)
    for (const [index, row] of adapted.clauses.entries()) {
      const clause = original.clauses[index]
      expect(row).toMatchObject({
        id: clause.id,
        documentId: clause.source.documentId,
        page: clause.locator.printedPage,
        pdfPage: clause.locator.pdfPage,
        section: clause.locator.section,
        conditions: clause.summary,
        textVerificationStatus: clause.status,
        citation: clause.citation,
      })
    }
    expect(irqahTrack3Reader.retrieveRules({ ...query, use: "commercial" }).clauses).toEqual([])
  })

  it("returns the verified relationship only when both cited clauses were selected", () => {
    const ids = irqahTrack3Reader.retrieveRules(query).clauses.map(({ id }) => id)
    const [relationship] = relateClauses(ids)
    expect(relateClauses(ids)).toHaveLength(1)
    expect(relationship).toMatchObject({
      kind: "complementary",
      status: "verified",
      precedenceRuleId: null,
      precedenceEvidence: null,
    })
    expect(relateClauses([relationship.clauseIds[0]])).toEqual([])
    expect(relateClauses([...relationship.clauseIds].reverse())).toEqual([relationship])
    relationship.clauseIds.pop()
    expect(relateClauses(ids)[0].clauseIds).toHaveLength(2)
  })
})
