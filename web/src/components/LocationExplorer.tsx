"use client";

import { useState } from "react";
import type { SelectedLocation } from "@/lib/coordinates";
import { resolveSite, type Parcel, type SiteResolution } from "@/lib/site-resolution";
import { irqahDataset, IRQAH_CENTER, IRQAH_ZOOM } from "@/data/irqah";
import { LocationPanel } from "./LocationPanel";
import { ParcelPanel } from "./ParcelPanel";
import { LazyMapView } from "./map/LazyMapView";

export function LocationExplorer() {
  const [selected, setSelected] = useState<SelectedLocation | null>(null);
  const [result, setResult] = useState<SiteResolution | null>(null);
  const [chosen, setChosen] = useState<Parcel | null>(null);
  const parcel = chosen ?? (result?.outcome === "match" ? result.matches[0] : null);

  function selectPoint(location: SelectedLocation) {
    setSelected(location);
    setChosen(null);
    setResult(resolveSite({ kind: "point", lat: location.latitude, lon: location.longitude }, irqahDataset.parcels));
  }

  function search(planNumber: string, parcelNumber: string) {
    setSelected(null);
    setChosen(null);
    setResult(resolveSite({ kind: "plan-parcel", planNumber, parcelNumber }, irqahDataset.parcels));
  }

  return (
    <div className="flex min-h-[calc(100dvh-3.5rem)] flex-col-reverse md:h-[calc(100dvh-3.5rem)] md:flex-row">
      <aside className="shrink-0 border-t border-line md:h-full md:w-96 md:overflow-y-auto md:border-t-0 md:border-e">
        <ParcelPanel result={result} parcel={parcel} hasDemo={irqahDataset.parcels.some((entry) => entry.status === "demo")}
          onSearch={search} onChoose={setChosen} />
        {selected && !parcel && <LocationPanel location={selected} />}
      </aside>
      <main className="h-[48dvh] min-h-64 md:h-full md:flex-1">
        <LazyMapView selected={selected} onSelect={selectPoint} center={IRQAH_CENTER} zoom={IRQAH_ZOOM}
          parcels={irqahDataset.parcels} boundary={irqahDataset.boundary} activeParcel={parcel}
          focusParcel={result?.query.kind === "plan-parcel" || chosen !== null} />
      </main>
    </div>
  );
}
