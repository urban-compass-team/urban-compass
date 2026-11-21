"""Build a page index from one local official PDF (requires Poppler pdftotext)."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess

p = argparse.ArgumentParser(description=__doc__)
for name in ("pdf", "output", "documentId", "editionId", "title", "url"):
    p.add_argument(name)
a = p.parse_args()
raw = subprocess.check_output(["pdftotext", "-layout", "-enc", "UTF-8", a.pdf, "-"]).decode()
pages = raw.split("\f")
if not pages[-1].strip():
    pages.pop()
records = []
for number, source in enumerate(pages, 1):
    # Retain original line and column positions for inspection against the PDF.
    lines = [re.sub(r"[\u202a-\u202e\x08]", "", line).rstrip() for line in source.splitlines()]
    nonblank = [line for line in lines if line.strip()]
    margin = min((len(line) - len(line.lstrip()) for line in nonblank), default=0)
    layout = "\n".join(line[margin:] for line in lines).strip("\n")
    readable = len(re.findall(r"[ء-ي]", layout)) >= 30 and layout.count("�") < 10
    records.append(dict(page=number, text=layout if readable else "", readable=readable))
data = dict(documentId=a.documentId, editionId=a.editionId, title=a.title, url=a.url,
            sha256=hashlib.sha256(Path(a.pdf).read_bytes()).hexdigest(), pages=records)
Path(a.output).write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":"))+"\n")
