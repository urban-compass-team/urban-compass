/**
 * Read access to the generated requirements catalog (server-side: the file is
 * ~1.2 MB, so client components must only import types from here).
 *
 * A layer document points at a requirement set through its `registerId`
 * (`RQ-001`…); `SRC-xx` ids point at the official document register instead.
 */
import catalogData from "@/data/requirements/catalog.json";
import { REQUIREMENT_SET_ID, type Requirement, type RequirementSet, type RequirementsCatalog } from "./buildCatalog";

export { REQUIREMENT_SET_ID };
export type { Requirement, RequirementSet };

const catalog = catalogData as unknown as RequirementsCatalog;
const byId = new Map(catalog.sets.map((set) => [set.id, set]));

/** Everything about a set except its records: small enough for lists and point lookups. */
export type RequirementSetSummary = Omit<RequirementSet, "requirements">;

export function summarizeSet({ requirements: _records, ...summary }: RequirementSet): RequirementSetSummary {
  void _records;
  return summary;
}

export function requirementSetSummaries(): RequirementSetSummary[] {
  return catalog.sets.map(summarizeSet);
}

export function requirementSet(id: string): RequirementSet | null {
  return byId.get(id) ?? null;
}

export function isRequirementSetId(registerId: string | null | undefined): registerId is string {
  return typeof registerId === "string" && REQUIREMENT_SET_ID.test(registerId) && byId.has(registerId);
}

/** Records of a set, optionally narrowed to a development type (e.g. "villa"); "all" records always apply. */
export function requirementsOf(id: string, developmentType?: string): Requirement[] {
  const set = byId.get(id);
  if (!set) return [];
  if (!developmentType) return set.requirements;
  return set.requirements.filter(({ appliesTo }) => appliesTo.includes("all") || appliesTo.includes(developmentType));
}
