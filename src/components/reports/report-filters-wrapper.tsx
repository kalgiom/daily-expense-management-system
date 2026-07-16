"use client";

import { Suspense } from "react";
import type { CategoryWithSubs } from "@/lib/queries/expense-queries";
import type { PaymentMethodOption } from "@/lib/queries/payment-method-queries";
import ReportFilters from "./report-filters";

/* ─── Suspense Wrapper ───
   دلیل: useSearchParams() حتماً باید داخل Suspense باشه —
   الگوی مشابه expense-filters-wrapper.tsx */

export default function ReportFiltersWrapper({
  categories,
  paymentMethods,
}: {
  categories: CategoryWithSubs[];
  paymentMethods: PaymentMethodOption[];
}) {
  return (
    <Suspense
      fallback={
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 animate-pulse">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i}>
                <div className="h-3 bg-slate-200 rounded w-16 mb-1.5" />
                <div className="h-10 bg-slate-200 rounded-lg" />
              </div>
            ))}
          </div>
        </div>
      }
    >
      <ReportFilters categories={categories} paymentMethods={paymentMethods} />
    </Suspense>
  );
}