"use client";

import { Suspense } from "react";
import type { CategoryWithSubs } from "@/lib/queries/expense-queries";
import type { PaymentMethodOption } from "@/lib/queries/payment-method-queries";
import ExpenseFilters from "./expense-filters";
import ExpenseFiltersSkeleton from "../../app/(dashboard)/expenses/loading";

/* ─── این کامپوننت Suspense رو دور ExpenseFilters می‌پیچه ───
   دلیل: useSearchParams() حتماً باید داخل Suspense باشه.
   وقتی Suspense تو صفحه والد باشه، کل صفحه رندر مجدد می‌شه
   و این باعث مشکل نمایش در اولین بار می‌شه. */

export default function ExpenseFiltersWrapper({
  categories,
  paymentMethods,
}: {
  categories: CategoryWithSubs[];
  paymentMethods: PaymentMethodOption[];
}) {
  return (
    <Suspense fallback={<ExpenseFiltersSkeleton />}>
      <ExpenseFilters categories={categories} paymentMethods={paymentMethods} />
    </Suspense>
  );
}