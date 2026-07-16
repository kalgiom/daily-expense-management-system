import { cn } from "@/lib/utils";
import type { HealthScore } from "@/lib/queries/insight-queries";

/* ═══════════════════ کارت امتیاز وضعیت (Health Score) ═══════════════════ */

interface HealthScoreCardProps {
  data: HealthScore | null;
}

const colorStyles = {
  emerald: {
    bg: "bg-emerald-50",
    border: "border-emerald-200",
    text: "text-emerald-700",
    ring: "text-emerald-500",
    bar: "bg-emerald-500",
  },
  blue: {
    bg: "bg-blue-50",
    border: "border-blue-200",
    text: "text-blue-700",
    ring: "text-blue-500",
    bar: "bg-blue-500",
  },
  amber: {
    bg: "bg-amber-50",
    border: "border-amber-200",
    text: "text-amber-700",
    ring: "text-amber-500",
    bar: "bg-amber-500",
  },
  rose: {
    bg: "bg-rose-50",
    border: "border-rose-200",
    text: "text-rose-700",
    ring: "text-rose-500",
    bar: "bg-rose-500",
  },
} as const;

export default function HealthScoreCard({ data }: HealthScoreCardProps) {
  if (!data) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="font-bold text-foreground text-base">
            وضعیت کلی هزینه‌ها
          </h2>
          <p className="text-xs text-muted mt-0.5">
            ارزیابی جامع الگوی هزینه‌کرد شما
          </p>
        </div>
        <div className="p-6 text-center">
          <p className="text-sm text-muted">
            داده کافی برای محاسبه امتیاز موجود نیست.
          </p>
        </div>
      </div>
    );
  }

  const s = colorStyles[data.color];

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm">
      {/* هدر */}
      <div className="px-6 py-4 border-b border-slate-100">
        <h2 className="font-bold text-foreground text-base">
          وضعیت کلی هزینه‌ها
        </h2>
        <p className="text-xs text-muted mt-0.5">
          ارزیابی جامع الگوی هزینه‌کرد شما
        </p>
      </div>

      <div className="p-6">
        <div className="flex items-center gap-5">
          {/* امتیاز دایره‌ای */}
          <div className="shrink-0">
            <div
              className={cn(
                "w-24 h-24 rounded-full border-4 flex flex-col items-center justify-center",
                s.bg,
                s.border
              )}
            >
              <p className={cn("text-2xl font-bold", s.text)} dir="ltr">
                {new Intl.NumberFormat("fa-IR").format(data.score)}
              </p>
              <p className="text-[10px] text-muted">از ۱۰۰</p>
            </div>
          </div>

          {/* سطح + توضیح */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-sm text-muted">سطح:</span>
              <span
                className={cn(
                  "px-2.5 py-1 text-xs font-bold rounded-full",
                  s.bg,
                  s.text
                )}
              >
                {data.levelLabel}
              </span>
            </div>
            <p className="text-sm text-foreground/80 leading-relaxed">
              {data.description}
            </p>
          </div>
        </div>

        {/* نوار پیشرفت */}
        <div className="mt-5">
          <div className="flex items-center justify-between text-xs text-muted mb-1.5">
            <span>۰</span>
            <span>امتیاز شما</span>
            <span>۱۰۰</span>
          </div>
          <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className={cn("h-full rounded-full transition-all duration-700", s.bar)}
              style={{ width: `${data.score}%` }}
            />
          </div>
        </div>

        {/* راهنمای سطوح */}
        <div className="mt-5 grid grid-cols-4 gap-2 text-center">
          {[
            { label: "عالی", color: "bg-emerald-500", threshold: "۸۰+" },
            { label: "خوب", color: "bg-blue-500", threshold: "۶۰-۷۹" },
            { label: "متوسط", color: "bg-amber-500", threshold: "۴۰-۵۹" },
            { label: "بد", color: "bg-rose-500", threshold: "<۴۰" },
          ].map((item) => (
            <div key={item.label} className="text-center">
              <div
                className={cn(
                  "h-1.5 rounded-full mb-1.5",
                  item.color,
                  data.levelLabel === item.label ? "opacity-100" : "opacity-30"
                )}
              />
              <p className="text-[10px] font-medium text-foreground">
                {item.label}
              </p>
              <p className="text-[10px] text-muted">{item.threshold}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
