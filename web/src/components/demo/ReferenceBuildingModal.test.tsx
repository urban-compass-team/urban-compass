import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ReferenceBuildingModal } from "./ReferenceBuildingModal";

const mock = vi.hoisted(() => ({
  create: vi.fn(), setFloorCount: vi.fn(), fit: vi.fn(), dispose: vi.fn(),
}));
vi.mock("./referenceBuildingViewer", () => ({ createReferenceViewer: mock.create }));
beforeEach(() => {
  vi.clearAllMocks();
  mock.create.mockResolvedValue({ setFloorCount: mock.setFloorCount, fit: mock.fit, dispose: mock.dispose });
});

describe("reference building popup", () => {
  it("changes valid floor counts without reloading, rejects invalid input and cleans up", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<ReferenceBuildingModal onClose={() => {}} />);
    const field = screen.getByRole("spinbutton", { name: "عدد الأدوار شامل الأرضي" });
    await waitFor(() => expect((field as HTMLInputElement).disabled).toBe(false));
    expect(screen.getByTestId("reference-roof-height").textContent).toContain("16.4");
    await user.clear(field); await user.type(field, "2");
    expect(mock.setFloorCount).toHaveBeenLastCalledWith(2);
    expect(screen.getByTestId("reference-roof-height").textContent).toContain("6.8");
    await user.clear(field); await user.type(field, "11");
    expect(mock.setFloorCount).toHaveBeenLastCalledWith(2);
    expect(field.getAttribute("aria-invalid")).toBe("true");
    await user.clear(field); await user.type(field, "10");
    expect(mock.setFloorCount).toHaveBeenLastCalledWith(10);
    await user.click(screen.getByRole("button", { name: "إظهار المبنى كاملًا" }));
    expect(mock.fit).toHaveBeenCalledOnce();
    expect(mock.create).toHaveBeenCalledOnce();
    expect(screen.getByRole("note").textContent).toContain("لا يغيّر مدخلات فحص المشروع");
    unmount(); expect(mock.dispose).toHaveBeenCalledOnce();
    expect((mock.create.mock.calls[0][1] as AbortSignal).aborted).toBe(true);
  });
  it("shows a recoverable Arabic load/WebGL error", async () => {
    mock.create.mockRejectedValueOnce(new Error("webgl"));
    const user = userEvent.setup();
    render(<ReferenceBuildingModal onClose={() => {}} />);
    expect(await screen.findByRole("alert")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "إعادة المحاولة" }));
    await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
    await waitFor(() => expect((screen.getByRole("spinbutton") as HTMLInputElement).disabled).toBe(false));
  });
  it("releases a late async result after closing, without attaching it", async () => {
    let resolve!: (value: { setFloorCount: typeof mock.setFloorCount; fit: typeof mock.fit; dispose: typeof mock.dispose }) => void;
    mock.create.mockReturnValueOnce(new Promise(done => { resolve = done; }));
    const { unmount } = render(<ReferenceBuildingModal onClose={() => {}} />);
    await waitFor(() => expect(mock.create).toHaveBeenCalledOnce());
    unmount();
    resolve({ setFloorCount: mock.setFloorCount, fit: mock.fit, dispose: mock.dispose });
    await waitFor(() => expect(mock.dispose).toHaveBeenCalledOnce());
    expect(mock.setFloorCount).not.toHaveBeenCalled();
  });
  it("traps focus and closes on Escape", async () => {
    const user = userEvent.setup(), onClose = vi.fn();
    render(<ReferenceBuildingModal onClose={onClose} />);
    await waitFor(() => expect((screen.getByRole("spinbutton") as HTMLInputElement).disabled).toBe(false));
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "إغلاق" }));
    await user.tab({ shift: true });
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "إظهار المبنى كاملًا" }));
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "إغلاق" }));
    await user.keyboard("{Escape}"); expect(onClose).toHaveBeenCalledOnce();
  });
});
