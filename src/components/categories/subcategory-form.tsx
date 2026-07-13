"use client";

/**
 * ════════════════════════════════════════════════════════════════
 *  SubCategoryForm — Modal ایجاد/ویرایش زیردسته شخصی (Client Component)
 * ════════════════════════════════════════════════════════════════
 *
 *  وظیفه:
 *    - نمایش دکمه «افزودن زیردسته» یا «ویرایش» زیردسته
 *    - باز کردن Modal با فرم
 *    - react-hook-form + zodResolver + subCategoryFormSchema
 *    - فراخوانی createSubCategory یا updateSubCategory بر اساس mode
 *
 *  معماری:
 *    - Client Component
 *    - استفاده از Server Actions موجود در category-actions.ts
 *    - در صورت موفقیت: router.refresh()
 *
 *  نوع props:
 *    mode: "create" | "edit"
 *    categoryId: string           — در create برای والد
 *    subCategory?: { id, name, categoryId }  — فقط در edit
 *
 *  نکته:
 *    - در create: categoryId والد (از props) ثابت است و کاربر نمی‌تواند آن را تغییر دهد
 *    - در edit:   categoryId فعلی زیردسته (از props) ارسال می‌شود
 *      (تغییر والد در MVP پیاده‌سازی نمی‌شود — برای سادگی UX)
 */

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  subCategoryFormSchema,
  type SubCategoryFormValues,
} from "@/lib/validations/category-schema";
import {
  createSubCategory,
  updateSubCategory,
} from "@/lib/actions/category-actions";

/* ═══════════════════ Props ═══════════════════ */

interface SubCategoryFormProps {
  mode: "create" | "edit";
  /** شناسه‌ی دسته‌ی والد — در create از این برای ساخت زیردسته استفاده می‌شود */
  categoryId: string;
  /** در edit mode: اطلاعات زیردسته فعلی */
  subCategory?: {
    id: string;
    name: string;
  };
}

/* ═══════════════════ کامپوننت اصلی ═══════════════════ */

export default function SubCategoryForm({
  mode,
  categoryId,
  subCategory,
}: SubCategoryFormProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SubCategoryFormValues>({
    resolver: zodResolver(subCategoryFormSchema),
    defaultValues: {
      name: subCategory?.name ?? "",
      categoryId,
    },
  });

  /* باز کردن Modal */
  function openModal() {
    setServerError(null);
    reset({
      name: subCategory?.name ?? "",
      categoryId,
    });
    setIsOpen(true);
  }

  /* بستن Modal */
  function closeModal() {
    if (isPending) return;
    setServerError(null);
    setIsOpen(false);
  }

  /* ارسال فرم */
  async function onSubmit(values: SubCategoryFormValues) {
    setServerError(null);
    startTransition(async () => {
      const result =
        mode === "edit" && subCategory
          ? await updateSubCategory(subCategory.id, values)
          : await createSubCategory(values);

      if ("error" in result && result.error) {
        setServerError(result.error);
      } else {
        setIsOpen(false);
        router.refresh();
      }
    });
  }

  /* ════════ رندر ════════ */
  return (
    <>
      {/* دکمه باز کردن Modal */}
      {mode === "create" ? (
        <button
          type="button"
          onClick={openModal}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-muted hover:text-primary hover:bg-primary/5 rounded-lg transition-colors cursor-pointer"
          title="افزودن زیردسته"
        >
          <svg
            width="14"
            height="14"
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
          زیردسته
        </button>
      ) : (
        <button
          type="button"
          onClick={openModal}
          className="text-slate-400 hover:text-primary transition-colors cursor-pointer p-1"
          title="ویرایش زیردسته"
          aria-label="ویرایش زیردسته"
        >
          <svg
            width="13"
            height="13"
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
        </button>
      )}

      {/* ════════ Modal ════════ */}
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm"
          onClick={closeModal}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* هدر Modal */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h2 className="font-bold text-foreground text-base">
                {mode === "edit"
                  ? "ویرایش زیردسته"
                  : "افزودن زیردسته جدید"}
              </h2>
              <button
                type="button"
                onClick={closeModal}
                disabled={isPending}
                className="text-slate-400 hover:text-foreground transition-colors disabled:opacity-40 cursor-pointer"
                aria-label="بستن"
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            {/* بدنه فرم */}
            <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-5">
              {/* فیلد نام */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">
                  نام زیردسته <span className="text-danger">*</span>
                </label>
                <input
                  type="text"
                  placeholder="مثلاً «خرید آنلاین»"
                  maxLength={30}
                  className={`w-full px-3.5 py-2.5 text-sm border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors ${
                    errors.name ? "border-danger" : "border-slate-200"
                  }`}
                  {...register("name")}
                />
                {errors.name && (
                  <p className="text-xs text-danger mt-1">
                    {errors.name.message}
                  </p>
                )}
              </div>

              {/* categoryId به‌صورت فیلد مخفی — در create از والد و در edit از زیردسته گرفته می‌شود */}
              <input type="hidden" {...register("categoryId")} />

              {/* خطای سرور */}
              {serverError && (
                <div className="bg-danger/5 border border-danger/20 text-danger text-sm rounded-lg px-4 py-3">
                  {serverError}
                </div>
              )}

              {/* دکمه‌ها */}
              <div className="flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-6 py-2.5 text-sm font-medium text-white bg-primary hover:bg-primary/90 rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {isPending
                    ? "در حال ذخیره..."
                    : mode === "edit"
                    ? "ذخیره تغییرات"
                    : "ایجاد زیردسته"}
                </button>
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={isPending}
                  className="px-5 py-2.5 text-sm text-muted hover:text-foreground border border-slate-200 rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
                >
                  انصراف
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
