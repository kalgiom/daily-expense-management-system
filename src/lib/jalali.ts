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

/* ═══════════════════ Range Helpers (فاز ۵) ═══════════════════ */

/** ابتدا و انتهای امروز (میلادی) برای فیلتر «امروز» */
export function getTodayRange(): { start: Date; end: Date } {
  const now = new Date();
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const end = new Date(now);
  end.setHours(23, 59, 59, 999);
  return { start, end };
}

/**
 * ابتدا و انتهای ماه شمسی جاری را به تاریخ میلادی برمی‌گرداند
 * (برای فیلتر کردن هزینه‌های «ماه جاری» در داشبورد و گزارش‌ها)
 */
export function getCurrentJalaliMonthRange(): { start: Date; end: Date } {
  const today = new Date();
  const { jy, jm } = jalaali.toJalaali(today);

  const daysInMonth = jalaali.jalaaliMonthLength(jy, jm);

  const start = fromJalali(jy, jm, 1);

  const end = fromJalali(jy, jm, daysInMonth);
  end.setHours(23, 59, 59, 999);

  return {
    start,
    end,
  };
}

/**
 * ابتدا و انتهای ماه شمسی قبل را به میلادی برمی‌گرداند.
 * اگر ماه جاری فروردین باشد، سال قبل اسفند را می‌دهد.
 */
export function getPreviousJalaliMonthRange(): { start: Date; end: Date } {
  const today = new Date();
  const { jy, jm } = jalaali.toJalaali(today);

  let py = jy;
  let pm = jm - 1;

  if (pm < 1) {
    pm = 12;
    py -= 1;
  }

  const daysInPrevMonth = jalaali.jalaaliMonthLength(py, pm);

  const start = fromJalali(py, pm, 1);

  const end = fromJalali(py, pm, daysInPrevMonth);
  end.setHours(23, 59, 59, 999);

  return {
    start,
    end,
  };
}

/**
 * ابتدا و انتهای هفته جاری شمسی (شنبه تا جمعه) را به میلادی برمی‌گرداند.
 * منطق:
 *   - getDay() جاوااسکریپت: 0=یکشنبه، 6=شنبه
 *   - در تقویم شمسی هفته از شنبه شروع می‌شود
 *   - یافتن شنبه قبل یا برابر امروز → start
 *   - جمعه بعد از آن (6 روز بعد) → end
 */
export function getCurrentJalaliWeekRange(): { start: Date; end: Date } {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const dayOfWeek = today.getDay(); // 0=یکشنبه ... 6=شنبه
  // فاصله تا شنبه:
  // - اگر امروز شنبه (6) است → 0
  // - اگر یکشنبه (0) است → -1 (یعنی دیروز شنبه بود)
  // - اگر دوشنبه (1) است → -2
  // - ... تا جمعه (5) → -6
  const daysSinceSaturday = (dayOfWeek + 1) % 7;

  const start = new Date(today);
  start.setDate(today.getDate() - daysSinceSaturday);

  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  end.setHours(23, 59, 59, 999);

  return { start, end };
}

/**
 * ابتدا و انتهای سال شمسی جاری را به میلادی برمی‌گرداند.
 */
export function getCurrentJalaliYearRange(): { start: Date; end: Date } {
  const today = new Date();
  const { jy } = jalaali.toJalaali(today);

  const start = fromJalali(jy, 1, 1);

  const end = fromJalali(
    jy,
    12,
    jalaali.jalaaliMonthLength(jy, 12)
  );

  end.setHours(23, 59, 59, 999);

  return {
    start,
    end,
  };
}

/**
 * تولید بازه‌های ماهانه برای نمودار روند سالانه.
 * خروجی: آرایه‌ای از ۱۲ ماه شمسی با نام و بازه میلادی.
 */
export function getJalaliYearMonths(
  jy: number
): Array<{ label: string; start: Date; end: Date; jy: number; jm: number }> {
  return PERSIAN_MONTHS.map((name, idx) => {
    const jm = idx + 1;
    const days = jalaali.jalaaliMonthLength(jy, jm);
    return {
      label: name,
      start: fromJalali(jy, jm, 1),
      end: fromJalali(jy, jm, days),
      jy,
      jm,
    };
  });
}

/**
 * نام ماه شمسی بر اساس شماره ماه (۱ تا ۱۲)
 */
export function getPersianMonthName(jm: number): string {
  if (jm < 1 || jm > 12) return "";
  return PERSIAN_MONTHS[jm - 1];
}

/**
 * تبدیل تاریخ میلادی به { jy, jm, jd }
 */
export function toJalaliParts(date: Date): { jy: number; jm: number; jd: number } {
  return jalaali.toJalaali(date);
}
