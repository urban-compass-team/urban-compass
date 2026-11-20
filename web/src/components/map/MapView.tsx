"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { Map as MapLibreMap, Marker, NavigationControl, setWorkerUrl } from "maplibre-gl";
import { useEffect, useRef, useState } from "react";
import { ar } from "@/content/ar";
import { toSelectedLocation, type LngLatInput, type SelectedLocation } from "@/lib/coordinates";
import { BASEMAP_STYLE_URL, INITIAL_ZOOM, RIYADH_CENTER } from "@/lib/map-config";

export type MapViewProps = {
  selected: SelectedLocation | null;
  onSelect: (location: SelectedLocation) => void;
};

type MapStatus = "loading" | "ready" | "error";

const MARKER_COLOR = "#2f6b55";

// MapLibre 6 derives its worker URL from its own module URL, which does not
// survive bundling. Let the bundler emit the (self-contained) worker as an asset.
setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href);

/**
 * Interactive MapLibre basemap. Browser-only: load it through `LazyMapView`.
 * A click reports a coordinate only, never a parcel or zoning record.
 */
export default function MapView({ selected, onSelect }: MapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markerRef = useRef<Marker | null>(null);
  const onSelectRef = useRef(onSelect);
  const [status, setStatus] = useState<MapStatus>("loading");
  const [tileWarning, setTileWarning] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  // Create (and on retry, re-create) the map.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let map: MapLibreMap;
    try {
      map = new MapLibreMap({
        container,
        style: BASEMAP_STYLE_URL,
        center: RIYADH_CENTER,
        zoom: INITIAL_ZOOM,
        attributionControl: { compact: false },
      });
    } catch {
      // e.g. WebGL is unavailable. Report it asynchronously, like MapLibre's own error events.
      let cancelled = false;
      queueMicrotask(() => {
        if (!cancelled) setStatus("error");
      });
      return () => {
        cancelled = true;
      };
    }

    let loaded = false;
    map.addControl(new NavigationControl({ showCompass: false }), "top-left");
    map.on("load", () => {
      loaded = true;
      setStatus("ready");
    });
    map.on("error", () => {
      // Before the first load, the style or basemap is unusable; afterwards, only some tiles failed.
      if (loaded) setTileWarning(true);
      else setStatus("error");
    });
    map.on("click", (event: { lngLat: LngLatInput }) => {
      try {
        onSelectRef.current(toSelectedLocation(event.lngLat));
      } catch {
        // Ignore positions that are not valid geographic coordinates.
      }
    });
    mapRef.current = map;

    return () => {
      markerRef.current = null;
      mapRef.current = null;
      map.remove();
    };
  }, [attempt]);

  // Keep a single marker at the selected coordinate. MapLibre order is [lng, lat].
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (!selected) {
      markerRef.current?.remove();
      markerRef.current = null;
      return;
    }
    const lngLat: [number, number] = [selected.longitude, selected.latitude];
    if (markerRef.current) {
      markerRef.current.setLngLat(lngLat);
    } else {
      markerRef.current = new Marker({ color: MARKER_COLOR }).setLngLat(lngLat).addTo(map);
    }
  }, [selected, attempt]);

  const retry = () => {
    setStatus("loading");
    setTileWarning(false);
    setAttempt((value) => value + 1);
  };

  return (
    <div className="relative size-full" role="region" aria-label={ar.mapRegionLabel}>
      {/* MapLibre controls and attribution are laid out left-to-right. MapLibre's CSS
          sets `position: relative` on this element, so size it rather than position it. */}
      <div ref={containerRef} dir="ltr" className="h-full w-full" />

      {status === "loading" && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center bg-surface/80">
          <p className="flex items-center gap-3 rounded-lg bg-white px-4 py-3 text-sm font-medium text-ink shadow-sm ring-1 ring-line">
            <span
              aria-hidden="true"
              className="size-4 animate-spin rounded-full border-2 border-brand-200 border-t-brand-700"
            />
            {ar.mapLoading}
          </p>
        </div>
      )}

      {status === "error" && (
        <div className="absolute inset-0 grid place-items-center bg-surface p-6">
          <div
            role="alert"
            className="flex max-w-sm flex-col items-center gap-3 rounded-xl bg-white p-6 text-center shadow-sm ring-1 ring-line"
          >
            <p className="text-lg font-bold text-ink">{ar.mapErrorTitle}</p>
            <p className="text-sm leading-6 text-ink-muted">{ar.mapErrorBody}</p>
            <button
              type="button"
              onClick={retry}
              className="rounded-lg bg-brand-700 px-4 py-2 text-sm font-medium text-white hover:bg-brand-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700"
            >
              {ar.mapRetry}
            </button>
          </div>
        </div>
      )}

      {status === "ready" && tileWarning && (
        <p
          role="status"
          className="absolute inset-x-3 top-3 mx-auto w-fit rounded-lg bg-warning-50 px-3 py-2 text-sm text-warning-900 shadow-sm ring-1 ring-warning-600/40"
        >
          {ar.mapTileWarning}
        </p>
      )}
    </div>
  );
}
