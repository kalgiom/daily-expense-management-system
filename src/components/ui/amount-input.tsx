"use client";

/**
 * ════════════════════════════════════════════════════════════════
 *  کامپوننت AmountInput — ورودی مبلغ با نمایش هزارگان فارسی
 * ════════════════════════════════════════════════════════════════
 *
 *  ویژگی‌ها:
 *  - نمایش زنده‌ی مبلغ با جداکننده‌ی هزارگان فارسی: "۱۵۰,۰۰۰"
 *  - خروجی (onChange): عدد خام بدون جداکننده: 150000
 *  - پشتیبانی از ورودی انواع کاراکترها:
 *      • اعداد فارسی: ۰ ۱ ۲ ۳ ۴ ۵ ۶ ۷ ۸ ۹  (U+06F0 – U+06F9)
 *      • اعداد عربی:  ٠ ١ ٢ ٣ ٤ ٥ ٦ ٧ ٨ ٩  (U+0660 – U+0669)
 *      • اعداد انگلیسی: 0 1 2 ... 9
 *      • جداکننده‌های هزارگان: , (کامای انگلیسی) و ٬ (جداساز فارسی U+066C)
 *      • فاصله (Space) و نیم‌فاصله (NBSP, NNBSP) — برای حالت‌های paste
 *  - پشتیبانی کامل از paste — هر متن پیست‌شده پارس و نرمال‌سازی می‌شود
 *  - جلوگیری از ورود صفرهای ابتدایی (مثلاً "00150" → "150")
 *  - مقدار خالی را به‌صورت string خالی برمی‌گرداند (نه 0)
 *
 *  نکته: این کامپوننت controlled است. value باید عدد یا string خالی باشد.
 */

import { useMemo, type ChangeEvent } from "react";

/* ═══════════════════ Props ═══════════════════ */

interface AmountInputProps {
  /** مقدار کنونی — number یا string خالی */
  value: number | string;
  /** هر بار تغییر، با number (یا string خالی اگر ورودی خالی باشد) صدا زده می‌شود */
  onChange: (value: number | "") => void;
  /** placeholder فیلد */
  placeholder?: string;
  /** کلاس‌های اضافی */
  className?: string;
  /** آیا فیلد غیرفعال است */
  disabled?: boolean;
  /** نمایش borderr قرمز */
  hasError?: boolean;
  /** id فیلد */
  id?: string;
  /** aria-label */
  ariaLabel?: string;
  /** نام فیلد (برای form‌های غیر-react-hook-form) */
  name?: string;
}

/* ═══════════════════ نرمال‌سازی ورودی ═══════════════════ */

/**
 * تبدیل هر کاراکتر عددی (فارسی/عربی/انگلیسی) به رقم انگلیسی.
 * حذف جداکننده‌های هزارگان و فاصله‌ها.
 * خروجی: string فقط شامل ارقام انگلیسی (ممکن است خالی باشد).
 */
function normalizeToDigits(input: string): string {
  if (!input) return "";

  /* نقشه‌ی کاراکترهای عددی فارسی و عربی به انگلیسی */
  const persianDigits = "۰۱۲۳۴۵۶۷۸۹";
  const arabicDigits = "٠١٢٣٤٥٦٧٨٩";

  let result = "";
  for (const ch of input) {
    const persianIdx = persianDigits.indexOf(ch);
    const arabicIdx = arabicDigits.indexOf(ch);

    if (persianIdx !== -1) {
      result += String(persianIdx);
    } else if (arabicIdx !== -1) {
      result += String(arabicIdx);
    } else if (ch >= "0" && ch <= "9") {
      result += ch;
    }
    /* کاراکترهای جداکننده نادیده گرفته می‌شوند:
       , (U+002C)
       ٬ (U+066C ARABIC THOUSANDS SEPARATOR)
       . (U+002E — نقطه‌ی اعشار، در صورت paste مبالغ اعشاری)
       فاصله (U+0020)
       NBSP (U+00A0)
       NNBSP (U+202F — نیم‌فاصله‌ی فارسی)
       - هر کاراکتر غیر از ارقام حذف می‌شود */
  }

  /* حذف صفرهای ابتدایی — اما یک صفر مجاز است */
  if (result.length > 1) {
    result = result.replace(/^0+/, "");
    if (result === "") result = "0";
  }

  return result;
}

/**
 * تبدیل عدد خام به رشته‌ی فرمت‌شده با هزارگان فارسی.
 * مثال: 150000 → "150,000"
 *       0     → "0"
 *       ""    → ""
 */
function formatForDisplay(rawValue: number | string): string {
  if (rawValue === "" || rawValue === null || rawValue === undefined) return "";

  const num = typeof rawValue === "number" ? rawValue : Number(rawValue);
  if (!isFinite(num) || isNaN(num)) return "";

  /* Intl.NumberFormat با fa-IR، اعداد را به فارسی و با کامای انگلیسی جدا می‌کند.
     مثال: 150000 → "۱۵۰,۰۰۰" */
  return new Intl.NumberFormat("fa-IR").format(num);
}

/* ═══════════════════ کامپوننت اصلی ═══════════════════ */

export default function AmountInput({
  value,
  onChange,
  placeholder = "مثلاً 150,000",
  className = "",
  disabled = false,
  hasError = false,
  id,
  ariaLabel,
  name,
}: AmountInputProps) {
  /* مقدار نمایشی — فرمت‌شده با هزارگان فارسی */
  const displayValue = useMemo(() => formatForDisplay(value), [value]);

  /* مدیریت تغییر ورودی */
  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    const raw = e.target.value;
    const digits = normalizeToDigits(raw);

    if (digits === "") {
      onChange("");
      return;
    }

    const num = Number(digits);
    if (isNaN(num)) {
      onChange("");
      return;
    }

    onChange(num);
  }

  return (
    <input
      type="text"
      inputMode="numeric"
      dir="ltr"
      id={id}
      name={name}
      aria-label={ariaLabel}
      placeholder={placeholder}
      value={displayValue}
      onChange={handleChange}
      disabled={disabled}
      className={`w-full px-3.5 py-2.5 text-sm border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors text-left placeholder:text-slate-400 ${
        hasError ? "border-danger" : "border-slate-200"
      } ${className}`}
      /* جلوگیری از auto-complete نامناسب */
      autoComplete="off"
    />
  );
}
