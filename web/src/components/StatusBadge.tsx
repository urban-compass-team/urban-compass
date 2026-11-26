export type StatusTone = "prototype" | "unverified" | "unavailable";

const toneClasses: Record<StatusTone, string> = {
  prototype: "border-[#c8d9cf] bg-[#edf4ef] text-[#345d4a]",
  unverified: "border-[#e9d5a4] bg-[#fff7e7] text-[#795619]",
  unavailable: "border-[#e2e4df] bg-[#f4f5f2] text-[#666d68]",
};

export function StatusBadge({
  children,
  tone,
}: {
  children: React.ReactNode;
  tone: StatusTone;
}) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold leading-none ${toneClasses[tone]}`}
    >
      {children}
    </span>
  );
}
