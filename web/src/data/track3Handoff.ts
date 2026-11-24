import handoff from "./fixtures/track-3-milestone-4-handoff.json" with { type: "json" }
import { retrieveRules, type RuleQuery } from "./retrieveRules.ts"

type Status = "verified" | "partial" | "unknown" | "conflicting" | "demo"
type SiteEvidence = {
  guideAssessments: readonly {
    documentId: string
    status: Status
    spatial: "inside" | "outside" | "partial" | "unknown"
  }[]
  confirmedFrontages: readonly { index: number; streetNameAr: string }[]
}

export function relateClauses(clauseIds: readonly string[]) {
  return structuredClone(handoff.relationships.filter((relationship) =>
    relationship.clauseIds.every((id) => clauseIds.includes(id)),
  ))
}

/**
 * Builds Track 3's contribution for one parcel using Track 4's guide results
 * and Track 2's confirmed frontage edges for that same parcel.
 */
export function buildTrack3Handoff(query: RuleQuery, site?: SiteEvidence) {
  const { clauses, coverage } = retrieveRules(query)
  const relationships = relateClauses(clauses.map(({ id }) => id))

  const setbacks = handoff.geometryConstraints.flatMap((constraint) => {
    const clause = clauses.find(({ id }) => id === constraint.clauseId)
    if (!clause || !site || constraint.status !== "verified") return []

    const assessments = site.guideAssessments.filter(({ documentId }) => documentId === clause.documentId)
    if (assessments.length !== 1 || assessments[0].status !== "verified" ||
        assessments[0].spatial !== "inside") return []

    const frontages = site.confirmedFrontages.filter(({ streetNameAr }) =>
      streetNameAr === constraint.streetNameAr,
    )
    if (frontages.length !== 1) return []

    const edge = frontages[0].index
    if (!Number.isSafeInteger(edge) || edge < 0 ||
        site.confirmedFrontages.filter(({ index }) => index === edge).length !== 1) return []

    return [{ edge, metres: constraint.value, source: { clauseId: clause.id } }]
  })

  return { clauses, coverage, relationships, setbacks }
}
