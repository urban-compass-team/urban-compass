// Checks for the static site in web/public/site (no dependencies).
// Run from web/:  node --test scripts/check-site.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import vm from "node:vm";

const here = (p) => new URL(p, import.meta.url);
const window = {};
vm.runInNewContext(readFileSync(here("../public/site/data.js"), "utf8"), { window });
const D = window.UC_DATA;
const E = createRequire(import.meta.url)("../public/site/engine.js");
const fixture = (name) => JSON.parse(readFileSync(here("../src/data/fixtures/" + name), "utf8"));

const run = (extra) => E.evaluate(D, { parcelId: "318872", main: "سكني", sub: "فيلا", status: "existing", action: "add-floor", inputs: { addType: "first", leftNeighbour: "unknown" }, ...extra });
const byKey = (res, key) => res.findings.find((f) => f.key === key);

test("parcel 193 shown on the site matches the municipal record fixture", () => {
  const rec = fixture("parcel-001.json");
  const p = D.parcels.find((x) => x.id === rec.id);
  assert.deepEqual([p.planNumber, p.parcelNumber, p.blockNumber, p.districtAr], [rec.planNumber, rec.parcelNumber, rec.blockNumber, rec.districtAr]);
  assert.equal(p.areaM2, Math.round(rec.areaM2 * 100) / 100);
  assert.equal(p.landUse.valueAr, rec.landUse.valueAr);
  assert.equal(p.classification.value, rec.classification.value);
  assert.equal(rec.geometry, null, "the record has no official polygon");
  assert.equal(p.geometryStatus, "illustrative", "so the site must label its shape as illustrative");
  assert.ok(Math.abs(E.area(p.geometry) - 1050) < 0.01, "illustrative shape uses the card's 35 m × 30 m edges");
});

test("every other parcel and every scope is labelled as demo data", () => {
  assert.ok(D.parcels.filter((p) => p.id !== "318872").every((p) => p.kind === "no-data" && p.geometryStatus === "demo"));
  assert.ok(Object.values(D.scopes).every((s) => /توضيحي/.test(s.noteAr) || /اصطناعي/.test(s.noteAr)));
});

test("T3.1 v3.0 records cited by the site exist in the audited Irqah clause fixture", () => {
  const ids = new Set(fixture("irqah-clauses.json").map((c) => c.id));
  for (const [key, c] of Object.entries(D.clauses)) {
    for (const ed of c.editions) {
      assert.ok(D.documentVersions[ed.documentVersionId], key + ": unknown edition");
      assert.ok(D.sources[ed.sourceId], key + ": unknown source");
      if (ed.sourceId === "irqah-clauses") assert.ok(ids.has(ed.record), key + ": " + ed.record + " missing from irqah-clauses.json");
      if (ed.evidence === "verified") assert.notEqual(ed.documentVersionId, "t31-v4.0", key + ": v4.0 is not human-reviewed yet");
    }
  }
});

test("D1 §10 worked example: 1.5 m needs 0.5 m more, 2.2 m passes with 0.2 m to spare", () => {
  const a = byKey(run({ inputs: { addType: "first", rearSetback: "1.5" } }), "setback-rear-up");
  assert.equal(a.outcome, "fix");
  assert.match(a.measure.resultAr, /0\.5/);
  const b = byKey(run({ inputs: { addType: "first", rearSetback: "2.2" } }), "setback-rear-up");
  assert.equal(b.outcome, "ok");
  assert.match(b.measure.resultAr, /0\.2/);
  assert.equal(byKey(run(), "setback-rear-up").outcome, "info", "no input means missing information, not a pass");
});

test("findings use only the D1 status vocabulary and cite known clauses", () => {
  const cases = [run(), run({ action: "renovation" }), run({ status: "vacant", action: "new-build" }), run({ main: "تجاري", sub: null }), run({ inputs: { addType: "annex", leftNeighbour: "old" } })];
  for (const res of cases) {
    for (const f of res.findings) {
      assert.ok(["applies", "not", "open"].includes(f.applicability));
      assert.ok([null, "ok", "fix", "info", "review"].includes(f.outcome));
      if (f.applicability === "not") assert.equal(f.outcome, null);
      f.clauseKeys.forEach((k) => assert.ok(D.clauses[k], "unknown clause " + k));
      assert.ok(f.whyAr && f.meaningAr, "every finding explains what it means and why it appears");
    }
  }
});

test("applicability follows the project: use, action and the neighbour exception", () => {
  const commercial = run({ main: "تجاري", sub: null });
  assert.ok(commercial.blockedAr, "a non-villa use is not shown as permitted");
  assert.equal(commercial.findings.length, 1);
  assert.equal(byKey(run(), "eb-scope").applicability, "not");
  assert.equal(byKey(run({ action: "renovation" }), "eb-scope").applicability, "applies");
  assert.equal(byKey(run(), "setback-main-gf").applicability, "not", "ground-floor clause does not apply to an added upper floor");
  assert.equal(byKey(run(), "setback-side1").applicability, "open");
  assert.equal(byKey(run({ inputs: { leftNeighbour: "old" } }), "left-existing-neighbour").applicability, "applies");
  const annex = byKey(run({ inputs: { addType: "annex", annexArea: "200", groundArea: "450" } }), "upper-annex");
  assert.equal(annex.outcome, "review", "edition difference goes to a specialist");
  assert.ok(annex.change);
});

test("partial overlap is computed and left unresolved", () => {
  const res = E.evaluate(D, { parcelId: D.overlapDemoId });
  const extra = res.scopes.find((s) => s.scopeId === "extra");
  assert.ok(extra.share > 0.3 && extra.share < 0.4);
  assert.equal(res.findings[0].applicability, "open");
  const plain = E.evaluate(D, { parcelId: "demo-40" });
  assert.equal(plain.kind, "no-data");
});
