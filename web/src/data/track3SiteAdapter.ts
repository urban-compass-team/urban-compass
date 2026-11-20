import { buildTrack3Handoff } from "./track3Handoff.ts"
import type { RuleQuery } from "./retrieveRules.ts"

type Status = "verified" | "partial" | "unknown" | "conflicting" | "demo"

// Projection of the proposed contract in #19. Track 4 maps the final schema here.
type Parcel = {
  id: string
  identityStatus: Status
  edges: readonly {
    index: number
    role: "front" | "side" | "rear" | null
    streetNameAr: string | null
  }[]
}

type SiteResolution = {
  outcome: "match" | "none" | "ambiguous"
  matches: readonly Parcel[]
}

type GuideAssessment = {
  parcelId: string
  documentId: string
  status: Status
  spatial: "inside" | "outside" | "partial" | "unknown"
}

export function buildTrack3ForSite(
  query: RuleQuery,
  resolution: SiteResolution,
  guideAssessments: readonly GuideAssessment[],
) {
  const [parcel] = resolution.matches
  if (resolution.outcome !== "match" || resolution.matches.length !== 1 ||
      parcel.identityStatus !== "verified") {
    return buildTrack3Handoff(query)
  }

  return buildTrack3Handoff(query, {
    guideAssessments: guideAssessments.filter(({ parcelId }) => parcelId === parcel.id),
    // Preserve duplicate edge indices so conflicting labels still count as ambiguous.
    confirmedFrontages: parcel.edges.map(({ index, role, streetNameAr }) => ({
      index,
      streetNameAr: role === "front" ? streetNameAr ?? "" : "",
    })),
  })
}
