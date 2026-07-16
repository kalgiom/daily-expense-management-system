import { cn } from "@/lib/utils";
import { formatToman } from "@/lib/utils";
import type { MonthlyComparison } from "@/lib/queries/insight-queries";

/* ═══════════════════ مقایسه ماهانه (Server Component) ═══════════════════ */

interface MonthlyComparisonCardProps {
  comparison: MonthlyComparison;
}

export default function MonthlyComparisonCard({
  comparison,
}: MonthlyComparisonCardProps) {
  const { currentMonth, previousMonth, changePercent, direction } = comparison;

  // تعیین رنگ و آیکون جهت تغییر
  let directionColor = "text-slate-500";
  let directionBg = "bg-slate-100";
  let directionIcon: React.ReactNode = null;
  let directionLabel = "تغییری نداشته";

  if (direction === "increase") {
    directionColor = "text-rose-700";
    directionBg = "bg-rose-50 border-rose-200";
    directionIcon = (
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <line x1="12" y1="19" x2="12" y2="5" />
        <polyline points="5 12 12 5 19 12" />
      </svg>
    );
    directionLabel = "افزایش نسبت به ماه قبل";
  } else if (direction === "decrease") {
    directionColor = "text-emerald-700";
    directionBg = "bg-emerald-50 border-emerald-200";
    directionIcon = (
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <line x1="12" y1="5" x2="12" y2="19" />
        <polyline points="19 12 12 19 5 12" />
      </svg>
    );
    directionLabel = "کاهش نسبت به ماه قبل";
  } else if (direction === "unknown") {
    directionLabel = "داده کافی برای مقایسه نیست";
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm">
      {/* هدر */}
      <div className="px-6 py-4 border-b border-slate-100">
        <h2 className="font-bold text-foreground text-base">
          مقایسه ماهانه
        </h2>
        <p className="text-xs text-muted mt-0.5">
          مقایسه هزینه‌های ماه جاری با ماه قبل
        </p>
      </div>

      <div className="p-6">
        {/* کارت درصد تغییر */}
        {changePercent !== null && direction !== "unknown" && (
          <div
            className={cn(
              "rounded-xl border p-4 flex items-center gap-3 mb-5",
              directionBg
            )}
          >
            <div className={cn("shrink-0", directionColor)}>
              {directionIcon}
            </div>
            <div className="flex-1">
              <p className={cn("font-bold text-lg", directionColor)} dir="ltr" style={{ textAlign: "right" }}>
                {direction === "decrease" ? "-" : "+"}
                {new Intl.NumberFormat("fa-IR").format(Math.abs(changePercent))}٪
              </p>
              <p className="text-xs text-muted">{directionLabel}</p>
            </div>
          </div>
        )}

        {/* مقایسه دو ماه */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* ماه جاری */}
          <div className="rounded-xl border border-slate-200 p-4">
            <p className="text-xs text-muted mb-1">ماه جاری</p>
            <p className="font-bold text-foreground text-sm">
              {currentMonth.label || "—"}
            </p>
            <p
              className="text-lg font-bold text-foreground mt-2"
              dir="ltr"
              style={{ textAlign: "right" }}
            >
              {currentMonth.total > 0 ? formatToman(currentMonth.total) : "—"}
            </p>
            <p className="text-xs text-muted mt-1">
              {new Intl.NumberFormat("fa-IR").format(currentMonth.count)} تراکنش
            </p>
          </div>

          {/* ماه قبل */}
          <div className="rounded-xl border border-slate-200 p-4 bg-slate-50/40">
            <p className="text-xs text-muted mb-1">ماه قبل</p>
            <p className="font-bold text-foreground text-sm">
              {previousMonth.label || "—"}
            </p>
            <p
              className="text-lg font-bold text-muted mt-2"
              dir="ltr"
              style={{ textAlign: "right" }}
            >
              {previousMonth.total > 0 ? formatToman(previousMonth.total) : "—"}
            </p>
            <p className="text-xs text-muted mt-1">
              {new Intl.NumberFormat("fa-IR").format(previousMonth.count)} تراکنش
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
