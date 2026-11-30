import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { arLayers } from "@/content/arLayers";
import { EditorGate } from "./EditorGate";

const signIn = vi.fn(async () => null);

describe("EditorGate", () => {
  it("explains who the editor is for and asks for sign-in, without the drawing tools", () => {
    render(<EditorGate session={{ editingEnabled: true, storage: "postgres", editor: null }} sessionFailed={false} onSignIn={signIn} />);
    expect(screen.getByRole("heading", { name: arLayers.gate.title })).toBeTruthy();
    expect(screen.getByText(arLayers.gate.audience)).toBeTruthy();
    expect(screen.getByRole("button", { name: arLayers.session.signIn })).toBeTruthy();
  });

  it("says editing is off when the deployment has no editor passcode", () => {
    render(<EditorGate session={{ editingEnabled: false, storage: "postgres", editor: null }} sessionFailed={false} onSignIn={signIn} />);
    expect(screen.getByText(arLayers.session.disabled)).toBeTruthy();
    expect(screen.queryByRole("button", { name: arLayers.session.signIn })).toBeNull();
  });

  it("shows a checking state, then an error if the session cannot be read", () => {
    const { rerender } = render(<EditorGate session={null} sessionFailed={false} onSignIn={signIn} />);
    expect(screen.getByText(arLayers.gate.checking)).toBeTruthy();
    rerender(<EditorGate session={null} sessionFailed onSignIn={signIn} />);
    expect(screen.getByText(arLayers.gate.sessionFailed)).toBeTruthy();
  });
});
