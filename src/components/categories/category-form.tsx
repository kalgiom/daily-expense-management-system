"use client";

/**
 * ════════════════════════════════════════════════════════════════
 *  CategoryForm — Modal ایجاد/ویرایش دسته‌بندی شخصی (Client Component)
 * ════════════════════════════════════════════════════════════════
 *
 *  وظیفه:
 *    - نمایش دکمه «افزودن دسته» یا «ویرایش»
 *    - باز کردن Modal با فرم ایجاد یا ویرایش
 *    - react-hook-form + zodResolver + categoryFormSchema
 *    - Icon Picker (گرید ۹ آیکون)
 *    - فراخوانی createCategory یا updateCategory بر اساس mode
 *
 *  معماری:
 *    - Client Component (چون از useState، useForm، useTransition استفاده می‌کند)
 *    - استفاده از Server Actions موجود در category-actions.ts
 *    - در صورت موفقیت: router.refresh() برای به‌روزرسانی صفحه
 *
 *  نوع props:
 *    mode: "create" | "edit"
 *    category?: { id, name, icon }  — فقط در edit
 */

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  categoryFormSchema,
  type CategoryFormValues,
} from "@/lib/validations/category-schema";
import { createCategory, updateCategory } from "@/lib/actions/category-actions";
import { Icon, ICON_NAMES } from "@/components/ui/icon";

/* ═══════════════════ Props ═══════════════════ */

interface CategoryFormProps {
  mode: "create" | "edit";
  category?: {
    id: string;
    name: string;
    icon: string;
  };
}

/* ═══════════════════ کامپوننت اصلی ═══════════════════ */

export default function CategoryForm({ mode, category }: CategoryFormProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: {
      name: category?.name ?? "",
      icon: category?.icon ?? "utensils",
    },
  });

  const selectedIcon = watch("icon");

  /* باز کردن Modal با reset مقادیر اولیه */
  function openModal() {
    setServerError(null);
    reset({
      name: category?.name ?? "",
      icon: category?.icon ?? "utensils",
    });
    setIsOpen(true);
  }

  /* بستن Modal */
  function closeModal() {
    if (isPending) return; // جلوگیری از بستن در حالت loading
    setServerError(null);
    setIsOpen(false);
  }

  /* انتخاب آیکون */
  function pickIcon(iconName: string) {
    setValue("icon", iconName, { shouldValidate: true });
  }

  /* ارسال فرم */
  async function onSubmit(values: CategoryFormValues) {
    setServerError(null);
    startTransition(async () => {
      const result =
        mode === "edit" && category
          ? await updateCategory(category.id, values)
          : await createCategory(values);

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
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-primary hover:bg-primary/90 rounded-lg transition-colors cursor-pointer"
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
          افزودن دسته جدید
        </button>
      ) : (
        <button
          type="button"
          onClick={openModal}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-muted hover:text-primary hover:bg-primary/5 rounded-lg transition-colors cursor-pointer"
          title="ویرایش دسته"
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
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
          </svg>
          ویرایش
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
                {mode === "edit" ? "ویرایش دسته" : "افزودن دسته جدید"}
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
            <form
              onSubmit={handleSubmit(onSubmit)}
              className="p-6 space-y-5"
            >
              {/* فیلد نام */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">
                  نام دسته <span className="text-danger">*</span>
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

              {/* فیلد آیکون */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  آیکون دسته <span className="text-danger">*</span>
                </label>
                <div className="grid grid-cols-5 gap-2">
                  {ICON_NAMES.map((iconName) => (
                    <button
                      key={iconName}
                      type="button"
                      onClick={() => pickIcon(iconName)}
                      className={`aspect-square rounded-lg flex items-center justify-center transition-all cursor-pointer ${
                        selectedIcon === iconName
                          ? "bg-primary text-white shadow-md scale-105"
                          : "bg-slate-50 text-slate-500 hover:bg-slate-100"
                      }`}
                      title={iconName}
                      aria-label={`آیکون ${iconName}`}
                    >
                      <Icon name={iconName} size={20} />
                    </button>
                  ))}
                </div>
                {errors.icon && (
                  <p className="text-xs text-danger mt-1">
                    {errors.icon.message}
                  </p>
                )}
              </div>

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
                    : "ایجاد دسته"}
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
