"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import type { MultiPolygon, Polygon } from "geojson";
import { Map as MapLibreMap, Marker, NavigationControl, setWorkerUrl, type GeoJSONSource } from "maplibre-gl";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ar } from "@/content/ar";
import { toSelectedLocation, type LngLatInput, type SelectedLocation } from "@/lib/coordinates";
import type { RegionFeatureCollection } from "@/lib/layers/spatial";
import { BASEMAP_STYLE_URL, INITIAL_ZOOM, RIYADH_CENTER } from "@/lib/map-config";
import type { Parcel } from "@/lib/site-resolution";
import { authorityHitsAt, syncAuthorityRegions } from "./authorityRegionsLayer";
import { AuthorityTooltip, type HoverState } from "./AuthorityTooltip";
import { createVillaLayer, VILLA_LAYER_ID } from "./villaModelLayer";

/** Synthetic layers for the public demo. Everything here is labelled DEMO upstream. */
export type DemoOverlay = {
  scopes: { id: string; color: string; geometry: Polygon }[];
  /** The primary parcel (anchor of the villa model). */
  parcel: { id: string; geometry: Polygon };
  parcelSelected: boolean;
  /** Every parcel to draw (default: the primary one only). */
  parcels?: { id: string; geometry: Polygon }[];
  /** Which parcel is highlighted (default: the primary one when `parcelSelected`). */
  selectedParcelId?: string | null;
  /** Illustrative buildable volume; null hides the 3D layer. */
  envelope: { geometry: Polygon; heightM: number } | null;
  /** Track 5's DEMO villa model, rendered inside the envelope. */
  villaVisible: boolean;
};

/** Mean of a ring's distinct vertices; good enough to centre a demo model. */
function ringCentroid(geometry: Polygon): [number, number] {
  const ring = geometry.coordinates[0].slice(0, -1);
  const [sumX, sumY] = ring.reduce(([x, y], [lng, lat]) => [x + lng, y + lat], [0, 0]);
  return [sumX / ring.length, sumY / ring.length];
}

/** Imperative camera command; a new object reference triggers one easeTo. */
export type ViewCommand = { center: [number, number]; zoom: number; pitch?: number };

export type MapViewProps = {
  selected: SelectedLocation | null;
  onSelect: (location: SelectedLocation) => void;
  /** Public demo (`/`): synthetic scopes, parcel and 3D envelope. */
  overlay?: DemoOverlay;
  view?: ViewCommand | null;
  /** Irqah case (`/irqah`): municipal parcels and the district boundary. */
  center?: [number, number];
  zoom?: number;
  parcels?: readonly Parcel[];
  boundary?: Polygon | MultiPolygon | null;
  activeParcel?: Parcel | null;
  focusParcel?: boolean;
  /** Authority layers (hand-drawn, approximate). Hovering names the authorities under the cursor. */
  authorityRegions?: RegionFeatureCollection | null;
  /** A card pinned to the map just below a coordinate (MapLibre order: [lng, lat]); it moves with the map. */
  card?: { lngLat: [number, number]; content: ReactNode } | null;
};

type MapStatus = "loading" | "ready" | "error";

const MARKER_COLOR = "#2f6b55";
const PARCEL_COLOR = "#1d4ed8";

// MapLibre 6 derives its worker URL from its own module URL, which does not
// survive bundling. Let the bundler emit the (self-contained) worker as an asset.
setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href);

const emptyCollection = { type: "FeatureCollection", features: [] } as const;

function polygonFeature(geometry: Polygon, properties: Record<string, unknown> = {}) {
  return { type: "Feature", geometry, properties } as const;
}

/**
 * Interactive MapLibre basemap. Browser-only: load it through `LazyMapView`.
 * A click reports a coordinate only, never a parcel or zoning record.
 */
export default function MapView({
  selected, onSelect, overlay, view, center = RIYADH_CENTER, zoom = INITIAL_ZOOM,
  parcels, boundary, activeParcel, focusParcel, authorityRegions, card,
}: MapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markerRef = useRef<Marker | null>(null);
  const onSelectRef = useRef(onSelect);
  const villaVisibleRef = useRef(false);
  const [status, setStatus] = useState<MapStatus>("loading");
  const [tileWarning, setTileWarning] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [hover, setHover] = useState<{ state: HoverState; width: number }>({ state: null, width: 0 });
  // Host element for the pinned card. Events inside it must not reach the map,
  // or a click on the card would select a new point underneath it.
  const [cardHost] = useState(() => {
    const host = document.createElement("div");
    for (const type of ["click", "dblclick", "mousedown", "pointerdown", "touchstart", "wheel", "contextmenu"]) {
      host.addEventListener(type, (event) => event.stopPropagation());
    }
    return host;
  });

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

  // Demo overlay: synthetic scopes, parcel, and the illustrative 3D envelope.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || status !== "ready" || !overlay) return;

    const scopeData = {
      type: "FeatureCollection",
      features: overlay.scopes.map(({ id, color, geometry }) =>
        polygonFeature(geometry, { id, color }),
      ),
    };
    const parcelData = {
      type: "FeatureCollection",
      features: (overlay.parcels ?? [overlay.parcel]).map(({ id, geometry }) => polygonFeature(geometry, { id })),
    };
    const selectedId = overlay.selectedParcelId ?? (overlay.parcelSelected ? overlay.parcel.id : null);
    const whenSelected = (selected: number, other: number) => ["case", ["==", ["get", "id"], selectedId ?? ""], selected, other];
    const envelopeData = overlay.envelope
      ? polygonFeature(overlay.envelope.geometry, { heightM: overlay.envelope.heightM })
      : emptyCollection;

    if (!map.getSource("demo-scopes")) {
      map.addSource("demo-scopes", { type: "geojson", data: scopeData } as never);
      map.addSource("demo-parcel", { type: "geojson", data: parcelData } as never);
      map.addSource("demo-envelope", { type: "geojson", data: envelopeData } as never);
      map.addLayer({
        id: "demo-scopes-fill",
        type: "fill",
        source: "demo-scopes",
        paint: { "fill-color": ["get", "color"], "fill-opacity": 0.16 },
      } as never);
      map.addLayer({
        id: "demo-scopes-outline",
        type: "line",
        source: "demo-scopes",
        paint: { "line-color": ["get", "color"], "line-width": 2, "line-dasharray": [2, 2] },
      } as never);
      map.addLayer({
        id: "demo-parcel-fill",
        type: "fill",
        source: "demo-parcel",
        paint: { "fill-color": PARCEL_COLOR, "fill-opacity": 0.3 },
      } as never);
      map.addLayer({
        id: "demo-parcel-outline",
        type: "line",
        source: "demo-parcel",
        paint: { "line-color": PARCEL_COLOR, "line-width": 2.5 },
      } as never);
      map.addLayer({
        id: "demo-envelope-extrusion",
        type: "fill-extrusion",
        source: "demo-envelope",
        paint: {
          "fill-extrusion-color": PARCEL_COLOR,
          "fill-extrusion-height": ["get", "heightM"],
          "fill-extrusion-opacity": 0.65,
        },
      } as never);
    } else {
      (map.getSource("demo-scopes") as GeoJSONSource).setData(scopeData as never);
      (map.getSource("demo-parcel") as GeoJSONSource).setData(parcelData as never);
      (map.getSource("demo-envelope") as GeoJSONSource).setData(envelopeData as never);
    }
    map.setPaintProperty("demo-parcel-fill", "fill-opacity", whenSelected(0.45, 0.3) as never);
    map.setPaintProperty("demo-parcel-outline", "line-width", whenSelected(4, 2.5) as never);

    // Track 5 villa: added once; its render loop reads the visibility ref, and
    // the envelope goes translucent so the model shows inside the legal volume.
    villaVisibleRef.current = overlay.villaVisible;
    if (!map.getLayer(VILLA_LAYER_ID)) {
      map.addLayer(createVillaLayer(ringCentroid(overlay.parcel.geometry), () => villaVisibleRef.current));
    }
    map.setPaintProperty(
      "demo-envelope-extrusion",
      "fill-extrusion-opacity",
      overlay.villaVisible ? 0.18 : 0.65,
    );
    map.triggerRepaint();
  }, [overlay, status, attempt]);

  // Authority layers: one source, data-driven colours, drawn under the demo layers.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || status !== "ready" || !authorityRegions) return;
    syncAuthorityRegions(map, authorityRegions, "demo-scopes-fill");
  }, [authorityRegions, status, attempt]);

  // Hover (and tap, on touch screens) names the authorities under the pointer.
  const hasAuthorityRegions = Boolean(authorityRegions);
  useEffect(() => {
    const map = mapRef.current;
    if (!map || status !== "ready" || !hasAuthorityRegions) return;
    let frame = 0;
    const show = (event: { point: { x: number; y: number } }) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const hits = authorityHitsAt(map, event.point);
        map.getCanvas().style.cursor = hits.length > 0 ? "help" : "";
        setHover({ state: hits.length > 0 ? { ...event.point, hits } : null, width: map.getContainer().clientWidth });
      });
    };
    const hide = () => {
      cancelAnimationFrame(frame);
      map.getCanvas().style.cursor = "";
      setHover({ state: null, width: 0 });
    };
    map.on("mousemove", show);
    map.on("click", show);
    map.on("mouseout", hide);
    map.on("movestart", hide);
    return () => {
      cancelAnimationFrame(frame);
      map.off("mousemove", show);
      map.off("click", show);
      map.off("mouseout", hide);
      map.off("movestart", hide);
    };
  }, [hasAuthorityRegions, status, attempt]);

  // Camera commands from the demo UI (fly to the parcel, tilt for 3D, …).
  useEffect(() => {
    const map = mapRef.current;
    if (!map || status !== "ready" || !view) return;
    map.easeTo({ center: view.center, zoom: view.zoom, pitch: view.pitch ?? 0, duration: 900 });
  }, [view, status]);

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

  // Pin the card below its coordinate; `anchor: "top"` hangs it under the point.
  const cardLng = card?.lngLat[0];
  const cardLat = card?.lngLat[1];
  useEffect(() => {
    const map = mapRef.current;
    if (!map || status !== "ready" || cardLng === undefined || cardLat === undefined) return;
    const marker = new Marker({ element: cardHost, anchor: "top", offset: [0, 10] }).setLngLat([cardLng, cardLat]).addTo(map);
    return () => {
      marker.remove();
    };
  }, [cardHost, cardLng, cardLat, status, attempt]);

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

      {status === "ready" && <AuthorityTooltip hover={hover.state} width={hover.width} />}
      {card && createPortal(card.content, cardHost)}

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
