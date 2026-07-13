import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { getCategoriesWithSubsAndStats } from "@/lib/queries/category-queries";
import CategoryList from "@/components/categories/category-list";

/* ═══════════════════ صفحه مدیریت دسته‌بندی‌ها ═══════════════════ */

export const metadata = {
  title: "مدیریت دسته‌بندی‌ها",
};

export default async function CategoriesPage() {
  /* بررسی نشست کاربر — اگر نشست نبود، layout ریدایرکت می‌کند.
   * این الگو مطابق expenses/page.tsx است. */
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;

  /* دریافت لیست دسته‌ها (سیستمی + شخصی کاربر) به همراه آمار.
   * این کوئری User Isolation را در سطح دیتابیس اعمال می‌کند:
   * فقط دسته‌های isDefault=true یا متعلق به همین کاربر برگردانده می‌شوند. */
  const categories = await getCategoriesWithSubsAndStats(session.user.id);

  return (
    <div className="space-y-6">
      {/* ─── هدر صفحه ─── */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">
          مدیریت دسته‌بندی‌ها
        </h1>
        <p className="text-muted mt-1">
          دسته‌بندی و زیردسته‌بندی هزینه‌های خود را مدیریت کنید
        </p>
      </div>

      {/* ─── لیست دسته‌ها ─── */}
      <CategoryList categories={categories} />
    </div>
  );
}
