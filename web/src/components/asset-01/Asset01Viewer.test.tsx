import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Asset01Viewer } from "./Asset01Viewer";

vi.mock("next/dynamic", () => ({
  default: () => () => <div data-testid="asset-01-canvas" />,
}));

describe("Asset01Viewer", () => {
  it("updates the deterministic roof elevation for each supported floor count", async () => {
    const user = userEvent.setup();
    render(<Asset01Viewer />);

    const floorInput = screen.getByTestId("floor-count");
    expect(screen.getByTestId("roof-bottom").textContent).toBe("9.6 m");

    await user.selectOptions(floorInput, "2");
    expect(screen.getByTestId("roof-bottom").textContent).toBe("6.4 m");

    await user.selectOptions(floorInput, "4");
    expect(screen.getByTestId("roof-bottom").textContent).toBe("12.8 m");
  });
});
