/**
 * ════════════════════════════════════════════════════════════════
 *  CategoryList — نمایش لیست دسته‌بندی‌ها (Server Component)
 * ════════════════════════════════════════════════════════════════
 *
 *  وظیفه:
 *    - تقسیم دسته‌ها به دو بخش: «سیستمی» و «شخصی شما»
 *    - نمایش Empty State اگر دسته شخصی وجود ندارد
 *    - نمایش دکمه «افزودن دسته جدید» در بخش شخصی
 *
 *  معماری:
 *    - Server Component (بدون "use client")
 *    - دریافت داده از طریق props از parent (page.tsx)
 *    - استفاده از CategoryCard برای نمایش هر دسته
 *    - دکمه «افزودن» یک Client Component است (CategoryForm)
 *
 *  User Isolation:
 *    داده‌هایی که این کامپوننت دریافت می‌کند از قبل توسط Query Layer
 *    فیلتر شده‌اند — یعنی فقط دسته‌های سیستمی + دسته‌های شخصی همین کاربر
 *    در props وجود دارند. این کامپوننت خودش هیچ کوئری انجام نمی‌دهد.
 */

import type { CategoryWithStats } from "@/lib/queries/category-queries";
import CategoryCard from "./category-card";
import CategoryForm from "./category-form";

/* ═══════════════════ Props ═══════════════════ */

interface CategoryListProps {
  /** لیست دسته‌ها (هم سیستمی و هم شخصی) — از Query Layer آمده */
  categories: CategoryWithStats[];
}

/* ═══════════════════ کامپوننت اصلی ═══════════════════ */

export default function CategoryList({ categories }: CategoryListProps) {
  /* تقسیم دسته‌ها به دو گروه */
  const systemCategories = categories.filter((c) => c.isDefault);
  const userCategories = categories.filter((c) => !c.isDefault);

  return (
    <div className="space-y-8">
      {/* ════════ بخش ۱: دسته‌های سیستمی ════════ */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <h2 className="text-lg font-bold text-foreground">دسته‌های سیستمی</h2>
          <span className="text-xs text-muted bg-slate-100 px-2 py-0.5 rounded-md">
            {new Intl.NumberFormat("fa-IR").format(systemCategories.length)} دسته
          </span>
        </div>

        {systemCategories.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {systemCategories.map((category) => (
              <CategoryCard key={category.id} category={category} />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-8 text-center">
            <p className="text-sm text-muted">
              هیچ دسته‌ی سیستمی یافت نشد.
            </p>
          </div>
        )}
      </section>

      {/* ════════ بخش ۲: دسته‌های شخصی ════════ */}
      <section>
        <div className="flex items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-foreground">
              دسته‌های شخصی شما
            </h2>
            <span className="text-xs text-muted bg-slate-100 px-2 py-0.5 rounded-md">
              {new Intl.NumberFormat("fa-IR").format(userCategories.length)} دسته
            </span>
          </div>

          {/* دکمه افزودن دسته شخصی جدید */}
          <CategoryForm mode="create" />
        </div>

        {userCategories.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {userCategories.map((category) => (
              <CategoryCard key={category.id} category={category} />
            ))}
          </div>
        ) : (
          <EmptyState />
        )}
      </section>
    </div>
  );
}

/* ═══════════════════ حالت خالی ═══════════════════ */

function EmptyState() {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm">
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
            <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
          </svg>
        </div>
        <p className="text-sm font-medium text-foreground">
          هنوز دسته‌ی شخصی نساخته‌اید.
        </p>
        <p className="text-xs text-muted mt-1.5 leading-relaxed max-w-sm mx-auto">
          برای ثبت هزینه‌های سفارشی، می‌توانید دسته‌ی شخصی خود را ایجاد کنید
          و زیردسته‌های دلخواهتان را به آن اضافه کنید.
        </p>
        <div className="mt-4 flex justify-center">
          <CategoryForm mode="create" />
        </div>
      </div>
    </div>
  );
}
