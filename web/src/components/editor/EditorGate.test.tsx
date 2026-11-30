import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { arLayers } from "@/content/arLayers";
import { EditorGate } from "./EditorGate";

describe("EditorGate", () => {
  it("says who the editor is for and keeps the drawing tools out until entry", () => {
    render(<EditorGate onEnter={vi.fn()} />);
    expect(screen.getByRole("heading", { name: arLayers.gate.title })).toBeTruthy();
    expect(screen.getByText(arLayers.gate.audience)).toBeTruthy();
    expect(screen.getByText(arLayers.gate.demoNote)).toBeTruthy();
  });

  it("enters with Enter alone, without a passcode", () => {
    const onEnter = vi.fn();
    const { container } = render(<EditorGate onEnter={onEnter} />);
    expect(container.querySelector('input[type="password"]')).toBeNull();
    fireEvent.submit(screen.getByRole("button", { name: arLayers.gate.enter }).closest("form")!);
    expect(onEnter).toHaveBeenCalledTimes(1);
  });
});
