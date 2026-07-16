import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import jalaali from "jalaali-js";
import {
  DATE_PRESETS,
  REPORT_SORT_OPTIONS,
  type DatePreset,
  type ReportSortOption,
} from "@/lib/validations/report-schema";

/* ═══════════════════ Helper مشترک برای Export APIs ═══════════════════ */

/**
 * پارامترهای پارس‌شده از URL برای Export.
 * این مقادیر امن و اعتبارسنجی‌شده هستند.
 */
export interface ExportParams {
  preset: DatePreset;
  from?: string;
  to?: string;
  categoryId?: string;
  subCategoryId?: string;
  search?: string;
  paymentMethod?: string;
  sort: ReportSortOption;
}

/**
 * دریافت نشست کاربر — اگر نشست نبود null برمی‌گرداند.
 * این تابع در Route Handlers استفاده می‌شود.
 */
export async function getExportSession() {
  const session = await auth.api.getSession({ headers: await headers() });
  return session;
}

/**
 * پارس و اعتبارسنجی پارامترهای URL برای Export.
 */
export function parseExportParams(
  url: URL
): ExportParams {
  const params = url.searchParams;

  const presetRaw = (params.get("preset") as DatePreset | null) ?? "month";
  const preset: DatePreset = DATE_PRESETS.includes(presetRaw)
    ? presetRaw
    : "month";

  const payRaw = params.get("pay");
  const paymentMethod = payRaw || undefined;

  const sortRaw = (params.get("sort") as ReportSortOption | null) ?? "newest";
  const sort: ReportSortOption = REPORT_SORT_OPTIONS.includes(sortRaw)
    ? sortRaw
    : "newest";

  return {
    preset,
    from: params.get("from") || undefined,
    to: params.get("to") || undefined,
    categoryId: params.get("category") || undefined,
    subCategoryId: params.get("sub") || undefined,
    search: params.get("search") || undefined,
    paymentMethod,
    sort,
  };
}

/**
 * ساخت نام فایل با تاریخ شمسی + پسوند.
 * مثال: "گزارش-هزینه‌ها-۱۴۰۴-۰۷-۱۵.xlsx"
 */
export function buildFileName(extension: string): string {
  // تولید تاریخ شمسی برای نام فایل
  const now = new Date();
  const { jy, jm, jd } = jalaali.toJalaali(now);
  const pad = (n: number) => String(n).padStart(2, "0");
  const dateStr = `${jy}-${pad(jm)}-${pad(jd)}`;
  return `گزارش-هزینه‌ها-${dateStr}.${extension}`;
}
