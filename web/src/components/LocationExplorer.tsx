"use client";

import { useState } from "react";
import type { SelectedLocation } from "@/lib/coordinates";
import { LocationPanel } from "./LocationPanel";
import { LazyMapView } from "./map/LazyMapView";

/**
 * Map + side panel. On desktop the panel sits beside the map (on the right in RTL);
 * on small screens it sits beneath the map.
 */
export function LocationExplorer() {
  const [selected, setSelected] = useState<SelectedLocation | null>(null);

  return (
    <div className="flex h-dvh flex-col-reverse md:flex-row">
      <div className="h-[45dvh] shrink-0 border-t border-line md:h-full md:w-96 md:border-t-0 md:border-e">
        <LocationPanel location={selected} />
      </div>
      <main className="min-h-0 flex-1">
        <LazyMapView selected={selected} onSelect={setSelected} />
      </main>
    </div>
  );
}
