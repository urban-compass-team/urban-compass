import Link from "next/link";

export type AppSection = "map" | "irqah" | "requirements" | "editor";

type Section = { key: AppSection; href: string; label: string; restricted?: string };

const SECTIONS: Section[] = [
  { key: "map", href: "/", label: "الخريطة" },
  { key: "irqah", href: "/irqah", label: "قطعة عرقة 193" },
  { key: "requirements", href: "/requirements", label: "البنود المستخرجة" },
  {
    key: "editor",
    href: "/editor",
    label: "محرر النطاقات",
    restricted: "للجهات المختصة فقط (مثل أمانة منطقة الرياض) — يتطلب تسجيل الدخول",
  },
];

function LockIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-3.5 fill-none stroke-current stroke-2">
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  );
}

/**
 * Navy top bar in the Tiktech brand style: logo, the app's pages, prototype label.
 * It is `h-14` (3.5rem); full-viewport pages below it subtract that height.
 * The editor tab carries a lock: the page asks for an editor sign-in first.
 */
export function AppHeader({ active }: { active: AppSection }) {
  return (
    <header className="relative z-30 flex h-14 shrink-0 items-center gap-3 bg-navy-900 px-3 text-white md:gap-6 md:px-5">
      <Link href="/" className="flex shrink-0 items-center gap-2" aria-label="بوصلة العمران — الخريطة">
        {/* eslint-disable-next-line @next/next/no-img-element -- small static brand mark */}
        <img src="/brand/compass-on-dark.png" alt="" width={32} height={32} className="size-8" />
        <span className="hidden flex-col leading-tight sm:flex">
          <span className="text-sm font-bold">بوصلة العمران</span>
          <span lang="en" dir="ltr" className="text-[10px] text-white/60">Urban Compass</span>
        </span>
      </Link>

      <nav aria-label="أقسام التطبيق" className="flex min-w-0 items-center gap-1 overflow-x-auto">
        {SECTIONS.map(({ key, href, label, restricted }) => {
          const current = key === active;
          return (
            <Link
              key={key}
              href={href}
              title={restricted}
              aria-current={current ? "page" : undefined}
              className={`flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-400 ${
                current ? "bg-teal-400 text-navy-900" : "text-white/80 hover:bg-white/10 hover:text-white"
              } ${restricted && !current ? "ring-1 ring-white/20" : ""}`}
            >
              {restricted && <LockIcon />}
              {label}
              {restricted && <span className="sr-only"> ({restricted})</span>}
            </Link>
          );
        })}
      </nav>

      <span className="ms-auto hidden shrink-0 rounded-full bg-white/10 px-3 py-1 text-xs text-white/80 md:inline">
        نموذج أولي · فريق Tiktech
      </span>
    </header>
  );
}
