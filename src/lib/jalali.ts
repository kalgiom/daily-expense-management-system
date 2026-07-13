import jalaali from "jalaali-js";

const PERSIAN_MONTHS = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند",
];

/**
 * تبدیل تاریخ میلادی (نوع Date، همان چیزی که در دیتابیس ذخیره می‌شود)
 * به رشته تاریخ شمسی برای نمایش. مثال خروجی: «۱۵ مهر ۱۴۰۴»
 */
export function toJalaliDisplay(date: Date): string {
  const { jy, jm, jd } = jalaali.toJalaali(date);
  const day = new Intl.NumberFormat("fa-IR").format(jd);
  const year = new Intl.NumberFormat("fa-IR").format(jy);
  return `${day} ${PERSIAN_MONTHS[jm - 1]} ${year}`;
}

/**
 * تبدیل تاریخ میلادی به رشته عددی شمسی برای فرم‌ها. مثال: «1404/07/15»
 */
export function toJalaliInputValue(date: Date): string {
  const { jy, jm, jd } = jalaali.toJalaali(date);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${jy}/${pad(jm)}/${pad(jd)}`;
}

/**
 * تبدیل تاریخ شمسی (سال، ماه، روز) به شیء Date میلادی برای ذخیره در دیتابیس
 */
export function fromJalali(jy: number, jm: number, jd: number): Date {
  const { gy, gm, gd } = jalaali.toGregorian(jy, jm, jd);
  return new Date(gy, gm - 1, gd);
}

/**
 * ابتدا و انتهای ماه شمسی جاری را به تاریخ میلادی برمی‌گرداند
 * (برای فیلتر کردن هزینه‌های «ماه جاری» در داشبورد و گزارش‌ها)
 */
export function getCurrentJalaliMonthRange(): { start: Date; end: Date } {
  const today = new Date();
  const { jy, jm } = jalaali.toJalaali(today);
  const daysInMonth = jalaali.jalaaliMonthLength(jy, jm);
  return {
    start: fromJalali(jy, jm, 1),
    end: fromJalali(jy, jm, daysInMonth),
  };
}
