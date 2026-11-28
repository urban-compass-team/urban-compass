# Track 4 shared contracts v0

Refs #16 and #19. The PR #1 app baseline has no shared runtime schemas. These provisional definitions live entirely in `web/src/contracts/`. When TASK-002 is published, reconcile its schema exports in these modules and share the canonical definitions with the producers. PR #25's resolver has the same query and outcome fields. Its flat land use and source fields need adaptation at the producer boundary. A no-match result covers only the dataset searched.

| Producer | Contracts | Consumers |
| --- | --- | --- |
| Track 1 | SiteQuery, SiteResolution, conceptual GeometryInputs | Tracks 4 and 5 |
| Track 2 | ParcelEvidence, CoverageArea, Provenance | Tracks 1, 4, and 5 |
| Track 3 | SourceDocument, Clause, ClauseRelationship, GeometryConstraint | Tracks 1, 4, and 5 |
| Track 4 | ApplicabilityResult, SiteAnalysis and verification dimensions | Tracks 1, 3, and 5 |
| Track 5 | Consumes the selected polygon and per-edge inputs for massing | Track 1 hosts the preview |

Document IDs are stable across editions. Edition IDs are paired with document IDs. Clause IDs are globally distinct per edition. Parcel records retain their typed ID even when official identifiers or geometry are missing. Project IDs are optional opaque references. Polygon and edge indices are zero-based, with edges on the exterior ring of the selected Polygon or MultiPolygon component. Track 2/5 should confirm the convention before integration. PR #24's printed and PDF page values map to separate locator fields. Track 3 should confirm ID and source metadata mapping.

Verification is independent from geometry and regulatory relationship. From the four required verification dimensions, contradictory evidence produces conflicting, demo reliance produces demo, and otherwise unknown takes precedence over partial and verified. A verified outside result can verify exclusion. An official site-level conflict or finding of design non-compliance requires verified parcel identity, edition, clause and inside applicability. Clause relationships carry their own status, separate from the evidence summary. Citation and authority provenance records are trusted-input assertions whose underlying documents must be checked by their producers.

External projections may disclose genuine conflicts with licensed citations, editions, authorities, Arabic explanations and pending determination notices. Include an authority referral only with verified responsibility evidence. Provenance carries an independent disclosure classification. Server-side consumers must enforce role-based filtering before model/tool use or export, including restricted and unknown source licensing. Internal assignments, correspondence, notes and permitted reviewer actions belong to the protected case workflow. These data schemas do not grant permissions or implement that workflow.

Geometry inputs describe a conceptual design. Cited inputs reference a clause and the consumer must validate applicability, frontage, geometry identity and source before presenting a value as sourced for the selected edge. Topological intersection and buildable-envelope checks belong to later stages.
