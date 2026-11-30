import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { arLayers } from "@/content/arLayers";
import { AuthorityLayersError } from "./AuthorityLegend";

describe("AuthorityLayersError", () => {
  it("says the layers failed to load and retries on request", () => {
    const onRetry = vi.fn();
    render(<AuthorityLayersError onRetry={onRetry} />);
    expect(screen.getByRole("alert").textContent).toContain(arLayers.loadFailed);
    fireEvent.click(screen.getByRole("button", { name: arLayers.retry }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
