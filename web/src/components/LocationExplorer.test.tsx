import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { MapViewProps } from "./map/MapView";
import { LocationExplorer } from "./LocationExplorer";

const UNVERIFIED_NOTICE = "لم يتم التحقق من بيانات قطعة الأرض أو نظام البناء لهذا الموقع";

// WebGL is unavailable in jsdom, so replace the browser-only map with a stub
// that reports clicks through the same onSelect contract as the real MapView.
vi.mock("./map/LazyMapView", () => ({
  LazyMapView: ({ onSelect }: MapViewProps) => (
    <div>
      <button
        type="button"
        onClick={() => onSelect({ latitude: 24.7136, longitude: 46.6753, verification: "unverified" })}
      >
        simulate-click-central-riyadh
      </button>
      <button
        type="button"
        onClick={() =>
          onSelect({ latitude: 24.8012347, longitude: 46.6112349, verification: "unverified" })
        }
      >
        simulate-click-north-riyadh
      </button>
    </div>
  ),
}));

describe("LocationExplorer", () => {
  it("opens the municipal evidence card by an Arabic-digit plan and parcel search", async () => {
    const user = userEvent.setup();
    render(<LocationExplorer />);
    await user.type(screen.getByLabelText("رقم المخطط"), "٣١٦٤");
    await user.type(screen.getByLabelText("رقم القطعة"), "١٩٣");
    await user.click(screen.getByRole("button", { name: "بحث" }));
    expect(screen.getByText("318872")).toBeTruthy();
    expect(screen.getByText(/T3.1 · المقطع/)).toBeTruthy();
    await user.click(screen.getByText("ما مصدر كل دليل؟"));
    expect(screen.getByRole("link", { name: /كود وادي حنيفة/ })).toBeTruthy();
    await user.click(screen.getByText("ماذا نحتاج لتقييم التصميم؟"));
    expect(screen.getByText("الواجهة الرئيسية وعرض الشارع")).toBeTruthy();
  });

  it("starts with no selected location", () => {
    render(<LocationExplorer />);

    expect(screen.queryByTestId("latitude-value")).toBeNull();
    expect(screen.queryByText(UNVERIFIED_NOTICE)).toBeNull();
  });

  it("updates the sidebar and shows the unverified notice when a location is selected", async () => {
    const user = userEvent.setup();
    render(<LocationExplorer />);

    await user.click(screen.getByText("simulate-click-central-riyadh"));

    expect(screen.getByTestId("latitude-value").textContent).toBe("24.713600");
    expect(screen.getByTestId("longitude-value").textContent).toBe("46.675300");
    expect(screen.getByRole("alert").textContent).toContain(UNVERIFIED_NOTICE);
  });

  it("replaces the previous coordinates when another location is selected", async () => {
    const user = userEvent.setup();
    render(<LocationExplorer />);

    await user.click(screen.getByText("simulate-click-central-riyadh"));
    await user.click(screen.getByText("simulate-click-north-riyadh"));

    expect(screen.getByTestId("latitude-value").textContent).toBe("24.801235");
    expect(screen.getByTestId("longitude-value").textContent).toBe("46.611235");
    expect(screen.getByRole("alert").textContent).toContain(UNVERIFIED_NOTICE);
  });
});
