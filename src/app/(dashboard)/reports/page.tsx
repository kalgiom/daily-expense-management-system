import Link from "next/link";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { getCategoriesWithSubs } from "@/lib/queries/expense-queries";
import { getPaymentMethodsForUser, getPaymentMethodLabelsBatch } from "@/lib/queries/payment-method-queries";
import { getReportData } from "@/lib/queries/report-queries";
import {
  reportFilterSchema,
  REPORT_SORT_OPTIONS,
  type DatePreset,
  type ReportSortOption,
} from "@/lib/validations/report-schema";

import ReportSummaryCard from "@/components/reports/report-summary-card";
import ReportFiltersWrapper from "@/components/reports/report-filters-wrapper";
import ExpenseCategoryChart from "@/components/reports/expense-category-chart";
import ExpenseTrendChart from "@/components/reports/expense-trend-chart";
import ReportTable from "@/components/reports/report-table";
import ExportButtons from "@/components/reports/export-buttons";

/* ═══════════════════ صفحه گزارش‌ها ═══════════════════ */

const PAGE_SIZE = 10;

export const metadata = {
  title: "گزارش‌ها",
};

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;

  const params = await searchParams;

  /* پارس و اعتبارسنجی پارامترها */
  const presetRaw = (params.preset as DatePreset | undefined) ?? "month";
  const preset: DatePreset = ["today", "week", "month", "year", "custom"].includes(
    presetRaw
  )
    ? presetRaw
    : "month";

  const payRaw = params.pay;
  const paymentMethod = payRaw || undefined;

  const sortRaw = (params.sort as ReportSortOption | undefined) ?? "newest";
  const sort: ReportSortOption = REPORT_SORT_OPTIONS.includes(sortRaw)
    ? sortRaw
    : "newest";

  const page = Math.max(1, Number(params.page) || 1);

  const filters = {
    preset,
    from: params.from || undefined,
    to: params.to || undefined,
    categoryId: params.category || undefined,
    subCategoryId: params.sub || undefined,
    search: params.search || undefined,
    paymentMethod,
    page,
    pageSize: PAGE_SIZE,
    sort,
  };

  /* دریافت داده‌ها */
  const [reportData, categories, paymentMethods] = await Promise.all([
    getReportData(session.user.id, filters),
    getCategoriesWithSubs(session.user.id),
    getPaymentMethodsForUser(session.user.id),
  ]);

  /* دریافت برچسب‌های روش پرداخت برای جدول */
  const paymentValues = reportData.table.rows.map((r) => r.paymentMethod);
  const paymentLabels = await getPaymentMethodLabelsBatch(
    paymentValues,
    session.user.id
  );

  /* ساخت query string برای Export (بدون page — همه‌ی ردیف‌ها) */
  function buildExportQuery(): string {
    const qs = new URLSearchParams();
    qs.set("preset", preset);
    if (preset === "custom") {
      if (params.from) qs.set("from", params.from);
      if (params.to) qs.set("to", params.to);
    }
    if (params.category) qs.set("category", params.category);
    if (params.sub) qs.set("sub", params.sub);
    if (params.search) qs.set("search", params.search);
    if (paymentMethod) qs.set("pay", paymentMethod);
    if (sort && sort !== "newest") qs.set("sort", sort);
    return qs.toString();
  }

  /* ساخت لینک pagination با حفظ فیلترها */
  function buildPageUrl(pageNum: number): string {
    const qs = new URLSearchParams();
    qs.set("preset", preset);
    if (preset === "custom") {
      if (params.from) qs.set("from", params.from);
      if (params.to) qs.set("to", params.to);
    }
    if (params.category) qs.set("category", params.category);
    if (params.sub) qs.set("sub", params.sub);
    if (params.search) qs.set("search", params.search);
    if (paymentMethod) qs.set("pay", paymentMethod);
    if (sort && sort !== "newest") qs.set("sort", sort);
    if (pageNum > 1) qs.set("page", String(pageNum));
    const str = qs.toString();
    return str ? `/reports?${str}` : "/reports";
  }
  function getPaginationPages(
  current: number,
  total: number
): (number | "...")[] {
  const pages: (number | "...")[] = [];

  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  pages.push(1);

  if (current > 4) {
    pages.push("...");
  }

  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  for (let i = start; i <= end; i++) {
    pages.push(i);
  }

  if (current < total - 3) {
    pages.push("...");
  }

  pages.push(total);

  return pages;
}
  const exportQuery = buildExportQuery();
  const hasData = reportData.stats.transactionCount > 0;

  return (
    <div className="space-y-6">
      {/* ─── هدر ─── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">گزارش‌ها</h1>
          <p className="text-muted mt-1">
            گزارش‌های مالی و خلاصه هزینه‌های شما — بازه: {reportData.dateRangeLabel}
          </p>
        </div>
        <ExportButtons queryString={exportQuery} />
      </div>

      {/* ─── فیلترها ─── */}
      <ReportFiltersWrapper categories={categories} paymentMethods={paymentMethods} />

      {/* ─── کارت‌های آماری ─── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <ReportSummaryCard
          title="مجموع هزینه‌ها"
          color="blue"
          amount={reportData.stats.totalAmount}
          description={`در بازه انتخاب‌شده`}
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
        <ReportSummaryCard
          title="تعداد تراکنش‌ها"
          color="purple"
          asToman={false}
          amount={reportData.stats.transactionCount}
          description="در بازه انتخاب‌شده"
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
        <ReportSummaryCard
          title="میانگین هزینه"
          color="green"
          amount={reportData.stats.averageAmount}
          description="میانگین هر تراکنش"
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
              <path d="M3 3v18h18" />
              <path d="M7 14l4-4 4 4 6-6" />
            </svg>
          }
        />
        <ReportSummaryCard
          title="بیشترین هزینه"
          color="orange"
          amount={reportData.stats.maxAmount}
          description="بیشترین مبلغ ثبت‌شده"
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
              <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
              <polyline points="17 6 23 6 23 12" />
            </svg>
          }
        />
        <ReportSummaryCard
          title="کمترین هزینه"
          color="cyan"
          amount={reportData.stats.minAmount}
          description="کمترین مبلغ ثبت‌شده"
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
              <polyline points="23 18 13.5 8.5 8.5 13.5 1 6" />
              <polyline points="17 18 23 18 23 12" />
            </svg>
          }
        />
      </div>

      {/* ─── نمودارها ─── */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <ExpenseCategoryChart data={reportData.categoryChart} />
        <ExpenseTrendChart
          data={reportData.trendChart}
          mode={reportData.trendMode}
        />
      </div>

      {/* ─── جدول گزارش ─── */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-foreground text-base">
            جدول گزارش
          </h2>
          <p className="text-xs text-slate-400">
            {new Intl.NumberFormat("fa-IR").format(reportData.table.total)} نتیجه
          </p>
        </div>

        <ReportTable rows={reportData.table.rows} paymentLabels={paymentLabels} />

        {/* Pagination */}
        {reportData.table.totalPages > 1 && (
          <div className="flex items-center justify-center gap-1.5">
            {page > 1 && (
              <Link
                href={buildPageUrl(page - 1)}
                className="px-3 py-2 text-sm border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
              >
                قبلی
              </Link>
            )}

            {getPaginationPages(page, reportData.table.totalPages).map((p, index) =>
               p === "..." ? (
               <span
                key={`dots-${index}`}
                 className="px-3 py-2 text-sm text-slate-400"
                  >
                  ...
                 </span>
                 ) : (
                 <Link
                key={p}
                  href={buildPageUrl(p)}
             className={`w-9 h-9 flex items-center justify-center text-sm rounded-lg transition-colors ${
                  p === page
            ? "bg-primary text-white font-medium"
                    : "border border-slate-200 hover:bg-slate-50"
               }`}
    >
      {new Intl.NumberFormat("fa-IR").format(p)}
    </Link>
  )
)}

            {page < reportData.table.totalPages && (
              <Link
                href={buildPageUrl(page + 1)}
                className="px-3 py-2 text-sm border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
              >
                بعدی
              </Link>
            )}
          </div>
        )}
      </div>

      {!hasData && (
        <div className="bg-blue-50 border border-blue-200 rounded-2xl p-5 text-center">
          <p className="text-sm text-blue-700">
            در بازه انتخاب‌شده هزینه‌ای ثبت نشده است. می‌توانید بازه را تغییر دهید یا{" "}
            <Link
              href="/expenses/new"
              className="font-medium underline underline-offset-2"
            >
              هزینه جدیدی ثبت کنید
            </Link>
            .
          </p>
        </div>
      )}
    </div>
  );
}