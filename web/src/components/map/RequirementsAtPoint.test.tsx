import { describe, expect, it, vi } from "vitest";
import { render, renderHook, screen, waitFor } from "@testing-library/react";
import { RequirementsAtPointCard, useRequirementsAt, type RequirementsAtPoint } from "./RequirementsAtPoint";

const data: RequirementsAtPoint = {
  storage: "postgres",
  point: { lon: 46.7, lat: 24.7 },
  note: "نتائج مرشّحة فقط",
  authorities: [{
    authorityId: "a1",
    nameAr: "الهيئة الملكية لمدينة الرياض",
    color: "#0f766e",
    regions: [{
      id: "r1",
      nameAr: "نطاق المزارع",
      status: "demo",
      documents: [
        { id: "d1", titleAr: "الدليل التطبيقي لمقطع المزارع", url: "", edition: "الإصدار 4.0", registerId: "RQ-013",
          requirementSet: { id: "RQ-013", code: "T2.1", variant: null, counts: { requirements: 105 } } },
        { id: "d2", titleAr: "فهرس منشورات الهيئة", url: "https://www.rcrc.gov.sa/publications/", edition: "", registerId: "SRC-02",
          requirementSet: null },
      ],
    }],
  }],
};

describe("RequirementsAtPointCard", () => {
  it("lists authority → region → documents, links requirement sets, and shows the candidate note", () => {
    render(<RequirementsAtPointCard state={{ status: "ready", data }} onClose={() => {}} />);
    expect(screen.getByRole("heading").textContent).toBe("ما ينطبق هنا (مرشّح)");
    expect(screen.getByText("الهيئة الملكية لمدينة الرياض")).toBeTruthy();
    expect(screen.getByText(/نطاق المزارع · توضيحي · حدود تقريبية/)).toBeTruthy();
    expect(screen.getByText("T2.1")).toBeTruthy();
    expect(screen.getByRole("link", { name: /عرض البنود المستخرجة/ }).getAttribute("href")).toBe("/requirements/RQ-013");
    expect(screen.getByRole("link", { name: "فتح المصدر الرسمي" }).getAttribute("href")).toBe("https://www.rcrc.gov.sa/publications/");
    expect(screen.getByText("نتائج مرشّحة فقط")).toBeTruthy();
  });

  it("says plainly when nothing covers the point, while loading, and on error", () => {
    const { rerender } = render(<RequirementsAtPointCard state={{ status: "ready", data: { ...data, authorities: [] } }} onClose={() => {}} />);
    expect(screen.getByText("لا توجد نطاقات مرسومة تغطي هذه النقطة.")).toBeTruthy();
    rerender(<RequirementsAtPointCard state={{ status: "loading", data: null }} onClose={() => {}} />);
    expect(screen.getByText(/جارٍ البحث/)).toBeTruthy();
    rerender(<RequirementsAtPointCard state={{ status: "error", data: null }} onClose={() => {}} />);
    expect(screen.getByRole("alert")).toBeTruthy();
  });

  it("renders nothing when idle", () => {
    const { container } = render(<RequirementsAtPointCard state={{ status: "idle", data: null }} onClose={() => {}} />);
    expect(container.childElementCount).toBe(0);
  });
});

describe("useRequirementsAt", () => {
  it("does not call the API while disabled or without a point", () => {
    const fetcher = vi.fn();
    const { result, rerender } = renderHook(({ point, enabled }) => useRequirementsAt(point, enabled, fetcher as unknown as typeof fetch), {
      initialProps: { point: null as { lon: number; lat: number } | null, enabled: true },
    });
    expect(result.current.status).toBe("idle");
    rerender({ point: { lon: 46.7, lat: 24.7 }, enabled: false });
    expect(result.current.status).toBe("idle");
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("loads the clicked point's requirements", async () => {
    const fetcher = vi.fn().mockResolvedValue(Response.json(data));
    const { result } = renderHook(() => useRequirementsAt({ lon: 46.7, lat: 24.7 }, true, fetcher as unknown as typeof fetch));
    expect(result.current.status).toBe("loading");
    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(fetcher).toHaveBeenCalledWith("/api/requirements-at?lon=46.7&lat=24.7", expect.objectContaining({ cache: "no-store" }));
  });
});
