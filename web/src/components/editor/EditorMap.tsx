"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { Map as MapLibreMap, Marker, NavigationControl, setWorkerUrl, type ImageSource } from "maplibre-gl";
import {
  TerraDraw,
  TerraDrawPolygonMode,
  TerraDrawRenderMode,
  TerraDrawSelectMode,
  ValidateNotSelfIntersecting,
  type GeoJSONStoreFeatures,
  type HexColor,
} from "terra-draw";
import { TerraDrawMapLibreGLAdapter } from "terra-draw-maplibre-gl-adapter";
import { useEffect, useRef, useState } from "react";
import { arEditor } from "@/content/arEditor";
import { BASEMAP_STYLE_URL, INITIAL_ZOOM, RIYADH_CENTER } from "@/lib/map-config";
import {
  closeRing,
  cornersCentroid,
  fitImageCorners,
  rotateTowards,
  rotationHandle,
  translateCorners,
  type Position,
  type Ring,
  type ScopeDraft,
} from "@/lib/scopes/scopeDraft";

// Same as MapView: let the bundler emit MapLibre's self-contained worker.
setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href);

export type EditorMode = "browse" | "draw" | "edit" | "align";

/** A local image used only as a tracing guide; corners are [tl, tr, br, bl] lon/lat. */
export type TraceImage = {
  url: string;
  width: number;
  height: number;
  corners: Position[] | null;
  opacity: number;
  visible: boolean;
};

export type EditorMapController = {
  /** Adds drafts; returns the ids Terra Draw rejected (e.g. self-intersecting). */
  addDrafts(drafts: readonly ScopeDraft[]): string[];
  remove(id: string): void;
  setColor(id: string, color: string): void;
  select(id: string): void;
  fitTo(id: string): void;
};

type EditorMapProps = {
  mode: EditorMode;
  initialDrafts: readonly ScopeDraft[];
  image: TraceImage | null;
  controllerRef: { current: EditorMapController | null };
  onGeometry: (rings: { id: string; ring: Ring }[], finishedId?: string) => void;
  onSelect: (id: string | null) => void;
  onImageCorners: (corners: Position[]) => void;
  /** Called once the map and Terra Draw are ready (the controller works from then on). */
  onReady?: () => void;
  /** Pointer position over the map (null when it leaves), for the authority hover tooltip. */
  onPointer?: (pointer: { x: number; y: number; lngLat: Position; width: number } | null) => void;
};

const IMAGE_SOURCE = "trace-image";
const IMAGE_LAYER = "trace-image";
const DRAW_MODE: Record<EditorMode, string> = { browse: "browse", draw: "polygon", edit: "select", align: "browse" };

const scopeColor = (feature: GeoJSONStoreFeatures): HexColor => {
  const color = feature.properties.scopeColor;
  return (typeof color === "string" && /^#[0-9a-f]{6}$/i.test(color) ? color : "#0f766e") as HexColor;
};

const polygonStyles = {
  fillColor: scopeColor,
  outlineColor: scopeColor,
  fillOpacity: 0.22,
  outlineWidth: 2,
};

/** Reject self-intersecting rings once a polygon is closed or edited. */
const noSelfIntersection = (feature: GeoJSONStoreFeatures, { updateType }: { updateType: unknown }) =>
  String(updateType) === "provisional" ? { valid: true } : ValidateNotSelfIntersecting(feature);

function toStoreFeature({ id, ring, properties }: ScopeDraft): GeoJSONStoreFeatures {
  return {
    type: "Feature",
    id,
    geometry: { type: "Polygon", coordinates: [closeRing(ring)] },
    properties: { mode: "polygon", scopeColor: properties.color },
  };
}

function handleElement(label: string, variant: "corner" | "center" | "rotate") {
  const element = document.createElement("button");
  element.type = "button";
  element.setAttribute("aria-label", label);
  element.className = {
    corner: "size-4 cursor-move rounded-full border-2 border-white bg-warning-600 shadow",
    center: "size-6 cursor-move rounded-full border-2 border-white bg-brand-700 shadow",
    rotate: "grid size-7 cursor-grab place-items-center rounded-full border-2 border-white bg-ink text-sm font-bold text-white shadow",
  }[variant];
  if (variant === "rotate") element.textContent = "↻";
  return element;
}

/**
 * Map canvas of the scope editor: MapLibre basemap, Terra Draw for drawing
 * and editing polygons, and an optional local image overlay for tracing.
 * Browser-only (loaded through `LazyScopeEditor`).
 */
export default function EditorMap(props: EditorMapProps) {
  const { mode, image } = props;
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const drawRef = useRef<TerraDraw | null>(null);
  const latest = useRef(props);
  const cornersRef = useRef<Position[] | null>(null);
  const imageUrlRef = useRef<string | null>(null);
  const [ready, setReady] = useState(false);
  const handlesRef = useRef<{ place: (corners: Position[]) => void } | null>(null);
  const draggingRef = useRef(false);

  useEffect(() => {
    latest.current = props;
    cornersRef.current = props.image?.corners ?? null;
  });

  // Create the map and Terra Draw once.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const map = new MapLibreMap({
      container,
      style: BASEMAP_STYLE_URL,
      center: RIYADH_CENTER,
      zoom: INITIAL_ZOOM,
      attributionControl: { compact: false },
    });
    map.addControl(new NavigationControl({ showCompass: false }), "top-left");
    mapRef.current = map;
    let frame = 0;

    map.on("load", () => {
      const draw = new TerraDraw({
        adapter: new TerraDrawMapLibreGLAdapter({ map }),
        idStrategy: {
          isValidId: (id) => typeof id === "string" && id.length > 0,
          getId: () => crypto.randomUUID(),
        },
        modes: [
          new TerraDrawRenderMode({ modeName: "browse", styles: {} }),
          new TerraDrawPolygonMode({ styles: polygonStyles, validation: noSelfIntersection }),
          new TerraDrawSelectMode({
            flags: {
              polygon: {
                feature: {
                  draggable: true,
                  validation: noSelfIntersection,
                  coordinates: { draggable: true, midpoints: true, deletable: true },
                },
              },
            },
          }),
        ],
      });
      draw.start();
      drawRef.current = draw;

      const sync = (finishedId?: string) => {
        const rings = draw.getSnapshot()
          .filter((feature) => feature.geometry.type === "Polygon" && feature.properties.mode === "polygon" &&
            !feature.properties.currentlyDrawing)
          .map((feature) => ({ id: String(feature.id), ring: (feature.geometry.coordinates as Position[][])[0] }));
        latest.current.onGeometry(rings, finishedId);
      };
      draw.on("change", (_ids, type) => {
        if (type === "styling") return;
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => sync());
      });
      draw.on("finish", (id, context) => sync(context.mode === "polygon" ? String(id) : undefined));
      draw.on("select", (id) => latest.current.onSelect(String(id)));
      draw.on("deselect", () => latest.current.onSelect(null));

      latest.current.controllerRef.current = {
        addDrafts(drafts) {
          const results = draw.addFeatures(drafts.map(toStoreFeature));
          sync();
          return results.filter(({ valid }) => !valid).map(({ id }) => String(id));
        },
        remove(id) {
          if (draw.getSnapshotFeature(id)) draw.removeFeatures([id]);
        },
        setColor(id, color) {
          if (draw.getSnapshotFeature(id)) draw.updateFeatureProperties(id, { scopeColor: color });
        },
        select(id) {
          if (draw.getMode() !== "select") draw.setMode("select");
          if (draw.getSnapshotFeature(id)) draw.selectFeature(id);
        },
        fitTo(id) {
          const feature = draw.getSnapshotFeature(id);
          if (!feature || feature.geometry.type !== "Polygon") return;
          const ring = (feature.geometry.coordinates as Position[][])[0];
          const lons = ring.map(([lon]) => lon);
          const lats = ring.map(([, lat]) => lat);
          map.fitBounds([Math.min(...lons), Math.min(...lats), Math.max(...lons), Math.max(...lats)], {
            padding: 48,
            maxZoom: 17,
            duration: 600,
          });
        },
      };

      const rejected = latest.current.controllerRef.current.addDrafts(latest.current.initialDrafts);
      if (rejected.length > 0) sync();
      setReady(true);
      latest.current.onReady?.();
    });

    let pointerFrame = 0;
    map.on("mousemove", (event) => {
      cancelAnimationFrame(pointerFrame);
      pointerFrame = requestAnimationFrame(() => latest.current.onPointer?.({
        x: event.point.x, y: event.point.y, lngLat: [event.lngLat.lng, event.lngLat.lat], width: map.getContainer().clientWidth,
      }));
    });
    const leave = () => {
      cancelAnimationFrame(pointerFrame);
      latest.current.onPointer?.(null);
    };
    map.on("mouseout", leave);
    map.on("movestart", leave);

    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(pointerFrame);
      latest.current.controllerRef.current = null;
      drawRef.current?.stop();
      drawRef.current = null;
      mapRef.current = null;
      map.remove();
    };
  }, []);

  // Editor mode → Terra Draw mode (tracing alignment uses the inert render mode).
  useEffect(() => {
    const draw = drawRef.current;
    if (!ready || !draw) return;
    const target = DRAW_MODE[mode];
    if (draw.getMode() !== target) draw.setMode(target);
  }, [mode, ready]);

  // Tracing image: place it on first use, then keep source, opacity and visibility in sync.
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    if (!image) {
      if (map.getLayer(IMAGE_LAYER)) map.removeLayer(IMAGE_LAYER);
      if (map.getSource(IMAGE_SOURCE)) map.removeSource(IMAGE_SOURCE);
      imageUrlRef.current = null;
      return;
    }
    if (!image.corners) {
      const { clientWidth, clientHeight } = map.getContainer();
      const pixels = fitImageCorners({ width: clientWidth, height: clientHeight }, image, 0.1);
      latest.current.onImageCorners(pixels.map(([x, y]) => {
        const { lng, lat } = map.unproject([x, y]);
        return [lng, lat];
      }));
      return;
    }
    const coordinates = image.corners as [Position, Position, Position, Position];
    const source = map.getSource(IMAGE_SOURCE) as ImageSource | undefined;
    if (!source) {
      map.addSource(IMAGE_SOURCE, { type: "image", url: image.url, coordinates });
      const drawLayer = map.getStyle().layers.find(({ id }) => id.startsWith("td-"))?.id;
      map.addLayer({ id: IMAGE_LAYER, type: "raster", source: IMAGE_SOURCE, paint: { "raster-fade-duration": 0 } }, drawLayer);
    } else if (imageUrlRef.current !== image.url) {
      source.updateImage({ url: image.url, coordinates });
    } else {
      source.setCoordinates(coordinates);
    }
    imageUrlRef.current = image.url;
    map.setPaintProperty(IMAGE_LAYER, "raster-opacity", image.opacity);
    map.setLayoutProperty(IMAGE_LAYER, "visibility", image.visible ? "visible" : "none");
  }, [image, ready]);

  // Alignment handles: four corners, a centre handle that moves the whole
  // image, and a rotation handle beyond the top edge.
  const hasCorners = Boolean(image?.corners);
  useEffect(() => {
    const map = mapRef.current;
    const start = cornersRef.current;
    if (!ready || !map || mode !== "align" || !hasCorners || !start) return;

    const apply = (next: Position[]) => {
      cornersRef.current = next;
      (map.getSource(IMAGE_SOURCE) as ImageSource | undefined)
        ?.setCoordinates(next as [Position, Position, Position, Position]);
    };
    const commit = () => {
      draggingRef.current = false;
      if (cornersRef.current) {
        place(cornersRef.current);
        latest.current.onImageCorners(cornersRef.current);
      }
    };
    const current = () => cornersRef.current ?? start;

    const corners = start.map((position, index) => {
      const marker = new Marker({ element: handleElement(`${arEditor.image.cornerLabel} ${index + 1}`, "corner"), draggable: true })
        .setLngLat(position)
        .addTo(map);
      marker.on("dragstart", () => {
        draggingRef.current = true;
      });
      marker.on("drag", () => {
        const { lng, lat } = marker.getLngLat();
        const next = [...current()];
        next[index] = [lng, lat];
        apply(next);
        center.setLngLat(cornersCentroid(next));
        rotate.setLngLat(rotationHandle(next));
      });
      marker.on("dragend", commit);
      return marker;
    });

    const center = new Marker({ element: handleElement(arEditor.image.centerLabel, "center"), draggable: true })
      .setLngLat(cornersCentroid(start))
      .addTo(map);
    let origin: Position = cornersCentroid(start);
    center.on("dragstart", () => {
      draggingRef.current = true;
      origin = cornersCentroid(current());
    });
    center.on("drag", () => {
      const { lng, lat } = center.getLngLat();
      const next = translateCorners(current(), lng - origin[0], lat - origin[1]);
      origin = [lng, lat];
      apply(next);
      next.forEach((position, index) => corners[index].setLngLat(position));
      rotate.setLngLat(rotationHandle(next));
    });
    center.on("dragend", commit);

    const rotate = new Marker({ element: handleElement(arEditor.image.rotateLabel, "rotate"), draggable: true })
      .setLngLat(rotationHandle(start))
      .addTo(map);
    // The start angle comes from the corners, not the marker: MapLibre 6 has
    // already moved the marker by the time it fires dragstart.
    let rotateFrom: Position[] = start;
    rotate.on("dragstart", () => {
      draggingRef.current = true;
      rotateFrom = current();
    });
    rotate.on("drag", () => {
      const { lng, lat } = rotate.getLngLat();
      const next = rotateTowards(rotateFrom, [lng, lat]);
      apply(next);
      next.forEach((position, index) => corners[index].setLngLat(position));
    });
    rotate.on("dragend", commit);

    function place(next: Position[]) {
      next.forEach((position, index) => corners[index].setLngLat(position));
      center.setLngLat(cornersCentroid(next));
      rotate.setLngLat(rotationHandle(next));
    }
    handlesRef.current = { place };

    return () => {
      handlesRef.current = null;
      corners.forEach((marker) => marker.remove());
      center.remove();
      rotate.remove();
    };
  }, [hasCorners, mode, ready, image?.url]);

  // Corner changes made outside the map (e.g. the rotate buttons) move the handles too.
  useEffect(() => {
    if (!draggingRef.current && image?.corners) handlesRef.current?.place(image.corners);
  }, [image?.corners]);

  return <div ref={containerRef} dir="ltr" className="size-full" role="region" aria-label={arEditor.title} />;
}
