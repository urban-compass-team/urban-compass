import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import MapView from "./MapView";
import { BASEMAP_STYLE_URL, RIYADH_CENTER } from "@/lib/map-config";

// jsdom has no WebGL, so MapLibre is replaced with a minimal event-emitting fake.
const fakes = vi.hoisted(() => {
  type Handler = (event?: unknown) => void;

  class FakeMap {
    static instances: FakeMap[] = [];
    static failOnCreate = false;
    options: Record<string, unknown>;
    handlers: Record<string, Handler[]> = {};
    removed = false;
    sources: Record<string, { data: unknown; setData: (data: unknown) => void }> = {};
    layers: { id: string }[] = [];
    paint: Record<string, Record<string, unknown>> = {};
    easeToCalls: Record<string, unknown>[] = [];

    constructor(options: Record<string, unknown>) {
      if (FakeMap.failOnCreate) throw new Error("Failed to initialize WebGL");
      this.options = options;
      FakeMap.instances.push(this);
    }
    on(type: string, handler: Handler) {
      (this.handlers[type] ??= []).push(handler);
      return this;
    }
    addControl() {
      return this;
    }
    addSource(id: string, spec: { data: unknown }) {
      const source = {
        data: spec.data,
        setData: (data: unknown) => {
          source.data = data;
        },
      };
      this.sources[id] = source;
    }
    getSource(id: string) {
      return this.sources[id];
    }
    addLayer(layer: { id: string }) {
      this.layers.push(layer);
    }
    getLayer(id: string) {
      return this.layers.find((layer) => layer.id === id);
    }
    setPaintProperty(layerId: string, name: string, value: unknown) {
      (this.paint[layerId] ??= {})[name] = value;
    }
    easeTo(options: Record<string, unknown>) {
      this.easeToCalls.push(options);
    }
    triggerRepaint() {}
    remove() {
      this.removed = true;
    }
    emit(type: string, event?: unknown) {
      for (const handler of this.handlers[type] ?? []) handler(event);
    }
  }

  class FakeMarker {
    static instances: FakeMarker[] = [];
    lngLat: unknown = null;
    removed = false;
    options: { element?: HTMLElement; anchor?: string } | undefined;
    constructor(options?: { element?: HTMLElement; anchor?: string }) {
      this.options = options;
      FakeMarker.instances.push(this);
    }
    addTo() {
      // Like MapLibre, put a custom element into the document.
      if (this.options?.element) document.body.appendChild(this.options.element);
      return this;
    }
    setLngLat(lngLat: unknown) {
      this.lngLat = lngLat;
      return this;
    }
    remove() {
      this.removed = true;
      this.options?.element?.remove();
      return this;
    }
  }

  class FakeControl {}

  return { FakeMap, FakeMarker, FakeControl };
});

vi.mock("maplibre-gl", () => ({
  Map: fakes.FakeMap,
  Marker: fakes.FakeMarker,
  NavigationControl: fakes.FakeControl,
  setWorkerUrl: () => {},
  MercatorCoordinate: {
    fromLngLat: () => ({ x: 0.63, y: 0.43, z: 0, meterInMercatorCoordinateUnits: () => 1e-8 }),
  },
}));

const latestMap = () => fakes.FakeMap.instances.at(-1)!;

describe("MapView", () => {
  beforeEach(() => {
    fakes.FakeMap.instances = [];
    fakes.FakeMap.failOnCreate = false;
    fakes.FakeMarker.instances = [];
  });

  it("creates a map centred on Riyadh with the OpenFreeMap liberty style and visible attribution", () => {
    render(<MapView selected={null} onSelect={() => {}} />);

    const { options } = latestMap();
    expect(options.style).toBe(BASEMAP_STYLE_URL);
    expect(BASEMAP_STYLE_URL).toBe("https://tiles.openfreemap.org/styles/liberty");
    expect(options.center).toEqual(RIYADH_CENTER);
    expect(options.attributionControl).toEqual({ compact: false });
  });

  it("shows a loading state until the map has loaded", () => {
    render(<MapView selected={null} onSelect={() => {}} />);
    expect(screen.getByText("جارٍ تحميل الخريطة…")).toBeTruthy();

    act(() => latestMap().emit("load"));

    expect(screen.queryByText("جارٍ تحميل الخريطة…")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("shows an Arabic error state if the basemap fails before loading, and can retry", async () => {
    const user = userEvent.setup();
    render(<MapView selected={null} onSelect={() => {}} />);

    act(() => latestMap().emit("error", { error: new Error("style fetch failed") }));

    expect(screen.getByRole("alert").textContent).toContain("تعذّر تحميل الخريطة");
    expect(screen.queryByText("جارٍ تحميل الخريطة…")).toBeNull();

    const failedMap = latestMap();
    await user.click(screen.getByRole("button", { name: "إعادة المحاولة" }));

    expect(failedMap.removed).toBe(true);
    expect(fakes.FakeMap.instances).toHaveLength(2);
    expect(screen.getByText("جارٍ تحميل الخريطة…")).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("shows a non-blocking warning if some tiles fail after the map has loaded", () => {
    render(<MapView selected={null} onSelect={() => {}} />);

    act(() => latestMap().emit("load"));
    act(() => latestMap().emit("error", { error: new Error("tile 404") }));

    expect(screen.getByRole("status").textContent).toContain("تعذّر تحميل بعض أجزاء الخريطة");
    expect(screen.queryByRole("button", { name: "إعادة المحاولة" })).toBeNull();
  });

  it("shows the error state if the map cannot be created (e.g. no WebGL)", async () => {
    fakes.FakeMap.failOnCreate = true;
    render(<MapView selected={null} onSelect={() => {}} />);

    expect((await screen.findByRole("alert")).textContent).toContain("تعذّر تحميل الخريطة");
    expect(screen.queryByText("جارٍ تحميل الخريطة…")).toBeNull();
  });

  it("reports a click as an unverified latitude/longitude", () => {
    const onSelect = vi.fn();
    render(<MapView selected={null} onSelect={onSelect} />);

    act(() => latestMap().emit("click", { lngLat: { lng: 46.6753, lat: 24.7136 } }));

    expect(onSelect).toHaveBeenCalledWith({
      latitude: 24.7136,
      longitude: 46.6753,
      verification: "unverified",
    });
  });

  it("ignores clicks with invalid coordinates", () => {
    const onSelect = vi.fn();
    render(<MapView selected={null} onSelect={onSelect} />);

    act(() => latestMap().emit("click", { lngLat: { lng: 46.6753, lat: Number.NaN } }));

    expect(onSelect).not.toHaveBeenCalled();
  });

  it("places a marker using MapLibre's [longitude, latitude] order", () => {
    const { rerender } = render(<MapView selected={null} onSelect={() => {}} />);
    act(() => latestMap().emit("load"));

    rerender(
      <MapView
        selected={{ latitude: 24.7136, longitude: 46.6753, verification: "unverified" }}
        onSelect={() => {}}
      />,
    );

    expect(fakes.FakeMarker.instances.at(-1)!.lngLat).toEqual([46.6753, 24.7136]);
  });

  it("pins a card just below its coordinate and keeps clicks inside it away from the map", () => {
    const onSelect = vi.fn();
    const card = { lngLat: [46.6007, 24.75371] as [number, number], content: <button type="button">card-button</button> };
    const { rerender } = render(<MapView selected={null} onSelect={onSelect} card={card} />);
    act(() => latestMap().emit("load"));

    const marker = fakes.FakeMarker.instances.at(-1)!;
    expect(marker.lngLat).toEqual([46.6007, 24.75371]);
    expect(marker.options?.anchor).toBe("top");
    const button = screen.getByText("card-button");
    expect(marker.options?.element?.contains(button)).toBe(true);

    // A click inside the card stops at the card's host element.
    const outer = vi.fn();
    document.body.addEventListener("click", outer);
    button.click();
    document.body.removeEventListener("click", outer);
    expect(outer).not.toHaveBeenCalled();
    expect(onSelect).not.toHaveBeenCalled();

    rerender(<MapView selected={null} onSelect={onSelect} card={null} />);
    expect(marker.removed).toBe(true);
    expect(screen.queryByText("card-button")).toBeNull();
  });

  it("removes the map when unmounted", () => {
    const { unmount } = render(<MapView selected={null} onSelect={() => {}} />);
    const map = latestMap();

    unmount();

    expect(map.removed).toBe(true);
  });
});

describe("MapView demo overlay", () => {
  beforeEach(() => {
    fakes.FakeMap.instances = [];
    fakes.FakeMap.failOnCreate = false;
    fakes.FakeMarker.instances = [];
  });

  const square = (size: number): { type: "Polygon"; coordinates: number[][][] } => ({
    type: "Polygon",
    coordinates: [[[0, 0], [size, 0], [size, size], [0, size], [0, 0]]],
  });

  const overlay = {
    scopes: [
      { id: "demo-scope-a", color: "#2f6b55", geometry: square(2) },
      { id: "demo-scope-b", color: "#8a5a00", geometry: square(1) },
    ],
    parcel: { id: "DEMO-P001", geometry: square(0.1) },
    parcelSelected: false,
    envelope: null,
    villaVisible: false,
  };

  it("adds scope, parcel, envelope and villa layers only after the style has loaded", () => {
    render(<MapView selected={null} onSelect={() => {}} overlay={overlay} />);
    expect(Object.keys(latestMap().sources)).toHaveLength(0);

    act(() => latestMap().emit("load"));

    const map = latestMap();
    expect(Object.keys(map.sources).sort()).toEqual(["demo-envelope", "demo-parcel", "demo-scopes"]);
    expect(map.layers.map(({ id }) => id)).toEqual([
      "demo-scopes-fill",
      "demo-scopes-outline",
      "demo-parcel-fill",
      "demo-parcel-outline",
      "demo-envelope-extrusion",
      "demo-villa-model",
    ]);
    const scopeData = map.sources["demo-scopes"].data as { features: { properties: { color: string } }[] };
    expect(scopeData.features).toHaveLength(2);
    expect(scopeData.features[0].properties.color).toBe("#2f6b55");
  });

  it("updates the envelope, selection emphasis and villa visibility without re-adding layers", () => {
    const { rerender } = render(<MapView selected={null} onSelect={() => {}} overlay={overlay} />);
    act(() => latestMap().emit("load"));
    const map = latestMap();
    expect((map.sources["demo-envelope"].data as { type: string }).type).toBe("FeatureCollection");
    expect(map.paint["demo-envelope-extrusion"]["fill-extrusion-opacity"]).toBe(0.65);

    rerender(
      <MapView
        selected={null}
        onSelect={() => {}}
        overlay={{
          ...overlay,
          parcelSelected: true,
          envelope: { geometry: square(0.05), heightM: 8 },
          villaVisible: true,
        }}
      />,
    );

    expect(map.layers.map(({ id }) => id)).toHaveLength(6);
    const envelope = map.sources["demo-envelope"].data as { properties: { heightM: number } };
    expect(envelope.properties.heightM).toBe(8);
    // Emphasis is per parcel id, so only the selected parcel stands out.
    expect(map.paint["demo-parcel-fill"]["fill-opacity"]).toEqual(["case", ["==", ["get", "id"], "DEMO-P001"], 0.45, 0.3]);
    expect(map.paint["demo-parcel-outline"]["line-width"]).toEqual(["case", ["==", ["get", "id"], "DEMO-P001"], 4, 2.5]);
    // The envelope goes translucent so the villa shows inside the legal volume.
    expect(map.paint["demo-envelope-extrusion"]["fill-extrusion-opacity"]).toBe(0.18);
  });

  it("draws every parcel it is given and emphasises only the selected one", () => {
    const parcels = [overlay.parcel, { id: "DEMO-P002", geometry: square(0.2) }, { id: "DEMO-P003", geometry: square(0.3) }];
    const { rerender } = render(<MapView selected={null} onSelect={() => {}} overlay={{ ...overlay, parcels }} />);
    const map = latestMap();
    act(() => map.emit("load"));

    const data = map.sources["demo-parcel"].data as { features: { properties: { id: string } }[] };
    expect(data.features.map(({ properties }) => properties.id)).toEqual(["DEMO-P001", "DEMO-P002", "DEMO-P003"]);
    // Nothing selected: the comparison id is empty, so no parcel matches.
    expect(map.paint["demo-parcel-fill"]["fill-opacity"]).toEqual(["case", ["==", ["get", "id"], ""], 0.45, 0.3]);

    rerender(
      <MapView selected={null} onSelect={() => {}} overlay={{ ...overlay, parcels, parcelSelected: true, selectedParcelId: "DEMO-P003" }} />,
    );
    expect(map.paint["demo-parcel-fill"]["fill-opacity"]).toEqual(["case", ["==", ["get", "id"], "DEMO-P003"], 0.45, 0.3]);
  });

  it("eases the camera when a view command arrives, and only after load", () => {
    const view = { center: [46.615, 24.635] as [number, number], zoom: 16.8, pitch: 55 };
    const { rerender } = render(<MapView selected={null} onSelect={() => {}} view={view} />);
    expect(latestMap().easeToCalls).toHaveLength(0);

    act(() => latestMap().emit("load"));
    expect(latestMap().easeToCalls).toEqual([
      { center: [46.615, 24.635], zoom: 16.8, pitch: 55, duration: 900 },
    ]);

    rerender(
      <MapView selected={null} onSelect={() => {}} view={{ center: [46.6, 24.6], zoom: 13, pitch: 0 }} />,
    );
    expect(latestMap().easeToCalls).toHaveLength(2);
    expect(latestMap().easeToCalls[1]).toMatchObject({ pitch: 0, zoom: 13 });
  });
});
