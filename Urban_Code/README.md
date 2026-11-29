# Urban_Code — الكود العمراني

Structured requirements extracted from urban-code applied guides outside the Wadi Hanifah code (so far: Sports Boulevard T3.1, T3.2 and T4.1). Each guide is stored as one JSON file with a `metadata` block, plus a review checklist. Wadi Hanifah guides live in `Json_Wadi_Hanifa/` (PR #60).

## Files

| File | Code / section | Edition | Records | Status |
|---|---|---|---|---|
| `SportsBoulevard_T3.1_v1.3_requirements.json` | Sports Boulevard (المسار الرياضي) — T3.1 residential: villa, courtyard house, two attached units, large house | 1.3 (cover gives no year; file created Dec 2025) | 81 (51 numeric, 35 `renderable3d`) | all `partial` — not yet human-reviewed |
| `SportsBoulevard_T3.2_v1.2_requirements.json` | Sports Boulevard — T3.2 residential: courtyard house, two attached units, large house (no villa type) | 1.2 per cover (file name says V1.3; created Feb 2026) | 86 (56 numeric, 40 `renderable3d`) | all `partial` |
| `SportsBoulevard_T4.1_v1.3_requirements.json` | Sports Boulevard — T4.1: subdivided units, two attached units, residential building, townhouse, courtyard house | 1.3 (cover gives no year; file created Dec 2025) | 92 (61 numeric, 36 `renderable3d`) | all `partial` |
| `*_review_checklist.csv` | One review sheet per JSON file (opens in Excel) | — | one row per record | to be filled by reviewer |
| `index.json` | Folder index built from every file's `metadata` block | — | — | regenerate after any change |
| `build_index.py` | Builds `index.json`; refuses to write if a file lacks metadata, an id prefix is shared, or a record id repeats | — | — | — |

## Sports Boulevard T3.1 v1.3 — notes

- **Not the Wadi Hanifah T3.1.** The section code is the same, but the issuer (مؤسسة المسار الرياضي), development types and values differ. Ids use the prefix `SBT31-`. In `index.json`, `byVariant` keeps the two code families apart.
- Four development types, all 3 floors at most: villa, courtyard house, two attached units (unit ≥ 10 m wide), and large house (lot ≥ 30 m wide; no 2-floor minimum). Rest houses west of Airport Road are a conditional ground-floor use.
- Coverage is 35–70% (75% with an internal courtyard), with open space ≥ 40%. Villa and courtyard house setbacks: 0 m for 35–65% of the main frontage and 2 m for the rest; 2 m sides and rear. The second floor is ≤ 50% of coverage and set back 4 m from the main street. The large house's main-street setback is 8 or 10 m for 65% of the frontage.
- Parking: 1 space (lot ≤ 400 m²) or 2 spaces (lot > 400 m²) per unit; 1 per attached unit; 3 per 100 m² GFA for other uses. Driveway 3.5 m; at least 15 m from an intersection.
- Architecture: 60–80% solid and 20–40% glass on facades; glass recessed ≥ 0.20 m; parapet 1.1–2 m; roof structures ≤ 3 m and ≥ 3 m back from the main parapet; services on the roof only; an NCS palette of 8 primary and 32 secondary colours (`allowedColorsNCS`); lighting at 2700 K.
- Page numbers are the printed ones, which match the PDF page order.
- Internal inconsistencies are recorded in `metadata.knownIssues`. Examples: the solid-to-glass ratio on p. 14 vs the checklist on p. 32, the fence location on p. 20 vs p. 11, and the large house's "8 or 10 m".
- Pages 26–29 (illustrative development models) and the separate utilities and sustainability guides were not converted.

## Sports Boulevard T3.2 vs T3.1

T3.2 uses the same layout as T3.1. Pages 14–24 have the same text as T3.1 pp. 12–22, and the palette and open-space pages were also checked visually. Those records were carried over with T3.2 page numbers (`metadata.extraction.derivedFrom`). Pages 6–12 were read again and rewritten. Ids use the prefix `SBT32-` with the same suffixes as T3.1, so the two files compare id by id.

| Control | T3.1 | T3.2 | T3.2 page |
|---|---|---|---|
| Development types | villa, courtyard house, two attached units, large house | courtyard house, two attached units, large house (the uses table still mentions the villa) | 6 |
| Side setbacks | 2 m | **by facade orientation**: 0 m for south or west, 2 m for north or east | 7–9 |
| First floor | same as ground floor | own rules: 0 m for 35–65% of the frontage and **4 m** for the rest; side street 4 m | 7–9 |
| Second floor, rear | 2 m | **7.5 m** | 7–9 |
| Attached-units courtyard | 4 × 4 m | **3 × 5 m** (houses: 4 × 4 m, NE/E/N/middle) | 12 |
| Services and utilities use | conditional | permitted | 6 |
| Social facilities | — | conditional (ground and upper floors) | 6 |
| Rest houses | west of Airport Road | east of Airport Road | 6 |

## Sports Boulevard T4.1 — notes

- Building controls (pp. 6–11) were read again and written from scratch. The terms (p. 3) and the architectural pages (pp. 14–22) were compared line by line with T3.1 and carried over. Ids use the prefix `SBT41-`.
- Five development types, all 3 floors at most:
  - subdivided units: ≥ 2 units, rear parking, lot ≥ 20 × 30 m;
  - two attached units: front parking, unit ≥ 10 m wide;
  - residential building: ≥ 3 units, underground parking, lot ≥ 20 × 30 m;
  - townhouse: 3–7 units, rear parking, units 6–10 m wide, lot ≥ 21 × 30 m, extra open space ≥ 8% of coverage;
  - courtyard house: 1 unit.
  Lots wider than 30 m may use the "large house" type with approval.
- Coverage is 50–70%, with open space ≥ 35%.
- General setbacks (subdivided units, residential building, courtyard house):
  - Main street: 0 m for 35–65% of the frontage, then 2 m on the ground floor and 4 m on the first floor.
  - Sides: 0 m on south/west facades, **3 m** on north/east.
  - Rear: **4 m** on the ground and first floors, 7.5 m on the second.
  - Second floor: ≤ 50% of coverage, 4 m from the main street, sides 3 m.
- The townhouse page (p. 8) uses the same values and also applies to two attached units.
- Parking: offices 1 space per 43 m² GFA; hotels 1 per room; ground-floor parking 15 m back from the main street (read from a diagram; see `knownIssues`). Driveway and ramp widths: one-way 3 m, two-way 6 m, ramps 3.5 / 7.5 m. Front glass recess: 0.20 m for residential use, 0.50 m for commercial.

## File and record shape

Same as `Json_Wadi_Hanifa/` (`schemaVersion` 1.1): top-level `metadata` (document, extraction, stats, knownIssues, rights), `developmentTypes`, and `requirements`. Each record holds `id`, `title`, `category`, `appliesTo`, `page`, `section`, `conditionText` (a paraphrase), and `constraint` (`kind`, `comparator` min|max|eq|range, `value`, optional `valueMax`, `unit`, optional `appliesWhen`) or `null`. Optional fields: `exceptions`, `documentNote`, `usesByFloor`, `allowedColorsNCS` and `allowedSpecies`. Every record also has `renderable3d` and `evidenceStatus`.

## Rules for this folder

- **Every JSON file carries the `metadata` block.** Run `python3 build_index.py` in this folder after adding or changing a file.
- **Applicability is not proven by these files.** A record applies to a parcel only after official evidence that the parcel lies inside that code's area and section, and that this edition governs (see `CLAUDE.md` §2 and §5).
- **Never mix editions or code families.** Add one file per guide and edition.
- **Status stays `partial` until a teammate checks each value against the original page** using the checklist CSV.
- **No source PDFs here.** This folder holds short paraphrases, values and page references only. Each file records the source PDF's SHA-256.
