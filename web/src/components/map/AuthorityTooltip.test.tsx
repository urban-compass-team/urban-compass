import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { AuthorityTooltip } from "./AuthorityTooltip";

const hits = [
  { authorityId: "a", nameAr: "أمانة منطقة الرياض", color: "#b45309", regions: [{ id: "r2", nameAr: "قطاع الوسط" }] },
  { authorityId: "b", nameAr: "الهيئة الملكية لمدينة الرياض", color: "#0f766e", regions: [{ id: "r1", nameAr: "المحور" }, { id: "r3", nameAr: "داخلي" }] },
];

describe("AuthorityTooltip", () => {
  it("names every authority at the cursor with its regions and the approximate warning", () => {
    render(<AuthorityTooltip hover={{ x: 100, y: 50, hits }} width={800} />);
    const text = screen.getByRole("status").textContent ?? "";
    expect(text).toContain("الجهات في هذا الموقع");
    expect(text).toContain("أمانة منطقة الرياض");
    expect(text).toContain("الهيئة الملكية لمدينة الرياض");
    expect(text).toContain("المحور، داخلي");
    expect(text).toContain("حدود تقريبية");
    expect(screen.getByRole("status").style.left).toBe("114px");
  });

  it("flips to the cursor's left near the right edge", () => {
    render(<AuthorityTooltip hover={{ x: 700, y: 50, hits }} width={800} />);
    expect(screen.getByRole("status").style.right).toBe("114px");
  });

  it("renders nothing with no authorities under the cursor", () => {
    const { container } = render(<AuthorityTooltip hover={{ x: 1, y: 1, hits: [] }} width={800} />);
    expect(container.childElementCount).toBe(0);
  });
});
