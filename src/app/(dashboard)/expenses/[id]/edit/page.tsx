import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import {
  getExpenseById,
  getCategoriesWithSubs,
} from "@/lib/queries/expense-queries";
import { getPaymentMethodsForUser } from "@/lib/queries/payment-method-queries";
import { getActiveWalletSources } from "@/lib/queries/wallet-queries";
import { getAttachmentsByExpenseId } from "@/lib/queries/attachment-queries";
import ExpenseForm from "@/components/expenses/expense-form";
import AttachmentManager from "@/components/attachments/attachment-manager";

/* ═══════════════════ صفحه ویرایش هزینه ═══════════════════ */

export const metadata = {
  title: "ویرایش هزینه",
};

interface EditPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditExpensePage({ params }: EditPageProps) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;

  const { id } = await params;

  /* دریافت هزینه + بررسی مالکیت */
  const expense = await getExpenseById(id, session.user.id);
  if (!expense) notFound();

  /* دریافت دسته‌بندی‌ها + روش‌های پرداخت + منابع کیف پول + پیوست‌ها به‌صورت موازی */
  const [categories, paymentMethods, walletSources, attachments] = await Promise.all([
    getCategoriesWithSubs(session.user.id),
    getPaymentMethodsForUser(session.user.id),
    getActiveWalletSources(session.user.id),
    getAttachmentsByExpenseId(id, session.user.id),
  ]);

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      {/* breadcrumb */}
      <nav className="flex items-center gap-1.5 text-sm text-muted">
        <Link href="/expenses" className="hover:text-foreground transition-colors">
          هزینه‌ها
        </Link>
        <span>/</span>
        <span className="text-foreground font-medium">ویرایش</span>
      </nav>

      <ExpenseForm
        categories={categories}
        paymentMethods={paymentMethods}
        walletSources={walletSources}
        expense={expense}
        isEdit
      />

      {/* مدیریت فایل‌های پیوست (فاز ۶) — فقط در حالت ویرایش */}
      <AttachmentManager expenseId={id} initialAttachments={attachments} />
    </div>
  );
}