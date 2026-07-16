import Link from "next/link";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import {
  getExpenses,
  getCategoriesWithSubs,
  type ExpenseSortOption,
} from "@/lib/queries/expense-queries";
import { getPaymentMethodsForUser } from "@/lib/queries/payment-method-queries";
import ExpenseFiltersWrapper from "@/components/expenses/expense-filters-wrapper";
import ExpenseTable from "@/components/expenses/expense-table";

/* ═══════════════════ صفحه لیست هزینه‌ها ═══════════════════ */

const PAGE_SIZE = 10;

/* مقادیر معتبر sort برای اعتبارسنجی پارامتر URL */
const VALID_SORT_OPTIONS: ExpenseSortOption[] = [
  "newest",
  "oldest",
  "amount_desc",
  "amount_asc",
];

export const metadata = {
  title: "مدیریت هزینه‌ها",
};

export default async function ExpensesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;

  const params = await searchParams;

  /* خواندن فیلترها از URL */
  const page = Math.max(1, Number(params.page) || 1);

  /* پارس و اعتبارسنجی minAmount/maxAmount */
  const minAmountRaw = params.minAmount;
  const maxAmountRaw = params.maxAmount;
  const minAmount =
    minAmountRaw && !isNaN(Number(minAmountRaw)) && Number(minAmountRaw) > 0
      ? Number(minAmountRaw)
      : undefined;
  const maxAmount =
    maxAmountRaw && !isNaN(Number(maxAmountRaw)) && Number(maxAmountRaw) > 0
      ? Number(maxAmountRaw)
      : undefined;

  /* اعتبارسنجی sort — اگر نامعتبر بود، undefined (پیش‌فرض newest) */
  const sortParam = params.sort as ExpenseSortOption | undefined;
  const sort =
    sortParam && VALID_SORT_OPTIONS.includes(sortParam) ? sortParam : undefined;

  /* اعتبارسنجی ساده paymentMethod — فقط رشته‌های غیرخالی */
  const paymentMethod = params.pay?.trim() || undefined;

  const filters = {
    page,
    pageSize: PAGE_SIZE,
    from: params.from || undefined,
    to: params.to || undefined,
    categoryId: params.category || undefined,
    subCategoryId: params.sub || undefined,
    search: params.search || undefined,
    minAmount,
    maxAmount,
    paymentMethod,
    sort,
  };

  /* دریافت داده‌ها به‌صورت موازی */
  const [result, categories, paymentMethods] = await Promise.all([
    getExpenses(session.user.id, filters),
    getCategoriesWithSubs(session.user.id),
    getPaymentMethodsForUser(session.user.id),
  ]);

  /* ساخت لینک pagination با حفظ فیلترها */
  function buildPageUrl(pageNum: number): string {
    const qs = new URLSearchParams();
    if (params.from) qs.set("from", params.from);
    if (params.to) qs.set("to", params.to);
    if (params.category) qs.set("category", params.category);
    if (params.sub) qs.set("sub", params.sub);
    if (params.search) qs.set("search", params.search);
    if (params.pay) qs.set("pay", params.pay);
    if (minAmount) qs.set("minAmount", String(minAmount));
    if (maxAmount) qs.set("maxAmount", String(maxAmount));
    if (sort && sort !== "newest") qs.set("sort", sort);
    if (pageNum > 1) qs.set("page", String(pageNum));
    const str = qs.toString();
    return str ? `/expenses?${str}` : "/expenses";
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
  return (
    <div className="space-y-6">
      {/* ─── هدر ─── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            مدیریت هزینه‌ها
          </h1>
          <p className="text-muted mt-1">
            ثبت، ویرایش و حذف هزینه‌های روزانه شما
          </p>
        </div>

        <Link
          href="/expenses/new"
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-primary hover:bg-primary/90 rounded-lg transition-colors self-start sm:self-auto"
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

      {/* ─── فیلترها ─── */}
      <ExpenseFiltersWrapper categories={categories} paymentMethods={paymentMethods} />

      {/* ─── جدول ─── */}
      <ExpenseTable expenses={result.expenses} />

      {/* ─── Pagination ─── */}
      {result.totalPages > 1 && (
        <div className="flex items-center justify-center gap-1.5">
          {page > 1 && (
            <Link
              href={buildPageUrl(page - 1)}
              className="px-3 py-2 text-sm border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
            >
              قبلی
            </Link>
          )}

          {getPaginationPages(page, result.totalPages).map((p, index) =>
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

          {page < result.totalPages && (
            <Link
              href={buildPageUrl(page + 1)}
              className="px-3 py-2 text-sm border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
            >
              بعدی
            </Link>
          )}
        </div>
      )}

      {/* ─── خلاصه ─── */}
      <p className="text-xs text-slate-400 text-center">
        {new Intl.NumberFormat("fa-IR").format(result.total)} نتیجه یافت شد
      </p>
    </div>
  );
}