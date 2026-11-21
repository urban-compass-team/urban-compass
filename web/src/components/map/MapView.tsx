"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import type { MultiPolygon, Polygon } from "geojson";
import { Map as MapLibreMap, Marker, NavigationControl, setWorkerUrl } from "maplibre-gl";
import { useEffect, useRef, useState } from "react";
import { ar } from "@/content/ar";
import { toSelectedLocation, type LngLatInput, type SelectedLocation } from "@/lib/coordinates";
import { BASEMAP_STYLE_URL, INITIAL_ZOOM, RIYADH_CENTER } from "@/lib/map-config";
import type { Parcel } from "@/lib/site-resolution";

export type MapViewProps = {
  selected: SelectedLocation | null;
  onSelect: (location: SelectedLocation) => void;
  center?: [number, number];
  zoom?: number;
  parcels?: readonly Parcel[];
  boundary?: Polygon | MultiPolygon | null;
  activeParcel?: Parcel | null;
  focusParcel?: boolean;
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
export default function MapView({
  selected, onSelect, center = RIYADH_CENTER, zoom = INITIAL_ZOOM,
  parcels, boundary, activeParcel, focusParcel,
}: MapViewProps) {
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
        center,
        zoom,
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

    const siteMarkers: Marker[] = [];
    let loaded = false;
    map.addControl(new NavigationControl({ showCompass: false }), "top-left");
    map.on("load", () => {
      loaded = true;
      if (boundary) {
        map.addSource("irqah-boundary", { type: "geojson", data: boundary });
        map.addLayer({ id: "irqah-boundary", type: "line", source: "irqah-boundary",
          paint: { "line-color": "#255645", "line-width": 2, "line-dasharray": [3, 2] } });
      }
      if (parcels) {
        map.addSource("land-parcels", { type: "geojson", data: {
          type: "FeatureCollection",
          features: parcels.flatMap(({ id, status, geometry }) => geometry ? [{
            type: "Feature" as const, geometry, properties: { id, status },
          }] : []),
        } });
        map.addLayer({ id: "land-parcels", type: "fill", source: "land-parcels",
          paint: { "fill-color": ["case", ["==", ["get", "status"], "demo"], "#b7791f", "#2f6b55"],
            "fill-opacity": 0.45, "fill-outline-color": "#255645" } });
        map.addLayer({ id: "active-parcel", type: "line", source: "land-parcels",
          filter: ["==", ["get", "id"], ""],
          paint: { "line-color": "#1b3f33", "line-width": 4 } });
      }
      for (const parcel of parcels ?? []) {
        if (parcel.geometry || !parcel.referencePoint) continue;
        const { longitude, latitude } = parcel.referencePoint;
        const button = document.createElement("button");
        button.type = "button";
        button.className = "rounded-full border-2 border-white bg-brand-700 px-3 py-1 font-bold text-white shadow";
        button.textContent = parcel.parcelNumber;
        button.setAttribute("aria-label", "اختيار القطعة " + parcel.parcelNumber);
        button.addEventListener("click", (event) => {
          event.stopPropagation();
          onSelectRef.current(toSelectedLocation({ lng: longitude, lat: latitude }));
        });
        siteMarkers.push(new Marker({ element: button }).setLngLat([longitude, latitude]).addTo(map));
      }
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
      for (const siteMarker of siteMarkers) siteMarker.remove();
      map.remove();
    };
  }, [attempt, boundary, center, parcels, zoom]);

  useEffect(() => {
    const map = mapRef.current;
    if (status !== "ready" || !parcels || !map) return;
    map.setFilter("active-parcel", ["==", ["get", "id"], activeParcel?.id ?? ""]);
    if (!activeParcel || !focusParcel) return;

    const geometry = activeParcel.geometry;
    if (!geometry) {
      const point = activeParcel.referencePoint;
      if (point) map.easeTo({ center: [point.longitude, point.latitude], zoom: 17 });
      return;
    }
    const polygons = geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
    const bounds: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const polygon of polygons) {
      for (const [lon, lat] of polygon[0] ?? []) {
        bounds[0] = Math.min(bounds[0], lon);
        bounds[1] = Math.min(bounds[1], lat);
        bounds[2] = Math.max(bounds[2], lon);
        bounds[3] = Math.max(bounds[3], lat);
      }
    }
    if (bounds.every(Number.isFinite)) map.fitBounds(bounds, { padding: 36, maxZoom: 17 });
  }, [activeParcel, focusParcel, parcels, status]);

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
