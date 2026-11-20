import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { LocationPanel } from "./LocationPanel";
import { toSelectedLocation } from "@/lib/coordinates";

const UNVERIFIED_NOTICE = "لم يتم التحقق من بيانات قطعة الأرض أو نظام البناء لهذا الموقع";

describe("LocationPanel", () => {
  it("prompts the user to click the map when nothing is selected", () => {
    render(<LocationPanel location={null} />);

    expect(screen.getByText("انقر على أي نقطة في الخريطة لعرض إحداثياتها.")).toBeTruthy();
    expect(screen.queryByText(UNVERIFIED_NOTICE)).toBeNull();
    expect(screen.queryByTestId("latitude-value")).toBeNull();
    expect(screen.queryByTestId("longitude-value")).toBeNull();
  });

  it("shows labelled latitude and longitude with 6 decimal places", () => {
    render(<LocationPanel location={toSelectedLocation({ lng: 46.6753, lat: 24.7136 })} />);

    expect(screen.getByText(/خط العرض/)).toBeTruthy();
    expect(screen.getByText(/خط الطول/)).toBeTruthy();
    expect(screen.getByTestId("latitude-value").textContent).toBe("24.713600");
    expect(screen.getByTestId("longitude-value").textContent).toBe("46.675300");
  });

  it("renders coordinate values left-to-right inside the RTL page", () => {
    render(<LocationPanel location={toSelectedLocation({ lng: 46.6753, lat: 24.7136 })} />);

    expect(screen.getByTestId("latitude-value").getAttribute("dir")).toBe("ltr");
    expect(screen.getByTestId("longitude-value").getAttribute("dir")).toBe("ltr");
  });

  it("shows the unverified-data notice prominently for a selected location", () => {
    render(<LocationPanel location={toSelectedLocation({ lng: 46.6753, lat: 24.7136 })} />);

    const notice = screen.getByRole("alert");
    expect(notice.textContent).toContain(UNVERIFIED_NOTICE);
  });

  it("explains that a click is a coordinate, not an identified parcel", () => {
    render(<LocationPanel location={toSelectedLocation({ lng: 46.6753, lat: 24.7136 })} />);

    expect(
      screen.getByText("هذه الإحداثيات تمثّل نقطة على الخريطة، وليست قطعة أرض مُعرَّفة."),
    ).toBeTruthy();
  });

  it("states that the basemap is visual context only, not an authoritative source", () => {
    render(<LocationPanel location={null} />);

    expect(screen.getByText(/للسياق البصري فقط/)).toBeTruthy();
  });
});
