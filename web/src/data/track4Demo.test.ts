import { describe, expect, it } from "vitest";
import { createTrack4Demo, demoScenarios } from "./track4Demo";

describe("Track 4 demo fixtures and producer stubs", () => {
  it.each(demoScenarios)("builds deterministic validated output for %s", (scenario) => {
    const result = createTrack4Demo(scenario);
    expect(result).toEqual(createTrack4Demo(scenario));
    expect(result.status).toBe("demo");
    expect(result.site.matches.every(({ identityStatus }) => identityStatus === "demo")).toBe(true);
    expect(result.guides.every(({ status }) => status === "demo")).toBe(true);
    expect(result.constraints.every(({ status }) => status === "demo")).toBe(true);
    expect(result.analysis.designFindings).toEqual([]);
  });

  it("keeps the two no-match modes and ambiguous matches distinct", () => {
    expect(createTrack4Demo("outside-parcel").site).toMatchObject({ query: { kind: "point" }, outcome: "none", matches: [] });
    expect(createTrack4Demo("no-plan-match").site).toMatchObject({ query: { kind: "plan-parcel" }, outcome: "none", matches: [] });
    expect(createTrack4Demo("ambiguous").site.matches).toHaveLength(2);
    expect(createTrack4Demo("ambiguous").analysis.guides).toEqual([]);
  });

  it("keeps demo success, unknown scope and contradictory demo evidence separate", () => {
    expect(createTrack4Demo("success").guides[0]).toMatchObject({ spatial: "inside", status: "demo" });
    expect(createTrack4Demo("unknown-scope").guides[0]).toMatchObject({ spatial: "unknown", status: "demo" });
    expect(createTrack4Demo("conflicting-sources").relationships[0]).toMatchObject({ kind: "conflicting", status: "demo" });
  });
});
