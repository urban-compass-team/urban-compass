import "server-only";
import { createHash } from "node:crypto";
import { z } from "zod";
import { clauseSchema, identifierSchema, siteAnalysisSchema, sourceDocumentSchema } from "../../contracts";

const editionSchema = z.strictObject({
  document: sourceDocumentSchema,
  complete: z.boolean(),
  entries: z.array(z.strictObject({ clauseKey: identifierSchema, text: identifierSchema, clause: clauseSchema })),
}).refine(({ document, entries }) =>
  new Set(entries.map(({ clauseKey }) => clauseKey)).size === entries.length &&
  new Set(entries.map(({ clause }) => clause.id)).size === entries.length &&
  entries.every(({ clause }) => clause.source.documentId === document.id && clause.source.editionId === document.edition.id),
"Edition entries must have unique keys and reference the selected document and edition");

const compareSchema = z.strictObject({
  before: editionSchema,
  after: editionSchema,
  projects: z.array(siteAnalysisSchema.refine(({ projectId }) => projectId !== undefined)),
}).refine(({ before, after, projects }) =>
  before.document.id === after.document.id && before.document.edition.id !== after.document.edition.id &&
  new Set(projects.map(({ projectId }) => projectId)).size === projects.length &&
  !before.entries.some(({ clause }) => after.entries.some((entry) => entry.clause.id === clause.id)),
"Compare distinct editions of the same document and supply each project once");

const changeSchema = z.strictObject({
  key: identifierSchema,
  kind: z.enum(["added", "removed", "modified"]),
  before: clauseSchema.nullable(),
  after: clauseSchema.nullable(),
});

const comparisonSchema = z.strictObject({
  agent: z.literal("regulatory-governance-impact"),
  mode: z.literal("deterministic"),
  evidenceStatus: z.enum(["official-evidence", "unverified", "demo"]),
  summaryAr: z.string(),
  before: sourceDocumentSchema,
  after: sourceDocumentSchema,
  changes: z.array(changeSchema),
  impacts: z.array(z.strictObject({
    projectId: identifierSchema, status: z.enum(["possible", "confirmed"]),
    clauseKeys: z.array(identifierSchema), possibleClauseKeys: z.array(identifierSchema), evidenceClauseIds: z.array(identifierSchema), explanationAr: z.string(),
  })),
});

type Edition = z.infer<typeof editionSchema>;
type Change = z.infer<typeof changeSchema>;
type Entry = Edition["entries"][number];

// The stable key is supplied by the edition registry. Clause record IDs remain edition-specific.
function diff(before: Edition, after: Edition): Change[] {
  const previous = new Map(before.entries.map((entry) => [entry.clauseKey, entry]));
  const current = new Map(after.entries.map((entry) => [entry.clauseKey, entry]));
  const content = (entry: Entry) => JSON.stringify([entry.text, entry.clause.conditions ?? null, entry.clause.exceptions ?? null]);
  const changes: Change[] = [];
  for (const key of [...new Set([...previous.keys(), ...current.keys()])].sort()) {
    const a = previous.get(key);
    const b = current.get(key);
    if (a && b && content(a) === content(b)) continue;
    changes.push({ key, kind: !a ? "added" : !b ? "removed" : "modified",
      before: a?.clause ?? null, after: b?.clause ?? null });
  }
  return changes;
}

const principalSchema = z.strictObject({
  id: identifierSchema, permissions: z.array(z.enum(["governance:review", "governance:escalate"])),
});
type Principal = z.infer<typeof principalSchema>;
type ResolvePrincipal = () => Promise<Principal | null>;
const caseSchema = z.strictObject({
  id: identifierSchema,
  parcelId: identifierSchema,
  clauses: z.tuple([clauseSchema, clauseSchema]),
  documents: z.array(sourceDocumentSchema),
  evidenceStatus: z.enum(["official-candidate", "demo"]),
  state: z.enum(["open", "escalated"]),
  history: z.array(z.strictObject({
    action: z.enum(["registered", "escalated"]), actorId: identifierSchema, reason: identifierSchema.optional(),
  })),
});
type ConflictCase = z.infer<typeof caseSchema>;

const registrationSchema = z.strictObject({
  analysis: siteAnalysisSchema, clauseIds: z.tuple([identifierSchema, identifierSchema]),
}).refine(({ clauseIds }) => clauseIds[0] !== clauseIds[1]);
const escalationSchema = z.strictObject({ caseId: identifierSchema, reason: z.string().trim().min(1).max(1000) });

/** The composition root must supply a trusted session/permissions resolver. Default denies every operation. */
export function createRegulatoryGovernanceAgent(resolvePrincipal: ResolvePrincipal = async () => null) {
  const cases = new Map<string, ConflictCase>();

  async function authorize(permission: Principal["permissions"][number]) {
    const principal = principalSchema.safeParse(await resolvePrincipal());
    if (!principal.success || !principal.data.permissions.includes(permission)) throw new Error("Governance access denied");
    return principal.data;
  }

  return {
    async compareEditions(input: z.input<typeof compareSchema>) {
      await authorize("governance:review");
      const { before, after, projects } = compareSchema.parse(input);
      const changes = diff(before, after);
      const statuses = [before.document.edition.status, after.document.edition.status,
        ...[...before.entries, ...after.entries].map(({ clause }) => clause.status)];
      const sources = [before.document.edition.provenance, after.document.edition.provenance,
        ...[...before.entries, ...after.entries].map(({ clause }) => clause.provenance)];
      const evidenceStatus = statuses.includes("demo") || sources.some((source) => source?.kind === "demo") ? "demo" :
        before.complete && after.complete && statuses.every((status) => status === "verified") ? "official-evidence" : "unverified";
      const impacts = changes.length ? projects.map((project) => {
        const match = project.site.outcome === "match" ? project.site.matches[0] : undefined;
        const supportedIds = new Set(
          match?.identityStatus === "verified" ? (project.applicableClauseIds ?? []) : [],
        );
        const supportsChange = (clause: z.infer<typeof clauseSchema> | null) => clause !== null &&
          supportedIds.has(clause.id) && project.clauses.some((item) =>
            item.id === clause.id && item.source.documentId === clause.source.documentId &&
            item.source.editionId === clause.source.editionId && item.provenance?.url === clause.provenance?.url &&
            item.locator.printedPage === clause.locator.printedPage && item.locator.pdfPage === clause.locator.pdfPage &&
            item.locator.section === clause.locator.section && item.summary === clause.summary &&
            item.conditions === clause.conditions && item.exceptions === clause.exceptions);
        const related = changes.filter(({ before, after }) => supportsChange(before) || supportsChange(after));
        const confirmed = evidenceStatus === "official-evidence" && related.length > 0;
        const relevant = confirmed ? related : changes;
        const evidenceClauseIds = [...new Set(relevant.flatMap(({ before, after }) =>
          [before, after].flatMap((clause) => clause && supportsChange(clause) ? [clause.id] : [])))];
        return { projectId: project.projectId, status: confirmed ? "confirmed" : "possible",
          clauseKeys: relevant.map(({ key }) => key),
          possibleClauseKeys: changes.filter((change) => !confirmed || !related.includes(change)).map(({ key }) => key),
          evidenceClauseIds,
          explanationAr: confirmed ? "يتغير بند ثبت انطباقه على المشروع في الأدلة المقدمة. يلزم تقييم الأثر التفصيلي."
            : "الأثر محتمل. يلزم إثبات انطباق البنود المتغيرة على المشروع." };
      }) : [];
      return comparisonSchema.parse({
        agent: "regulatory-governance-impact", mode: "deterministic", evidenceStatus,
        summaryAr: evidenceStatus === "demo" ? "مقارنة توضيحية بين إصدارات تجريبية."
          : evidenceStatus === "official-evidence" ? "مقارنة بين إصدارين موثقين. تاريخ النفاذ وأولوية التطبيق يتطلبان أدلة مستقلة."
            : "مقارنة بين سجلات إصدارات تحتاج إلى تحقق.",
        before: before.document, after: after.document, changes, impacts,
      });
    },
    async registerConflict(input: z.input<typeof registrationSchema>) {
      const principal = await authorize("governance:review");
      const { analysis, clauseIds } = registrationSchema.parse(input);
      const [first, second] = [...clauseIds].sort();
      const relationship = analysis.relationships.find((item) =>
        item.kind === "conflicting" && item.clauseIds.includes(first) && item.clauseIds.includes(second));
      const parcel = analysis.site.outcome === "match" ? analysis.site.matches[0] : undefined;
      const a = analysis.clauses.find(({ id }) => id === first);
      const b = analysis.clauses.find(({ id }) => id === second);
      const official = relationship?.status === "verified" &&
        analysis.applicableClauseIds?.includes(first) && analysis.applicableClauseIds?.includes(second);
      if (!parcel || !a || !b || (!official && relationship?.status !== "demo")) {
        throw new Error("Site-level conflict evidence is insufficient");
      }
      const evidenceStatus = official ? "official-candidate" : "demo";
      const id = createHash("sha256").update(JSON.stringify([evidenceStatus, parcel.id, analysis.intendedUse, first, second])).digest("hex");
      const previous = cases.get(id);
      if (previous) return caseSchema.parse(previous);
      const record = caseSchema.parse({
        id, parcelId: parcel.id, clauses: [a, b], evidenceStatus, state: "open",
        documents: analysis.documents.filter(({ id, edition }) =>
          [a, b].some(({ source }) => id === source.documentId && edition.id === source.editionId)),
        history: [{ action: "registered", actorId: principal.id }],
      });
      cases.set(id, record);
      return caseSchema.parse(record);
    },
    async escalate(input: z.input<typeof escalationSchema>) {
      const principal = await authorize("governance:review");
      if (!principal.permissions.includes("governance:escalate")) throw new Error("Governance access denied");
      const { caseId, reason } = escalationSchema.parse(input);
      const record = cases.get(caseId);
      if (!record) throw new Error("Conflict case unavailable");
      if (record.state === "escalated") return caseSchema.parse(record);
      const escalated = caseSchema.parse({ ...record, state: "escalated",
        history: [...record.history, { action: "escalated", actorId: principal.id, reason }] });
      cases.set(caseId, escalated);
      return caseSchema.parse(escalated);
    },
    async caseHistory(caseId: string) {
      await authorize("governance:review");
      const record = cases.get(identifierSchema.parse(caseId));
      if (!record) throw new Error("Conflict case unavailable");
      return caseSchema.parse(record);
    },
  };
}

export const regulatoryGovernanceAgent = createRegulatoryGovernanceAgent();
