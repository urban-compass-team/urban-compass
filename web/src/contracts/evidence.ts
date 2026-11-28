import { z } from "zod";

export const identifierSchema = z.string().refine((value) => value.trim().length > 0);
export const statusSchema = z.enum(["verified", "partial", "unknown", "conflicting", "demo"]);
export type Status = z.infer<typeof statusSchema>;

export const provenanceSchema = z.strictObject({
  label: identifierSchema,
  kind: z.enum(["official", "demo", "unknown"]),
  url: z.url({ protocol: /^https?$/ }).optional(),
  disclosure: z.enum(["public", "restricted", "unknown"]),
}).refine((source) => source.kind !== "official" || source.url !== undefined);
export type Provenance = z.infer<typeof provenanceSchema>;

export function evidenceSupports(status: Status, source: Provenance | null): boolean {
  if (source?.kind === "demo") return status === "demo" || status === "unknown";
  if (status === "verified") return source?.kind === "official";
  if (status === "demo") return false;
  return true;
}

export const verificationSchema = z.strictObject({
  parcelIdentity: statusSchema,
  documentEdition: statusSchema,
  clauseCitation: statusSchema,
  geographicApplicability: statusSchema,
  clauseApplicability: statusSchema.optional(),
});
export type Verification = z.infer<typeof verificationSchema>;

export function summarizeVerification(dimensions: Verification): Status {
  const statuses = Object.values(dimensions);
  if (statuses.includes("conflicting")) return "conflicting";
  if (statuses.includes("demo")) return "demo";
  if (statuses.includes("unknown")) return "unknown";
  if (statuses.includes("partial")) return "partial";
  return "verified";
}
