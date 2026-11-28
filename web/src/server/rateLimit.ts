/**
 * Best-effort, in-memory request budget per client address. State is per
 * server instance, which is enough to stop casual replay against a public
 * demo; it is not a billing-grade quota (the provider balance is the hard cap).
 */
export type RateLimitOptions = {
  windowMs: number;
  maxPerWindow: number;
  maxPerInstancePerDay: number;
  /**
   * Cap on tracked addresses so a scanner cannot grow the Map without bound.
   * When the cap is hit, expired entries are dropped first; if the Map is still
   * full the request is refused (fail closed under a flood).
   */
  maxTrackedAddresses: number;
};

export type RateLimiter = {
  allow(address: string, now: number): boolean;
  reset(): void;
};

export const DEMO_MODEL_BUDGET: RateLimitOptions = {
  windowMs: 60_000,
  maxPerWindow: 5,
  maxPerInstancePerDay: 300,
  maxTrackedAddresses: 2_000,
};

export function createRateLimiter(options: RateLimitOptions): RateLimiter {
  const recentByAddress = new Map<string, number[]>();
  let dayStamp = "";
  let dayCount = 0;

  return {
    allow(address, now) {
      const today = new Date(now).toISOString().slice(0, 10);
      if (today !== dayStamp) {
        dayStamp = today;
        dayCount = 0;
      }
      if (dayCount >= options.maxPerInstancePerDay) return false;
      if (!recentByAddress.has(address) && recentByAddress.size >= options.maxTrackedAddresses) {
        for (const [key, stamps] of recentByAddress) {
          if (now - (stamps[stamps.length - 1] ?? 0) >= options.windowMs) recentByAddress.delete(key);
        }
        if (recentByAddress.size >= options.maxTrackedAddresses) return false;
      }
      const recent = (recentByAddress.get(address) ?? []).filter((at) => now - at < options.windowMs);
      if (recent.length >= options.maxPerWindow) {
        recentByAddress.set(address, recent);
        return false;
      }
      recent.push(now);
      recentByAddress.set(address, recent);
      dayCount += 1;
      return true;
    },
    reset() {
      recentByAddress.clear();
      dayStamp = "";
      dayCount = 0;
    },
  };
}

/**
 * Use the LAST x-forwarded-for entry: proxies append the address they saw, so
 * the last value is the one our own proxy wrote, while the first can be
 * prepended freely by the client to dodge a per-address limit.
 */
export function clientAddress(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",").map((part) => part.trim()).filter(Boolean);
  return forwarded?.[forwarded.length - 1] || "local";
}
