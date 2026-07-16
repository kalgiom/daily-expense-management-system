import { formatToman } from "@/lib/utils";
import type { CategoryAnalysis } from "@/lib/queries/insight-queries";

/* ═══════════════════ تحلیل دسته‌بندی‌ها (Server Component) ═══════════════════ */

interface SpendingAnalysisProps {
  analysis: CategoryAnalysis;
}

export default function SpendingAnalysis({
  analysis,
}: SpendingAnalysisProps) {
  const hasData = analysis.items.length > 0;

  if (!hasData) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6">
        <h2 className="font-bold text-foreground text-base mb-1">
          تحلیل دسته‌بندی‌ها
        </h2>
        <p className="text-xs text-muted mb-4">
          سهم هر دسته از هزینه‌های ماه جاری
        </p>
        <div className="py-10 text-center">
          <p className="text-sm text-muted">
            هنوز در ماه جاری هزینه‌ای ثبت نشده است.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm">
      {/* هدر */}
      <div className="px-6 py-4 border-b border-slate-100">
        <h2 className="font-bold text-foreground text-base">
          تحلیل دسته‌بندی‌ها
        </h2>
        <p className="text-xs text-muted mt-0.5">
          سهم هر دسته از هزینه‌های ماه جاری
        </p>
      </div>

      <div className="p-6 space-y-4">
        {/* خلاصه بیشترین و کمترین */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {analysis.topCategory && (
            <div className="rounded-xl border border-rose-100 bg-rose-50/40 p-4">
              <p className="text-xs text-muted mb-1">پرهزینه‌ترین دسته</p>
              <p className="font-bold text-rose-700">
                {analysis.topCategory.name}
              </p>
              <p className="text-xs text-muted mt-1" dir="ltr" style={{ textAlign: "right" }}>
                {formatToman(analysis.topCategory.total)} • {analysis.topCategory.percent}٪
              </p>
            </div>
          )}
          {analysis.bottomCategory &&
            analysis.items.length > 1 &&
            analysis.bottomCategory.name !== analysis.topCategory?.name && (
              <div className="rounded-xl border border-emerald-100 bg-emerald-50/40 p-4">
                <p className="text-xs text-muted mb-1">کم‌هزینه‌ترین دسته</p>
                <p className="font-bold text-emerald-700">
                  {analysis.bottomCategory.name}
                </p>
                <p className="text-xs text-muted mt-1" dir="ltr" style={{ textAlign: "right" }}>
                  {formatToman(analysis.bottomCategory.total)} • {analysis.bottomCategory.percent}٪
                </p>
              </div>
            )}
        </div>

        {/* لیست کامل دسته‌ها */}
        <div className="space-y-3 pt-2">
          <p className="text-sm font-medium text-muted">
            جزئیات سهم دسته‌ها
          </p>
          {analysis.items.map((item, idx) => (
            <div key={item.name}>
              <div className="flex items-center justify-between text-sm mb-1.5">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400">
                    {new Intl.NumberFormat("fa-IR").format(idx + 1)}
                  </span>
                  <span className="text-foreground">{item.name}</span>
                </div>
                <span className="text-muted text-xs">{item.percent}٪</span>
              </div>
              <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${item.percent}%`,
                    backgroundColor: "#3b82f6",
                  }}
                />
              </div>
              <p className="text-[11px] text-muted mt-1" dir="ltr" style={{ textAlign: "right" }}>
                {formatToman(item.total)}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
