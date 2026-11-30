import { describe, expect, it } from "vitest";
import { AUTHORITY_REQUIREMENT_LINKS } from "@/data/requirements/authorityLinks";
import { demoViewModel } from "@/data/spatialIdentityDemo";
import { evaluateProposal } from "@/lib/proposal/evaluate";
import { liveRegions } from "@/test/liveRegions";
import { requirementSetSummaries } from "./catalog";
import { assessCandidates, groupRegionsByAuthority, parcelRegions, type CandidateGroup } from "./candidateCheck";
import { candidateSetsForAuthority } from "./candidateSets";

const [SB, RCRC] = AUTHORITY_REQUIREMENT_LINKS;
const model = demoViewModel();
const parcel = (id: string) => model.parcels.find((entry) => entry.id === id)!;
const groupsFor = (id: string): CandidateGroup[] =>
  groupRegionsByAuthority(parcelRegions(parcel(id).ring, liveRegions)).map((group) => ({ ...group, sets: candidateSetsForAuthority(group.authorityId)!.sets }));

describe("requirement sets linked to authority regions", () => {
  it("links every set to exactly one authority, by its issuer", () => {
    const summaries = requirementSetSummaries();
    const linked = AUTHORITY_REQUIREMENT_LINKS.map(({ authorityId }) => candidateSetsForAuthority(authorityId)!);
    expect(linked[0].sets.map(({ id }) => id)).toEqual(["RQ-002", "RQ-003", "RQ-004", "RQ-005", "RQ-006", "RQ-007", "RQ-008", "RQ-009", "RQ-010", "RQ-011"]);
    expect(linked[1].sets.map(({ id }) => id)).toEqual(["RQ-001", "RQ-012", "RQ-013", "RQ-014", "RQ-015", "RQ-016", "RQ-017", "RQ-018", "RQ-019", "RQ-020", "RQ-021", "RQ-022"]);
    expect(linked.flatMap(({ sets }) => sets).length).toBe(summaries.length);
    for (const { issuer, sets } of linked) for (const set of sets) expect(set.issuer, set.id).toBe(issuer);
    expect(candidateSetsForAuthority("00000000-0000-4000-8000-000000000000")).toBeNull();
    // The records keep their reference, edition and page.
    const t31 = linked[1].sets.find(({ id }) => id === "RQ-015")!;
    expect(t31).toMatchObject({ documentId: "WH-T3.1-v4.0", documentVersion: "4.0", editionYear: 2025 });
    expect(t31.requirements.find(({ id }) => id === "T31-LOT-AREA")).toMatchObject({ page: 7, evidenceStatus: "partial" });
  });
});

describe("parcelRegions: which authority regions a demo parcel lies in", () => {
  it.each([
    ["DEMO-P003", [SB.authorityId]],
    ["DEMO-P017", [RCRC.authorityId]],
    ["DEMO-P001", [RCRC.authorityId, SB.authorityId]],
    ["DEMO-P022", []],
  ])("%s", (id, authorityIds) => {
    const regions = parcelRegions(parcel(id).ring, liveRegions);
    expect(regions.map(({ authorityId }) => authorityId).sort()).toEqual([...authorityIds].sort());
    for (const region of regions) expect(region.relation).toBe("inside");
  });

  it("reports a parcel that crosses a boundary as partial, and no regions when there are none", () => {
    const [[lon, lat]] = parcel("DEMO-P003").ring;
    const across = [[lon, lat], [lon - 0.003, lat], [lon - 0.003, lat + 0.0002], [lon, lat + 0.0002], [lon, lat]];
    expect(parcelRegions(across, liveRegions).map(({ relation }) => relation)).toContain("partial");
    expect(parcelRegions(parcel("DEMO-P003").ring, null)).toEqual([]);
  });
});

describe("assessCandidates: the four cases on the map", () => {
  const villaValues = { landAreaM2: 1043, frontageM: 27.4, coveragePercent: 75, floors: 2 };
  const villaCheck = evaluateProposal({ systemCode: "T3.1", activityId: "villa", values: villaValues });
  const assess = (id: string, activityId: "villa" | "apartment" | "hangar" | null, withFindings = true) => {
    const groups = groupsFor(id);
    const inScope = groups.some(({ sets }) => sets.some(({ documentId }) => documentId === villaCheck.source!.id));
    return assessCandidates({
      groups, buildingSystem: parcel(id).facts?.buildingSystem ?? null, activityId,
      findings: withFindings && inScope && activityId === "villa" ? villaCheck.findings : [],
      findingsDocumentId: villaCheck.source!.id,
    });
  };

  it("Sports Boulevard only: the foundation's sets alone, its T3.1 guide applies, nothing is machine-checked", () => {
    const result = assess("DEMO-P003", "villa");
    expect(result.groups.map(({ authorityId }) => authorityId)).toEqual([SB.authorityId]);
    expect(result.counts.candidates).toBe(835);
    const bySet = Object.fromEntries(result.groups[0].sets.map(({ set, counts }) => [set.id, counts]));
    // Only the T3.1 guide (RQ-002) matches the parcel's building system; the other nine are other sections.
    expect(bySet["RQ-002"].applicable).toBeGreaterThan(0);
    expect(bySet["RQ-002"].applicable + bySet["RQ-002"].notApplicable).toBe(81);
    for (const id of ["RQ-003", "RQ-004", "RQ-011"]) expect(bySet[id].notApplicable, id).toBe(bySet[id].candidates);
    expect(result.counts.unresolved).toBe(0);
    expect(result.applicabilityRatio).toBeCloseTo(result.counts.applicable / 835);
    // No prepared check exists for the foundation's guides.
    expect(result.counts.checked).toBe(0);
    expect(result.matchRatio).toBeNull();
    expect(result.groups[0].sets[0].items.filter(({ status }) => status === "applicable").every(({ check }) => check === "not-checkable")).toBe(true);
  });

  it("Royal Commission only: its sets alone; T3.1 applies and the prepared checks give the match ratio", () => {
    const result = assess("DEMO-P017", "villa");
    expect(result.groups.map(({ authorityId }) => authorityId)).toEqual([RCRC.authorityId]);
    expect(result.counts.candidates).toBe(962);
    const sets = Object.fromEntries(result.groups[0].sets.map((entry) => [entry.set.id, entry]));
    expect(sets["RQ-015"].counts.applicable).toBeGreaterThan(80);
    expect(sets["RQ-017"].counts.notApplicable).toBe(124); // T4.1: another section
    // Existing-buildings and central-spine guides are not keyed by section: left unresolved, never guessed.
    expect(sets["RQ-012"].counts.unresolved).toBe(82);
    expect(sets["RQ-001"].counts.unresolved).toBe(54);
    const item = (id: string) => sets["RQ-015"].items.find(({ record }) => record.id === id)!;
    expect(item("T31-COV-SMALL")).toMatchObject({ status: "applicable", check: "not-matched" });
    expect(item("T31-FLOORS")).toMatchObject({ status: "applicable", check: "matched" });
    expect(item("T31-COV-LARGE").status).toBe("not-applicable"); // the rule's own condition: land over 2,500 m²
    expect(item("T31-PARKING")).toMatchObject({ status: "applicable", check: "missing-input" });
    expect(item("T31-SB-SIDE1")).toMatchObject({ status: "applicable", check: "needs-review" });
    // The parcel's own facts are applicable but stay out of the match ratio.
    expect(item("T31-LOT-AREA")).toMatchObject({ status: "applicable", check: "parcel-fact" });
    expect(result.counts).toMatchObject({ checked: 2, matched: 1 });
    expect(result.matchRatio).toBe(0.5);
    expect(result.applicabilityRatio).toBeCloseTo(result.counts.applicable / 962);
    expect(result.counts.applicable + result.counts.notApplicable + result.counts.unresolved).toBe(962);
  });

  it("both regions: both authorities' sets, each record under its own authority", () => {
    const result = assess("DEMO-P001", "villa");
    expect(result.groups.map(({ authorityId }) => authorityId).sort()).toEqual([SB.authorityId, RCRC.authorityId].sort());
    expect(result.counts.candidates).toBe(835 + 962);
    for (const group of result.groups) {
      const issuer = AUTHORITY_REQUIREMENT_LINKS.find(({ authorityId }) => authorityId === group.authorityId)!.issuer;
      for (const { set } of group.sets) expect(set.issuer, set.id).toBe(issuer);
      // Both T3.1 guides apply side by side; no precedence is chosen.
      expect(group.sets.find(({ set }) => set.code === "T3.1")!.counts.applicable).toBeGreaterThan(0);
    }
    expect(result.counts.checked).toBe(2);
  });

  it("outside both: no candidates and both ratios unavailable", () => {
    const result = assess("DEMO-P022", "villa");
    expect(result.groups).toEqual([]);
    expect(result.counts.candidates).toBe(0);
    expect(result.applicabilityRatio).toBeNull();
    expect(result.matchRatio).toBeNull();
  });

  it("leaves applicability unresolved while facts are missing", () => {
    // No activity yet: the section matches, the project type is unknown.
    const noActivity = assess("DEMO-P017", null);
    const t31 = noActivity.groups[0].sets.find(({ set }) => set.id === "RQ-015")!;
    expect(t31.counts.unresolved).toBe(96);
    expect(noActivity.counts.applicable).toBe(0);
    expect(noActivity.applicabilityRatio).toBe(0);
    // No building system on the parcel: nothing can be attributed to a section.
    const unknownSystem = assessCandidates({ groups: groupsFor("DEMO-P017"), buildingSystem: null, activityId: "villa" });
    expect(unknownSystem.counts.unresolved).toBe(962);
    // A hangar is named by no guide: general provisions stay unresolved, type rules do not apply.
    const hangar = assess("DEMO-P017", "hangar").groups[0].sets.find(({ set }) => set.id === "RQ-015")!;
    expect(hangar.counts.applicable).toBe(0);
    expect(hangar.counts.unresolved).toBeGreaterThan(0);
    expect(hangar.counts.notApplicable).toBeGreaterThan(0);
  });
});
