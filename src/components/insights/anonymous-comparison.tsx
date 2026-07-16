import { formatToman } from "@/lib/utils";
import type { AnonymousComparison } from "@/lib/queries/insight-queries";

/* ═══════════════════ مقایسه ناشناس کاربران (Server Component) ═══════════════════ */

interface AnonymousComparisonCardProps {
  data: AnonymousComparison | null;
}

export default function AnonymousComparisonCard({
  data,
}: AnonymousComparisonCardProps) {
  if (!data) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="font-bold text-foreground text-base">
            مقایسه با سایر کاربران
          </h2>
          <p className="text-xs text-muted mt-0.5">
            میانگین هزینه‌های شما با دیگران (ناشناس)
          </p>
        </div>
        <div className="p-6 text-center">
          <p className="text-sm text-muted">
            در ماه جاری داده‌ی کافی برای مقایسه وجود ندارد.
          </p>
        </div>
      </div>
    );
  }

  const { userAmount, averageAmount, differencePercent, direction, totalUsers } =
    data;

  // تعیین رنگ و آیکون
  let directionColor = "text-slate-500";
  let directionBg = "bg-slate-50 border-slate-200";
  let directionText = "حدود میانگین";
  let directionIcon: React.ReactNode = (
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
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );

  if (direction === "above") {
    directionColor = "text-rose-700";
    directionBg = "bg-rose-50 border-rose-200";
    directionText = "بیشتر از میانگین";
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
  } else if (direction === "below") {
    directionColor = "text-emerald-700";
    directionBg = "bg-emerald-50 border-emerald-200";
    directionText = "کمتر از میانگین";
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
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm">
      {/* هدر */}
      <div className="px-6 py-4 border-b border-slate-100">
        <h2 className="font-bold text-foreground text-base">
          مقایسه با سایر کاربران
        </h2>
        <p className="text-xs text-muted mt-0.5">
          میانگین هزینه‌های شما با دیگران (ناشناس)
        </p>
      </div>

      <div className="p-6 space-y-5">
        {/* کارت درصد اختلاف */}
        {differencePercent !== null && (
          <div
            className={`rounded-xl border p-4 flex items-center gap-3 ${directionBg}`}
          >
            <div className={`shrink-0 ${directionColor}`}>
              {directionIcon}
            </div>
            <div className="flex-1">
              <p
                className={`font-bold text-lg ${directionColor}`}
                dir="ltr"
                style={{ textAlign: "right" }}
              >
                {direction === "above" ? "+" : ""}
                {new Intl.NumberFormat("fa-IR").format(differencePercent)}٪
              </p>
              <p className="text-xs text-muted">{directionText}</p>
            </div>
          </div>
        )}

        {/* مقایسه دو مقدار */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-xl border border-slate-200 p-4">
            <p className="text-xs text-muted mb-1">هزینه ماه شما</p>
            <p
              className="text-lg font-bold text-foreground"
              dir="ltr"
              style={{ textAlign: "right" }}
            >
              {userAmount > 0 ? formatToman(userAmount) : "—"}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 p-4 bg-slate-50/40">
            <p className="text-xs text-muted mb-1">
              میانگین سایر کاربران
            </p>
            <p
              className="text-lg font-bold text-muted"
              dir="ltr"
              style={{ textAlign: "right" }}
            >
              {averageAmount > 0 ? formatToman(averageAmount) : "—"}
            </p>
          </div>
        </div>

        {/* تعداد کاربران در مقایسه */}
        <p className="text-xs text-slate-400 text-center">
          مقایسه بر اساس {new Intl.NumberFormat("fa-IR").format(totalUsers)}{" "}
          کاربر فعال در ماه جاری — هیچ اطلاعات شخصی نمایش داده نمی‌شود.
        </p>

        {/* دسته‌هایی که کاربر بالاتر از میانگین است */}
        {data.aboveAverageCategories.length > 0 && (
          <div className="border-t border-slate-100 pt-4">
            <p className="text-sm font-medium text-muted mb-3">
              دسته‌هایی که هزینه شما بیشتر از میانگین است:
            </p>
            <div className="space-y-2">
              {data.aboveAverageCategories.map((cat) => (
                <div
                  key={cat.name}
                  className="flex items-center justify-between text-sm"
                >
                  <span className="text-foreground">{cat.name}</span>
                  <span
                    className="text-xs font-bold text-rose-600"
                    dir="ltr"
                  >
                    +{new Intl.NumberFormat("fa-IR").format(cat.differencePercent)}٪
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
