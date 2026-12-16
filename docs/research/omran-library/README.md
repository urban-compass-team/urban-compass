# Omran library: official regulation PDFs (link list)

A list of 273 official planning and building documents for the regulations RAG work. It holds **links only**. The PDFs themselves are not in this repository (see below).

| File | What it holds |
|---|---|
| `manifest.csv` | One row per document: `id, title, type, agency, scope, pages, detail_url, source_pdf_url`. Copied unchanged. |
| `checksums.csv` | `id, sha256, bytes, local_file_modified_utc` for the 265 PDFs downloaded on 7 Dec 2026. Empty for the 8 not downloaded. |

## What is in it

- **273 documents, 12,521 pages** (from the `pages` column).
- **Agencies:** وزارة البلديات والإسكان 148, المركز السعودي لكود البناء 61, الهيئة الملكية لمدينة الرياض 35, مؤسسة المسار الرياضي 18, هيئة فنون العمارة والتصميم 8, وزارة السياحة 3.
- **Scope:** كل قطعة بحسب نشاطها 213, نطاق مكاني محدد 44, نطاق وادي حنيفة 16.
- **`source_pdf_url`** points to the publisher's own site (momah.gov.sa, sbc.gov.sa, rcrc.gov.sa, hanifaurbancode.rcrc.gov.sa, sportsboulevard.sa, architsaudi.dasc.gov.sa, cdn.mt.gov.sa). All are HTTPS and all distinct.
- **`detail_url`** points to each item's page in the omran.zaflow.app library, a third-party catalogue, not a publisher.

## Checking a download

`id` is the first 16 hex characters of the PDF's SHA-256, for all 265 downloaded files. To confirm a file is the exact version we used:

```bash
shasum -a 256 path/to/file.pdf
```

The first 16 characters must equal the row's `id`, and the full hash must equal `checksums.csv`. If a publisher replaces a PDF at the same link, the hash changes.

## Why the PDFs are not in the repo

- **This repo is public.** Committing the PDFs would republish them. The Saudi Copyright Law, Art. 4(1), excludes official documents from protection "subject to the provisions concerning the circulation of such documents", and the Implementing Regulations, Art. 4, require official approval to publish them ([Law](https://www.wipo.int/wipolex/en/text/542015), [Regulations](https://www.wipo.int/wipolex/en/text/542017), WIPO English texts; the Arabic original governs). See CLAUDE.md §5.
- **Some files carry explicit rights notices.** Two are ICC Evaluation Service reports on Emmedue panels ("Copyright © ICC Evaluation Service, LLC. All rights reserved."), which are third-party product reports, not Saudi regulations. The energy efficiency guide states "حقوق النشر والطبع محفوظة للمركز السعودي لكفاءة الطاقة". This check covered only the first 4 pages of each PDF, and 30 PDFs had no text there to check.
- **Size:** the 265 PDFs total 1.9 GB, which would stay in git history permanently.

The team keeps its copies in private storage. Anyone can download them again from `source_pdf_url`.

## Known gaps

- **8 documents not downloaded,** all from هيئة فنون العمارة والتصميم (Najdi architecture guides, Arabic and English): `f4edcd0bf879dd20`, `380eeea1c198f0c3`, `6889d671a33e7169`, `e53fc09dc3710286`, `fa4ec85809d5ad64`, `b9dfa5929a109e74`, `48ed0c0f1fa64850`, `aee6df96d53a9a12`.
- **No edition or effective date.** The manifest does not say which edition is current. Being on this list does not show that a document is in force or that it applies to a given parcel (CLAUDE.md §2 and §5).
- **Not recorded:** how and when this list was compiled from the omran.zaflow.app catalogue.
