import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HomeProposalCard } from "./HomeProposalCard";

describe("HomeProposalCard", () => {
  it("names the real Irqah parcel and links to its page", () => {
    render(<HomeProposalCard />);
    const card = within(screen.getByRole("region", { name: "فحص مشروع على قطعة حقيقية" }));
    expect(card.getByText(/المخطط 3164 · القطعة 193 · نظام البناء T3.1 · 1050.01 م²/)).toBeTruthy();
    expect(card.getByRole("link", { name: /عرض القطعة على الخريطة/ }).getAttribute("href")).toBe("/irqah");
  });

  it("runs the project check with the parcel's own facts", async () => {
    const user = userEvent.setup();
    render(<HomeProposalCard />);
    expect(screen.getByText(/نوع الاستخدام: سكني/)).toBeTruthy();
    await user.selectOptions(screen.getByLabelText("النشاط"), "villa");
    expect((screen.getByLabelText(/مساحة الأرض/) as HTMLInputElement).value).toBe("1050.01");
    await user.type(screen.getByLabelText(/عدد الأدوار الكاملة/), "3");
    await user.type(screen.getByLabelText(/نسبة البناء/), "75");
    expect(screen.getByTestId("match-ratio").textContent).toBe("1 من 3 · 33٪");
    // Not labelled as an assumed system: 193's T3.1 comes from its card.
    expect(screen.queryByText(/افتراض توضيحي \(DEMO\)/)).toBeNull();
  });
});
