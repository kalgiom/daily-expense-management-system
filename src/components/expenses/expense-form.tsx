"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  expenseFormSchema,
  type ExpenseFormValues,
} from "@/lib/validations/expense-schema";
import { toJalaliInputValue } from "@/lib/jalali";
import type { CategoryWithSubs } from "@/lib/queries/expense-queries";
import type { PaymentMethodOption } from "@/lib/queries/payment-method-queries";
import type { WalletSourceOption } from "@/lib/queries/wallet-queries";
import { createExpense, updateExpense } from "@/lib/actions/expense-actions";
import { formatToman } from "@/lib/utils";
import JalaliDatePicker from "@/components/ui/jalali-date-picker";

/* ═══════════════════ فرم مشترک ثبت / ویرایش هزینه ═══════════════════ */

interface ExpenseFormProps {
  categories: CategoryWithSubs[];
  paymentMethods: PaymentMethodOption[];
  walletSources?: WalletSourceOption[];
  expense?: {
  id: string;
  amount: number;
  description: string | null;
  date: Date;
  categoryId: string;
  subCategoryId: string | null;
  paymentMethod: string;
  walletSourceId?: string | null;
};
  isEdit?: boolean;
}

const inputCls =
  "w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors";

export default function ExpenseForm({
  categories,
  paymentMethods,
  walletSources = [],
  expense,
  isEdit = false,
}: ExpenseFormProps) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<ExpenseFormValues>({
    resolver: zodResolver(expenseFormSchema),
    defaultValues: {
      amount: expense?.amount,
      description: expense?.description ?? "",
      date: expense ? toJalaliInputValue(expense.date) : toJalaliInputValue(new Date()),
      categoryId: expense?.categoryId ?? "",
      subCategoryId: expense?.subCategoryId ?? "",
      paymentMethod: expense?.paymentMethod ?? "OTHER",
      walletSourceId: expense?.walletSourceId ?? "",
    },
  });

  const selectedCategoryId = watch("categoryId");
  const selectedCat = categories.find((c) => c.id === selectedCategoryId);
  const subCategories = selectedCat?.subCategories ?? [];

  /* دسته‌بندی روش‌های پرداخت: پیش‌فرض و سفارشی */
  const defaultMethods = paymentMethods.filter((m) => !m.isCustom);
  const customMethods = paymentMethods.filter((m) => m.isCustom);

  /* وقتی دسته تغییر کرد، زیردسته ریست شود */
  const handleCategoryChange = (catId: string) => {
    setValue("categoryId", catId);
    setValue("subCategoryId", "");
  };

  /* دکمه «امروز» */
  function setToday() {
    setValue("date", toJalaliInputValue(new Date()), { shouldValidate: true });
  }

  async function onFormSubmit(values: ExpenseFormValues) {
    setServerError(null);
    startTransition(async () => {
      let result: { success?: true; error?: string };
      if (isEdit && expense) {
        result = await updateExpense(expense.id, values);
      } else {
        result = await createExpense(values);
      }
      if ("error" in result && result.error) {
        setServerError(result.error);
      } else {
        router.push("/expenses");
        router.refresh();
      }
    });
  }

  return (
    <form
      onSubmit={handleSubmit(onFormSubmit)}
      className="bg-white rounded-2xl border border-slate-200/80 shadow-sm"
    >
      {/* ─── هدر ─── */}
      <div className="px-6 py-4 border-b border-slate-100">
        <h2 className="font-bold text-foreground text-base">
          {isEdit ? "ویرایش هزینه" : "ثبت هزینه جدید"}
        </h2>
        <p className="text-xs text-muted mt-0.5">
          {isEdit
            ? "اطلاعات هزینه را ویرایش کنید"
            : "اطلاعات هزینه خود را وارد کنید"}
        </p>
      </div>

      <div className="p-6 space-y-5">
        {/* ─── ردیف ۱: مبلغ + روش پرداخت + دسته‌بندی ─── */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          {/* مبلغ */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">
              مبلغ (تومان) <span className="text-danger">*</span>
            </label>
            <input
              type="number"
              step="1"
              min="1"
              placeholder="مثلاً 150000"
              className={`${inputCls} ${errors.amount ? "border-danger" : ""}`}
              {...register("amount")}
            />
            {errors.amount && (
              <p className="text-xs text-danger mt-1">{errors.amount.message}</p>
            )}
          </div>

          {/* روش پرداخت */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">
              روش پرداخت <span className="text-danger">*</span>
            </label>
            <select
              className={`${inputCls} ${errors.paymentMethod ? "border-danger" : ""}`}
              {...register("paymentMethod")}
            >
              {/* روش‌های پیش‌فرض */}
              {defaultMethods.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
              {/* جداکننده اگر روش سفارشی وجود دارد */}
              {customMethods.length > 0 && defaultMethods.length > 0 && (
                <option disabled value="" className="text-slate-400">
                  ──────────
                </option>
              )}
              {/* روش‌های سفارشی */}
              {customMethods.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
            {errors.paymentMethod && (
              <p className="text-xs text-danger mt-1">
                {errors.paymentMethod.message}
              </p>
            )}
          </div>

          {/* دسته‌بندی */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">
              دسته‌بندی <span className="text-danger">*</span>
            </label>
            <select
              className={`${inputCls} ${errors.categoryId ? "border-danger" : ""}`}
              value={watch("categoryId")}
              onChange={(e) => handleCategoryChange(e.target.value)}
            >
              <option value="">انتخاب دسته‌بندی</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            {errors.categoryId && (
              <p className="text-xs text-danger mt-1">
                {errors.categoryId.message}
              </p>
            )}
          </div>
        </div>

        {/* ─── ردیف ۲: زیردسته + تاریخ ─── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {/* زیردسته */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">
              زیردسته
            </label>
            <select
              className={inputCls}
              value={watch("subCategoryId") ?? ""}
              onChange={(e) => setValue("subCategoryId", e.target.value)}
              disabled={!selectedCategoryId}
            >
              <option value="">بدون زیردسته</option>
              {subCategories.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          {/* تاریخ شمسی */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">
              تاریخ <span className="text-danger">*</span>
            </label>
            <div className="flex gap-2">
              <div className="flex-1">
                <JalaliDatePicker
                  value={watch("date") ?? ""}
                  onChange={(val) => setValue("date", val, { shouldValidate: true })}
                  hasError={!!errors.date}
                  ariaLabel="تاریخ هزینه"
                />
              </div>
              <button
                type="button"
                onClick={setToday}
                className="px-3 py-2.5 text-xs font-medium text-primary border border-primary/30 bg-primary/5 hover:bg-primary/10 rounded-lg transition-colors shrink-0 cursor-pointer"
              >
                امروز
              </button>
            </div>
            {errors.date && (
              <p className="text-xs text-danger mt-1">{errors.date.message}</p>
            )}
          </div>
        </div>

        {/* ─── توضیحات ─── */}
        <div>
          <label className="block text-sm font-medium text-foreground mb-1.5">
            توضیحات
          </label>
          <input
            type="text"
            placeholder="توضیح کوتاه (اختیاری)"
            maxLength={200}
            className={inputCls}
            {...register("description")}
          />
          {errors.description && (
            <p className="text-xs text-danger mt-1">
              {errors.description.message}
            </p>
          )}
        </div>

        {/* ─── کسر از کیف پول (فقط اگر منبع مالی وجود داشته باشد) ─── */}
        {walletSources.length > 0 && (
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">
              کسر از کیف پول
            </label>
            <select className={inputCls} {...register("walletSourceId")}>
              <option value="">بدون کسر از کیف پول</option>
              {walletSources.map((ws) => (
                <option key={ws.id} value={ws.id}>
                  {ws.name} ({formatToman(ws.balance)})
                </option>
              ))}
            </select>
          </div>
        )}

        {/* ─── خطای سرور ─── */}
        {serverError && (
          <div className="bg-danger/5 border border-danger/20 text-danger text-sm rounded-lg px-4 py-3">
            {serverError}
          </div>
        )}

        {/* ─── دکمه‌ها ─── */}
        <div className="flex items-center gap-3 pt-2">
          <button
            type="submit"
            disabled={isPending}
            className="px-6 py-2.5 text-sm font-medium text-white bg-primary hover:bg-primary/90 rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
          >
            {isPending
              ? "در حال ذخیره..."
              : isEdit
              ? "ذخیره تغییرات"
              : "ثبت هزینه"}
          </button>

          <button
            type="button"
            onClick={() => router.push("/expenses")}
            className="px-5 py-2.5 text-sm text-muted hover:text-foreground border border-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            انصراف
          </button>
        </div>
      </div>
    </form>
  );
}