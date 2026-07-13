import Link from "next/link";
import { toJalaliDisplay } from "@/lib/jalali";
import { formatToman } from "@/lib/utils";
import DeleteButton from "./delete-button";
import type { ExpenseRow } from "@/lib/queries/expense-queries";

/* ═══════════════════ جدول لیست هزینه‌ها (Server Component) ═══════════════════ */

interface ExpenseTableProps {
  expenses: ExpenseRow[];
}

export default function ExpenseTable({ expenses }: ExpenseTableProps) {
  if (expenses.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm">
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
            هیچ هزینه‌ای یافت نشد.
          </p>
          <p className="text-xs text-slate-400 mt-1.5">
            فیلترها را تغییر دهید یا اولین هزینه خود را ثبت کنید.
          </p>
          <Link
            href="/expenses/new"
            className="inline-flex items-center gap-1.5 mt-4 px-4 py-2 text-sm font-medium text-white bg-primary hover:bg-primary/90 rounded-lg transition-colors"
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
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50/80 text-xs text-muted">
              <th className="text-right px-5 py-3 font-medium w-8">#</th>
              <th className="text-right px-4 py-3 font-medium">عنوان</th>
              <th className="text-right px-4 py-3 font-medium">دسته‌بندی</th>
              <th
                className="text-left px-4 py-3 font-medium"
                dir="ltr"
              >
                مبلغ
              </th>
              <th className="text-left px-4 py-3 font-medium">تاریخ</th>
              <th className="text-left px-4 py-3 font-medium">ثبت</th>
              <th className="text-center px-4 py-3 font-medium">عملیات</th>
            </tr>
          </thead>
          <tbody>
            {expenses.map((expense, index) => (
              <tr
                key={expense.id}
                className="border-t border-slate-100 hover:bg-slate-50/50 transition-colors"
              >
                <td className="px-5 py-3.5 text-muted">{index + 1}</td>

                {/* عنوان */}
                <td className="px-4 py-3.5 font-medium text-foreground max-w-[200px] truncate">
                  {expense.description ?? "بدون عنوان"}
                </td>

                {/* دسته‌بندی */}
                <td className="px-4 py-3.5 text-muted text-xs">
                  {expense.subCategory
                    ? `${expense.category?.name ?? "—"} / ${expense.subCategory.name}`
                    : (expense.category?.name ?? "—")}
                </td>

                {/* مبلغ */}
                <td
                  className="px-4 py-3.5 text-left font-medium text-foreground whitespace-nowrap"
                  dir="ltr"
                >
                  {formatToman(expense.amount)}
                </td>

                {/* تاریخ شمسی */}
                <td className="px-4 py-3.5 text-muted text-xs whitespace-nowrap">
                  {toJalaliDisplay(expense.date)}
                </td>

                {/* زمان ثبت */}
                <td className="px-4 py-3.5 text-muted text-xs whitespace-nowrap">
                  {new Intl.DateTimeFormat("fa-IR", {
                    hour: "2-digit",
                    minute: "2-digit",
                  }).format(new Date(expense.createdAt))}
                </td>

                {/* عملیات */}
                <td className="px-4 py-3.5 text-center">
                  <div className="flex items-center justify-center gap-1.5">
                    <Link
                      href={`/expenses/${expense.id}/edit`}
                      className="p-1.5 text-slate-400 hover:text-primary hover:bg-primary/5 rounded-lg transition-colors"
                      title="ویرایش"
                    >
                      <svg
                        width="15"
                        height="15"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                      </svg>
                    </Link>
                    <DeleteButton expenseId={expense.id} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}