#!/usr/bin/env python3
"""Build Urban Compass map.
  src/index.html   — dev page loading separate files (serve the repo root or src/)
  dist/index.html  — single self-contained file (works locally and as a Claude artifact)
"""
import pathlib, re

ROOT = pathlib.Path(__file__).parent
SRC = ROOT / "src"
TITLE = "بوصلة العمران — الخريطة ومناطق التنظيم"
MAPLIBRE = "https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js"
# ترتيب التحميل مهم: البيانات ← الإعدادات ← المكتبات ← التطبيق
SCRIPTS = ["data/parcels.js", "data/districts.js", "data/rules.js", "js/config.js", "js/geo-basic.js",
           "js/rules-engine.js", "js/geo-overlap.js", "js/zones-store.js", "js/zone-editor.js", "js/app.js"]

def head(css_tag):
    return f"""<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{TITLE}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600&display=swap" rel="stylesheet">
{css_tag}
</head>
<body>
"""

def main():
    body = (SRC / "body.html").read_text(encoding="utf-8")
    css = (SRC / "css/app.css").read_text(encoding="utf-8")
    # dev
    dev = head('<link rel="stylesheet" href="css/app.css">') + body + f'<script src="{MAPLIBRE}"><\/script>\n' + \
        "".join(f'<script src="{s}"><\/script>\n' for s in SCRIPTS) + "</body>\n</html>\n"
    (SRC / "index.html").write_text(dev, encoding="utf-8")
    # single file
    parts = []
    for s in SCRIPTS:
        code = (SRC / s).read_text(encoding="utf-8")
        assert "</script" not in code.lower(), s
        parts.append(f"<script>/* {s} */\n{code}<\/script>\n")
    single = head(f"<style>{css}</style>") + body + f'<script src="{MAPLIBRE}"><\/script>\n' + "".join(parts) + "</body>\n</html>\n"
    out = ROOT / "dist"; out.mkdir(exist_ok=True)
    (out / "index.html").write_text(single, encoding="utf-8")
    print(f"dist/index.html {len(single.encode())/1024:.1f} KB, src/index.html written")

if __name__ == "__main__":
    main()
