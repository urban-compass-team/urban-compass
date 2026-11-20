import { registerHooks } from "node:module";

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (context.parentURL?.endsWith(".ts") && specifier.startsWith(".")) {
      specifier += specifier === "../../contracts" ? "/index.ts" : ".ts";
    }
    return nextResolve(specifier, context);
  },
});

const { createRegulatoryGovernanceAgent } = await import("./src/server/agents/governance.ts");

const id = "wadi-hanifa-t31";
const clauseKey = "upper-annex-area";
const issuer = "الهيئة الملكية لمدينة الرياض";
const title = "الكود العمراني لمنطقة وادي حنيفة — T3.1 فلل (كبيرة)";
const snapshot = (editionId, label, url, text, pdfPage) => {
  const provenance = { label, kind: "official", url, disclosure: "public" };
  return {
    document: { id, title, issuer, edition: {
      id: editionId, label, effectiveDate: null, status: "verified", provenance,
    } },
    complete: false,
    entries: [{ clauseKey, text, clause: {
      id: editionId + "-" + clauseKey,
      source: { documentId: id, editionId },
      locator: { printedPage: 9, pdfPage, section: "اشتراطات التطوير وضوابط البناء" },
      summary: text,
      status: "verified",
      provenance: { ...provenance, url: pdfPage === null ? url : url + "#page=" + pdfPage },
    } }],
  };
};

const before = snapshot("wadi-hanifa-t31-2021-v2.0", "2.0 (2021)",
  "https://mobapps.alriyadh.gov.sa/Documents/BuildingCodes/T3.1%20v2.2.pdf",
  "نسبة البناء في الملحق العلوي لا تتجاوز 50% من مساحة السطح.", null);
const after = snapshot("wadi-hanifa-t31-2024-v3.0", "3.0 (2024)",
  "https://www.rcrc.gov.sa/static/app/uploads/2025/04/T3.1-2.pdf",
  "نسبة البناء في الملحق العلوي لا تتجاوز 50% من مساحة الدور الأرضي.", 9);

const municipal = {
  label: "بطاقة قطعة في بوابة أمانة الرياض",
  kind: "official",
  disclosure: "public",
  url: "https://mapservice.alriyadh.gov.sa/geoportal/geomap",
};
const project = {
  projectId: "irqah-318872",
  site: {
    outcome: "match",
    query: { kind: "plan-parcel", planNumber: "3164", parcelNumber: "193" },
    matches: [{
      id: "318872", planNumber: "3164", parcelNumber: "193", geometry: null,
      areaM2: 1050.005053, identityStatus: "verified", provenance: municipal, edges: [],
      landUse: { valueAr: "سكني", status: "verified", provenance: municipal },
    }],
  },
  guides: [], documents: [], clauses: [], relationships: [], designFindings: [],
  applicableClauseIds: [],
  verification: {
    parcelIdentity: "verified", documentEdition: "unknown", clauseCitation: "unknown",
    geographicApplicability: "unknown", clauseApplicability: "unknown",
  },
  overall: "unknown",
  gaps: ["Governing edition and annex clause applicability are unconfirmed."],
};

const governance = createRegulatoryGovernanceAgent(async () => ({
  id: "local-review", permissions: ["governance:review"],
}));
const result = await governance.compareEditions({ before, after, projects: [project] });
console.log(JSON.stringify(result, null, 2));
