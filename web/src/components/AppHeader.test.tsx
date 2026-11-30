import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AppHeader } from "./AppHeader";

describe("AppHeader", () => {
  it("links the map, the Irqah parcel, the requirement sets and the restricted editor", () => {
    render(<AppHeader active="map" />);
    const nav = screen.getByRole("navigation", { name: "أقسام التطبيق" });
    const hrefs = [...nav.querySelectorAll("a")].map((link) => link.getAttribute("href"));
    expect(hrefs).toEqual(["/", "/irqah", "/requirements", "/editor"]);
  });

  it("marks the editor tab as restricted to the responsible authorities", () => {
    render(<AppHeader active="map" />);
    const editor = screen.getByRole("link", { name: /محرر النطاقات/ });
    expect(editor.getAttribute("title")).toContain("للجهات المختصة");
  });

  it("marks only the active section as the current page", () => {
    render(<AppHeader active="irqah" />);
    expect(screen.getByRole("link", { name: "قطعة عرقة 193" }).getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("link", { name: "الخريطة" }).getAttribute("aria-current")).toBeNull();
  });
});
