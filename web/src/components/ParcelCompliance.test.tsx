import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ParcelCompliance } from "./ParcelCompliance";

const base = { answerAr: "إجابة من الأدلة المعتمدة", citations: [], gapsAr: [] };
const layers = {
  note: "نتائج مرشّحة فقط",
  authorities: [{
    nameAr: "الهيئة الملكية لمدينة الرياض",
    regions: [{
      nameAr: "مقطع الفلل الكبيرة (تجربة)", status: "demo", geometryPrecision: "approximate",
      documents: [{ titleAr: "الدليل التطبيقي T3.1", edition: "", url: "", requirementSet: {
        id: "RQ-015", code: "T3.1", variant: null, title: "t", issuer: "i", documentVersion: "4.0", editionYear: null,
        geographicScope: "", applicabilityNote: "", humanReviewed: false, totalRequirements: 177, link: "/requirements/RQ-015", sampleRequirements: [],
      } }],
    }],
  }],
};

afterEach(() => vi.unstubAllGlobals());

async function ask(response: object) {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json(response)));
  render(<ParcelCompliance planNumber="3164" parcelNumber="193" />);
  await userEvent.click(screen.getByRole("button", { name: "تحليل الاشتراطات" }));
  await screen.findByText("إجابة من الأدلة المعتمدة");
}

describe("ParcelCompliance", () => {
  it("shows candidate requirement sets from authority layers apart from the answer", async () => {
    await ask({ ...base, authorityLayers: layers });
    expect(screen.getByText("مجموعات بنود مرشّحة من طبقات الجهات (غير مراجعة)")).toBeTruthy();
    expect(screen.getByRole("link", { name: /T3.1 — 177 بنداً مستخرجاً/ }).getAttribute("href")).toBe("/requirements/RQ-015");
    expect(screen.getByText("نتائج مرشّحة فقط")).toBeTruthy();
  });

  it("shows nothing extra when no zone covers the parcel", async () => {
    await ask({ ...base, authorityLayers: { note: "n", authorities: [] } });
    expect(screen.queryByText(/مجموعات بنود مرشّحة/)).toBeNull();
  });
});
