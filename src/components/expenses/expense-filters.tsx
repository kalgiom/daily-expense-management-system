"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { CategoryWithSubs, ExpenseSortOption } from "@/lib/queries/expense-queries";
import type { PaymentMethodOption } from "@/lib/queries/payment-method-queries";
import JalaliDatePicker from "@/components/ui/jalali-date-picker";
import AmountInput from "@/components/ui/amount-input";

/* ═══════════════════ فیلترهای لیست هزینه‌ها ═══════════════════ */

interface ExpenseFiltersProps {
  categories: CategoryWithSubs[];
  paymentMethods: PaymentMethodOption[];
}

/* گزینه‌های مرتب‌سازی برای نمایش در select */
const SORT_OPTIONS: { value: ExpenseSortOption; label: string }[] = [
  { value: "newest", label: "جدیدترین" },
  { value: "oldest", label: "قدیمی‌ترین" },
  { value: "amount_desc", label: "بیشترین مبلغ" },
  { value: "amount_asc", label: "کمترین مبلغ" },
];

export default function ExpenseFilters({ categories, paymentMethods }: ExpenseFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();

  /* مقدار اولیه از URL */
  const [search, setSearch] = useState(sp.get("search") ?? "");
  const [category, setCategory] = useState(sp.get("category") ?? "");
  const [sub, setSub] = useState(sp.get("sub") ?? "");
  const [from, setFrom] = useState(sp.get("from") ?? "");
  const [to, setTo] = useState(sp.get("to") ?? "");
  const [paymentMethod, setPaymentMethod] = useState(sp.get("pay") ?? "");

  /* مقادیر مبلغ — به‌صورت number یا string خالی */
  const minAmountParam = sp.get("minAmount");
  const maxAmountParam = sp.get("maxAmount");
  const [minAmount, setMinAmount] = useState<number | "">(
    minAmountParam && !isNaN(Number(minAmountParam)) ? Number(minAmountParam) : ""
  );
  const [maxAmount, setMaxAmount] = useState<number | "">(
    maxAmountParam && !isNaN(Number(maxAmountParam)) ? Number(maxAmountParam) : ""
  );

  /* مقدار sort — پیش‌فرض "newest" */
  const sortParam = sp.get("sort") as ExpenseSortOption | null;
  const [sort, setSort] = useState<ExpenseSortOption>(
    sortParam && SORT_OPTIONS.some((o) => o.value === sortParam)
      ? sortParam
      : "newest"
  );

  const selectedCat = categories.find((c) => c.id === category);
  const subCategories = selectedCat?.subCategories ?? [];

  function handleCategoryChange(catId: string) {
    setCategory(catId);
    setSub("");
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (search.trim()) params.set("search", search.trim());
    if (category) params.set("category", category);
    if (sub) params.set("sub", sub);
    if (from.trim()) params.set("from", from.trim());
    if (to.trim()) params.set("to", to.trim());
    if (typeof minAmount === "number" && minAmount > 0) {
      params.set("minAmount", String(minAmount));
    }
    if (typeof maxAmount === "number" && maxAmount > 0) {
      params.set("maxAmount", String(maxAmount));
    }
    if (paymentMethod) params.set("pay", paymentMethod);
    /* sort فقط اگر غیر از پیش‌فرض باشد در URL گذاشته می‌شود */
    if (sort && sort !== "newest") params.set("sort", sort);
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  }

  function handleReset() {
    setSearch("");
    setCategory("");
    setSub("");
    setFrom("");
    setTo("");
    setMinAmount("");
    setMaxAmount("");
    setSort("newest");
    setPaymentMethod("");
    router.push(pathname);
  }

  /* آیا هیچ فیلتری فعال است؟ (sort پیش‌فرض را فیلتر در نظر نمی‌گیریم) */
  const hasFilters =
    search ||
    category ||
    sub ||
    from ||
    to ||
    paymentMethod ||
    (typeof minAmount === "number" && minAmount > 0) ||
    (typeof maxAmount === "number" && maxAmount > 0) ||
    sort !== "newest";

  /* کلاس‌های مشترک input — هماهنگ با JalaliDatePicker و AmountInput */
  const inputCls =
    "w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"

  /* دسته‌بندی روش‌های پرداخت */
  const defaultMethods = paymentMethods.filter((m) => !m.isCustom);
  const customMethods = paymentMethods.filter((m) => m.isCustom);

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 lg:p-5"
    >
      {/* ─── ردیف اول فیلترها ─── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {/* ─── جستجو (۲ ستون) ─── */}
        <div className="xl:col-span-1">
          <label className="block text-xs font-medium text-muted mb-1.5">
            جستجو در عنوان
          </label>
          <input
            type="text"
            placeholder="عنوان یا توضیح هزینه..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={inputCls}
          />
        </div>

        {/* ─── دسته‌بندی ─── */}
        <div>
          <label className="block text-xs font-medium text-muted mb-1.5">
            دسته‌بندی
          </label>
          <select
            value={category}
            onChange={(e) => handleCategoryChange(e.target.value)}
            className={inputCls}
          >
            <option value="">همه دسته‌ها</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {/* ─── زیردسته ─── */}
        <div>
          <label className="block text-xs font-medium text-muted mb-1.5">
            زیردسته
          </label>
          <select
            value={sub}
            onChange={(e) => setSub(e.target.value)}
            disabled={!category}
            className={`${inputCls} disabled:opacity-40 disabled:cursor-not-allowed`}
          >
            <option value="">همه زیردسته‌ها</option>
            {subCategories.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        {/* ─── روش پرداخت ─── */}
        <div>
          <label className="block text-xs font-medium text-muted mb-1.5">
            روش پرداخت
          </label>
          <select
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value)}
            className={inputCls}
          >
            <option value="">همه روش‌ها</option>
            {defaultMethods.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
            {customMethods.length > 0 && defaultMethods.length > 0 && (
              <option disabled value="" className="text-slate-400">
                ──────────
              </option>
            )}
            {customMethods.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* ─── ردیف دوم: بازه تاریخ + مبلغ + مرتب‌سازی ─── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mt-4">
        {/* ─── از تاریخ (شمسی) ─── */}
        <div className="sm:col-span-1">
          <label className="block text-xs font-medium text-muted mb-1.5">
            از تاریخ
          </label>
          <JalaliDatePicker
            value={from}
            onChange={setFrom}
            placeholder="1405/04/01"
            ariaLabel="از تاریخ"
          />
        </div>

        {/* ─── تا تاریخ (شمسی) ─── */}
        <div className="sm:col-span-1">
          <label className="block text-xs font-medium text-muted mb-1.5">
            تا تاریخ
          </label>
          <JalaliDatePicker
            value={to}
            onChange={setTo}
            placeholder="1405/04/31"
            ariaLabel="تا تاریخ"
          />
        </div>

        {/* ─── حداقل مبلغ ─── */}
        <div>
          <label className="block text-xs font-medium text-muted mb-1.5">
            حداقل مبلغ (تومان)
          </label>
          <AmountInput
            value={minAmount}
            onChange={setMinAmount}
            placeholder="مثلاً 100,000"
            ariaLabel="حداقل مبلغ"
          />
        </div>

        {/* ─── حداکثر مبلغ ─── */}
        <div>
          <label className="block text-xs font-medium text-muted mb-1.5">
            حداکثر مبلغ (تومان)
          </label>
          <AmountInput
            value={maxAmount}
            onChange={setMaxAmount}
            placeholder="مثلاً 500,000"
            ariaLabel="حداکثر مبلغ"
          />
        </div>

        {/* ─── مرتب‌سازی ─── */}
        <div className="sm:col-span-1">
          <label className="block text-xs font-medium text-muted mb-1.5">
            مرتب‌سازی
          </label>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as ExpenseSortOption)}
            className={inputCls}
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* ─── دکمه‌ها ─── */}
      <div className="flex items-center gap-3 mt-4 pt-3 border-t border-slate-100">
        <button
          type="submit"
          className="px-4 py-2 text-sm font-medium text-white bg-primary hover:bg-primary/90 rounded-lg transition-colors cursor-pointer"
        >
          اعمال فیلتر
        </button>

        {hasFilters && (
          <button
            type="button"
            onClick={handleReset}
            className="px-4 py-2 text-sm text-muted hover:text-foreground transition-colors cursor-pointer"
          >
            حذف فیلترها
          </button>
        )}
      </div>
    </form>
  );
}