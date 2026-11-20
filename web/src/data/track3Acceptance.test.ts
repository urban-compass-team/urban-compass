import assert from "node:assert/strict"
import { test } from "node:test"
import { buildTrack3Handoff } from "./track3Handoff.ts"

const documentId = "SRC-01"
const query = { documentIds: [documentId], category: "setbacks", use: "commercial" }
const confirmedFrontages = [
  { index: 0, streetNameAr: "طريق الملك فهد" },
  { index: 2, streetNameAr: "شارع العليا" },
]

test("demo rules carry the fields needed for citations and partial coverage", () => {
  const result = buildTrack3Handoff(query)
  assert.equal(result.clauses.length, 5)
  for (const clause of result.clauses) {
    assert.ok(clause.id)
    assert.equal(clause.textVerificationStatus, "verified")
    assert.equal(clause.useMatch, "unspecified")
    assert.equal(clause.citation.documentId, documentId)
    assert.ok(clause.citation.title)
    assert.equal(clause.citation.edition, "2026")
    assert.equal(clause.citation.page, 17)
    assert.equal(clause.citation.section, "1.1")
    assert.equal(new URL(clause.citation.url).hash, "#page=9")
  }
  assert.equal(result.coverage[0].review?.overall, "partial")
  assert.equal(result.coverage[0].review?.height, "unreviewed")
  assert.equal(result.relationships.length, 1)
  const [relationship] = result.relationships
  assert.equal(relationship.kind, "complementary")
  assert.equal(relationship.precedenceRuleId, null)
  assert.equal(new Set(relationship.clauseIds).size, 2)
  assert.ok(relationship.clauseIds.every((id) => result.clauses.some((clause) => clause.id === id)))
})

test("unknown, partial, conflicting, demo and outside outcomes withhold sourced offsets", () => {
  const assessments = [
    { documentId, status: "unknown", spatial: "unknown" },
    { documentId, status: "partial", spatial: "partial" },
    { documentId, status: "conflicting", spatial: "inside" },
    { documentId, status: "demo", spatial: "inside" },
    { documentId, status: "verified", spatial: "outside" },
  ] as const

  for (const assessment of assessments) {
    const result = buildTrack3Handoff(query, { guideAssessments: [assessment], confirmedFrontages })
    assert.equal(result.clauses.length, 5)
    assert.deepEqual(result.setbacks, [], assessment.status + "/" + assessment.spatial)
  }
})

test("synthetic verified parcel traces each 3D offset to the rule displayed for it", () => {
  const result = buildTrack3Handoff(query, {
    guideAssessments: [{ documentId, status: "verified", spatial: "inside" }],
    confirmedFrontages,
  })
  assert.deepEqual(result.setbacks.map(({ edge, metres }) => [edge, metres]), [[0, 8], [2, 6]])
  for (const offset of result.setbacks) {
    const rule = result.clauses.find(({ id }) => id === offset.source.clauseId)
    assert.ok(rule)
    assert.equal(rule.value, offset.metres)
    assert.equal(rule.unit, "m")
    assert.equal(rule.citation.page, 17)
  }
})
