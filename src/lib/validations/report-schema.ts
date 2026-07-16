import { z } from "zod";

/**
 * ════════════════════════════════════════════════════════════════
 *  Schema اعتبارسنجی فیلترهای گزارش (فاز ۵)
 * ════════════════════════════════════════════════════════════════
 *
 *  این schema برای پارس و اعتبارسنجی پارامترهای URL در
 *  reports/page.tsx استفاده می‌شود. خروجی یک شیء امن است
 *  که به Query Layer پاس داده می‌شود.
 */

/** پیش‌تنظیم بازه زمانی گزارش */
export const DATE_PRESETS = [
  "today",
  "week",
  "month",
  "year",
  "custom",
] as const;
export type DatePreset = (typeof DATE_PRESETS)[number];

/** مقادیر معتبر روش پرداخت */
export const PAYMENT_METHODS = [
  "CASH",
  "CARD",
  "ONLINE",
  "OTHER",
] as const;
export type PaymentMethodValue = (typeof PAYMENT_METHODS)[number];

/** Label فارسی روش‌های پرداخت — برای UI و PDF/Excel */
export const PAYMENT_METHOD_LABELS: Record<PaymentMethodValue, string> = {
  CASH: "نقدی",
  CARD: "کارت",
  ONLINE: "آنلاین",
  OTHER: "سایر",
};

/** گزینه‌های مرتب‌سازی جدول گزارش */
export const REPORT_SORT_OPTIONS = [
  "newest",
  "oldest",
  "amount_desc",
  "amount_asc",
] as const;
export type ReportSortOption = (typeof REPORT_SORT_OPTIONS)[number];

/**
 * Schema فیلترهای گزارش.
 * همه‌ی فیلدها اختیاری هستند — اگر نباشند، پیش‌فرض اعمال می‌شود.
 */
export const reportFilterSchema = z.object({
  /** پیش‌تنظیم بازه زمانی — پیش‌فرض "month" */
  preset: z.enum(DATE_PRESETS).default("month"),
  /** از تاریخ شمسی (در حالت custom) — مثال: "1404/07/01" */
  from: z
    .string()
    .regex(/^\d{4}\/\d{1,2}\/\d{1,2}$/)
    .optional(),
  /** تا تاریخ شمسی (در حالت custom) */
  to: z
    .string()
    .regex(/^\d{4}\/\d{1,2}\/\d{1,2}$/)
    .optional(),
  /** شناسه دسته‌بندی */
  categoryId: z.string().optional(),
  /** شناسه زیردسته */
  subCategoryId: z.string().optional(),
  /** جستجو در عنوان/توضیح */
  search: z.string().trim().optional(),
  /** روش پرداخت — رشته‌ای برای پشتیبانی از روش‌های سفارشی */
  paymentMethod: z.string().optional(),
  /** شماره صفحه */
  page: z.coerce.number().int().min(1).default(1),
  /** مرتب‌سازی */
  sort: z.enum(REPORT_SORT_OPTIONS).default("newest"),
});

export type ReportFilterValues = z.infer<typeof reportFilterSchema>;
