# Json_Wadi_Hanifa

Structured requirement records extracted from the **Wadi Hanifah Urban Code** applied guides
(Royal Commission for Riyadh City). One JSON file per T-code section and edition.

> مجلد ملفات JSON لاشتراطات الكود العمراني لوادي حنيفة — ملف لكل مقطع وإصدار.

## Files

| File | Section | Edition | Records | Status |
|---|---|---|---|---|
| `T2.1_requirements.json` | T2.1 — Farms section (rural area) / مقطع المزارع | 4.0 / 2025 (as printed on cover) | 105 (67 numeric, 37 flagged `renderable3d`) | all `partial` — not yet human-reviewed |
| `T2.1_review_checklist.csv` | Review sheet for the same records (opens in Excel) | — | 105 rows | to be filled by reviewer |
| `T2.2_requirements.json` | T2.2 — Farms section (urban area per cover; p.7 says rural) / مقطع المزارع | 4.0 / 2025 (as printed on cover) | 105 (67 numeric, 37 flagged `renderable3d`) | all `partial` — not yet human-reviewed |
| `T2.2_review_checklist.csv` | Review sheet for T2.2 | — | 105 rows | to be filled by reviewer |

### T2.1 vs T2.2 (edition 4.0) — values that differ

Everything else in the two guides is the same wording and values.

| Control | T2.1 | T2.2 | Page |
|---|---|---|---|
| Minimum land area (all three development types) | 25,000 m² | 10,000 m² | 7 |
| Minimum frontage on main street | 60 m | 40 m | 7 |
| Density — one main building per | 12,500 m² | 5,000 m² | 9 |
| Livestock — max head per hectare | 10 | 5 | 10 |

Record ids use the prefix `T21-` / `T22-` with the same suffix, so the two files can be compared id by id.

## Record shape

```jsonc
{
  "id": "T21-DT1-SB-OTHER",
  "title": "...",
  "category": "setback",          // lot | coverage | height | setback | density | built_area | use | fence | parking | site | architecture | environment | landscape | procedure | document_terms
  "appliesTo": ["farm_private_housing"],  // ids from `developmentTypes`, or "all"
  "page": 9,                      // printed page number in the guide
  "section": "...",
  "conditionText": "...",         // short paraphrase, NOT a verbatim copy
  "constraint": { "kind": "setback", "comparator": "min", "value": 10, "unit": "m", "appliesWhen": "..." },  // or null
  "exceptions": ["..."],          // optional
  "renderable3d": true,
  "evidenceStatus": "partial"
}
```

## Rules for this folder

- **Applicability is not proven by these files.** A record applies to a parcel only after official evidence that the parcel is in that T-code section and that this edition is the controlling one (see `CLAUDE.md` §2 and §5).
- **Never mix editions.** Add a new file per edition (e.g. `T3.1_v3.0_requirements.json`) instead of editing values in place. Differences between editions are flagged `conflicting`, not resolved silently.
- **Status stays `partial` until a teammate checks each value against the original page** using the checklist CSV; only then change it to `verified`.
- **No source PDFs here.** RCRC terms of use restrict copying/redistribution without written approval, so this folder holds short paraphrases, values and page references only. Each file records the source file's SHA-256 so the exact copy used can be identified.
- `sourceUrl` is `null` where the official URL for that exact edition has not been confirmed.

## Extraction method (T2.1)

Pages were rendered as images and read visually (PDF text extraction garbles the Arabic tables). Not converted to records: p.17 (fence photo examples), p.22 (colour palette), pp.24–26 (design guidelines).
