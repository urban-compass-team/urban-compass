import { describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { AUTHORITY_REGIONS_URL, useAuthorityRegions } from "./useAuthorityRegions";

const collection = (count: number) => ({
  type: "FeatureCollection",
  features: Array.from({ length: count }, (_, i) => ({ type: "Feature", id: `r${i}`, geometry: null, properties: {} })),
  metadata: { storage: "memory", authorities: [] },
});

describe("useAuthorityRegions", () => {
  it("loads the regions and reloads when the tab becomes visible again", async () => {
    const fetcher = vi.fn()
      .mockResolvedValueOnce(Response.json(collection(1)))
      .mockResolvedValueOnce(Response.json(collection(2)));
    const { result } = renderHook(() => useAuthorityRegions(fetcher as unknown as typeof fetch));
    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(fetcher).toHaveBeenCalledWith(AUTHORITY_REGIONS_URL, expect.objectContaining({ cache: "no-store" }));
    expect(result.current.data?.features).toHaveLength(1);

    await act(async () => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await waitFor(() => expect(result.current.data?.features).toHaveLength(2));
  });

  it("reports an error instead of showing stale or invented data", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response("nope", { status: 500 }));
    const { result } = renderHook(() => useAuthorityRegions(fetcher as unknown as typeof fetch, []));
    await waitFor(() => expect(result.current.status).toBe("error"));
    expect(result.current.data).toBeNull();
  });

  it("retries a failed load on its own before giving up", async () => {
    const fetcher = vi.fn()
      .mockResolvedValueOnce(new Response("cold start", { status: 500 }))
      .mockResolvedValueOnce(Response.json(collection(2)));
    const { result } = renderHook(() => useAuthorityRegions(fetcher as unknown as typeof fetch, [0]));
    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(result.current.data?.features).toHaveLength(2);
  });

  it("abandons a request that never answers and retries it", async () => {
    // A server that hangs: the request only ends when its signal aborts.
    const hang = (_url: string, init: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init.signal?.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
      });
    const fetcher = vi.fn()
      .mockImplementationOnce(hang)
      .mockResolvedValueOnce(Response.json(collection(2)));
    const { result } = renderHook(() => useAuthorityRegions(fetcher as unknown as typeof fetch, [0], 20));
    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(result.current.data?.features).toHaveLength(2);
  });

  it("stops after the retries and loads again when asked", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response("down", { status: 500 }));
    const { result } = renderHook(() => useAuthorityRegions(fetcher as unknown as typeof fetch, [0, 0]));
    await waitFor(() => expect(result.current.status).toBe("error"));
    expect(fetcher).toHaveBeenCalledTimes(3);

    fetcher.mockResolvedValue(Response.json(collection(1)));
    await act(async () => {
      result.current.retry();
    });
    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(result.current.data?.features).toHaveLength(1);
  });
});
