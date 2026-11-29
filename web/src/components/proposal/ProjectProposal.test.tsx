import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ProjectProposal } from "./ProjectProposal";

const irqah193 = { systemCode: "T3.1", parcelAreaM2: 1050.005053, landUseAr: "سكني" };
const activity = () => screen.getByLabelText("النشاط") as HTMLSelectElement;
const ratio = () => screen.getByTestId("match-ratio").textContent;
const finding = (recordId: string) => within(screen.getByTestId(`finding-${recordId}`));

describe("ProjectProposal", () => {
  it("offers the three activities and shows no inputs until one is chosen", () => {
    render(<ProjectProposal {...irqah193} />);
    expect(within(activity()).getAllByRole("option").map((option) => option.textContent))
      .toEqual(["اختر النشاط", "فيلا", "عمارة سكنية", "هنجر"]);
    expect(screen.getByText(/نوع الاستخدام: سكني/)).toBeTruthy();
    expect(screen.queryByLabelText(/نسبة البناء/)).toBeNull();
    expect(screen.queryByTestId("match-ratio")).toBeNull();
  });

  it("prefills the land area from the parcel card and labels where it came from", async () => {
    const user = userEvent.setup();
    render(<ProjectProposal {...irqah193} />);
    await user.selectOptions(activity(), "villa");
    const area = screen.getByLabelText(/مساحة الأرض/) as HTMLInputElement;
    expect(area.value).toBe("1050.01");
    expect(screen.getByText("من بطاقة القطعة")).toBeTruthy();
    await user.clear(area);
    await user.type(area, "1200");
    expect(screen.getByText(/تختلف عن بطاقة القطعة \(1050.01 م²\)/)).toBeTruthy();
  });

  it("checks the team's example as it is typed: 3 floors and 75% on a villa", async () => {
    const user = userEvent.setup();
    render(<ProjectProposal {...irqah193} />);
    await user.selectOptions(activity(), "villa");
    // Only the prefilled land area has been checked so far.
    expect(ratio()).toBe("1 من 1 · 100٪");
    expect(screen.getByTestId("match-completeness").textContent).toContain("فُحص 1 من 11");

    await user.type(screen.getByLabelText(/عدد الأدوار الكاملة/), "٣");
    await user.type(screen.getByLabelText(/نسبة البناء/), "75");
    expect(ratio()).toBe("1 من 3 · 33٪");
    expect(finding("T31-COV-SMALL").getByText("يحتاج تعديلاً")).toBeTruthy();
    expect(finding("T31-COV-SMALL").getByText(/157.5 م²/)).toBeTruthy();
    expect(finding("T31-FLOORS").getByText("يحتاج تعديلاً")).toBeTruthy();
    expect(finding("T31-SB-REAR-UP").getByText("ينقصه بيان")).toBeTruthy();
    expect(finding("T31-COV-LARGE").getByText("غير منطبق")).toBeTruthy();
    expect(finding("T31-SB-SIDE1").getByText("يحتاج مراجعة مختص")).toBeTruthy();
    expect(screen.getByTestId("match-counts").textContent).toContain("ينقصه بيان: 6");

    const coverage = screen.getByLabelText(/نسبة البناء/);
    await user.clear(coverage);
    await user.type(coverage, "60");
    expect(finding("T31-COV-SMALL").getByText("مستوفى")).toBeTruthy();
    expect(ratio()).toBe("2 من 3 · 67٪");
  });

  it("shows each field's limit and its page before anything is typed", async () => {
    const user = userEvent.setup();
    render(<ProjectProposal {...irqah193} />);
    await user.selectOptions(activity(), "villa");
    expect(screen.getByText("الحد الأقصى 60٪ · ص 9")).toBeTruthy();
    expect(screen.queryByText("الحد الأقصى 40٪ · ص 9")).toBeNull();
    expect(screen.getByText("الحد الأقصى 2 دور · ص 9")).toBeTruthy();
  });

  it("always shows the advisory disclaimer, the source edition and its unreviewed state", async () => {
    const user = userEvent.setup();
    render(<ProjectProposal {...irqah193} />);
    await user.selectOptions(activity(), "villa");
    expect(screen.getByText(/عدم ظهور ملاحظات لا يعني اجتياز المشروع/)).toBeTruthy();
    expect(screen.getByText(/الإصدار 4.0 \(2025\).*لم تُراجع بشرياً.*الإصدار الحاكم لهذه القطعة غير محسوم/)).toBeTruthy();
    expect(screen.getByTestId("match-completeness").textContent).toContain("57 بنداً رقمياً");
  });

  it("rejects an impossible value without evaluating it", async () => {
    const user = userEvent.setup();
    render(<ProjectProposal {...irqah193} />);
    await user.selectOptions(activity(), "villa");
    await user.type(screen.getByLabelText(/نسبة البناء/), "120");
    expect(screen.getByRole("alert").textContent).toBe("القيمة لا تتجاوز 100.");
    expect(finding("T31-COV-SMALL").getByText("ينقصه بيان")).toBeTruthy();
  });

  it("swaps the inputs with the activity, keeps shared values and drops activity-specific ones", async () => {
    const user = userEvent.setup();
    render(<ProjectProposal systemCode="T4.1" systemIsDemo parcelAreaM2={null} landUseAr={null} />);
    expect(screen.getByText(/نظام البناء T4.1 على هذه القطعة افتراض توضيحي \(DEMO\)/)).toBeTruthy();

    await user.selectOptions(activity(), "apartment");
    expect(screen.getByLabelText(/عدد الشقق$/)).toBeTruthy();
    expect(screen.queryByLabelText(/الملحق العلوي \(/)).toBeNull();
    await user.type(screen.getByLabelText(/مساحة الأرض/), "900");
    await user.type(screen.getByLabelText(/عدد الأدوار الكاملة/), "3");
    await user.type(screen.getByLabelText(/نسبة البناء/), "75");
    await user.type(screen.getByLabelText(/عدد الشقق$/), "6");
    // Both coverage limits stay open until the open-space type is chosen.
    expect(finding("T41-APT-COV-CY").getByText("لم يُحسم انطباقه")).toBeTruthy();
    await user.selectOptions(screen.getByLabelText(/نوع الفراغ المفتوح/), "courtyard");
    expect(finding("T41-APT-COV-CY").getByText("مستوفى")).toBeTruthy();
    expect(finding("T41-APT-COV-HOSH").getByText("غير منطبق")).toBeTruthy();

    // Villa is a T4.1 type whose rules are not prepared: say so, ask for nothing.
    await user.selectOptions(activity(), "villa");
    expect(screen.getByRole("status").textContent).toContain("لم تُجهّز للفحص");
    expect(screen.queryByLabelText(/نسبة البناء/)).toBeNull();

    await user.selectOptions(activity(), "apartment");
    expect((screen.getByLabelText(/نسبة البناء/) as HTMLInputElement).value).toBe("75");
    expect((screen.getByLabelText(/مساحة الأرض/) as HTMLInputElement).value).toBe("900");
    expect((screen.getByLabelText(/عدد الشقق$/) as HTMLInputElement).value).toBe("");
    expect((screen.getByLabelText(/نوع الفراغ المفتوح/) as HTMLSelectElement).value).toBe("");
  });

  it("tells the applicant there is no basis for a hangar instead of showing a form or a ratio", async () => {
    const user = userEvent.setup();
    render(<ProjectProposal {...irqah193} />);
    await user.selectOptions(activity(), "hangar");
    expect(screen.getByRole("status").textContent).toContain("سند لنشاط «هنجر»");
    expect(screen.getByRole("status").textContent).toContain("يُحال الطلب للمراجع المختص");
    expect(screen.queryByTestId("match-ratio")).toBeNull();
    expect(screen.queryByLabelText(/مساحة الأرض/)).toBeNull();
  });

  it("does not offer an apartment-building check on a large-villas parcel", async () => {
    const user = userEvent.setup();
    render(<ProjectProposal {...irqah193} />);
    await user.selectOptions(activity(), "apartment");
    expect(screen.getByRole("status").textContent).toContain("لا يتضمن نمط «عمارة سكنية»");
    expect(screen.queryByTestId("match-ratio")).toBeNull();
  });
});
