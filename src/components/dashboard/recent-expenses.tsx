import Link from "next/link";
import { toJalaliDisplay } from "@/lib/jalali";
import { formatToman } from "@/lib/utils";

/* ─── نوع داده هر ردیف ─── */
export interface ExpenseRow {
  id: string;
  amount: number;
  description: string | null;
  date: Date;
  category: { name: string } | null;
  subCategory: { name: string } | null;
}

/* ═══════════════════ آخرین تراکنش‌ها ═══════════════════ */

interface RecentExpensesProps {
  expenses: ExpenseRow[];
}

export default function RecentExpenses({ expenses }: RecentExpensesProps) {
  const hasData = expenses.length > 0;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm">
      {/* هدر کارت */}
      <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
        <h2 className="font-bold text-foreground text-base">
          آخرین تراکنش‌ها
        </h2>
        <Link
          href="/expenses"
          className="text-sm text-primary hover:underline underline-offset-2 transition-colors"
        >
          مشاهده همه
        </Link>
      </div>

      {hasData ? (
        /* ─── جدول تراکنش‌ها ─── */
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50/80 text-xs text-muted">
                <th className="text-right px-6 py-3 font-medium">#</th>
                <th className="text-right px-4 py-3 font-medium">عنوان</th>
                <th className="text-right px-4 py-3 font-medium">
                  دسته‌بندی
                </th>
                <th
                  className="text-left px-4 py-3 font-medium"
                  dir="ltr"
                >
                  مبلغ
                </th>
                <th className="text-left px-6 py-3 font-medium">تاریخ</th>
              </tr>
            </thead>
            <tbody>
              {expenses.map((expense, index) => (
                <tr
                  key={expense.id}
                  className="border-t border-slate-100 hover:bg-slate-50/50 transition-colors"
                >
                  <td className="px-6 py-3.5 text-muted">
                    {index + 1}
                  </td>
                  <td className="px-4 py-3.5 font-medium text-foreground">
                    {expense.description ?? "بدون عنوان"}
                  </td>
                  <td className="px-4 py-3.5 text-muted">
                    {expense.subCategory
                      ? `${expense.category?.name ?? ""} / ${expense.subCategory.name}`
                      : (expense.category?.name ?? "\u2014")}
                  </td>
                  <td
                    className="px-4 py-3.5 text-left font-medium text-foreground whitespace-nowrap"
                    dir="ltr"
                  >
                    {formatToman(expense.amount)}
                  </td>
                  <td className="px-6 py-3.5 text-muted text-xs whitespace-nowrap">
                    {toJalaliDisplay(expense.date)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        /* ─── حالت خالی ─── */
        <div className="py-16 px-6 text-center">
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
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
              <polyline points="10 9 9 9 8 9" />
            </svg>
          </div>
          <p className="text-sm font-medium text-muted">
            هنوز تراکنشی ثبت نشده است.
          </p>
          <p className="text-xs text-slate-400 mt-1.5 leading-relaxed max-w-sm mx-auto">
            پس از ثبت اولین هزینه، تراکنش‌های اخیر به‌صورت جدول در اینجا
            نمایش داده می‌شوند.
          </p>
        </div>
      )}
    </div>
  );
}