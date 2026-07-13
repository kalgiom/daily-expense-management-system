import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { toJalaliDisplay } from "@/lib/jalali";
import { formatToman } from "@/lib/utils";
import {
  getDashboardStats,
  getRecentExpenses,
  getCategoryBreakdown,
} from "@/lib/queries/dashboard-queries";
import StatCard from "@/components/dashboard/stat-card";
import RecentExpenses from "@/components/dashboard/recent-expenses";
import CategoryOverview from "@/components/dashboard/category-overview";

/* ═══════════════════ صفحه داشبورد ═══════════════════ */
export default async function DashboardPage() {
  /* دریافت نشست کاربر */
  const session = await auth.api.getSession({ headers: await headers() });
  const userId = session?.user?.id;
  const userName = session?.user?.name ?? "کاربر";

  /* تاریخ شمسی امروز */
  const todayJalali = toJalaliDisplay(new Date());

  /* دریافت داده واقعی از دیتابیس */
  const [stats, expenses, categories] = await Promise.all([
    userId ? getDashboardStats(userId) : null,
    userId ? getRecentExpenses(userId) : [],
    userId ? getCategoryBreakdown(userId) : [],
  ]);

  /* فرمت مقادیر کارت‌ها */
  const hasExpenses = (stats?.transactionCount ?? 0) > 0;
  const persianCount = hasExpenses
    ? new Intl.NumberFormat("fa-IR").format(stats!.transactionCount)
    : undefined;

  return (
    <div className="space-y-6">
      {/* ─── بخش خوش‌آمدگویی ─── */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 lg:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">
              سلام، {userName}
            </h1>
            <p className="text-muted mt-1.5 leading-relaxed">
              به سامانه ثبت هزینه‌های روزانه خوش آمدید. هزینه‌های خود را ثبت
              کنید و آمار مالی خود را تحلیل نمایید.
            </p>
          </div>

          {/* تاریخ شمسی */}
          <div className="flex items-center gap-2 text-sm text-muted bg-slate-50 px-4 py-2.5 rounded-xl shrink-0 self-start sm:self-auto">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-slate-400 shrink-0"
            >
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
            <span>{todayJalali}</span>
          </div>
        </div>
      </div>

      {/* ─── کارت‌های آمار ─── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="مجموع هزینه‌ها"
          color="blue"
          value={hasExpenses ? formatToman(stats!.totalExpenses) : undefined}
          description={
            hasExpenses ? "مجموع کل هزینه‌های ثبت‌شده" : undefined
          }
          icon={
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="12" y1="1" x2="12" y2="23" />
              <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
            </svg>
          }
        />
        <StatCard
          title="هزینه این ماه"
          color="green"
          value={
            hasExpenses ? formatToman(stats!.monthExpenses) : undefined
          }
          description={
            hasExpenses
              ? stats!.monthExpenses > 0
                ? "مجموع هزینه‌های ماه جاری"
                : "هزینه‌ای این ماه ثبت نشده"
              : undefined
          }
          icon={
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
          }
        />
        <StatCard
          title="تعداد تراکنش‌ها"
          color="purple"
          value={persianCount}
          description={
            hasExpenses ? "تعداد کل تراکنش‌های ثبت‌شده" : undefined
          }
          icon={
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
            </svg>
          }
        />
        <StatCard
          title="پرهزینه‌ترین دسته"
          color="orange"
          value={stats?.topCategoryName ?? undefined}
          description={
            hasExpenses ? "بیشترین هزینه در این دسته" : undefined
          }
          icon={
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="18" y1="20" x2="18" y2="10" />
              <line x1="12" y1="20" x2="12" y2="4" />
              <line x1="6" y1="20" x2="6" y2="14" />
            </svg>
          }
        />
      </div>

      {/* ─── آخرین تراکنش‌ها ─── */}
      <RecentExpenses expenses={expenses} />

      {/* ─── تحلیل دسته‌بندی‌ها ─── */}
      <CategoryOverview data={categories} />
    </div>
  );
}