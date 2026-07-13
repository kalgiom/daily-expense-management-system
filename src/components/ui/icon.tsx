/**
 * ════════════════════════════════════════════════════════════════
 *  کامپوننت Icon — رندرر عمومی آیکون‌ها بر اساس نام
 * ════════════════════════════════════════════════════════════════
 *
 *  این کامپوننت نام آیکون را دریافت و SVG متناظر را رندر می‌کند.
 *  نام‌های پشتیبانی‌شده با منبع واحد categories-data.ts هماهنگ هستند:
 *
 *    utensils, car, home, heart, shopping-bag, gamepad, book, receipt, package
 *
 *  اگر نام ناشناخته بود، یک آیکون fallback (مربع چنگال) نمایش داده می‌شود.
 *
 *  نکته مهم: این کامپوننت فقط برای استفاده در ماژول categories ساخته شده است.
 *  در sidebar و dashboard فعلی تغییری ایجاد نمی‌شود (طبق تصمیم فاز ۴).
 *
 *  طراحی: Server Component (بدون "use client") — چون فقط SVG استاتیک رندر
 *  می‌کند و هیچ state یا effect ندارد. این به امکان استفاده‌ی آن در
 *  Server Components (مثل category-card و category-list) کمک می‌کند.
 */

import type { SVGProps, ReactElement } from "react";

/* ═══════════════════ Props ═══════════════════ */

interface IconProps extends Omit<SVGProps<SVGSVGElement>, "name"> {
  /** نام آیکون — باید یکی از کلیدهای ICON_MAP باشد */
  name: string;
  /** اندازه‌ی آیکون (px) — پیش‌فرض ۲۰ */
  size?: number;
  /** کلاس‌های اضافی (مثلاً برای رنگ) */
  className?: string;
}

/* ═══════════════════ Paths آیکون‌ها ═══════════════════ */
/*
 *  هر آیکون فقط شامل محتوای داخل <svg> است (path, line, circle و...).
 *  در زمان رندر، این محتوا داخل یک <svg> با viewBox استاندارد "0 0 24 24"
 *  و strokeWidth و strokeLinecap/Linejoin قرار می‌گیرد.
 *
 *  این الگو (ذخیره فقط محتوای داخلی) به ما اجازه می‌دهد یک ظاهر یکدست
 *  برای همه‌ی آیکون‌ها داشته باشیم و فقط در یک جا strokeWidth را کنترل کنیم.
 */

const ICON_PATHS: Record<string, ReactElement> = {
  /** غذا و نوشیدنی — چنگال و چاقو */
  utensils: (
    <>
      <line x1="3" y1="2" x2="3" y2="22" />
      <path d="M8 2v6a4 4 0 0 1-4 4v10" />
      <path d="M16 2v6a4 4 0 0 0 4 4v10" />
      <path d="M16 2v20" />
    </>
  ),

  /** حمل و نقل — ماشین */
  car: (
    <>
      <path d="M5 17h14M5 17a2 2 0 1 1-4 0M19 17a2 2 0 1 0 4 0" />
      <path d="M3 17l1.5-6a3 3 0 0 1 3-2.4h9a3 3 0 0 1 3 2.4L21 17" />
      <path d="M5 17V9a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v8" />
      <circle cx="7" cy="17" r="2" />
      <circle cx="17" cy="17" r="2" />
    </>
  ),

  /** مسکن — خانه */
  home: (
    <>
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <polyline points="9 22 9 12 15 12 15 22" />
    </>
  ),

  /** بهداشت و سلامت — قلب */
  heart: (
    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
  ),

  /** خرید و پوشاک — کیف خرید */
  "shopping-bag": (
    <>
      <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
      <line x1="3" y1="6" x2="21" y2="6" />
      <path d="M16 10a4 4 0 0 1-8 0" />
    </>
  ),

  /** سرگرمی — گیم‌پد */
  gamepad: (
    <>
      <line x1="6" y1="11" x2="10" y2="11" />
      <line x1="8" y1="9" x2="8" y2="13" />
      <line x1="15" y1="12" x2="15.01" y2="12" />
      <line x1="18" y1="10" x2="18.01" y2="10" />
      <rect x="2" y="6" width="20" height="12" rx="2" />
    </>
  ),

  /** آموزش — کتاب */
  book: (
    <>
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
    </>
  ),

  /** قبوض و خدمات — رسید */
  receipt: (
    <>
      <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1z" />
      <path d="M8 7h8" />
      <path d="M8 11h8" />
      <path d="M8 15h5" />
    </>
  ),

  /** متفرقه — بسته */
  package: (
    <>
      <line x1="16.5" y1="9.4" x2="7.5" y2="4.21" />
      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
      <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
      <line x1="12" y1="22.08" x2="12" y2="12" />
    </>
  ),
};

/* ═══════════════════ لیست نام آیکون‌های معتبر ═══════════════════ */
/**
 * این لیست برای استفاده در Icon Picker (category-form.tsx) export شده است.
 * ترتیب آن با ترتیب DEFAULT_CATEGORIES در categories-data.ts هماهنگ است.
 */
export const ICON_NAMES = [
  "utensils",
  "car",
  "home",
  "heart",
  "shopping-bag",
  "gamepad",
  "book",
  "receipt",
  "package",
] as const;

export type IconName = (typeof ICON_NAMES)[number];

/* ═══════════════════ کامپوننت اصلی ═══════════════════ */

export function Icon({ name, size = 20, className, ...rest }: IconProps) {
  /* اگر نام آیکون معتبر نبود، از fallback استفاده می‌کنیم.
   * fallback همان آیکون package است (بهترین انتخاب نمایشی برای نام نامشخص). */
  const pathContent = ICON_PATHS[name] ?? ICON_PATHS.package;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {pathContent}
    </svg>
  );
}

export default Icon;
