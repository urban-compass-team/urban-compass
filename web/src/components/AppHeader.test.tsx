import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AppHeader } from "./AppHeader";

describe("AppHeader", () => {
  it("links the map and the requirement sets; the Irqah page is gone", () => {
    render(<AppHeader active="map" />);
    const nav = screen.getByRole("navigation", { name: "أقسام التطبيق" });
    const hrefs = [...nav.querySelectorAll("a")].map((link) => link.getAttribute("href"));
    expect(hrefs).toEqual(["/", "/requirements"]);
    expect(screen.queryByRole("link", { name: "قطعة عرقة 193" })).toBeNull();
  });

  it("marks only the active section as the current page", () => {
    render(<AppHeader active="requirements" />);
    expect(screen.getByRole("link", { name: "البنود المستخرجة" }).getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("link", { name: "الخريطة" }).getAttribute("aria-current")).toBeNull();
  });
});
