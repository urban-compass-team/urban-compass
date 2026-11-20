# Track 3 acceptance check

On 20 November 2026, the standalone Track 3 package passed 14 tests with Node.js 24.22.3.

```sh
node --test web/src/data/*.test.ts
```

## Verified in the standalone run

| Scenario | Observed result |
|---|---|
| Request setback rules for SRC-01 | Five records with clause IDs, source title, edition 2026, printed page 17, section 1.1, PDF page link and text-verification status. |
| Review coverage and relationship | Overall review is partial. Height is unreviewed. The King Fahd Road and Olaya Street rules are complementary and reference distinct clauses. |
| Guide coverage unknown, partial, conflicting, demo or outside | Cited candidate rules remain available. None of these cases produces a source-backed parcel offset. |
| Synthetic verified plot with two confirmed frontages | The helper returns 8 m and 6 m on their respective test edges. Each offset traces to the clause displayed in the result. |
| Ambiguous edge or missing frontage | The affected offsets are withheld. |

The verified rectangle scenario exercises the Track 3 data handoff. The renderer still needs a test with the shared parcel polygon and its actual boundary indices.

## Checks for the team walkthrough

Once the shared schema and running app are available on main:

1. Select the same parcel through a map click and plan-plus-parcel search. Confirm both resolve the same parcel and expose the same Track 3 evidence for the same guide query.
2. Open the cited rule and check source title, edition, page, status, limited review coverage and the explanation of the complementary setbacks.
3. For the selected parcel, show the current applicability status. If guide coverage or the relevant frontage is unverified, confirm that any illustrative geometry inputs are visibly labeled demo or user supplied.
4. Where guide coverage and frontage are confirmed, run the interactive 3D preview and trace an offset from the parcel edge to its clause and original page. Run the geometry, RTL and mobile checks in the shared checklist.
5. Track 2 runs the full 2–3 minute walkthrough twice and prepares fallback screenshots. Capture the results and unresolved issues.

## Status of the shared demo

The GitHub main tree reviewed had the TASK-001 task document, and the map PR was open. The TASK-002 schema and running main app remain unavailable for this verification. The standalone checks establish the Track 3 data behavior. Shared schema validation, UI presentation, interactive geometry and the team rehearsals are pending.

[Track 3 delivery criteria](https://github.com/KhaledWaleedAlkamel/urban-compass/issues/14) · [Shared acceptance and rehearsal checklist](https://github.com/KhaledWaleedAlkamel/urban-compass/issues/19)
