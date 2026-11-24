import assert from "node:assert/strict"
import { test } from "node:test"
import fixture from "./fixtures/track-3-setback-evidence.json" with { type: "json" }
import { retrieveRules } from "./retrieveRules.ts"

const documentIds = ["SRC-01"]
const query = { documentIds, category: "setbacks" }

test("retrieves five setback candidates with the printed page and PDF link", () => {
  const { clauses } = retrieveRules(query)
  assert.equal(clauses.length, 5)
  for (const { citation } of clauses) {
    assert.equal(citation.documentId, "SRC-01")
    assert.equal(citation.page, 17)
    assert.equal(citation.section, "1.1")
    assert.equal(new URL(citation.url).hash, "#page=9")
  }
})

test("filters category and reports coverage even for zero matches", () => {
  const { clauses, coverage } = retrieveRules({ documentIds, category: "height" })
  assert.deepEqual(clauses, [])
  assert.equal(coverage[0].review?.overall, "partial")
  assert.equal(coverage[0].review?.height, "unreviewed")
})

test("deduplicates document IDs and reports unknown documents", () => {
  const result = retrieveRules({ documentIds: ["SRC-01", "SRC-01", "missing"] })
  assert.equal(result.clauses.length, 5)
  assert.deepEqual(result.coverage[1], { documentId: "missing", review: null })
  assert.deepEqual(retrieveRules({ documentIds: [] }), { clauses: [], coverage: [] })
})

test("filters explicit use tags and labels unspecified use as a candidate", () => {
  // Synthetic tags exercise the filter without adding use claims to the real data.
  const tagged = {
    ...fixture,
    clauses: [
      { ...fixture.clauses[0], uses: ["commercial"] },
      { ...fixture.clauses[1], uses: ["residential"] },
      fixture.clauses[2],
    ],
  }
  const clauses = retrieveRules({ ...query, use: "residential" }, [tagged]).clauses
  assert.deepEqual(
    clauses.map(({ id, useMatch }) => ({ id, useMatch })),
    [
      { id: fixture.clauses[1].id, useMatch: "matched" },
      { id: fixture.clauses[2].id, useMatch: "unspecified" },
    ],
  )
})

test("preserves the side-street formula and declines to invent a fixed value", () => {
  const clause = retrieveRules(query).clauses.find(({ id }) => id.endsWith("SIDE-STREET"))
  assert.ok(clause)
  assert.equal(clause.value, null)
  assert.equal(clause.minimumValue, 3)
  assert.equal(clause.streetWidthMultiplier, 0.2)
})

test("rejects an invalid citation before returning a clause", () => {
  const invalid = { ...fixture, clauses: [{ ...fixture.clauses[0], page: 0 }] }
  assert.throws(() => retrieveRules(query, [invalid]), /invalid citation/)
})
