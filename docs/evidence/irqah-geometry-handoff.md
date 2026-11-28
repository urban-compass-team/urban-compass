# Irqah geometry handoff

Track 3 mini task T3.7 for the proposed villa on **plot 193, plan 3164, parcel 318872**. The [geometry constraint fixture](../../web/src/data/fixtures/irqah-geometry-constraints.json) uses the proposed [Track 4 contract](https://github.com/KhaledWaleedAlkamel/urban-compass/pull/26). Its two candidates refer to the [audited T3.1 edition 3.0 (2024) clauses](./irqah-clause-audit.md).

| Candidate | Printed source | When it can apply |
|---|---|---|
| Rear façade, **2 m minimum** | [p. 9, setbacks table](https://www.rcrc.gov.sa/static/app/uploads/2025/04/T3.1-2.pdf#page=9) | Upper floors on the verified regulatory rear edge. |
| Left façade, **2 m** | [p. 33, special cases §2](https://www.rcrc.gov.sa/static/app/uploads/2025/04/T3.1-2.pdf#page=33) | Upper floors facing an existing left neighbour that completed construction under earlier controls. Confirm the left edge and the neighbour's construction history. |

## Track 5 consumption

Both cited clauses have verified source text. Both geometry candidates have status `unknown` for this parcel and are ineligible for application to its 3D model. [Track 2's parcel evidence](https://github.com/KhaledWaleedAlkamel/urban-compass/pull/28/files) identifies the guide family. Before either candidate can affect the model, Track 4 must confirm the governing edition and clause applicability, and Track 2 must supply the verified parcel polygon and identify the regulatory edge. The left-side case also needs the neighbour evidence described above.

The current `GeometryInputs.setbacks` contract accepts a single offset per polygon edge and has no floor selector. Track 5 needs an upper-floor envelope to represent these constraints. A uniform footprint offset would extend the rule to the ground floor. At this stage publish **zero regulatory offsets** for plot 193. Keep any user or demo input visibly labelled.

The ground-floor main frontage rule on p. 9 is a **0–2 m band for at least 30% of the frontage**. Keep it in the cited rule list until a model can represent that frontage share and band together.
