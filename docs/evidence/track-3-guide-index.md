# Track 3 guide index

The catalogue covers all nine archived regulatory PDFs in PR #39 (including
the four multipart PDFs), the 2024 T3.1 guide, and the two DGDA documents
linked in PR #35. The older T3.1 edition, Central Spine Volume II, and other
link-only references are recorded in the catalogue with their availability gaps.
Map and permit services supply parcel evidence through their respective tracks.

Track 4 calls `retrieveGuideEvidence({ documentIds, editionIds?, use?, includeAllPages? })`.
Document IDs and edition IDs come from the catalogue. Pass candidate guides from
the parcel workflow. The default returns pages that match an Arabic or English
planning topic. Pass `includeAllPages: true` for a full comparison, including
readable pages without topic matches. A topic miss is a search observation.
Each result reports the original PDF's SHA-256, page links, extraction method,
unclassified pages, and pages requiring visual review. PDF page numbers are
viewer positions. The original page is the authority for tables, drawings,
footnotes and text where automated extraction lost layout or characters.

To add or refresh a PDF, use the immutable publisher copy or reconstruct the
repository parts in order and check their digest against the archive manifest.
Run `python scripts/index-planning-guide.py PDF OUTPUT DOCUMENT_ID EDITION_ID TITLE URL --sha256 DIGEST`.
Add `--ocr-tessdata DIRECTORY` with Arabic Tesseract data to try OCR when the
PDF text is unusable. Add the generated JSON file and register it in
`web/src/data/guide-index/catalog.ts`. A fallback edition identifier names the
artifact and does not assert the legally applicable edition.

Track 4 owns clause comparison, applicability and reporting. Send the complete
candidate set and retain document and page provenance in findings. Route
unreadable pages or missing editions for review before asserting coverage.
