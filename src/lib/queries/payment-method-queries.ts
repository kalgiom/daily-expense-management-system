import { db } from "@/lib/db";

/* ═══════════════════ نوع‌ها ═══════════════════ */

export interface PaymentMethodOption {
  value: string;
  label: string;
  isCustom: boolean;
  isActive: boolean;
}

/** برچسب فارسی روش‌های پرداخت پیش‌فرض */
const DEFAULT_PAYMENT_METHODS: PaymentMethodOption[] = [
  { value: "CASH", label: "نقدی", isCustom: false, isActive: true },
  { value: "CARD", label: "کارت", isCustom: false, isActive: true },
  { value: "ONLINE", label: "آنلاین", isCustom: false, isActive: true },
  { value: "OTHER", label: "سایر", isCustom: false, isActive: true },
];

/* ═══════════════════ کوئری ۱: دریافت همه روش‌های پرداخت ═══════════════════ */

/**
 * دریافت لیست روش‌های پرداخت (پیش‌فرض + سفارشی) برای یک کاربر.
 * فقط روش‌های فعال (isActive=true) برمی‌گرداند.
 */
export async function getPaymentMethodsForUser(
  userId: string
): Promise<PaymentMethodOption[]> {
  const customMethods = await db.customPaymentMethod.findMany({
    where: { userId, isActive: true },
    select: { id: true, name: true, isActive: true },
    orderBy: { createdAt: "asc" },
  });

  const customOptions: PaymentMethodOption[] = customMethods.map((m) => ({
    value: m.id,
    label: m.name,
    isCustom: true,
    isActive: m.isActive,
  }));

  return [...DEFAULT_PAYMENT_METHODS, ...customOptions];
}

/* ═══════════════════ کوئری ۲: دریافت همه روش‌های پرداخت (با غیرفعال) ═══════════════════ */

/**
 * دریافت همه روش‌های پرداخت سفارشی (فعال و غیرفعال) برای صفحه مدیریت.
 */
export async function getAllCustomPaymentMethods(userId: string) {
  return db.customPaymentMethod.findMany({
    where: { userId },
    select: {
      id: true,
      name: true,
      isActive: true,
      createdAt: true,
    },
    orderBy: { createdAt: "asc" },
  });
}

/* ═══════════════════ کوئری ۳: دریافت برچسب یک روش پرداخت ═══════════════════ */

/**
 * تبدیل مقدار ذخیره‌شده در Expense.paymentMethod به برچسب فارسی.
 * ابتدا مقادیر پیش‌فرض بررسی می‌شوند، سپس روش‌های سفارشی.
 */
export async function getPaymentMethodLabel(
  paymentMethod: string,
  userId: string
): Promise<string> {
  // ابتدا مقادیر پیش‌فرض
  const defaultMap: Record<string, string> = {
    CASH: "نقدی",
    CARD: "کارت",
    ONLINE: "آنلاین",
    OTHER: "سایر",
  };
  if (defaultMap[paymentMethod]) return defaultMap[paymentMethod];

  // سپس جستجو در روش‌های سفارشی
  const custom = await db.customPaymentMethod.findFirst({
    where: { id: paymentMethod, userId },
    select: { name: true },
  });
  if (custom) return custom.name;

  // fallback
  return "سایر";
}

/* ═══════════════════ کوئری ۴: دریافت برچسب‌ها به‌صورت batch ═══════════════════ */

/**
 * دریافت برچسب فارسی چندین روش پرداخت به‌صورت یکجا.
 * برای استفاده در PDF/Excel export و جداول گزارش.
 */
export async function getPaymentMethodLabelsBatch(
  values: string[],
  userId: string
): Promise<Map<string, string>> {
  const labelMap = new Map<string, string>();

  const defaultMap: Record<string, string> = {
    CASH: "نقدی",
    CARD: "کارت",
    ONLINE: "آنلاین",
    OTHER: "سایر",
  };

  // شناسایی مقادیر سفارشی (که در defaultMap نیستند)
  const customIds = values.filter((v) => !defaultMap[v]);

  // مقداردهی پیش‌فرض‌ها
  for (const v of values) {
    if (defaultMap[v]) labelMap.set(v, defaultMap[v]);
  }

  // دریافت سفارشی‌ها از دیتابیس
  if (customIds.length > 0) {
    const customs = await db.customPaymentMethod.findMany({
      where: { id: { in: customIds }, userId },
      select: { id: true, name: true },
    });
    for (const c of customs) {
      labelMap.set(c.id, c.name);
    }
  }

  // fallback برای مقادیر ناشناخته
  for (const v of values) {
    if (!labelMap.has(v)) labelMap.set(v, "سایر");
  }

  return labelMap;
}