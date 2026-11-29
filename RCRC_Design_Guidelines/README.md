# RCRC_Design_Guidelines — الموجهات التصميمية والمعمارية (الهيئة الملكية لمدينة الرياض)

Structured requirements extracted from the design and architectural guideline manuals issued by the Royal Commission for Riyadh City (RCRC, الهيئة الملكية لمدينة الرياض). Each manual volume is stored as one JSON file with a `metadata` block, plus a review checklist. Urban-code section guides are kept in other folders: `Urban_Code/` (Sports Boulevard) and `Json_Wadi_Hanifa/`.

## Files

| File | Manual / volume | Edition | Records | Status |
|---|---|---|---|---|
| `RCRC_CentralBusinessSpine_Vol2_GreenSpine_v1-2026_requirements.json` | Central business spine, Al Urubah Rd – Northern Ring Rd. Volume 2: regulatory plan and green-spine design guidelines | 1 / 2026 (file created 19 Jun 2026) | 54 records: 22 numeric, 14 `renderable3d`; 44 mandatory, 4 recommended, 6 informative | all `partial` — not yet human-reviewed |
| `*_review_checklist.csv` | One review sheet per JSON file (opens in Excel) | — | one row per record | to be filled by reviewer |
| `index.json` | Folder index built from every file's `metadata` block | — | — | regenerate after any change |
| `build_index.py` | Builds `index.json`. It refuses to write the index if a file has no metadata, two files share an id prefix, or a record id repeats. | — | — | — |

## Central business spine, Volume 2 — notes

- **Area.** The strip between King Fahd Road and Olaya Street. It runs from Al Urubah Road (Kingdom Tower) in the south to the Northern Ring Road (KAFD) in the north.
- **Volume 1 is not in the repository.** Volume 1 holds the section, height and use controls, so this file cannot say what may be built on a parcel. Ids use the prefix `RCV2-`.
- **Applicability scopes.** Each record has an `appliesTo` scope rather than a development type:

  | Scope | Plots |
  |---|---|
  | `green_spine_plots` | affected by the green spine |
  | `green_spine_area` | inside the green-spine area |
  | `east_west_link_plots` | affected by an east–west link |
  | `pedestrian_passage_plots` | affected by a pedestrian passage |
  | `active_frontage_plots` | with a designated active frontage |

  Deciding which scope a parcel falls in needs the official regulatory-plan map. The map on p. 13 is an image only.
- **Requirement strength.** A new field, `strength`, records how binding each record is:
  - `mandatory` — the text says "يجب".
  - `recommended` — the text says "يُوصى" or "يُفضل".
  - `informative` — purpose statements and descriptions.
- **Green spine:**
  - Width is 38–50 m. The typical 38 m section is: sidewalk 4 m, promenade with bike lane 15 m, transit lane 4.5 m, shared lane 8.5 m, planting 2 m, sidewalk 4 m (`crossSection`).
  - Shade must be at least 70%.
  - The width inside a plot depends on the case: at least 38 m for a plot running from King Fahd Road to Olaya Street, 23 m next to an existing street, and 19 m each when two plots share it.
  - Street-tree clearances are listed in `tree_clearances`.
  - Bike lanes: a dedicated lane is 2.5 m and a shared lane 1.25 m, each with a 0.75 m buffer. Bike-parking distances are also included.
- **Design guidelines:**
  - Plant lists (`allowedSpecies`), tree classes, and tree spacing of 6–10 m.
  - Paving unit sizes and materials by location (`paving`).
  - Lighting: 2700–3000 K, 25 lux, CRI > 80.
- **East–west links:** at least 14 m wide (shared lane ≥ 6 m and two side edges ≥ 4 m each), within 30 m of the plan location, with intersections at least 40 m apart.
- **Pedestrian passages:**
  - They connect Olaya Street to the green spine every 75–100 m.
  - A passage between buildings is at least 6 m wide up to 4 floors, plus 1 m for each extra floor (`formula`).
- **Active frontages:** each focal point needs at least one civic element, and designated frontages need street-level retail.
- See `metadata.knownIssues`. Examples:
  - The street class is missing in the p. 19 rule.
  - The "10 m in the middle of the plot" continuity rule is unclear.
  - Table-of-contents page numbers are offset by 4 from chapter 2 on; this file uses the printed page numbers.

## File and record shape

The layout is the same as `Urban_Code/` (`schemaVersion` 1.1). The top level has `metadata`, `applicabilityScopes` (in place of `developmentTypes`) and `requirements`.

Each record holds:
- `id`, `title`, `category`, `appliesTo`, `page` (the printed page), `section`
- `conditionText` (a paraphrase)
- `constraint`, or `null`
- `strength`, `renderable3d` and `evidenceStatus`

Optional fields: `exceptions`, `documentNote`, `crossSection`, `tree_clearances`, `treeClasses`, `allowedSpecies`, `paving` and `formula`.

## Rules for this folder

- **Every JSON file carries the `metadata` block.** Run `python3 build_index.py` in this folder after adding or changing a file.
- **Applicability is not proven by these files.** A record applies to a parcel only after official evidence that the parcel is inside the manual's area and in the relevant scope, and that this edition governs (see `CLAUDE.md` §2 and §5).
- **Do not rank this manual against an urban-code guide automatically.** If they conflict, show the conflict for review.
- **Status stays `partial` until a teammate checks each value against the original page** using the checklist CSV.
- **No source PDFs here.** This folder holds short paraphrases, values and page references only. Each file records the source PDF's SHA-256.
