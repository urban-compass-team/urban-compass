"""Build a searchable page index from an official PDF using Poppler."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess


def extract_pages(pdf, ocr):
    raw = subprocess.check_output(
        ["pdftotext", "-layout", "-enc", "UTF-8", pdf, "-"], stderr=subprocess.PIPE
    ).decode()
    pages = raw.split("\f")
    if not pages[-1].strip():
        pages.pop()
    if not pages:
        raise ValueError("PDF contains no pages")
    for number, source in enumerate(pages, 1):
        lines = [re.sub(r"[\u202a-\u202e\x08]", "", line).rstrip() for line in source.splitlines()]
        margin = min((len(line) - len(line.lstrip()) for line in lines if line.strip()), default=0)
        text = "\n".join(line[margin:] for line in lines).strip("\n")
        method = "pdf-text"
        if not readable(text) and ocr:
            try:
                image = subprocess.check_output(
                    ["pdftoppm", "-f", str(number), "-l", str(number), "-r", "180",
                     "-png", "-singlefile", pdf], stderr=subprocess.PIPE, timeout=30
                )
                text = subprocess.check_output(
                    ["tesseract", "stdin", "stdout", "--tessdata-dir", ocr, "-l", "ara"],
                    input=image, stderr=subprocess.PIPE, timeout=45,
                    env={**os.environ, "OMP_THREAD_LIMIT": "1"}
                ).decode().strip()
                method = "ocr"
            except (subprocess.SubprocessError, UnicodeError):
                text = ""
        usable = readable(text)
        yield dict(page=number, text=text if usable else "", readable=usable,
                   extraction=method if usable else "needs-review")


def readable(text):
    return len(re.findall(r"[\w]", text, re.UNICODE)) >= 40 and (
        len(re.findall(r"[ء-يA-Za-z]", text)) >= 30 and text.count("�") < 10
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("pdf", "output", "documentId", "editionId", "title", "url"):
        parser.add_argument(name)
    parser.add_argument("--sha256")
    parser.add_argument("--ocr-tessdata", help="Tesseract directory containing ara.traineddata")
    args = parser.parse_args()
    digest = hashlib.sha256(Path(args.pdf).read_bytes()).hexdigest()
    if args.sha256 and args.sha256 != digest:
        parser.error("PDF does not match the archived SHA-256")
    data = dict(documentId=args.documentId, editionId=args.editionId, title=args.title,
                url=args.url, sha256=digest, pages=list(extract_pages(args.pdf, args.ocr_tessdata)))
    Path(args.output).write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n",
                                 encoding="utf-8")


if __name__ == "__main__":
    main()
