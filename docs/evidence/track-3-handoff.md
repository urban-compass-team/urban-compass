# Urban Compass Track 3 · Milestone 7

This standalone package combines the guide profile, coverage checklist, rule retrieval, clause relationships, and cited geometry inputs.

## Run the tests

From the extracted folder with Node.js 24 or later:

```sh
node --test web/src/data/*.test.ts
```

## Integration handoff

1. Track 4 calls `buildTrack3Handoff(query)` for candidate clauses with page citations, coverage and relationships.
2. After site assessment, Track 4 can pass guide assessments and confirmed frontage edges for the same selected parcel. Retrieve assessments for a single parcel before calling the helper. Confirmed edges must refer to positions in the parcel polygon supplied to Track 5.
3. Only a verified inside assessment and an unambiguous frontage yield an offset with a clause ID as its source. Otherwise the helper yields no sourced offset for that edge. The caller can follow Track 5’s draft rules for separately labeled demo or user values.
4. The two-edge success case in the tests is synthetic. The selected demo parcel’s applicability is still unknown.

In this package the inputs and rule fields are provisional. The shared TASK-002 schema was unavailable in the GitHub branches and pull requests reviewed. Integrate by mapping the evidence to the team’s approved schema and passing the resulting clauses and relationships to Track 4 and the setbacks to Track 5. Then run the shared demo on main. This package does not contain the live app.

[Track 3 tasks](https://github.com/KhaledWaleedAlkamel/urban-compass/issues/14) · [Shared demo acceptance](https://github.com/KhaledWaleedAlkamel/urban-compass/issues/19)

## Parcel adapter

`buildTrack3ForSite(query, resolution, guideAssessments)` connects the Track 3 handoff to the parcel and guide result shapes proposed in issue #19. It passes through only assessments for the selected parcel and requires a single verified parcel match before supplying offsets. Supply the selected parcel's confirmed boundary labels and indices in `edges`. Use `null` for unknown role or street name. Track 5 verifies edge indices against the actual polygon.

The test parcel and its verified guide result are synthetic. All 18 standalone checks passed with Node.js 24.22.3.

Track 4 can wire the adapter after TASK-002 and the shared contracts land. The adapter fields are provisional, including the parcel ID and edge provenance supplied by the caller. App-schema validation and the shared walkthrough on main remain pending.
