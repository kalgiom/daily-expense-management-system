"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { CategoryWithSubs } from "@/lib/queries/expense-queries";
import type { PaymentMethodOption } from "@/lib/queries/payment-method-queries";
import JalaliDatePicker from "@/components/ui/jalali-date-picker";
import {
  DATE_PRESETS,
  REPORT_SORT_OPTIONS,
  type DatePreset,
  type ReportSortOption,
} from "@/lib/validations/report-schema";

/* ═══════════════════ فیلترهای گزارش ═══════════════════ */

interface ReportFiltersProps {
  categories: CategoryWithSubs[];
  paymentMethods: PaymentMethodOption[];
}

/* برچسب پیش‌تنظیم‌های بازه زمانی */
const PRESET_LABELS: Record<DatePreset, string> = {
  today: "امروز",
  week: "هفته جاری",
  month: "ماه جاری",
  year: "سال جاری",
  custom: "بازه سفارشی",
};

/* برچسب مرتب‌سازی */
const SORT_LABELS: Record<ReportSortOption, string> = {
  newest: "جدیدترین",
  oldest: "قدیمی‌ترین",
  amount_desc: "بیشترین مبلغ",
  amount_asc: "کمترین مبلغ",
};

export default function ReportFilters({ categories, paymentMethods }: ReportFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();

  /* مقدار اولیه از URL */
  const presetParam = (sp.get("preset") as DatePreset | null) ?? "month";
  const preset: DatePreset = DATE_PRESETS.includes(presetParam)
    ? presetParam
    : "month";

  const [currentPreset, setCurrentPreset] = useState<DatePreset>(preset);
  const [from, setFrom] = useState(sp.get("from") ?? "");
  const [to, setTo] = useState(sp.get("to") ?? "");
  const [category, setCategory] = useState(sp.get("category") ?? "");
  const [sub, setSub] = useState(sp.get("sub") ?? "");
  const [search, setSearch] = useState(sp.get("search") ?? "");

  const [pay, setPay] = useState(sp.get("pay") ?? "");

  const sortParam = sp.get("sort") as ReportSortOption | null;
  const [sort, setSort] = useState<ReportSortOption>(
    sortParam && REPORT_SORT_OPTIONS.includes(sortParam) ? sortParam : "newest"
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
    params.set("preset", currentPreset);
    if (currentPreset === "custom") {
      if (from.trim()) params.set("from", from.trim());
      if (to.trim()) params.set("to", to.trim());
    }
    if (category) params.set("category", category);
    if (sub) params.set("sub", sub);
    if (search.trim()) params.set("search", search.trim());
    if (pay) params.set("pay", pay);
    if (sort && sort !== "newest") params.set("sort", sort);
    // همیشه به صفحه ۱ برمی‌گردیم وقتی فیلتر عوض می‌شود
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  }

  function handleReset() {
    setCurrentPreset("month");
    setFrom("");
    setTo("");
    setCategory("");
    setSub("");
    setSearch("");
    setPay("");
    setSort("newest");
    router.push(pathname);
  }

  /* آیا هیچ فیلتری غیر از پیش‌فرض فعال است؟ */
  const hasFilters =
    currentPreset !== "month" ||
    from ||
    to ||
    category ||
    sub ||
    search ||
    pay ||
    sort !== "newest";

  const inputCls =
    "w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors";

  /* دسته‌بندی روش‌های پرداخت */
  const defaultMethods = paymentMethods.filter((m) => !m.isCustom);
  const customMethods = paymentMethods.filter((m) => m.isCustom);

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 lg:p-5"
    >
      {/* ─── ردیف اول: بازه زمانی + جستجو ─── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {/* preset بازه زمانی */}
        <div className="sm:col-span-1">
          <label className="block text-xs font-medium text-muted mb-1.5">
            بازه زمانی
          </label>
          <select
            value={currentPreset}
            onChange={(e) => setCurrentPreset(e.target.value as DatePreset)}
            className={inputCls}
          >
            {DATE_PRESETS.map((p) => (
              <option key={p} value={p}>
                {PRESET_LABELS[p]}
              </option>
            ))}
          </select>
        </div>

        {/* از تاریخ — فقط در حالت custom */}
        <div className="sm:col-span-1">
          <label className="block text-xs font-medium text-muted mb-1.5">
            از تاریخ
          </label>
          <JalaliDatePicker
            value={from}
            onChange={setFrom}
            placeholder="1404/07/01"
            ariaLabel="از تاریخ"
          />
          {currentPreset !== "custom" && (
            <p className="text-[10px] text-slate-400 mt-1">
              فقط در حالت «بازه سفارشی» فعال
            </p>
          )}
        </div>

        {/* تا تاریخ */}
        <div className="sm:col-span-1">
          <label className="block text-xs font-medium text-muted mb-1.5">
            تا تاریخ
          </label>
          <JalaliDatePicker
            value={to}
            onChange={setTo}
            placeholder="1404/07/31"
            ariaLabel="تا تاریخ"
          />
        </div>

        {/* جستجو */}
        <div className="sm:col-span-1">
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

        {/* دسته‌بندی */}
        <div className="sm:col-span-1">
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

        {/* زیردسته */}
        <div className="sm:col-span-1">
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
      </div>

      {/* ─── ردیف دوم: روش پرداخت + مرتب‌سازی ─── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mt-4">
        {/* روش پرداخت */}
        <div className="sm:col-span-1">
          <label className="block text-xs font-medium text-muted mb-1.5">
            روش پرداخت
          </label>
          <select
            value={pay}
            onChange={(e) => setPay(e.target.value)}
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

        {/* مرتب‌سازی */}
        <div className="sm:col-span-1">
          <label className="block text-xs font-medium text-muted mb-1.5">
            مرتب‌سازی
          </label>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as ReportSortOption)}
            className={inputCls}
          >
            {REPORT_SORT_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {SORT_LABELS[s]}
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