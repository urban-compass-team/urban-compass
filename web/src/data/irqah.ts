import type { MultiPolygon, Polygon } from "geojson";
import type { Parcel } from "@/lib/site-resolution";

import evidence from "./fixtures/parcel-001.json";

export const IRQAH_CENTER: [number, number] = [evidence.referencePoint.longitude, evidence.referencePoint.latitude];
export const IRQAH_ZOOM = 14;

type IrqahDataset = {
  boundary: Polygon | MultiPolygon | null;
  parcels: Parcel[];
};

export const irqahDataset: IrqahDataset = {
  boundary: null,
  parcels: [
    {
      id: evidence.id, planNumber: evidence.planNumber, parcelNumber: evidence.parcelNumber,
      status: "partial", areaM2: evidence.areaM2, landUse: evidence.landUse.valueAr,
      source: evidence.source, geometry: null, referencePoint: evidence.referencePoint,
      buildingSystem: { code: evidence.classification.value, status: evidence.classification.status as "verified" },
    },
    {
      id: "demo-0001-001", planNumber: "0001", parcelNumber: "001", status: "demo",
      areaM2: null, landUse: null, source: { label: "بيانات اختبار الواجهة" },
      geometry: { type: "Polygon", coordinates: [[
        [46.5822, 24.6841], [46.5826, 24.6841], [46.5826, 24.68445],
        [46.5822, 24.68445], [46.5822, 24.6841],
      ]] },
    },
    {
      id: "demo-0001-002", planNumber: "0001", parcelNumber: "002", status: "demo",
      areaM2: null, landUse: null, source: { label: "بيانات اختبار الواجهة" },
      // ASSUMED for illustration only, so the apartment-building pattern (a T4.1
      // development type) can be tried. No record links this shape to T4.1.
      buildingSystem: { code: "T4.1", status: "demo" },
      geometry: { type: "Polygon", coordinates: [[
        [46.5826, 24.6841], [46.583, 24.6841], [46.583, 24.68445],
        [46.5826, 24.68445], [46.5826, 24.6841],
      ]] },
    },
  ],
};
