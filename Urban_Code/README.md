# Urban_Code — الكود العمراني

Structured requirements extracted from urban-code applied guides outside the Wadi Hanifah code (Sports Boulevard T3.1, T3.2, T4.1, T4.2, T5.1, T5.1 TOD, T5.2, T5.3, T5.3 TOD and T6). Each guide is stored as one JSON file with a `metadata` block, plus a review checklist. Wadi Hanifah guides live in `Json_Wadi_Hanifa/` (PR #60).

## Files

| File | Code / section | Edition | Records | Status |
|---|---|---|---|---|
| `SportsBoulevard_T3.1_v1.3_requirements.json` | Sports Boulevard (المسار الرياضي) — T3.1 residential: villa, courtyard house, two attached units, large house | 1.3 (cover gives no year; file created Dec 2025) | 81 (51 numeric, 35 `renderable3d`) | all `partial` — not yet human-reviewed |
| `SportsBoulevard_T3.2_v1.2_requirements.json` | Sports Boulevard — T3.2 residential: courtyard house, two attached units, large house (no villa type) | 1.2 per cover (file name says V1.3; created Feb 2026) | 86 (56 numeric, 40 `renderable3d`) | all `partial` |
| `SportsBoulevard_T4.1_v1.3_requirements.json` | Sports Boulevard — T4.1: subdivided units, two attached units, residential building, townhouse, courtyard house | 1.3 (cover gives no year; file created Dec 2025) | 92 (61 numeric, 36 `renderable3d`) | all `partial` |
| `SportsBoulevard_T4.2_v1.3_requirements.json` | Sports Boulevard — T4.2: mixed-use building, subdivided units, residential building, townhouse, live-work building | 1.3 (cover gives no year; file created Dec 2025) | 89 (56 numeric, 30 `renderable3d`) | all `partial` |
| `SportsBoulevard_T5.1_v1.3_requirements.json` | Sports Boulevard — T5.1: mixed-use building, live-work building, mixed-use building with underground parking | 1.3 (cover gives no year; file created Dec 2025) | 83 (50 numeric, 27 `renderable3d`) | all `partial` |
| `SportsBoulevard_T5.1TOD_v1.3_requirements.json` | Sports Boulevard — T5.1 TOD (within 400 m of a metro station): mixed-use tower | 1.3 (cover gives no year; file created Dec 2025) | 83 (50 numeric, 26 `renderable3d`) | all `partial` |
| `SportsBoulevard_T5.2_v1.3_requirements.json` | Sports Boulevard — T5.2: live-work building, residential building, mixed-use building, mixed-use building with underground parking | 1.3 (cover gives no year; file created Dec 2025) | 82 (49 numeric, 26 `renderable3d`) | all `partial` |
| `SportsBoulevard_T5.3_v1.3_requirements.json` | Sports Boulevard — T5.3: mixed-use building, mixed-use building with underground parking | 1.3 (cover gives no year; file created Dec 2025) | 79 (47 numeric, 24 `renderable3d`) | all `partial` |
| `SportsBoulevard_T5.3TOD_v1.3_requirements.json` | Sports Boulevard — T5.3 TOD (within 400 m of a metro station): mixed-use tower | 1.3 (cover gives no year; file created Dec 2025) | 80 (48 numeric, 24 `renderable3d`) | all `partial` |
| `SportsBoulevard_T6_v1.3_requirements.json` | Sports Boulevard — T6: mixed-use building, mixed-use tower | 1.3 (cover gives no year; file created Dec 2025) | 80 (48 numeric, 25 `renderable3d`) | all `partial` |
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

## Sports Boulevard T4.2 — notes

- **Not the Wadi Hanifah T4.2.** Ids use the prefix `SBT42-`. Building controls (pp. 6–14), building front and signage (p. 18), ground floor and garage gates (p. 19), lighting (p. 27) and paving (p. 29) were read again and written from scratch. Driveways (pp. 12–13) and the architectural pages (pp. 20–28, 30) were compared line by line with T4.1 and carried over, with the differences edited (`derivedFrom` = T4.1).
- Five development types, all 4 floors at most (min 2), parking at the rear or underground: mixed-use building, subdivided units (≥ 2), residential building (≥ 3), townhouse (3–7 units, 6–10 m wide, lot ≥ 21 × 30 m), and live-work building. Other lots ≥ 20 × 30 m; smaller lots need conditional approval. Floor heights in the diagram: 4.5 m ground, 4 m upper.
- Uses: restaurants, shops and health/medical are permitted on the ground floor and conditional above; offices and hospitality are conditional; government facilities, public services, local community centres and libraries are permitted; education, health centres, the central sports club, museums and theatres are conditional.
- Coverage is 50–65%, with open space ≥ 35%. Setbacks:

| Floor | Main street | Sides | Rear | Side street |
|---|---|---|---|---|
| Ground and first | 3 m | 0 m south/west, 3 m north/east | 4 m | 0 m for the first 12 m from the corner, then 2 m |
| Second | 7 m for 35–65% of the frontage, the rest on the setback line | ≥ 3 m (0 m with conditional approval) | ≥ 7.5 m | 7 m for 35–65% |
| Third | 7 m | ≥ 3 m | ≥ 7.5 m | 7 m |

- Special case (pp. 9–10): with a new public sidewalk and on-street parking that encroaches on the lot, the front setback becomes 6 m (instead of 3) and 9 m above (instead of 7).
- Parking: ground-floor parking 15 m back from the main street; offices 1 per 25 m² GFA; restaurants 8 per 100 m²; supermarkets 5 per 100 m²; retail and other uses 3 per 100 m²; medical 1 per 100 m²; assembly 1 per 5 seats.
- New compared with T4.1: canopies 3 m deep, 4.5 m high, column bays 4–5 m; sign band 0.9 m with 3 m clear height and 9 NCS background colours; projecting signs ≤ 800 cd/m²; storefront level steps of ≤ 0.8 m; garage-gate bollards; outdoor seating ≤ 3 m deep, balconies 1–2 m, front and internal courtyards ≥ 4 × 4 m (townhouse 3 × 5 m).
- Changed compared with T4.1: glass 30–40% (20–40% for subdivided units and townhouses) with a 0.50 m recess for all uses; no technical equipment on the main facade; lighting 10–60 cd/m². Paving patterns are listed per segment of Prince Mohammed bin Salman Road (field `paving`).
- See `metadata.knownIssues`. Examples: the checklist item «فاصل ممر المشاة» has no matching rule in the guide; the 4.5 m vs 5.4 m ground-floor heights; and the fence location.

## Sports Boulevard T5.1 — notes

- Ids use the prefix `SBT51-`. Building controls (pp. 6–9), facade types (p. 12), the pedestrian passage (p. 13) and the building front (p. 16) were read again and written from scratch. Driveways (pp. 10–11), signage, ground floor and garage gates (pp. 16–17) and the architectural pages (pp. 18–28) were compared line by line with T4.2 and carried over (`derivedFrom` = T4.2).
- Three development types, all 4 floors at most (min 2), lot ≥ 30 × 30 m: mixed-use building (rear parking), live-work building (rear parking), and mixed-use building with underground parking. Floor heights in the diagram: 5.4 m ground, 4 m upper.
- Uses: residential is conditional on the ground floor and permitted above. Education, health (including hospitals under 100 beds), culture, social facilities, offices and hospitality are permitted on all floors. Restaurants and shops are permitted on the ground floor. Open markets, assembly, open spaces and transport facilities are conditional on the ground floor.
- Coverage is 50–75%. Open space is ≥ 25% on the ground floor and ≥ 15% in terraces (شُرَف). Setbacks:

| Floor | Main street | Sides | Rear | Side street |
|---|---|---|---|---|
| Ground | 4 m | 0 or 3 m | 4 m | 4 m |
| First | 4 m | ≥ 3 m (0 m with conditional approval) | 4 m | 4 m |
| Second | 5.5–7.5 m for 65% of the frontage, 35% on the setback line | ≥ 3 m | ≥ 7.5 m | 5.5–7.5 m for 65% |
| Third | 5.5–7.5 m | ≥ 3 m | ≥ 7.5 m | 5.5–7.5 m |

- Special case (pp. 8–9): 6 m in front on the ground and first floors (instead of 4), and 7.5–9.5 m above (instead of 5.5–7.5).
- Parking: ground-floor parking 15 m back from the main street and **10 m from the side street**; hotels 1 per room; other rates as in T4.2.
- New compared with T4.2: an arcade type (4 m deep, ≥ 60% of the building width, soffit ≥ 4.6 m) next to canopies (now 5.4 m high); no front garden; balconies may stack vertically on any facade; internal courtyards may also face south or south-east; a 6–10 m pedestrian passage for lots wider than 80 m (each facade part ≥ 30 m); and the fence is optional.
- See `metadata.knownIssues`. Examples: "0 or 3 m" sides with no rule for choosing; 65% computed on the ground-floor facade in the general case but on the first-floor facade in the special case; and the 15% terrace basis.

## Sports Boulevard T5.1 TOD — notes

- The transit-oriented version of T5.1. It applies only within 400 m of a metro station, and only once the parcel is shown to be T5.1. Ids use the prefix `SBT51TOD-`, and `index.json` lists it under the code `T5.1-TOD`.
- Location, development type, heights, upper-floor setbacks, tower size, the special case and parking rates (pp. 6–10) were read again from the page images. Everything else matches T5.1 line by line and was carried over (`derivedFrom` = T5.1). Architectural page numbers are the T5.1 ones + 2.
- One development type: a mixed-use tower with underground parking, 4–8 floors, lot ≥ 30 × 30 m. Coverage, open space, uses and the ground- and first-floor setbacks are the same as T5.1.
- Upper floors:
  - Floors 2–5 use the T5.1 second-floor rule: 5.5–7.5 m for 65% of the frontage, sides 3 m, rear 7.5 m.
  - Floors 6–7: front 5.5–7.5 m, sides **7.5 m**, rear **11.5 m**.
  - Upper floor plates are at most **30 × 30 m** after setbacks.
  - In the special case the front becomes 7.5–9.5 m.
- Parking rates are lower than T5.1:

| Use | T5.1 | T5.1 TOD |
|---|---|---|
| Multiple units | 1 per unit | **0.5** per unit |
| Hotel | 1 per room | **0.5** per room |
| Offices | 1 per 25 m² | 1 per **43** m² |
| Medical | 1 per 100 m² | 1 per **300** m² |
| Restaurants | 8 per 100 m² | 8 per 100 m² (unchanged) |
| Assembly | 1 per 5 seats | 1 per **7** seats |
| Supermarket | 5 per 100 m² | 5 per **300** m² |
| Retail | 3 per 100 m² | 3 per **300** m² |
| Other uses | 3 per 100 m² | **2** per 100 m² |

- See `metadata.knownIssues`. Examples: the 400 m measuring point is not defined; the 30 × 30 m limit does not say which floors it covers; and the special-case side street for floors 2–5 is given as 7.5 m only.

## Sports Boulevard T5.2 — notes

- Ids use the prefix `SBT52-`. Development types, heights, uses, parking and the main-facade notes (pp. 6, 8–11) were read again from the page images. Setbacks and every other page were compared line by line with T5.1 and carried over, with the differences edited (`derivedFrom` = T5.1).
- Four types, all 4 floors at most, lot ≥ 30 × 30 m: live-work building (rear parking), residential building (underground parking), mixed-use building (rear parking), and mixed-use building with underground parking. The minimum height is **3 floors** (T5.1: 2).
- Coverage, open space and setbacks are the same as T5.1. T5.2 has **no special case** for a new public sidewalk.
- Differences from T5.1:

| Control | T5.1 | T5.2 | T5.2 page |
|---|---|---|---|
| Minimum height | 2 floors | 3 floors | 6 |
| Education, social and health facilities, government | permitted | **conditional** | 6 |
| Restaurants and shops, upper floors | not listed | conditional | 6 |
| Offices parking | 1 per 25 m² | 1 per **43** m² | 8 |
| Main facade | either type may cover the whole facade | canopies may not; the arcade must cover ≥ 60% | 11 |
| Glazing minimum exemption | side and rear facades | side facades only | 18 |
| Fence type 2 | decorative elements | divided into units | 24 |

- See `metadata.knownIssues`. Examples: the uses table names "building with multiple residential units" rather than the four types; and paving segment 4 is labelled "Rub' al Khali – Eastern Ring", which overlaps segment 5.

## Sports Boulevard T5.3 — notes

- Ids use the prefix `SBT53-`. Development types, heights, uses, setbacks and main facade types (pp. 6–8, 11) were read again from the page images. Parking and every other page were compared line by line with T5.2 and carried over (`derivedFrom` = T5.2).
- Two types, 4–5 floors, lot ≥ 30 × 30 m: mixed-use building (rear parking) and mixed-use building with underground parking.
- Coverage 50–75%, open space as in T5.1. Setbacks:

| Floor | Main street | Sides | Rear | Side street |
|---|---|---|---|---|
| Ground | 4 m | 0 or 3 m | 4 m | 4 m |
| First and second | **0 or 4 m** | ≥ 3 m (0 m with conditional approval) | 4 m | 0 or 4 m |
| Third | 5.5–7.5 m for 65% (computed on the **second-floor** facade) | ≥ 3 m | ≥ 7.5 m | 5.5–7.5 m for 65% |
| Fourth | 5.5–7.5 m | ≥ 3 m | ≥ 7.5 m | 5.5–7.5 m |

- Main facades: three types (arcade, arcade with terrace, fixed canopies). Arcades together must cover ≥ 60% of the facade; the rest may use any of the three.
- Uses: hospitals under 100 beds and central health centres are permitted. Education, social facilities, government, and local health centres are conditional. The sports club is conditional on the ground floor. Open spaces are permitted on the ground floor.
- Same as T5.1 (not T5.2): the glazing exemption covers side **and** rear facades, and paving segment 4 is labelled correctly. Fence type 2 is "divided into units", as in T5.2.
- See `metadata.knownIssues`. Examples: "0 or 4 m" on the first and second floors with no rule for choosing, and the 65% basis changing to the second-floor facade.

## Sports Boulevard T5.3 TOD — notes

- The transit-oriented version of T5.3, within 400 m of a metro station. Ids use the prefix `SBT53TOD-`, and `index.json` lists it under the code `T5.3-TOD`.
- Pages 10–28 match T5.3 line by line and were carried over (`derivedFrom` = T5.3). Location, development type, heights, uses, setbacks and parking (pp. 6–9) were read again from the page images. The TOD-specific rules match T5.1 TOD and were reused from it after checking: the 400 m rule, floors 6–7 (sides 7.5 m, rear 11.5 m), 30 × 30 m upper floor plates, and the lower parking rates (0.5 per unit or room, offices 1 per 43 m², medical 1 per 300 m², other uses 2 per 100 m²).
- One type: a mixed-use tower with underground parking, 4–8 floors, lot ≥ 30 × 30 m.
- Setbacks: ground floor as T5.3; first and second floors "0 or 4 m" in front; floors 3–5 at 5.5–7.5 m for 65% of the frontage (computed on the second-floor facade); floors 6–7 at 5.5–7.5 m in front.
- Uses are the same as T5.3 except that the sports club is permitted on all floors and open spaces are conditional on the ground floor.

## Sports Boulevard T6 — notes

- Ids use the prefix `SBT6-`. Development types, heights, uses, setbacks, tower limits, the main facade type, the building front and signage (pp. 6–8, 11, 16) were read again from the page images. Parking and every other page match T5.3 TOD line by line and were carried over (`derivedFrom` = T5.3 TOD). There is no metro-distance condition, but parking uses the lower TOD rates.
- Two types, lot ≥ 40 × 40 m: mixed-use building (5 floors, parking on the ground floor or underground) and mixed-use tower (up to **12** floors, underground parking). The minimum height is 5 floors.
- Setbacks:

| Floor | Main street | Sides | Rear | Side street |
|---|---|---|---|---|
| Ground and first | 4 m | 0 or 3 m | 4 m | 4 m |
| Second | **0 m** (over the two-storey arcade) | ≥ 3 m | 4 m | 0 m |
| Third to seventh | 5.5–7.5 m for 65% (second-floor facade) | ≥ 3 m | ≥ 7.5 m | 5.5–7.5 m for 65% |
| Eighth and above (tower) | 5.5–7.5 m | 7.5 m | 11.5 m | 5.5–7.5 m |

- The tower above the seventh floor is at most 30 × 30 m.
- Main facade: a single type, a two-storey arcade 4 m deep and ≥ 60% of the building width, with the soffit ≥ 8.6 m. There are no canopies. Signage adds a second sign behind the glass, ≥ 0.3 m high.
- See `metadata.knownIssues`. Examples: the minimum height (5 floors) equals the mixed-use building's maximum; and the 0 m second floor sits over 4 m ground and first floors.

## File and record shape

Same as `Json_Wadi_Hanifa/` (`schemaVersion` 1.1): top-level `metadata` (document, extraction, stats, knownIssues, rights), `developmentTypes`, and `requirements`. Each record holds `id`, `title`, `category`, `appliesTo`, `page`, `section`, `conditionText` (a paraphrase), and `constraint` (`kind`, `comparator` min|max|eq|range, `value`, optional `valueMax`, `unit`, optional `appliesWhen`) or `null`. Optional fields: `exceptions`, `documentNote`, `usesByFloor`, `allowedColorsNCS`, `allowedSpecies` and `paving`. Every record also has `renderable3d` and `evidenceStatus`.

## Rules for this folder

- **Every JSON file carries the `metadata` block.** Run `python3 build_index.py` in this folder after adding or changing a file.
- **Applicability is not proven by these files.** A record applies to a parcel only after official evidence that the parcel lies inside that code's area and section, and that this edition governs (see `CLAUDE.md` §2 and §5).
- **Never mix editions or code families.** Add one file per guide and edition.
- **Status stays `partial` until a teammate checks each value against the original page** using the checklist CSV.
- **No source PDFs here.** This folder holds short paraphrases, values and page references only. Each file records the source PDF's SHA-256.
