/**
 * ════════════════════════════════════════════════════════════════
 *  CategoryCard — کارت نمایش یک دسته‌بندی (Server Component)
 * ════════════════════════════════════════════════════════════════
 *
 *  وظیفه:
 *    - نمایش اطلاعات یک Category (نام، آیکون، تعداد Expense، زیردسته‌ها)
 *    - نمایش Badge نوع دسته (سیستمی / شخصی)
 *    - نمایش دکمه‌های مدیریت فقط برای دسته‌های شخصی
 *
 *  معماری:
 *    - Server Component (بدون "use client")
 *    - استفاده از Icon renderer برای نمایش آیکون
 *    - استفاده از CategoryForm (Client) برای ویرایش
 *    - استفاده از SubCategoryForm (Client) برای افزودن زیردسته
 *    - استفاده از DeleteCategoryButton (Client) برای حذف
 *
 *  قوانین نمایش:
 *    - دسته‌های سیستمی: فقط نمایش، بدون دکمه‌های تغییر/حذف
 *    - دسته‌های شخصی: نمایش + ویرایش + حذف + افزودن زیردسته
 *
 *  امنیت:
 *    این کامپوننت فقط داده‌ای را نمایش می‌دهد که از Query Layer دریافت کرده.
 *    Query Layer قبلاً User Isolation را اعمال کرده است.
 *    دکمه‌های مدیریت هم در Server Actionها مجدداً ownership را بررسی می‌کنند.
 */

import type { CategoryWithStats } from "@/lib/queries/category-queries";
import { Icon } from "@/components/ui/icon";
import CategoryForm from "./category-form";
import SubCategoryForm from "./subcategory-form";
import DeleteCategoryButton from "./delete-category-button";

/* ═══════════════════ Props ═══════════════════ */

interface CategoryCardProps {
  category: CategoryWithStats;
}

/* ═══════════════════ کامپوننت اصلی ═══════════════════ */

export default function CategoryCard({ category }: CategoryCardProps) {
  const isSystem = category.isDefault;
  const expenseCount = category._count.expenses;
  const subCategories = category.subCategories;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm flex flex-col">
      {/* ════════ هدر کارت ════════ */}
      <div className="p-5 border-b border-slate-100">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {/* آیکون دسته */}
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                isSystem
                  ? "bg-slate-100 text-slate-500"
                  : "bg-primary/10 text-primary"
              }`}
            >
              <Icon name={category.icon ?? "package"} size={20} />
            </div>

            {/* نام دسته */}
            <div className="min-w-0">
              <h3 className="font-bold text-foreground text-sm truncate">
                {category.name}
              </h3>
              <p className="text-xs text-muted mt-0.5">
                {new Intl.NumberFormat("fa-IR").format(expenseCount)} هزینه
              </p>
            </div>
          </div>

          {/* Badge نوع دسته */}
          <Badge isSystem={isSystem} />
        </div>
      </div>

      {/* ════════ بدنه: لیست زیردسته‌ها ════════ */}
      <div className="p-5 flex-1">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-xs font-medium text-muted">زیردسته‌ها</h4>
          <span className="text-xs text-slate-400">
            {new Intl.NumberFormat("fa-IR").format(subCategories.length)} مورد
          </span>
        </div>

        {subCategories.length > 0 ? (
          <ul className="space-y-2">
            {subCategories.map((sub) => (
              <li
                key={sub.id}
                className="flex items-center justify-between gap-2 text-sm py-1.5"
              >
                <span className="text-foreground truncate flex items-center gap-2 min-w-0">
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                      sub.isDefault ? "bg-slate-300" : "bg-primary"
                    }`}
                  />
                  <span className="truncate">{sub.name}</span>
                  {sub.isDefault ? (
                    <span className="text-[10px] text-slate-400 bg-slate-50 px-1.5 py-0.5 rounded">
                      سیستمی
                    </span>
                  ) : null}
                </span>
                <span className="text-xs text-muted shrink-0">
                  {new Intl.NumberFormat("fa-IR").format(sub._count.expenses)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-slate-400 py-2">
            زیردسته‌ای تعریف نشده است.
          </p>
        )}
      </div>

      {/* ════════ فوتر: دکمه‌های مدیریت (فقط برای دسته‌های شخصی) ════════ */}
      {!isSystem && (
        <div className="p-4 border-t border-slate-100 bg-slate-50/50 rounded-b-2xl">
          <div className="flex items-center gap-2 flex-wrap">
            <CategoryForm
              mode="edit"
              category={{
                id: category.id,
                name: category.name,
                icon: category.icon ?? "package",
              }}
            />
            <SubCategoryForm mode="create" categoryId={category.id} />
            <DeleteCategoryButton
              id={category.id}
              hasExpenses={expenseCount > 0}
              hasSubCategories={subCategories.length > 0}
            />
          </div>
        </div>
      )}
    </div>
  );
}

/* ═══════════════════ Badge نوع دسته ═══════════════════ */

function Badge({ isSystem }: { isSystem: boolean }) {
  if (isSystem) {
    return (
      <span className="text-[10px] font-medium text-slate-600 bg-slate-100 px-2 py-1 rounded-md shrink-0">
        سیستمی
      </span>
    );
  }
  return (
    <span className="text-[10px] font-medium text-primary bg-primary/10 px-2 py-1 rounded-md shrink-0">
      شخصی
    </span>
  );
}
