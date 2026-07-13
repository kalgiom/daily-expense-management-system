"use client";

/**
 * ════════════════════════════════════════════════════════════════
 *  کامپوننت Date Picker شمسی (Jalali)
 * ════════════════════════════════════════════════════════════════
 *
 *  ویژگی‌ها:
 *  - نمایش تقویم شمسی با locale فارسی
 *  - ورودی/خروجی به‌صورت رشته‌ی شمسی "1405/04/15"
 *  - در edit mode: تاریخ میلادی دیتابیس به‌صورت شمسی نمایش داده می‌شود
 *    (تبدیل با toJalaliInputValue از lib/jalali انجام می‌شود)
 *  - با reset فرم به‌درستی کار می‌کند (controlled component)
 *  - خروجی نهایی همیشه رشته‌ی "YYYY/MM/DD" شمسی است؛
 *    تبدیل به Date میلادی در Server Action با fromJalali انجام می‌شود.
 *
 *  نکته: این کامپوننت controlled است؛ یعنی value و onChange
 *  باید توسط parent (مثلاً react-hook-form با setValue/watch) مدیریت شود.
 */

import { forwardRef, useMemo } from "react";
import DatePicker from "react-multi-date-picker";
import DateObject from "react-date-object";
import persian from "react-date-object/calendars/persian";
import persian_fa from "react-date-object/locales/persian_fa";

/* ═══════════════════ Props ═══════════════════ */

interface JalaliDatePickerProps {
  /** مقدار شمسی به‌فرمت "1405/04/15" — می‌تواند string خالی باشد */
  value: string;
  /** هر بار که تاریخ تغییر می‌کند، با رشته‌ی "YYYY/MM/DD" شمسی صدا زده می‌شود */
  onChange: (jalaliString: string) => void;
  /** متن placeholder وقتی مقدار خالی است */
  placeholder?: string;
  /** کلاس‌های اضافی برای input underlying */
  className?: string;
  /** آیا فیلد غیرفعال است */
  disabled?: boolean;
  /** پیام خطا برای نمایش borderr قرمز */
  hasError?: boolean;
  /** id فیلد برای label htmlFor */
  id?: string;
  /** aria-label برای دسترسی‌پذیری */
  ariaLabel?: string;
}

/* ═══════════════════ تبدیل‌های کمکی ═══════════════════ */

/**
 * تبدیل رشته‌ی شمسی "1405/04/15" به DateObject تقویم شمسی.
 * اگر رشته خالی یا نامعتبر باشد، null برمی‌گرداند.
 */
function jalaliStringToDateObject(value: string): DateObject | null {
  if (!value || !/^\d{4}\/\d{1,2}\/\d{1,2}$/.test(value)) return null;

  const parts = value.split("/").map(Number);
  if (parts.some(isNaN)) return null;

  try {
    return new DateObject({
      calendar: persian,
      locale: persian_fa,
      year: parts[0],
      month: parts[1],
      day: parts[2],
    });
  } catch {
    return null;
  }
}

/**
 * تبدیل DateObject انتخاب‌شده به رشته‌ی شمسی "YYYY/MM/DD".
 * از format اختصاصی استفاده می‌کنیم تا همیشه عددی و با اسلش باشد.
 */
function dateObjectToJalaliString(dateObj: DateObject): string {
  const y = dateObj.year;
  const m = String(dateObj.month).padStart(2, "0");
  const d = String(dateObj.day).padStart(2, "0");
  return `${y}/${m}/${d}`;
}

/* ═══════════════════ کامپوننت اصلی ═══════════════════ */

const JalaliDatePicker = forwardRef<HTMLInputElement, JalaliDatePickerProps>(
  function JalaliDatePicker(
    {
      value,
      onChange,
      placeholder = "1405/04/15",
      className = "",
      disabled = false,
      hasError = false,
      id,
      ariaLabel,
    },
    _ref
  ) {
    /* تبدیل مقدار رشته‌ای به DateObject برای نمایش در DatePicker */
    const dateObjectValue = useMemo(
      () => jalaliStringToDateObject(value),
      [value]
    );

    /* مدیریت تغییر تاریخ توسط کاربر */
    function handleChange(selectedDate: DateObject | DateObject[] | null) {
      /* react-multi-date-picker در حالت single، یک DateObject یا null برمی‌گرداند */
      if (!selectedDate || Array.isArray(selectedDate)) {
        onChange("");
        return;
      }
      try {
        const dateObj =
          selectedDate instanceof DateObject
            ? selectedDate
            : new DateObject(selectedDate);
        onChange(dateObjectToJalaliString(dateObj));
      } catch {
        onChange("");
      }
    }

    return (
      <DatePicker
        /* مقدار controlled — همیشه از DateObject شمسی استفاده می‌کنیم */
        value={dateObjectValue ?? undefined}
        onChange={handleChange}
        calendar={persian}
        locale={persian_fa}
        calendarPosition="bottom-right"
        format="YYYY/MM/DD"
        placeholder={placeholder}
        disabled={disabled}
        id={id}
        aria-label={ariaLabel}
        /* استایل input هماهنگ با سایر فیلدهای پروژه */
        inputClass={`w-full px-3.5 py-2.5 text-sm border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors ${
          hasError ? "border-danger" : "border-slate-200"
        } ${className}`}
        /* راست‌چین بودن تقویم */
        style={{ boxSizing: "border-box" }}
        /* تنظیمات نمایش */
        weekDays={["ش", "ی", "د", "س", "چ", "پ", "ج"]}
        /* نمایش ناوبری ماه */
        headerOrder={["MONTH_YEAR", "LEFT_BUTTON", "RIGHT_BUTTON"]}
        /* غیرفعال‌کردن تایپ دستی برای جلوگیری از ورودی نامعتبر */
        editable={false}
        /* پنهان‌کردن دکمه‌ی today پیش‌فرض کامپوننت (ما دکمه‌ی اختصاصی داریم) */
        renderButton={undefined}
      />
    );
  }
);

export default JalaliDatePicker;
