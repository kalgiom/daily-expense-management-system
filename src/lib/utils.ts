import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { toJalaliDisplay } from "@/lib/jalali";

/**
 * ترکیب امن کلاس‌های Tailwind (حل تداخل کلاس‌های تکراری)
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * فرمت مبلغ به تومان با جداکننده هزارگان فارسی
 * مثال: ۱۵۰۰۰۰ -> "۱۵۰,۰۰۰ تومان"
 */
export function formatToman(amount: number): string {
  const formatted = new Intl.NumberFormat("fa-IR").format(amount);
  return `${formatted} تومان`;
}

/**
 * نمایش زمان نسبی به فارسی.
 * - کمتر از ۱ دقیقه → «لحظاتی پیش»
 * - کمتر از ۱ ساعت → «X دقیقه پیش»
 * - کمتر از ۲۴ ساعت → «X ساعت پیش»
 * - کمتر از ۷ روز → «X روز پیش»
 * - بیشتر → تاریخ شمسی
 */
export function formatRelativeTime(date: Date): string {
  const now = Date.now();
  const target = date.getTime();
  const diffMs = now - target;
  const diffSeconds = Math.floor(diffMs / 1000);
  const diffMinutes = Math.floor(diffSeconds / 60);
  const diffHours = Math.floor(diffMinutes / 60);
  const diffDays = Math.floor(diffHours / 24);

  const toPersian = (n: number) =>
    new Intl.NumberFormat("fa-IR").format(n);

  if (diffSeconds < 60) return "لحظاتی پیش";
  if (diffMinutes < 60) return `${toPersian(diffMinutes)} دقیقه پیش`;
  if (diffHours < 24) return `${toPersian(diffHours)} ساعت پیش`;
  if (diffDays < 7) return `${toPersian(diffDays)} روز پیش`;

  // برای تاریخ‌های قدیمی‌تر، از تاریخ شمسی استفاده می‌کنیم
  return toJalaliDisplay(date);
}
