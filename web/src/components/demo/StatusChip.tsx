import { ar } from "@/content/ar";
import type { Status } from "@/contracts";

const styles: Record<Status, string> = {
  verified: "bg-emerald-100 text-emerald-900 ring-emerald-300",
  partial: "bg-amber-100 text-amber-900 ring-amber-300",
  unknown: "bg-gray-200 text-gray-800 ring-gray-400",
  conflicting: "bg-red-100 text-red-900 ring-red-300",
  demo: "bg-violet-100 text-violet-900 ring-violet-300",
};

/** Small pill naming one of the five evidence statuses in Arabic. */
export function StatusChip({ status }: { status: Status }) {
  return (
    <span
      data-testid={`status-${status}`}
      className={`inline-flex w-fit items-center rounded-full px-2 py-0.5 text-xs font-bold ring-1 ${styles[status]}`}
    >
      {ar.statuses[status]}
    </span>
  );
}
