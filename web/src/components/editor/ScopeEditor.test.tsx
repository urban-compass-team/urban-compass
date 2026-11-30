/**
 * First load of the editor's server data. On 30 Nov 2026 GET /api/regions hung
 * on one server instance, and because session, layers and regions loaded
 * together the sign-in box and the layers never appeared. Each now loads on its
 * own, and a failed part shows an Arabic message with a retry.
 */
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { arLayers } from "@/content/arLayers";
import type { Authority } from "@/lib/layers/model";
import { createLayersClient } from "./layersClient";
import ScopeEditor from "./ScopeEditor";

// MapLibre needs WebGL, which jsdom does not have; the map is not under test here.
vi.mock("./EditorMap", () => ({ default: () => null }));

const authority: Authority = {
  id: "11111111-1111-4111-8111-111111111111", nameAr: "أمانة منطقة الرياض", color: "#1d4ed8", regionCount: 0, documents: [],
  createdBy: "خالد", createdAt: "2026-11-30T00:00:00.000Z", updatedAt: "2026-11-30T00:00:00.000Z",
};

type RegionsAnswer = "unavailable" | "hang" | "ok";

/** A fake server: session and layers answer at once; regions answer as told for each request. */
function server(regionAnswers: RegionsAnswer[]) {
  const answers = [...regionAnswers];
  const fetcher = (async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const path = String(input);
    if (path === "/api/editor/session") return Response.json({ editingEnabled: true, storage: "postgres", editor: null });
    if (path === "/api/layers") return Response.json({ storage: "postgres", authorities: [authority], suggestions: [] });
    if (path === "/api/regions") {
      const answer = answers.shift() ?? "ok";
      if (answer === "ok") return Response.json({ storage: "postgres", regions: [] });
      if (answer === "unavailable") return Response.json({ error: "unavailable", message: "…" }, { status: 503 });
      return new Promise<Response>((_resolve, reject) => init.signal?.addEventListener("abort", () => reject(init.signal?.reason)));
    }
    return Response.json({ error: "not_found" }, { status: 404 });
  }) as typeof fetch;
  return fetcher;
}

describe("ScopeEditor first load", () => {
  it("shows the sign-in box and the layers when regions fail, with a retry that clears the error", async () => {
    render(<ScopeEditor client={createLayersClient(server(["unavailable", "ok"]))} />);

    expect(await screen.findByRole("heading", { name: arLayers.session.title })).toBeTruthy();
    expect(await screen.findByRole("heading", { name: `${arLayers.panel.title} (1)` })).toBeTruthy();
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain(arLayers.load.regions);
    expect(alert.textContent).not.toContain(arLayers.load.layers);

    await userEvent.setup().click(screen.getByRole("button", { name: arLayers.load.retry }));
    await vi.waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
  });

  it("does not wait for a regions request that hangs, and reports it once the request times out", async () => {
    render(<ScopeEditor client={createLayersClient(server(["hang"]), { timeoutMs: 1_500 })} />);

    // Well before the regions request gives up.
    expect(await screen.findByRole("heading", { name: arLayers.session.title }, { timeout: 500 })).toBeTruthy();
    expect(await screen.findByRole("heading", { name: `${arLayers.panel.title} (1)` }, { timeout: 500 })).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();

    expect((await screen.findByRole("alert", {}, { timeout: 3_000 })).textContent).toContain(arLayers.load.regions);
    expect(screen.getByRole("button", { name: arLayers.load.retry })).toBeTruthy();
  });
});
