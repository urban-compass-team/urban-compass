import assert from "node:assert/strict"
import { test } from "node:test"
import { buildTrack3Handoff, relateClauses } from "./track3Handoff.ts"

const query = { documentIds: ["SRC-01"], category: "setbacks" }
const kingFahdId = "SRC-01-SETBACK-KING-FAHD"
const olayaId = "SRC-01-SETBACK-OLAYA"

// Synthetic parcel inputs exercise the wiring without asserting applicability to a real site.
const example = {
  guideAssessments: [{ documentId: "SRC-01", status: "verified", spatial: "inside" }] as const,
  confirmedFrontages: [
    { index: 0, streetNameAr: "طريق الملك فهد" },
    { index: 2, streetNameAr: "شارع العليا" },
  ],
}

test("retrieval feeds the relationship and coverage even before parcel confirmation", () => {
  const result = buildTrack3Handoff(query)
  assert.equal(result.clauses.length, 5)
  assert.ok(result.clauses.every(({ citation }) => citation.page === 17))
  assert.equal(result.coverage[0].review?.overall, "partial")
  assert.equal(result.relationships[0].kind, "complementary")
  assert.deepEqual(result.relationships[0].clauseIds, [kingFahdId, olayaId])
  assert.deepEqual(result.setbacks, [])
  assert.deepEqual(relateClauses([kingFahdId]), [])
})

test("verified guide and distinct confirmed frontages produce cited edge offsets", () => {
  assert.deepEqual(buildTrack3Handoff(query, example).setbacks, [
    { edge: 0, metres: 8, source: { clauseId: kingFahdId } },
    { edge: 2, metres: 6, source: { clauseId: olayaId } },
  ])
})

test("unconfirmed coverage or frontage leaves the corresponding offsets unavailable", () => {
  const unconfirmed = {
    ...example,
    guideAssessments: [{ documentId: "SRC-01", status: "unknown", spatial: "unknown" }] as const,
  }
  assert.deepEqual(buildTrack3Handoff(query, unconfirmed).setbacks, [])
  assert.deepEqual(buildTrack3Handoff(query, { ...example, confirmedFrontages: [] }).setbacks, [])
  assert.deepEqual(buildTrack3Handoff(query, {
    ...example,
    confirmedFrontages: example.confirmedFrontages.slice(0, 1),
  }).setbacks, [{ edge: 0, metres: 8, source: { clauseId: kingFahdId } }])
})

test("filtered rules cannot yield a relationship or a geometry input", () => {
  const result = buildTrack3Handoff({ ...query, category: "height" }, example)
  assert.deepEqual(result.relationships, [])
  assert.deepEqual(result.setbacks, [])
  assert.equal(result.coverage[0].review?.height, "unreviewed")
})

test("duplicate assignments to the same parcel edge are treated as ambiguous", () => {
  const ambiguous = {
    ...example,
    confirmedFrontages: example.confirmedFrontages.map((edge) => ({ ...edge, index: 0 })),
  }
  assert.deepEqual(buildTrack3Handoff(query, ambiguous).setbacks, [])
})
