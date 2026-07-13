"use client";

/**
 * ════════════════════════════════════════════════════════════════
 *  DeleteCategoryButton — دکمه حذف دسته شخصی (Client Component)
 * ════════════════════════════════════════════════════════════════
 *
 *  وظیفه:
 *    - نمایش دکمه حذف
 *    - قبل از ارسال درخواست، confirm مناسب نمایش دهد
 *    - فراخوانی deleteCategory(id)
 *    - نمایش loading و خطای سرور
 *
 *  منطق confirm:
 *    - اگر hasExpenses=true: پیام «این دسته دارای هزینه است...»
 *      (هرچند سرور هم همین بررسی را می‌کند، اما برای UX بهتر است
 *      قبل از ارسال درخواست هم پیام نمایش داده شود)
 *    - اگر hasSubCategories=true: پیام «ابتدا زیردسته‌ها را حذف کنید»
 *    - در غیر این صورت: confirm معمولی حذف
 *
 *  معماری:
 *    - Client Component (از useState و useTransition استفاده می‌کند)
 *    - استفاده از Server Action deleteCategory
 *    - در صورت موفقیت: router.refresh()
 *
 *  الگو:
 *    این کامپوننت دقیقاً مطابق الگوی delete-button.tsx در expenses ساخته شده
 *    تا با کد قبلی پروژه هماهنگ باشد.
 */

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteCategory } from "@/lib/actions/category-actions";

/* ═══════════════════ Props ═══════════════════ */

interface DeleteCategoryButtonProps {
  /** شناسه‌ی دسته برای حذف */
  id: string;
  /** آیا دسته دارای Expense است؟ (برای پیام confirm) */
  hasExpenses: boolean;
  /** آیا دسته دارای SubCategory است؟ (برای پیام confirm) */
  hasSubCategories: boolean;
}

/* ═══════════════════ کامپوننت اصلی ═══════════════════ */

export default function DeleteCategoryButton({
  id,
  hasExpenses,
  hasSubCategories,
}: DeleteCategoryButtonProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  async function handleDelete() {
    setError(null);

    /* ════════ منطق confirm ════════
     *  اگر دسته دارای Expense یا SubCategory باشد، پیام مناسب نمایش می‌دهیم.
     *  در این حالت‌ها حتی اگر کاربر تأیید کند، سرور هم اجازه حذف نمی‌دهد،
     *  اما برای UX بهتر است قبل از ارسال درخواست هم بررسی کنیم.
     */
    let confirmMessage = "آیا از حذف این دسته اطمینان دارید؟";

    if (hasExpenses) {
      confirmMessage =
        "این دسته دارای هزینه است و قابل حذف نیست.\n\nابتدا هزینه‌های این دسته را حذف یا منتقل کنید.";
      alert(confirmMessage);
      return;
    }

    if (hasSubCategories) {
      confirmMessage =
        "این دسته دارای زیردسته است.\n\nابتدا زیردسته‌های این دسته را حذف کنید.";
      alert(confirmMessage);
      return;
    }

    if (!confirm(confirmMessage)) return;

    /* ════════ ارسال درخواست حذف ════════ */
    startTransition(async () => {
      const result = await deleteCategory(id);
      if ("error" in result && result.error) {
        setError(result.error);
      } else {
        router.refresh();
      }
    });
  }

  return (
    <button
      type="button"
      onClick={handleDelete}
      disabled={isPending}
      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-muted hover:text-danger hover:bg-danger/5 rounded-lg transition-colors disabled:opacity-40 cursor-pointer"
      title="حذف دسته"
    >
      {isPending ? (
        <svg
          className="animate-spin"
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
        >
          <circle
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="3"
            className="opacity-25"
          />
          <path
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
            fill="currentColor"
            className="opacity-75"
          />
        </svg>
      ) : (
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
          <polyline points="3 6 5 6 21 6" />
          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
          <line x1="10" y1="11" x2="10" y2="17" />
          <line x1="14" y1="11" x2="14" y2="17" />
        </svg>
      )}
      حذف
      {error && (
        <span
          className="text-[10px] text-danger mr-1 max-w-[120px] truncate"
          title={error}
        >
          — {error}
        </span>
      )}
    </button>
  );
}
