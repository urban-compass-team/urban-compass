"""Build index.json for Json_Wadi_Hanifa from each file's `metadata` block.

Usage (from this folder):  python3 build_index.py
Re-run after adding or changing any *_requirements.json file. The script fails
if a file has no metadata, if two files share an id prefix, or if a record id
repeats anywhere in the folder.
"""
import collections, glob, hashlib, json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
os.chdir(HERE)

ROLE_BY_VARIANT = {
    None: "section_guide",
    "Al-Mahdiyah only": "district_edition",
    "Drive-through supplement": "supplement",
    "Existing buildings harmonization": "existing_buildings",
}
ROLE_NOTE = {
    "section_guide": "الدليل التطبيقي الأساسي للمقطع (للمباني الجديدة).",
    "district_edition": "إصدار خاص بحي محدد حسب غلافه؛ لا يُطبق خارج ذلك الحي ولا يُخلط مع إصدار المقطع العام.",
    "supplement": "دليل مكمّل يُطبق مع دليل المقطع ولا يغني عنه.",
    "existing_buildings": "يُطبق على المباني القائمة فقط عند إصدار رخصة ترميم، في كل المقاطع.",
}

def sha256(path):
    return hashlib.sha256(open(path, "rb").read()).hexdigest()

files, seen_prefix, seen_ids, problems = [], {}, {}, []
for path in sorted(glob.glob("*_requirements.json")):
    data = json.load(open(path, encoding="utf-8"))
    m = data.get("metadata")
    if not m:
        problems.append(f"{path}: missing metadata block"); continue
    d, ex, st = m["document"], m["extraction"], m["stats"]
    if m["fileName"] != path:
        problems.append(f"{path}: metadata.fileName is {m['fileName']!r}")
    if m["idPrefix"] in seen_prefix:
        problems.append(f"{path}: idPrefix {m['idPrefix']} also used by {seen_prefix[m['idPrefix']]}")
    seen_prefix[m["idPrefix"]] = path
    for r in data["requirements"]:
        if r["id"] in seen_ids:
            problems.append(f"{path}: id {r['id']} also in {seen_ids[r['id']]}")
        seen_ids[r["id"]] = path
        if not r["id"].startswith(m["idPrefix"]):
            problems.append(f"{path}: id {r['id']} does not start with {m['idPrefix']}")
    if st["requirements"] != len(data["requirements"]):
        problems.append(f"{path}: stats.requirements does not match the record count")
    role = ROLE_BY_VARIANT.get(d.get("variant"), "other")
    checklist = path.replace("_requirements.json", "_review_checklist.csv")
    files.append({
        "fileName": path,
        "reviewChecklist": checklist if os.path.exists(checklist) else None,
        "fileSha256": sha256(path),
        "documentId": d["id"],
        "title": d["title"],
        "code": d["code"],
        "variant": d.get("variant"),
        "role": role,
        "roleNote": ROLE_NOTE.get(role),
        "documentVersion": d["documentVersion"],
        "editionYear": d["editionYear"],
        "issuer": d["issuer"],
        "pages": d["pages"],
        "geographicScope": d["geographicScope"],
        "applicabilityNote": d.get("applicabilityNote"),
        "relatedDocument": d.get("relatedDocument"),
        "derivedFrom": ex.get("derivedFrom"),
        "sourcePdfSha256": d["fileSha256"],
        "sourceUrl": d.get("sourceUrl"),
        "idPrefix": m["idPrefix"],
        "developmentTypes": [t["id"] for t in data.get("developmentTypes", [])],
        "stats": {k: st[k] for k in ("requirements", "withNumericConstraint", "renderable3d", "evidenceStatus")},
        "knownIssuesCount": len(m.get("knownIssues", [])),
        "humanReviewed": ex["humanReviewed"],
        "extractedAt": ex["extractedAt"],
    })

if problems:
    print("index.json NOT written:\n  " + "\n  ".join(problems)); sys.exit(1)

by_code = collections.defaultdict(list)
for f in files:
    by_code[f["code"]].append(f["fileName"])

status = collections.Counter()
for f in files:
    status.update(f["stats"]["evidenceStatus"])

index = {
    "schemaVersion": "1.0",
    "collection": "Wadi Hanifah Urban Code — structured requirements (Json_Wadi_Hanifa)",
    "language": "ar",
    "generatedBy": "Json_Wadi_Hanifa/build_index.py (built from each file's metadata block)",
    "howToUse": [
        "اختر ملف المقطع حسب تصنيف القطعة الموثق (code) — هذا الفهرس لا يثبت تصنيف أي قطعة.",
        "ملفات role=supplement تُطبق مع دليل المقطع ولا تغني عنه؛ وملفات role=district_edition لا تُطبق إلا داخل الحي المذكور في geographicScope.",
        "ملف role=existing_buildings (code=ALL) للمباني القائمة عند رخصة الترميم فقط.",
        "عند وجود أكثر من إصدار للمقطع نفسه لا تُرجّح بالأحدث تلقائياً؛ يُعرض التعارض للمراجعة (CLAUDE.md §2).",
        "كل البنود partial حتى تُراجع على الصفحة الأصلية باستخدام reviewChecklist.",
    ],
    "totals": {
        "files": len(files),
        "requirements": sum(f["stats"]["requirements"] for f in files),
        "withNumericConstraint": sum(f["stats"]["withNumericConstraint"] for f in files),
        "renderable3d": sum(f["stats"]["renderable3d"] for f in files),
        "evidenceStatus": dict(status),
        "humanReviewedFiles": sum(f["humanReviewed"] for f in files),
    },
    "byCode": dict(sorted(by_code.items())),
    "files": files,
    "rights": "قيم وأرقام صفحات وصياغة مختصرة فقط؛ ملفات PDF الأصلية لا تُعاد نشرها (شروط استخدام موقع الهيئة الملكية لمدينة الرياض).",
}
json.dump(index, open("index.json", "w", encoding="utf-8"), ensure_ascii=False, indent=2)
open("index.json", "a").write("\n")
print(f"index.json: {len(files)} files, {index['totals']['requirements']} requirements")
