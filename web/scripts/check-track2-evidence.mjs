import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { resolveSite } from "../src/lib/site-resolution.ts";

const fixture = name => JSON.parse(readFileSync(new URL("../src/data/fixtures/" + name, import.meta.url), "utf8"));
const record = fixture("parcel-001.json");
const coverage = fixture("coverage-areas.json");

test("the official identifiers and use retain their field-level evidence", () => {
  assert.deepEqual([record.id, record.planNumber, record.parcelNumber, record.blockNumber], ["318872", "3164", "193", "47"]);
  assert.equal(record.areaM2, 1050.005053);
  assert.equal(record.landUse.status, "verified");
  assert.equal(record.landUse.provenance.sourceId, record.source.id);
  assert.equal(record.classification.value, "T3.1");
  assert.equal(record.source.loggedAt.slice(-6), "+03:00");
});

test("an interior marker and Arabic-digit search identify the record without a fabricated boundary", () => {
  const { longitude: lon, latitude: lat } = record.referencePoint;
  const input = [record];
  assert.equal(record.geometry, null);
  assert.deepEqual(resolveSite({ kind: "point", lon, lat }, input).matches, [record]);
  assert.deepEqual(resolveSite({ kind: "plan-parcel", planNumber: "٣١٦٤", parcelNumber: "١٩٣" }, input).matches, [record]);
  assert.equal(resolveSite({ kind: "point", lon: lon + 0.00001, lat }, input).outcome, "none");
});

test("site assignment, document edition and project applicability have separate evidence", () => {
  assert.equal(new Set(coverage.map(area => area.id)).size, coverage.length);
  assert.ok(coverage.every(area => area.parcelLink.parcelId === record.id && area.geometry === null));
  const wadi = coverage.find(area => area.documentId === "wadi-hanifa-t31");
  assert.equal(wadi.parcelLink.method, "official-record");
  assert.equal(wadi.parcelLink.sourceId, record.source.id);
  assert.equal(wadi.editionId, null);
  const national = coverage.find(area => area.documentId === "momah-residential-2024");
  assert.equal(national.parcelLink.status, "partial");
  assert.equal(national.parcelLink.spatial, "unknown");
  assert.equal(record.frontage, null);
  assert.equal(record.neighborPermitRegime, null);
});
