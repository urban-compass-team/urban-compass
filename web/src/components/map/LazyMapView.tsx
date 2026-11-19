"use client";

import dynamic from "next/dynamic";
import { ar } from "@/content/ar";

/** MapLibre needs `window` and WebGL, so the map is only ever rendered in the browser. */
export const LazyMapView = dynamic(() => import("./MapView"), {
  ssr: false,
  loading: () => (
    <div className="grid size-full place-items-center bg-surface">
      <p className="text-sm font-medium text-ink-muted">{ar.mapLoading}</p>
    </div>
  ),
});
