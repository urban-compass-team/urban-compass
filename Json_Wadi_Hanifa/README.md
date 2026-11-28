# Json_Wadi_Hanifa

Structured requirement records extracted from the **Wadi Hanifah Urban Code** applied guides
(Royal Commission for Riyadh City). One JSON file per T-code section and edition.

> مجلد ملفات JSON لاشتراطات الكود العمراني لوادي حنيفة — ملف لكل مقطع وإصدار.

## Files

| File | Section | Edition | Records | Status |
|---|---|---|---|---|
| `T2.1_requirements.json` | T2.1 — Farms section (rural area) / مقطع المزارع | 4.0 / 2025 (as printed on cover) | 105 (67 numeric, 37 `renderable3d`) | all `partial` — not yet human-reviewed |
| `T2.2_requirements.json` | T2.2 — Farms section (urban area per cover; p.7 says rural) / مقطع المزارع | 4.0 / 2025 | 105 (67 numeric, 37 `renderable3d`) | all `partial` |
| `T3.1_requirements.json` | T3.1 — Residential section, large villas / المقطع السكني (فلل كبيرة) | 4.0 / 2025 (file created Nov 2025) | 96 (57 numeric, 32 `renderable3d`) | all `partial` |
| `T3.3_requirements.json` | T3.3 — Residential section (villa, duplex) / المقطع السكني | 3.0 / 2025 (cover; file created Nov 2025) | 44 (25 numeric, 6 `renderable3d`) | all `partial` |
| `T4.1_requirements.json` | T4.1 — Urban section (apartments residential/mixed, townhouse, subdivided units, detached villa) / المقطع الحضري | 3.0 / 2024 (cover; file name v2.6) | 124 (92 numeric, 42 `renderable3d`) | all `partial` |
| `T4.2_requirements.json` | T4.2 — Urban section with regulatory setback / المقطع الحضري (بالارتداد النظامي) | 3.0 / 2024 (cover) | 128 (94 numeric, 42 `renderable3d`) | all `partial` |
| `T5.1_requirements.json` | T5.1 — Central section, mixed-use (with regulatory setback) / المقطع المركزي | 2.3 / 2024 (cover) | 69 (40 numeric, 16 `renderable3d`) | all `partial` |
| `T5.1_v2.0_Mahdiyah_requirements.json` | T5.1 — Central section, **Al-Mahdiyah district only** (per cover) | 2.0 / 2024 (cover) | 68 (39 numeric, 16 `renderable3d`) | all `partial` |
| `T5.2_requirements.json` | T5.2 — Central section T5.2, multi-use up to 2.5 floors / المقطع المركزي | 2.3 / 2024 (cover) | 65 (38 numeric, 16 `renderable3d`) | all `partial` |
| `T5.2_DriveThrough_v1.0_requirements.json` | T5.2 supplement — restaurants/cafés with drive-through (منشآت خدمة طلبات السيارات) | 1.0 / 2022 (cover) | 22 (10 numeric, 4 `renderable3d`) | all `partial` |
| `ExistingBuildings_v1.0_requirements.json` | All sections — existing buildings harmonization guide (دليل مواءمة المباني القائمة), applied when a renovation licence is issued | 1.0 / 2023 (cover; file name v2.4) | 82 (44 numeric, 25 `renderable3d`) | all `partial` |
| `index.json` | Folder index built from every file's `metadata` block (`build_index.py`) | — | 11 files, 908 records | regenerate after any change |
| `*_review_checklist.csv` | One review sheet per JSON file (opens in Excel) | — | one row per record | to be filled by reviewer |

### T2.1 vs T2.2 (edition 4.0) — values that differ

Everything else in the two guides is the same wording and values.

| Control | T2.1 | T2.2 | Page |
|---|---|---|---|
| Minimum land area (all three development types) | 25,000 m² | 10,000 m² | 7 |
| Minimum frontage on main street | 60 m | 40 m | 7 |
| Density — one main building per | 12,500 m² | 5,000 m² | 9 |
| Livestock — max head per hectare | 10 | 5 | 10 |

Record ids use the prefix `T21-` / `T22-` with the same suffix, so the two files can be compared id by id.

### T3.1 v4.0 vs the repo's Irqah fixture (v3.0)

`web/src/data/fixtures/irqah-clauses.json` cites T3.1 **edition 3.0 (2024)** at the same printed pages (p. 9, p. 33). Its five setback clauses match the v4.0 values in `T3.1_requirements.json` (`T31-SB-MAIN-GF`, `T31-SB-REAR-UP`, `T31-SB-SIDE2-UP`, `T31-SB-SIDE1`, `T31-SPEC-LEFT`). Other clauses have not been compared across editions.

### T3.3 — what it does and does not cover

T3.3 is a short guide (17 pages). It sets lot rules for **villas (min 300 m², 12 m frontage)** and **duplexes (min 400 m², 200 m² per unit, 20 m frontage)**, ground levels and parapets, general provisions, colours/materials and sidewalks. It does **not** set coverage, number of floors, floor heights, setbacks or courtyard rules; term 3 on p. 2 says anything not mentioned follows the *current system* (`T33-TERMS-03`). Do not borrow T3.1 values for those.

### T4.1 — notes

Five development types share one file; use `appliesTo` (`apartment_residential`, `apartment_mixed`, `townhouse`, `subdivided_units`, `detached_villa`, `all`). `T41-MIX-ACTIVITIES` carries `allowedActivities` (31 commercial activities for mixed-use ground floors). Page numbers are the **printed** ones (they run 2 ahead of the PDF page index after p. 28). Internal contradictions found in the guide are listed in `metadata.knownIssues`.

### T4.2 vs T4.1

T4.2 uses the same layout and wording as T4.1, so it was built by comparing every page with its T4.1 counterpart and rewriting only the records that differ (`metadata.extraction.derivedFrom`). Main differences: a **6 m regulatory front setback**; the ground-floor frontage band is **6–8 m** instead of 0–2 m; remaining frontage and upper floors ≥ 6 m for townhouses, subdivided units and villas; front parking allowed for apartments/subdivided units and inside the 6 m zone for townhouses; secondary-facade setback ≥ 20% of street width (min 3 m); car ramp ≤ 3.5 m (7 m if entry and exit adjoin); 1.25 m path from rear parking. Record ids keep the same suffix (`T41-…` ↔ `T42-…`).

### T5.1 — notes

One development type (mixed commercial/residential/office building). `T51-USES-BY-FLOOR` carries `usesByFloor`; `T51-ACTIVITIES` carries `allowedActivities` grouped by category (general, entertainment, restaurants, health, hospitality). Front setback 6 m; ground-floor band 6–7 m for ≥ 70% of the main frontage; no front fences; ≥ 70% of main facades shaded.

### T5.1 — two editions

`T5.1_requirements.json` is edition 2.3 (with the 6 m regulatory setback). `T5.1_v2.0_Mahdiyah_requirements.json` is edition 2.0, whose cover says it applies in **Al-Mahdiyah only**: no regulatory front setback, a 0–1 m band for ≥ 70% of the frontage, upper annex 50% of land area, 6 m rear setback on the top floor, and its own 16-colour palette. It was built by comparing every page with edition 2.3 (`derivedFrom`). Ids use the prefix `T51MH-`. Never mix the two editions.

### T5.2 drive-through supplement

`T5.2_DriveThrough_v1.0_requirements.json` adds rules for drive-through restaurants and cafés on T5.2 streets (lot ≥ 900 m², built area ≥ 150 m², dine-in required, separate 3 m lane for ≥ 8 cars, menu board ≥ 20 m from lane start, 1.6 m boundary buffer, 1 space per 25 m²). It **does not replace** `T5.2_requirements.json`; apply both. Ids use the prefix `T52DT-`.

### Existing buildings harmonization guide

`ExistingBuildings_v1.0_requirements.json` is not tied to one T section: it applies to **existing** buildings anywhere inside the Wadi Hanifah code boundary, and only when a **renovation licence** (رخصة ترميم) is issued. It does not replace the section guide for new buildings. Three building types via `appliesTo`: `existing_villa` (pp. 8–12), `existing_residential_apartment` (pp. 16–20), `existing_commercial_apartment` (pp. 24–29). Ids use the prefix `WHEB-` with `V-`, `RA-`, `CA-` sub-prefixes; the two apartment sections share suffixes so they can be compared id by id. Main rules: remove projections and metal screens, hide or relocate roof and facade services (roof services ≥ 4 m from the street parapet), parapets 1.8 m / 0.2–0.4 m, windows ≥ 20% per floor, sidewalks 0.15 m high with planters ≥ 20% of frontage, the 16-colour palette, and for commercial buildings shopfront glazing ≥ 40%. Villa sidewalk width follows a street-width table (1.2–2.2 m) while both apartment sections fix it at 2.2 m (see `metadata.knownIssues`).

### index.json

One entry per file: `fileName`, `reviewChecklist`, `fileSha256`, `documentId`, `code`, `variant`, `role`, `documentVersion`, `editionYear`, `geographicScope`, `applicabilityNote`, `relatedDocument`, `derivedFrom`, `idPrefix`, `developmentTypes`, `stats`, `knownIssuesCount`, `humanReviewed`. `byCode` maps each section code to its files (T5.1 and T5.2 have two each). `role` is one of `section_guide`, `district_edition` (Al-Mahdiyah), `supplement` (drive-through, apply together with T5.2) and `existing_buildings` (code `ALL`, renovation licences only). The index does not prove which section a parcel is in, and it does not pick between editions.

## File shape

Every file has the same three top-level keys:

```jsonc
{
  "metadata": {
    "schemaVersion": "1.1",
    "collection": "Wadi Hanifah Urban Code — structured requirements (Json_Wadi_Hanifa)",
    "fileName": "T3.1_requirements.json",
    "language": "ar",
    "idPrefix": "T31-",
    "document": {            // the source guide
      "id": "WH-T3.1-v4.0", "title": "...", "code": "T3.1", "issuer": "...",
      "documentVersion": "4.0", "editionYear": 2025,
      "effectiveFrom": null, "effectiveTo": null,
      "sourceUrl": null, "sourceNote": "...", "fileSha256": "...", "pages": 38,
      "geographicScope": "...", "applicabilityNote": "...", "notExtracted": "..."
    },
    "extraction": { "method": "...", "extractedBy": "Claude", "extractedAt": "2026-11-28", "humanReviewed": false, "statusRule": "..." },
    "stats": { "requirements": 96, "withNumericConstraint": 57, "renderable3d": 32, "byCategory": {}, "pagesCovered": [], "evidenceStatus": {"partial": 96} },
    "knownIssues": ["..."],  // inconsistencies found inside the source document or vs. other repo records
    "rights": "..."
  },
  "developmentTypes": [ { "id": "villa", "nameAr": "...", "kind": "development_type", "page": 7 } ],
  "requirements": [ /* records, see below */ ]
}
```

## Record shape

```jsonc
{
  "id": "T21-DT1-SB-OTHER",
  "title": "...",
  "category": "setback",          // lot | coverage | height | setback | density | built_area | use | fence | parking | site | architecture | environment | landscape | procedure | document_terms | courtyard | privacy | sidewalk
  "appliesTo": ["farm_private_housing"],  // ids from `developmentTypes`, or "all"
  "page": 9,                      // printed page number in the guide
  "section": "...",
  "conditionText": "...",         // short paraphrase, NOT a verbatim copy
  "constraint": { "kind": "setback", "comparator": "min", "value": 10, "unit": "m", "appliesWhen": "..." },  // or null; comparator: min | max | eq | range (+ valueMax)
  "exceptions": ["..."],          // optional
  "documentNote": "...",          // optional — an issue with this clause in the source
  "renderable3d": true,
  "evidenceStatus": "partial"
}
```

`T31-COLORS` also carries `allowedColorsHex` (the 36 palette codes printed on p. 27).

## Rules for this folder

- **Every JSON file must carry the `metadata` block above.** `index.json` lists the files and is built from these blocks: run `python3 build_index.py` in this folder after adding or changing a file. It refuses to write the index if a file has no metadata, two files share an id prefix, or a record id repeats.
- **Applicability is not proven by these files.** A record applies to a parcel only after official evidence that the parcel is in that T-code section and that this edition is the controlling one (see `CLAUDE.md` §2 and §5).
- **Never mix editions.** Add a new file per edition (e.g. `T3.1_v3.0_requirements.json`) instead of editing values in place. Differences between editions are flagged `conflicting`, not resolved silently.
- **Status stays `partial` until a teammate checks each value against the original page** using the checklist CSV; only then change it to `verified` and set `metadata.extraction.humanReviewed`.
- **No source PDFs here.** RCRC terms of use restrict copying/redistribution without written approval, so this folder holds short paraphrases, values and page references only. Each file records the source file's SHA-256 so the exact copy used can be identified.
- `sourceUrl` is `null` where the official URL for that exact edition has not been confirmed.

## Extraction method

Pages were rendered as images and read visually (PDF text extraction garbles the Arabic tables). Pages not converted to records are listed in each file's `metadata.document.notExtracted`.
