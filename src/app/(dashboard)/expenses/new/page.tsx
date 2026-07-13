import Link from "next/link";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { getCategoriesWithSubs } from "@/lib/queries/expense-queries";
import ExpenseForm from "@/components/expenses/expense-form";

/* ═══════════════════ صفحه ثبت هزینه جدید ═══════════════════ */

export const metadata = {
  title: "ثبت هزینه جدید",
};

export default async function NewExpensePage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;

  const categories = await getCategoriesWithSubs(session.user.id);

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      {/* بreadcrumb */}
      <nav className="flex items-center gap-1.5 text-sm text-muted">
        <Link href="/expenses" className="hover:text-foreground transition-colors">
          هزینه‌ها
        </Link>
        <span>/</span>
        <span className="text-foreground font-medium">ثبت جدید</span>
      </nav>

      <ExpenseForm categories={categories} />
    </div>
  );
}