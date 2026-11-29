"""Build index.json for Urban_Code from each file's `metadata` block.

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
    "Sports Boulevard": "section_guide",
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
by_variant = collections.defaultdict(lambda: collections.defaultdict(list))
for f in files:
    by_code[f["code"]].append(f["fileName"])
    by_variant[f["variant"] or "—"][f["code"]].append(f["fileName"])

status = collections.Counter()
for f in files:
    status.update(f["stats"]["evidenceStatus"])

index = {
    "schemaVersion": "1.0",
    "collection": "Urban Code — structured requirements (Urban_Code)",
    "language": "ar",
    "generatedBy": "Urban_Code/build_index.py (built from each file's metadata block)",
    "howToUse": [
        "اختر الملف حسب الكود الذي تقع فيه القطعة (variant) ثم المقطع (code) — هذا الفهرس لا يثبت موقع أي قطعة ولا تصنيفها.",
        "رمز المقطع وحده لا يكفي: T3.1 في كود المسار الرياضي غير T3.1 في كود وادي حنيفة (المجلد Json_Wadi_Hanifa).",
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
    "byVariant": {v: dict(sorted(c.items())) for v, c in sorted(by_variant.items())},
    "byCode": dict(sorted(by_code.items())),
    "files": files,
    "rights": "قيم وأرقام صفحات وصياغة مختصرة فقط؛ ملفات PDF الأصلية لا تُعاد نشرها.",
}
json.dump(index, open("index.json", "w", encoding="utf-8"), ensure_ascii=False, indent=2)
open("index.json", "a").write("\n")
print(f"index.json: {len(files)} files, {index['totals']['requirements']} requirements")
