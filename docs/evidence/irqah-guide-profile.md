# Irqah guide profile

Track 3 mini task T3.1 under [issue #14](https://github.com/KhaledWaleedAlkamel/urban-compass/issues/14). The pilot is a proposed residential villa on plot **193**, plan **3164**, block **47**, parcel **318872**, in Irqah (عرقة).

| Field | Value |
|---|---|
| Research source ID | IRQ-01 in the [Irqah source register](https://github.com/KhaledWaleedAlkamel/urban-compass/pull/35/files) |
| Document ID | `wadi-hanifa-t31`, matching Track 2 |
| Edition ID | `wadi-hanifa-t31-2024-v3.0` |
| Publication | Wadi Hanifah Urban Code · Residential Segment, Large Villas (المقطع السكني، فلل كبيرة، T3.1) |
| Issuer | Royal Commission for Riyadh City (RCRC) |
| Primary source | [RCRC T3.1 PDF](https://www.rcrc.gov.sa/static/app/uploads/2025/04/T3.1-2.pdf) |
| Printed edition | 3.0 (2024), shown on the cover and terms page |
| Effective date | Unknown. Stored as `null`. |
| Retrieved | 2026-11-20 (Asia/Riyadh) |
| Published scope | Large residential villas in areas assigned to the T3.1 segment of the Wadi Hanifah Urban Code |
| Pilot scope evidence | [Track 2 parcel evidence](https://github.com/KhaledWaleedAlkamel/urban-compass/pull/28/files) records that the official Geoportal card identifies plot 193 as residential and assigns the T3.1 guide family. The parcel's controlling edition remains unknown. |

## Related publications

- [Municipality-hosted T3.1 PDF](https://eservices.alriyadh.gov.sa/Documents/BuildingCodes/T3.1%20v2.2.pdf) is a comparison copy of the same guide family. The [Irqah source register](https://github.com/KhaledWaleedAlkamel/urban-compass/pull/35/files) records edition 2.0 (2021) on its cover despite the filename. Track 2 reports that the parcel attachment did not render during its check. Obtain the parcel-linked copy or an authority response to establish which edition applies to the proposed work.
- [RCRC existing-building adaptation guide](https://www.rcrc.gov.sa/publications/existing-buildings/) is a related publication for existing buildings and renovation permits within the code boundary. Its relevance depends on whether the proposal concerns existing construction.
- The [RCRC FAQ](https://www.rcrc.gov.sa/faqs/) directs Wadi Hanifah code applications in Irqah to the Diriyah Gate Development Authority. Use that route for parcel and work-specific confirmation.

## Use in Urban Compass

The [SourceDocument record](../../web/src/data/fixtures/irqah-source-document.json) follows the proposed [Track 4 contract](https://github.com/KhaledWaleedAlkamel/urban-compass/pull/26). The edition status verifies the metadata printed on the RCRC copy. The parcel-to-edition link is still unknown. Track 4 evaluates applicability using the parcel and proposal evidence.

Use this reference for the Irqah review in place of the Central Spine demo guide. Team-drawn land-use zones are proposal data. For example, a proposed Residential label does not establish a parcel's T3.1 assignment. This profile does not supply extracted clauses or numeric geometry inputs.
