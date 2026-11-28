/**
 * Demo activity vocabulary, in a dependency-free module so both the client UI
 * and the server pipeline share ONE filter rule (and the heavy topology module
 * never enters the browser bundle).
 */
export type DemoActivityId = "residential" | "restaurant";

/** What a clause declares about the activities it is a candidate for. */
export type ActivityScope = "all" | DemoActivityId;

export const demoActivities: { id: DemoActivityId; labelAr: string }[] = [
  { id: "residential", labelAr: "مبنى سكني" },
  { id: "restaurant", labelAr: "مطعم" },
];

/** Single source of truth for "does this clause stay when this activity is chosen?". */
export function appliesToActivity(scope: ActivityScope, activity: DemoActivityId): boolean {
  return scope === "all" || scope === activity;
}
