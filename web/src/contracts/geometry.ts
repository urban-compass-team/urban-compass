import { z } from "zod";
import { evidenceSupports, identifierSchema, provenanceSchema, statusSchema } from "./evidence";

export const longitudeSchema = z.number().min(-180).max(180);
export const latitudeSchema = z.number().min(-90).max(90);
const position = z.union([
  z.tuple([longitudeSchema, latitudeSchema]),
  z.tuple([longitudeSchema, latitudeSchema, z.number()]),
]);
const ring = z.array(position).min(4).refine((points) => {
  const first = points[0];
  const last = points[points.length - 1];
  return first !== undefined && last !== undefined && first.length === last.length && first.every((value, index) => value === last[index]) &&
    new Set(points.slice(0, -1).map(([lon, lat]) => `${lon},${lat}`)).size >= 3 &&
    points.slice(1).every(([lon, lat], index) => lon !== points[index][0] || lat !== points[index][1]);
}, "A ring must be closed and contain at least three distinct positions");
export const polygonSchema = z.strictObject({
  type: z.literal("Polygon"),
  coordinates: z.array(ring).min(1),
});
export const parcelGeometrySchema = z.discriminatedUnion("type", [
  polygonSchema,
  z.strictObject({ type: z.literal("MultiPolygon"), coordinates: z.array(polygonSchema.shape.coordinates).min(1) }),
]);
export const edgeRoleSchema = z.enum(["front", "side", "rear"]);
export const edgeIndexSchema = z.int().nonnegative();

export const geometryConstraintSchema = z.strictObject({
  id: identifierSchema,
  clauseId: identifierSchema,
  kind: z.enum(["setback", "max_height", "coverage"]),
  value: z.number().nonnegative(),
  unit: z.enum(["m", "percent"]),
  edgeRole: edgeRoleSchema.nullable(),
  streetNameAr: identifierSchema.nullable(),
  conditions: z.array(identifierSchema),
  status: statusSchema,
  provenance: provenanceSchema.nullable(),
}).refine(({ kind, unit, value, status, provenance }) =>
  (kind === "coverage" ? unit === "percent" && value <= 100 : unit === "m") &&
  evidenceSupports(status, provenance));

const designSource = z.enum(["user", "demo"]);
const setbackSource = z.union([designSource, z.strictObject({ clauseId: identifierSchema })]);
export const geometryInputsSchema = z.strictObject({
  parcelId: identifierSchema,
  parcel: polygonSchema,
  polygonIndex: edgeIndexSchema.default(0),
  floors: z.int().positive(),
  floorHeightM: z.number().positive(),
  buildingCount: z.int().positive(),
  sources: z.strictObject({
    parcel: z.enum(["parcel-evidence", "user", "demo"]),
    floors: designSource,
    floorHeightM: designSource,
    buildingCount: designSource,
  }),
  setbacks: z.array(z.strictObject({
    edge: edgeIndexSchema,
    metres: z.number().nonnegative(),
    source: setbackSource,
  })),
}).refine(({ parcel, setbacks, sources }) => {
  const edgeCount = (parcel.coordinates[0]?.length ?? 0) - 1;
  return new Set(setbacks.map(({ edge }) => edge)).size === setbacks.length &&
    setbacks.every(({ edge, source }) =>
      edge < edgeCount && (typeof source === "string" || sources.parcel === "parcel-evidence"));
}, { path: ["setbacks"], message: "Setbacks require unique exterior edges and cited values require parcel evidence" });

export type ParcelGeometry = z.infer<typeof parcelGeometrySchema>;
export type GeometryConstraint = z.infer<typeof geometryConstraintSchema>;
export type GeometryInputs = z.infer<typeof geometryInputsSchema>;
