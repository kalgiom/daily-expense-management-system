import Link from "next/link";
import { toJalaliDisplay } from "@/lib/jalali";
import { formatToman } from "@/lib/utils";
import { PAYMENT_METHOD_LABELS } from "@/lib/validations/report-schema";
import type { PaymentMethodValue } from "@/lib/validations/report-schema";
import type { ReportTableRow } from "@/lib/queries/report-queries";

/* ═══════════════════ جدول گزارش (Server Component) ═══════════════════ */

interface ReportTableProps {
  rows: ReportTableRow[];
  /** نگاشت مقدار paymentMethod به برچسب فارسی */
  paymentLabels?: Map<string, string>;
}

/** برچسب فارسی روش پرداخت با fallback */
function defaultPaymentLabel(m: string): string {
  if (
    m === "CASH" ||
    m === "CARD" ||
    m === "ONLINE" ||
    m === "OTHER"
  ) {
    return PAYMENT_METHOD_LABELS[m as PaymentMethodValue];
  }
  return "سایر";
}

export default function ReportTable({ rows, paymentLabels }: ReportTableProps) {
  function getLabel(m: string): string {
    if (paymentLabels) {
      return paymentLabels.get(m) ?? defaultPaymentLabel(m);
    }
    return defaultPaymentLabel(m);
  }

  if (rows.length === 0) {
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
            هیچ هزینه‌ای در این بازه یافت نشد.
          </p>
          <p className="text-xs text-slate-400 mt-1.5">
            فیلترها را تغییر دهید یا هزینه‌ای ثبت کنید.
          </p>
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
              <th className="text-right px-4 py-3 font-medium">تاریخ</th>
              <th className="text-right px-4 py-3 font-medium">عنوان</th>
              <th className="text-right px-4 py-3 font-medium">دسته</th>
              <th
                className="text-left px-4 py-3 font-medium"
                dir="ltr"
              >
                مبلغ
              </th>
              <th className="text-center px-4 py-3 font-medium">روش پرداخت</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr
                key={row.id}
                className="border-t border-slate-100 hover:bg-slate-50/50 transition-colors"
              >
                <td className="px-5 py-3.5 text-muted">{index + 1}</td>
                <td className="px-4 py-3.5 text-muted text-xs whitespace-nowrap">
                  {toJalaliDisplay(row.date)}
                </td>
                <td className="px-4 py-3.5 font-medium text-foreground max-w-[200px] truncate">
                  <Link
                    href={`/expenses/${row.id}/edit`}
                    className="hover:text-primary transition-colors"
                  >
                    {row.description ?? "بدون عنوان"}
                  </Link>
                </td>
                <td className="px-4 py-3.5 text-muted text-xs">
                  {row.subCategory
                    ? `${row.category?.name ?? "—"} / ${row.subCategory.name}`
                    : (row.category?.name ?? "—")}
                </td>
                <td
                  className="px-4 py-3.5 text-left font-medium text-foreground whitespace-nowrap"
                  dir="ltr"
                >
                  {formatToman(row.amount)}
                </td>
                <td className="px-4 py-3.5 text-center">
                  <span className="inline-block px-2.5 py-1 text-xs rounded-full bg-slate-100 text-muted">
                    {getLabel(row.paymentMethod)}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}