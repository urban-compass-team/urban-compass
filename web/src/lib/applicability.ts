import GeometryFactory from "jsts/org/locationtech/jts/geom/GeometryFactory.js";
import type Geometry from "jsts/org/locationtech/jts/geom/Geometry.js";
import type IntersectionMatrix from "jsts/org/locationtech/jts/geom/IntersectionMatrix.js";
import GeoJSONReader from "jsts/org/locationtech/jts/io/GeoJSONReader.js";
import RelateOp from "jsts/org/locationtech/jts/operation/relate/RelateOp.js";
import IsValidOp from "jsts/org/locationtech/jts/operation/valid/IsValidOp.js";
import {
  parcelGeometrySchema,
  type ApplicabilityResult,
  type CoverageArea,
  type ParcelEvidence,
} from "../contracts";

const reader = new GeoJSONReader(new GeometryFactory());

function readGeometry(input: ParcelEvidence["geometry"]): Geometry | null {
  const parsed = parcelGeometrySchema.safeParse(input);
  if (!parsed.success) return null;
  const geometry = parsed.data;
  const polygons = geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
  // These are local WGS84 polygons. Longitude wrapping requires a different topology model.
  if (polygons.some((polygon) => polygon.some((ring) => ring.some(([lon, lat], index) =>
    Math.abs(lat) === 90 || (index > 0 && Math.abs(lon - ring[index - 1][0]) >= 180))))) {
    return null;
  }
  const shape: Geometry = reader.read(geometry);
  return IsValidOp.isValid(shape) && shape.getArea() > 0 ? shape : null;
}

function assess(parcel: ParcelEvidence, coverageArea: CoverageArea, parcelShape: Geometry | null): ApplicabilityResult {
  const base = {
    parcelId: parcel.id,
    ...coverageArea.source,
    coverageAreaId: coverageArea.id,
    provenance: coverageArea.provenance,
    parcelProvenance: parcel.provenance,
  };
  const missingEvidence: string[] = [];
  const demo = coverageArea.status === "demo" || parcel.identityStatus === "demo" ||
    coverageArea.provenance?.kind === "demo" || parcel.provenance?.kind === "demo";
  const conflicting = coverageArea.status === "conflicting" || parcel.identityStatus === "conflicting";
  const unknown = (): ApplicabilityResult => ({
    ...base, spatial: "unknown", method: "none",
    status: demo ? "demo" : conflicting ? "conflicting" : "unknown", missingEvidence,
  });

  const scopeShape = safelyRead(coverageArea.geometry);
  if (!parcelShape) missingEvidence.push(parcel.geometry ? "Parcel geometry is invalid or unsupported." : "Parcel polygon is missing.");
  if (!scopeShape) missingEvidence.push(coverageArea.geometry ? "Coverage geometry is invalid or unsupported." : "Guide coverage polygon is missing.");
  if (parcel.identityStatus !== "verified" || parcel.provenance?.kind !== "official") {
    missingEvidence.push("Verified parcel identity and boundary provenance are required.");
  }
  if (coverageArea.status !== "verified" || coverageArea.provenance?.kind !== "official") {
    missingEvidence.push("Verified geographic coverage evidence is required.");
  }
  if (conflicting) missingEvidence.push("Resolve contradictory parcel or guide coverage evidence.");
  if (!parcelShape || !scopeShape || conflicting ||
      (!demo && (parcel.identityStatus === "unknown" || coverageArea.status === "unknown" ||
        parcel.provenance?.kind !== "official" || coverageArea.provenance?.kind !== "official"))) {
    return unknown();
  }

  try {
    const relation: IntersectionMatrix = RelateOp.relate(parcelShape, scopeShape);
    // DE-9IM: two polygon interiors must intersect in an area (dimension 2).
    const spatial = !relation.matches("2********") ? "outside" : relation.isCoveredBy() ? "inside" : "partial";
    const status = demo ? "demo" : missingEvidence.length ? "partial" : "verified";
    return { ...base, spatial, method: "polygon-test", status, missingEvidence };
  } catch {
    missingEvidence.push("The supplied boundaries could not be compared reliably.");
    return unknown();
  }
}

function safelyRead(input: ParcelEvidence["geometry"]): Geometry | null {
  try {
    return readGeometry(input);
  } catch {
    return null;
  }
}

export function checkApplicability(parcel: ParcelEvidence, coverageArea: CoverageArea): ApplicabilityResult {
  return assess(parcel, coverageArea, safelyRead(parcel.geometry));
}

/** Retain uncertain scopes for review. Only verified geographic exclusions remove a candidate. */
export function findCandidateGuides(parcel: ParcelEvidence, coverageAreas: readonly CoverageArea[]): CoverageArea[] {
  const parcelShape = safelyRead(parcel.geometry);
  return coverageAreas.filter((coverageArea) => {
    const result = assess(parcel, coverageArea, parcelShape);
    return result.spatial !== "outside" || result.status !== "verified";
  });
}
