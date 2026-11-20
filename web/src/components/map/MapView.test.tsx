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
    constructor() {
      FakeMarker.instances.push(this);
    }
    setLngLat(lngLat: unknown) {
      this.lngLat = lngLat;
      return this;
    }
    addTo() {
      return this;
    }
    remove() {
      this.removed = true;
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

  it("removes the map when unmounted", () => {
    const { unmount } = render(<MapView selected={null} onSelect={() => {}} />);
    const map = latestMap();

    unmount();

    expect(map.removed).toBe(true);
  });
});
