import Link from "next/link";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { getInsights } from "@/lib/queries/insight-queries";
import { formatToman } from "@/lib/utils";
import InsightCard from "@/components/insights/insight-card";
import SpendingAnalysis from "@/components/insights/spending-analysis";
import MonthlyComparisonCard from "@/components/insights/monthly-comparison";
import AnonymousComparisonCard from "@/components/insights/anonymous-comparison";
import HealthScoreCard from "@/components/insights/health-score-card";

/* ═══════════════════ صفحه تحلیل مصرف ═══════════════════ */

export const metadata = {
  title: "تحلیل مصرف",
};

export default async function InsightsPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;

  const insights = await getInsights(session.user.id);

  if (!insights.hasData) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">تحلیل مصرف</h1>
          <p className="text-muted mt-1">
            تحلیل الگوهای هزینه و ارائه پیشنهادات بهینه‌سازی
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm">
          <div className="p-10 text-center">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="text-slate-400"
              >
                <line x1="18" y1="20" x2="18" y2="10" />
                <line x1="12" y1="20" x2="12" y2="4" />
                <line x1="6" y1="20" x2="6" y2="14" />
              </svg>
            </div>
            <p className="text-muted text-sm">هنوز هزینه‌ای ثبت نشده است.</p>
            <p className="text-slate-400 text-xs mt-1">
              برای مشاهده تحلیل‌ها، ابتدا چند هزینه ثبت کنید.
            </p>
            <Link
              href="/expenses/new"
              className="inline-flex items-center gap-1.5 mt-4 px-4 py-2 text-sm font-medium text-white bg-primary hover:bg-primary/90 rounded-lg transition-colors"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              ثبت هزینه جدید
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* ─── هدر ─── */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">تحلیل مصرف</h1>
        <p className="text-muted mt-1">
          تحلیل الگوهای هزینه و ارائه پیشنهادات بهینه‌سازی
        </p>
      </div>

      {/* ─── پیشنهادهای هوشمند ─── */}
      {insights.suggestions.length > 0 && (
        <div className="space-y-3">
          <h2 className="font-bold text-foreground text-base">
            پیشنهادهای هوشمند
          </h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {insights.suggestions.map((s, idx) => {
              // نگاشت نوع پیشنهاد به نوع کارت InsightCard
              const typeMap = {
                top_category: "info" as const,
                anomaly: "warning" as const,
                comparison: "tip" as const,
                general: "info" as const,
              };
              return (
                <InsightCard
                  key={idx}
                  type={typeMap[s.type]}
                  title={
                    s.type === "top_category"
                      ? "دسته پرهزینه"
                      : s.type === "anomaly"
                      ? "افزایش غیرعادی"
                      : s.type === "comparison"
                      ? "مقایسه ماهانه"
                      : "پیشنهاد"
                  }
                >
                  <p>{s.text}</p>
                </InsightCard>
              );
            })}
          </div>
        </div>
      )}

      {/* ─── تحلیل دسته‌ها + مقایسه ماهانه ─── */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <SpendingAnalysis analysis={insights.categoryAnalysis} />
        <MonthlyComparisonCard comparison={insights.monthlyComparison} />
      </div>

      {/* ─── امتیاز وضعیت + مقایسه ناشناس (فاز ۶) ─── */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <HealthScoreCard data={insights.healthScore} />
        <AnonymousComparisonCard data={insights.anonymousComparison} />
      </div>

      {/* ─── هشدارهای افزایش غیرعادی ─── */}
      {insights.anomalies.length > 0 && (
        <div className="space-y-3">
          <h2 className="font-bold text-foreground text-base">
            تشخیص افزایش غیرعادی
          </h2>
          <p className="text-xs text-muted">
            دسته‌هایی که نسبت به میانگین ۳ ماه گذشته افزایش قابل‌توجه داشته‌اند
          </p>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {insights.anomalies.map((alert, idx) => (
              <InsightCard
                key={idx}
                type={alert.severity === "critical" ? "critical" : "warning"}
                title={`دسته «${alert.categoryName}»`}
              >
                <p className="mb-2">
                  هزینه این ماه{" "}
                  <span className="font-bold text-rose-700" dir="ltr">
                    {formatToman(alert.currentAmount)}
                  </span>{" "}
                  بوده، در حالی که میانگین ۳ ماه گذشته{" "}
                  <span className="font-bold" dir="ltr">
                    {formatToman(alert.averagePrevious)}
                  </span>{" "}
                  بوده است.
                </p>
                <p className="text-xs">
                  میزان افزایش:{" "}
                  <span className="font-bold text-rose-700" dir="ltr">
                    +{new Intl.NumberFormat("fa-IR").format(alert.changePercent)}٪
                  </span>
                </p>
              </InsightCard>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
