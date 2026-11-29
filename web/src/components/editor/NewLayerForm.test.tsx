import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LAYER_COLORS } from "@/lib/layers/model";
import { NewLayerForm } from "./NewLayerForm";

const suggestions = [
  {
    nameAr: "الهيئة الملكية لمدينة الرياض",
    documents: [
      { titleAr: "دليل المحور — المجلد الأول", url: "https://www.rcrc.gov.sa/a.pdf", edition: "2026", effectiveFrom: null, registerId: "SRC-01" },
      { titleAr: "المجلد الثاني", url: "https://www.rcrc.gov.sa/publications/", edition: "", effectiveFrom: null, registerId: "SRC-02" },
    ],
  },
  { nameAr: "أمانة منطقة الرياض", documents: [] },
];

function setup(existing = [{ nameAr: "أمانة منطقة الرياض", color: LAYER_COLORS[0] }]) {
  const onSubmit = vi.fn(async () => null as string | null);
  const onCancel = vi.fn();
  render(<NewLayerForm suggestions={suggestions} existing={existing} onSubmit={onSubmit} onCancel={onCancel} />);
  return { onSubmit, onCancel, user: userEvent.setup() };
}

describe("NewLayerForm (+ flow)", () => {
  it("offers the register's documents for a known authority and saves the chosen ones", async () => {
    const { onSubmit, user } = setup();
    await user.type(screen.getByLabelText("اسم الجهة"), "الهيئة الملكية لمدينة الرياض");
    expect(screen.getByText("من سجل المستندات الرسمية")).toBeTruthy();
    await user.click(screen.getByRole("checkbox", { name: /المجلد الثاني/ }));
    await user.click(screen.getByRole("button", { name: "حفظ الطبقة" }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
    const [input] = onSubmit.mock.calls[0] as unknown as [{ nameAr: string; color: string; documents: { registerId: string | null; status: string }[] }];
    expect(input.nameAr).toBe("الهيئة الملكية لمدينة الرياض");
    expect(input.color).toBe(LAYER_COLORS[1]);
    expect(input.documents).toEqual([expect.objectContaining({ registerId: "SRC-01", status: "partial" })]);
  });

  it("adds manual document rows and refuses a non-https link", async () => {
    const { onSubmit, user } = setup([]);
    await user.type(screen.getByLabelText("اسم الجهة"), "جهة جديدة");
    await user.click(screen.getByRole("button", { name: /مستند آخر/ }));
    await user.type(screen.getByLabelText("عنوان المستند"), "لائحة");
    await user.type(screen.getByLabelText("الرابط (https)"), "ftp://x");
    expect((screen.getByRole("button", { name: "حفظ الطبقة" }) as HTMLButtonElement).disabled).toBe(true);
    await user.clear(screen.getByLabelText("الرابط (https)"));
    await user.type(screen.getByLabelText("الرابط (https)"), "https://example.gov.sa/doc");
    await user.click(screen.getByRole("button", { name: "حفظ الطبقة" }));
    const [input] = onSubmit.mock.calls[0] as unknown as [{ documents: { titleAr: string; url: string; registerId: null }[] }];
    expect(input.documents).toEqual([expect.objectContaining({ titleAr: "لائحة", url: "https://example.gov.sa/doc", registerId: null })]);
  });

  it("blocks a second layer for an existing authority, however it is spelled", async () => {
    const { onSubmit, user } = setup();
    await user.type(screen.getByLabelText("اسم الجهة"), "امانة منطقة الرياض");
    expect(screen.getByText("توجد طبقة لهذه الجهة مسبقًا.")).toBeTruthy();
    expect((screen.getByRole("button", { name: "حفظ الطبقة" }) as HTMLButtonElement).disabled).toBe(true);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("shows the server's error and keeps the form open", async () => {
    const { onSubmit, user } = setup([]);
    onSubmit.mockResolvedValueOnce("رسالة خطأ");
    await user.type(screen.getByLabelText("اسم الجهة"), "جهة");
    await user.click(screen.getByRole("button", { name: "حفظ الطبقة" }));
    expect(screen.getByRole("alert").textContent).toBe("رسالة خطأ");
  });
});

describe("NewLayerForm with requirement sets", () => {
  it("labels a requirement set with its code and count, and sends only document fields", async () => {
    const onSubmit = vi.fn(async () => null as string | null);
    render(
      <NewLayerForm
        suggestions={[{
          nameAr: "مؤسسة المسار الرياضي",
          documents: [{
            titleAr: "الدليل التطبيقي للكود العمراني للمسار الرياضي — T3.1", url: "", edition: "الإصدار 1.3", effectiveFrom: null,
            registerId: "RQ-002", requirementSet: { code: "T3.1", variant: "Sports Boulevard", requirements: 81 },
          }],
        }]}
        existing={[]}
        onSubmit={onSubmit}
        onCancel={() => {}}
      />,
    );
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("اسم الجهة"), "مؤسسة المسار الرياضي");
    expect(screen.getByText("T3.1")).toBeTruthy();
    expect(screen.getByText(/81 بنداً مستخرجاً/)).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "حفظ الطبقة" }));
    const [input] = onSubmit.mock.calls[0] as unknown as [{ documents: Record<string, unknown>[] }];
    expect(input.documents[0]).toEqual({
      titleAr: "الدليل التطبيقي للكود العمراني للمسار الرياضي — T3.1", url: "", edition: "الإصدار 1.3",
      effectiveFrom: null, registerId: "RQ-002", status: "partial", note: "",
    });
  });
});
