import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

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
