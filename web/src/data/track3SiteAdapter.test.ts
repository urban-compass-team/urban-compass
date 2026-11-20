import assert from "node:assert/strict"
import { test } from "node:test"
import { buildTrack3ForSite } from "./track3SiteAdapter.ts"

const query = { documentIds: ["SRC-01"], category: "setbacks" }
const edge = { index: 0, role: "front", streetNameAr: "طريق الملك فهد" } as const
const parcel = { id: "test-parcel", identityStatus: "verified", edges: [edge] } as const
const site = { outcome: "match", matches: [parcel] } as const
const assessment = {
  parcelId: parcel.id, documentId: "SRC-01", status: "verified", spatial: "inside",
} as const

test("a confirmed matched test parcel produces a cited frontage offset", () => {
  const result = buildTrack3ForSite(query, site, [assessment])
  assert.deepEqual(result.setbacks, [{
    edge: 0, metres: 8, source: { clauseId: "SRC-01-SETBACK-KING-FAHD" },
  }])
})

test("coverage evidence from a different parcel cannot produce an offset", () => {
  const result = buildTrack3ForSite(query, site, [{ ...assessment, parcelId: "other-parcel" }])
  assert.deepEqual(result.setbacks, [])
  assert.equal(result.clauses.length, 5)
})

test("unmatched, ambiguous and demo parcels preserve citations but withhold offsets", () => {
  const examples = [
    { outcome: "none", matches: [] },
    { outcome: "ambiguous", matches: [parcel] },
    { outcome: "match", matches: [parcel, parcel] },
    { outcome: "match", matches: [{ ...parcel, identityStatus: "demo" }] },
  ] as const
  for (const resolution of examples) {
    const result = buildTrack3ForSite(query, resolution, [assessment])
    assert.equal(result.clauses.length, 5)
    assert.deepEqual(result.setbacks, [])
  }
})

test("side edges and conflicting labels cannot be used as street frontage", () => {
  const examples = [
    [{ ...edge, role: "side" }],
    [edge, { ...edge, role: "side" }],
    [{ ...edge, streetNameAr: null }],
  ] as const
  for (const edges of examples) {
    assert.deepEqual(buildTrack3ForSite(query, {
      ...site, matches: [{ ...parcel, edges }],
    }, [assessment]).setbacks, [])
  }
})
