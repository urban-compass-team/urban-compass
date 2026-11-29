import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import catalogData from "@/data/requirements/catalog.json";
import setIds from "@/data/requirements/set-ids.json";
import { buildRequirementsCatalog, REQUIREMENT_SOURCE_FOLDERS, type SourceFile } from "./buildCatalog";
import { isRequirementSetId, requirementSet, requirementSetSummaries, requirementsOf } from "./catalog";

const repoRoot = path.resolve(__dirname, "../../../..");

function readSources(): SourceFile[] {
  return REQUIREMENT_SOURCE_FOLDERS.flatMap((folder) =>
    readdirSync(path.join(repoRoot, folder))
      .filter((file) => file.endsWith("_requirements.json"))
      .sort()
      .map((file) => ({ folder, file, json: JSON.parse(readFileSync(path.join(repoRoot, folder, file), "utf8")) as unknown })));
}

describe("requirements catalog (generated)", () => {
  it("is up to date with the source files; run `npm run requirements:build` if this fails", () => {
    const { catalog, ids } = buildRequirementsCatalog(readSources(), setIds);
    expect(ids).toEqual(setIds);
    expect(JSON.parse(JSON.stringify(catalog))).toEqual(catalogData);
  });

  it("covers every source file with a unique RQ id and keeps every record", () => {
    const summaries = requirementSetSummaries();
    expect(summaries.length).toBe(readSources().length);
    expect(new Set(summaries.map(({ id }) => id)).size).toBe(summaries.length);
    expect(summaries.every(({ id }) => /^RQ-\d{3}$/.test(id))).toBe(true);
    const total = summaries.reduce((sum, { counts }) => sum + counts.requirements, 0);
    const sourceTotal = readSources().reduce((sum, { json }) => sum + (json as { requirements: unknown[] }).requirements.length, 0);
    expect(total).toBe(sourceTotal);
  });

  it("never promotes a record's evidence status", () => {
    for (const { json } of readSources()) {
      const source = json as { metadata: { document: { id: string } }; requirements: { id: string; evidenceStatus: string }[] };
      const set = requirementSetSummaries().find(({ documentId }) => documentId === source.metadata.document.id)!;
      const records = requirementSet(set.id)!.requirements;
      source.requirements.forEach((record, index) => expect(records[index].evidenceStatus).toBe(record.evidenceStatus));
    }
  });

  it("keeps the two T3.1 documents apart: same code, different issuers", () => {
    const t31 = requirementSetSummaries().filter(({ code }) => code === "T3.1");
    expect(new Set(t31.map(({ issuer }) => issuer)).size).toBe(2);
  });

  it("looks sets up by register id and narrows records by development type", () => {
    const [first] = requirementSetSummaries();
    expect(isRequirementSetId(first.id)).toBe(true);
    expect(isRequirementSetId("RQ-999")).toBe(false);
    expect(isRequirementSetId("SRC-01")).toBe(false);
    const all = requirementsOf(first.id);
    const type = requirementSet(first.id)!.developmentTypes[0]?.id ?? requirementSet(first.id)!.applicabilityScopes[0]?.id;
    const narrowed = requirementsOf(first.id, type);
    expect(narrowed.length).toBeLessThanOrEqual(all.length);
    expect(narrowed.every(({ appliesTo }) => appliesTo.includes("all") || appliesTo.includes(type))).toBe(true);
  });
});

describe("buildRequirementsCatalog", () => {
  const source = (documentId: string, recordId: string, extra: object = {}): SourceFile => ({
    folder: "X",
    file: `${documentId}.json`,
    json: {
      metadata: {
        collection: "c", idPrefix: "p", knownIssues: [], rights: "r", extraction: { humanReviewed: false },
        document: {
          id: documentId, title: "t", code: "T1", issuer: "جهة", documentVersion: "1", editionYear: null,
          effectiveFrom: null, effectiveTo: null, sourceUrl: null, sourceNote: "n", fileSha256: "a".repeat(64),
          pages: 3, geographicScope: "g", applicabilityNote: "a", notExtracted: "",
        },
      },
      requirements: [{
        id: recordId, title: "r", category: "height", appliesTo: ["all"], page: 1, section: null,
        conditionText: "c", constraint: null, renderable3d: false, evidenceStatus: "partial", ...extra,
      }],
    },
  });

  it("keeps existing ids, gives new documents the next free number, and never reuses one", () => {
    const { ids } = buildRequirementsCatalog([source("B", "b1"), source("C", "c1"), source("A", "a1")], { A: "RQ-007" });
    expect(ids).toEqual({ A: "RQ-007", B: "RQ-008", C: "RQ-009" });
  });

  it("rejects duplicate documents, duplicate record ids and invalid files, naming the file", () => {
    expect(() => buildRequirementsCatalog([source("A", "x"), source("A", "y")], {})).toThrow(/document id A/);
    expect(() => buildRequirementsCatalog([source("A", "x"), source("B", "x")], {})).toThrow(/requirement id x/);
    expect(() => buildRequirementsCatalog([source("A", "x", { evidenceStatus: "approved" })], {})).toThrow(/X\/A\.json/);
  });
});
