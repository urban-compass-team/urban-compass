import type { MultiPolygon, Polygon } from "geojson";
import type { Parcel } from "@/lib/site-resolution";

export const IRQAH_CENTER: [number, number] = [46.58261, 24.68415];
export const IRQAH_ZOOM = 14;

type IrqahDataset = {
  boundary: Polygon | MultiPolygon | null;
  parcels: Parcel[];
};

const reference = {
  label: "نموذج بوصلة العمران المرجعي",
  url: "https://claude.ai/artifact/2P5UHYADEAB7S46uN9LQj4",
};

// Replace the demo records with the Track 2 dataset when it is available.
// Both polygons are synthetic map overlays and do not locate the real plots.
export const irqahDataset: IrqahDataset = {
  boundary: null,
  parcels: [
    {
      id: "demo-3164-193", planNumber: "3164", parcelNumber: "193", status: "demo",
      areaM2: 1050.01, landUse: "سكني", source: reference,
      geometry: { type: "Polygon", coordinates: [[
        [46.5822, 24.6841], [46.5826, 24.6841], [46.5826, 24.68445],
        [46.5822, 24.68445], [46.5822, 24.6841],
      ]] },
    },
    {
      id: "demo-0001-002", planNumber: "0001", parcelNumber: "002", status: "demo",
      areaM2: null, landUse: null, source: { label: "بيانات اختبار الواجهة" },
      geometry: { type: "Polygon", coordinates: [[
        [46.5826, 24.6841], [46.583, 24.6841], [46.583, 24.68445],
        [46.5826, 24.68445], [46.5826, 24.6841],
      ]] },
    },
  ],
};
