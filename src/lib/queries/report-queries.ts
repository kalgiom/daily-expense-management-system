import { db } from "@/lib/db";
import {
  fromJalali,
  getTodayRange,
  getCurrentJalaliWeekRange,
  getCurrentJalaliMonthRange,
  getCurrentJalaliYearRange,
  getJalaliYearMonths,
  toJalaliParts,
  getPersianMonthName,
} from "@/lib/jalali";
import type {
  DatePreset,
  ReportSortOption,
} from "@/lib/validations/report-schema";

/* ═══════════════════ نوع‌های خروجی ═══════════════════ */

/** آمار کلی گزارش — برای کارت‌های آماری */
export interface ReportStats {
  totalAmount: number;
  transactionCount: number;
  averageAmount: number;
  maxAmount: number;
  minAmount: number;
}

/** آیتم نمودار سهم دسته‌بندی‌ها */
export interface ReportCategoryItem {
  name: string;
  total: number;
  percent: number;
  color: string;
}

/** آیتم نمودار روند هزینه در زمان */
export interface ReportTrendItem {
  label: string;
  total: number;
  /** برای tooltip — تعداد تراکنش‌های آن نقطه */
  count: number;
}

/** ردیف جدول گزارش */
export interface ReportTableRow {
  id: string;
  amount: number;
  description: string | null;
  date: Date;
  paymentMethod: string;
  category: { name: string } | null;
  subCategory: { name: string } | null;
}

/** خروجی کلی گزارش — شامل آمار + نمودارها + جدول */
export interface ReportData {
  stats: ReportStats;
  categoryChart: ReportCategoryItem[];
  trendChart: ReportTrendItem[];
  trendMode: "daily" | "monthly";
  table: {
    rows: ReportTableRow[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  };
  /** بازه میلادی واقعی اعمال‌شده برای نمایش در UI */
  dateRange: { start: Date; end: Date };
  /** برچسب فارسی بازه برای tooltip/UI */
  dateRangeLabel: string;
}

/* ═══════════════════ نوع پارامترهای ورودی ═══════════════════ */

export interface ReportQueryParams {
  preset: DatePreset;
  from?: string; // شمسی "1404/07/01"
  to?: string;
  categoryId?: string;
  subCategoryId?: string;
  search?: string;
  paymentMethod?: string;
  page: number;
  pageSize: number;
  sort: ReportSortOption;
}

/* ═══════════════════ ثابت‌ها ═══════════════════ */

/** رنگ‌های نمودار — هماهنگ با dashboard-queries.ts */
const CHART_COLORS = [
  "#3b82f6",
  "#10b981",
  "#8b5cf6",
  "#f59e0b",
  "#ef4444",
  "#06b6d4",
  "#ec4899",
  "#6366f1",
];

/** آستانه روز برای تجمیع ماهانه در نمودار روند (۹۰ روز = ~۳ ماه) */
const DAILY_AGGREGATION_MAX_DAYS = 90;

/* ═══════════════════ توابع کمکی ═══════════════════ */

/** تبدیل رشته شمسی "1404/07/15" به Date میلادی */
function parseJalaliString(s: string): Date | null {
  const parts = s.split("/").map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return null;
  return fromJalali(parts[0], parts[1], parts[2]);
}

/**
 * محاسبه بازه میلادی بر اساس preset یا مقادیر سفارشی.
 * @returns بازه + برچسب فارسی
 */
function resolveDateRange(
  preset: DatePreset,
  from?: string,
  to?: string
): { start: Date; end: Date; label: string } {
  switch (preset) {
    case "today": {
      const r = getTodayRange();
      return { ...r, label: "امروز" };
    }
    case "week": {
      const r = getCurrentJalaliWeekRange();
      return { ...r, label: "هفته جاری (شنبه تا جمعه)" };
    }
    case "month": {
      const r = getCurrentJalaliMonthRange();
      return { ...r, label: "ماه جاری شمسی" };
    }
    case "year": {
      const r = getCurrentJalaliYearRange();
      return { ...r, label: "سال جاری شمسی" };
    }
    case "custom":
    default: {
      // اگر from/to نبود، fallback به ماه جاری
      const fallback = getCurrentJalaliMonthRange();
      const start = (from && parseJalaliString(from)) || fallback.start;
      const endRaw = (to && parseJalaliString(to)) || fallback.end;
      const end = new Date(endRaw);
      end.setHours(23, 59, 59, 999);
      const sParts = toJalaliParts(start);
      const eParts = toJalaliParts(end);
      const fmt = (p: { jy: number; jm: number; jd: number }) =>
        `${p.jy}/${String(p.jm).padStart(2, "0")}/${String(p.jd).padStart(2, "0")}`;
      return {
        start,
        end,
        label: `از ${fmt(sParts)} تا ${fmt(eParts)}`,
      };
    }
  }
}

/**
 * ساخت where داینامیک برای فیلترهای گزارش.
 */
function buildWhere(
  userId: string,
  params: ReportQueryParams,
  start: Date,
  end: Date
): Record<string, unknown> {
  const where: Record<string, unknown> = {
    userId,
    date: { gte: start, lte: end },
  };

  if (params.categoryId) where.categoryId = params.categoryId;
  if (params.subCategoryId) where.subCategoryId = params.subCategoryId;
  if (params.paymentMethod) where.paymentMethod = params.paymentMethod;
  if (params.search) where.description = { contains: params.search };

  return where;
}

/** نگاشت sort به Prisma orderBy */
function resolveOrderBy(sort: ReportSortOption) {
  switch (sort) {
    case "oldest":
      return { date: "asc" as const };
    case "amount_desc":
      return { amount: "desc" as const };
    case "amount_asc":
      return { amount: "asc" as const };
    case "newest":
    default:
      return { date: "desc" as const };
  }
}

/* ═══════════════════ کوئری ۱: آمار گزارش ═══════════════════ */

async function fetchStats(
  userId: string,
  params: ReportQueryParams,
  start: Date,
  end: Date
): Promise<ReportStats> {
  const where = buildWhere(userId, params, start, end);

  const aggregate = await db.expense.aggregate({
    where,
    _sum: { amount: true },
    _count: true,
    _max: { amount: true },
    _min: { amount: true },
  });

  const totalAmount = aggregate._sum.amount ?? 0;
  const transactionCount = aggregate._count;

  return {
    totalAmount,
    transactionCount,
    averageAmount: transactionCount > 0 ? Math.round(totalAmount / transactionCount) : 0,
    maxAmount: aggregate._max.amount ?? 0,
    minAmount: aggregate._min.amount ?? 0,
  };
}

/* ═══════════════════ کوئری ۲: نمودار سهم دسته‌بندی ═══════════════════ */

async function fetchCategoryChart(
  userId: string,
  params: ReportQueryParams,
  start: Date,
  end: Date
): Promise<ReportCategoryItem[]> {
  const where = buildWhere(userId, params, start, end);

  const groups = await db.expense.groupBy({
    by: ["categoryId"],
    where,
    _sum: { amount: true },
  });

  if (groups.length === 0) return [];

  const categoryIds = groups.map((g) => g.categoryId);
  const categories = await db.category.findMany({
    where: { id: { in: categoryIds } },
    select: { id: true, name: true },
  });

  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));
  const totalAll = groups.reduce((s, g) => s + (g._sum.amount ?? 0), 0);
  if (totalAll === 0) return [];

  return groups
    .filter((g) => g._sum.amount && g._sum.amount > 0)
    .sort((a, b) => (b._sum.amount ?? 0) - (a._sum.amount ?? 0))
    .map((g, i) => ({
      name: categoryMap.get(g.categoryId) ?? "نامشخص",
      total: g._sum.amount!,
      percent: Math.round((g._sum.amount! / totalAll) * 100),
      color: CHART_COLORS[i % CHART_COLORS.length],
    }));
}

/* ═══════════════════ کوئری ۳: نمودار روند هزینه ═══════════════════ */

/**
 * منطق تجمیع:
 *   - اگر بازه ≤ ۹۰ روز → تجمیع روزانه
 *   - در غیر این صورت → تجمیع ماهانه شمسی
 *
 * در حالت روزانه: هر روز داخل بازه یک نقطه دارد (حتی اگر هزینه‌ای نباشد)
 * در حالت ماهانه: هر ماه شمسی داخل بازه یک نقطه دارد
 */
async function fetchTrendChart(
  userId: string,
  params: ReportQueryParams,
  start: Date,
  end: Date
): Promise<{ items: ReportTrendItem[]; mode: "daily" | "monthly" }> {
  const where = buildWhere(userId, params, start, end);

  // محاسبه تعداد روزهای بازه
  const daysDiff = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  const mode: "daily" | "monthly" = daysDiff <= DAILY_AGGREGATION_MAX_DAYS ? "daily" : "monthly";

  // دریافت همه‌ی هزینه‌های بازه (بدون pagination — برای تجمیع کامل)
  const expenses = await db.expense.findMany({
    where,
    select: { amount: true, date: true },
    orderBy: { date: "asc" },
  });

  if (mode === "daily") {
    /* تجمیع روزانه — هر روز یک نقطه */
    const dayMap = new Map<string, { total: number; count: number }>();

    // ساخت تمام روزهای بازه (حتی روزهای بدون هزینه)
    const cursor = new Date(start);
    cursor.setHours(0, 0, 0, 0);
    const endCursor = new Date(end);
    endCursor.setHours(0, 0, 0, 0);

    while (cursor <= endCursor) {
      const key = `${cursor.getFullYear()}-${String(
       cursor.getMonth() + 1
      ).padStart(2, "0")}-${String(cursor.getDate()).padStart(2, "0")}`;
      dayMap.set(key, { total: 0, count: 0 });
      cursor.setDate(cursor.getDate() + 1);
    }

    // تجمیع هزینه‌ها در روزها
    for (const exp of expenses) {
      const key = `${exp.date.getFullYear()}-${String(
       exp.date.getMonth() + 1
      ).padStart(2, "0")}-${String(exp.date.getDate()).padStart(2, "0")}`;
      const entry = dayMap.get(key);
      if (entry) {
        entry.total += exp.amount;
        entry.count += 1;
      }
    }

    const items: ReportTrendItem[] = [];
    for (const [key, val] of dayMap.entries()) {
      const d = new Date(key);
      const p = toJalaliParts(d);
      const label = `${String(p.jd).padStart(2, "0")} ${getPersianMonthName(p.jm)}`;
      items.push({ label, total: val.total, count: val.count });
    }
    return { items, mode };
  }

  /* تجمیع ماهانه شمسی */
  const monthMap = new Map<string, { total: number; count: number; jy: number; jm: number }>();

  // پیدا کردن بازه ماه‌های شمسی که با start/end تداخل دارند
  const startParts = toJalaliParts(start);
  const endParts = toJalaliParts(end);

  // تولید تمام ماه‌های شمسی از startParts تا endParts
  let cy = startParts.jy;
  let cm = startParts.jm;
  while (cy < endParts.jy || (cy === endParts.jy && cm <= endParts.jm)) {
    const key = `${cy}-${cm}`;
    monthMap.set(key, { total: 0, count: 0, jy: cy, jm: cm });
    cm++;
    if (cm > 12) {
      cm = 1;
      cy++;
    }
  }

  // تجمیع هزینه‌ها در ماه‌ها
  for (const exp of expenses) {
    const p = toJalaliParts(exp.date);
    const key = `${p.jy}-${p.jm}`;
    const entry = monthMap.get(key);
    if (entry) {
      entry.total += exp.amount;
      entry.count += 1;
    }
  }

  const items: ReportTrendItem[] = [];
  for (const [, val] of monthMap.entries()) {
    items.push({
      label: getPersianMonthName(val.jm),
      total: val.total,
      count: val.count,
    });
  }

  return { items, mode };
}

/* ═══════════════════ کوئری ۴: جدول گزارش با pagination ═══════════════════ */

async function fetchTable(
  userId: string,
  params: ReportQueryParams,
  start: Date,
  end: Date
): Promise<ReportData["table"]> {
  const where = buildWhere(userId, params, start, end);
  const orderBy = resolveOrderBy(params.sort);

  const [rows, total] = await Promise.all([
    db.expense.findMany({
      where,
      orderBy,
      skip: (params.page - 1) * params.pageSize,
      take: params.pageSize,
      select: {
        id: true,
        amount: true,
        description: true,
        date: true,
        paymentMethod: true,
        category: { select: { name: true } },
        subCategory: { select: { name: true } },
      },
    }),
    db.expense.count({ where }),
  ]);

  return {
    rows,
    total,
    page: params.page,
    pageSize: params.pageSize,
    totalPages: Math.max(1, Math.ceil(total / params.pageSize)),
  };
}

/* ═══════════════════ کوئری ۵: دریافت همه‌ی داده‌های گزارش ═══════════════════ */

/**
 * دریافت همه‌ی داده‌های لازم برای صفحه‌ی گزارش.
 * همه‌ی کوئری‌ها به‌صورت موازی اجرا می‌شوند.
 */
export async function getReportData(
  userId: string,
  params: ReportQueryParams
): Promise<ReportData> {
  const { start, end, label } = resolveDateRange(params.preset, params.from, params.to);

  const [stats, categoryChart, trendResult, table] = await Promise.all([
    fetchStats(userId, params, start, end),
    fetchCategoryChart(userId, params, start, end),
    fetchTrendChart(userId, params, start, end),
    fetchTable(userId, params, start, end),
  ]);

  return {
    stats,
    categoryChart,
    trendChart: trendResult.items,
    trendMode: trendResult.mode,
    table,
    dateRange: { start, end },
    dateRangeLabel: label,
  };
}

/* ═══════════════════ کوئری ۶: دریافت همه‌ی ردیف‌ها (برای Excel/PDF) ═══════════════════ */

/**
 * دریافت همه‌ی ردیف‌های جدول گزارش بدون pagination.
 * این تابع در Server Actions مربوط به Export (فاز ۶) استفاده می‌شود.
 */
export async function getAllReportRows(
  userId: string,
  partialParams: Omit<ReportQueryParams, "page" | "pageSize" | "sort">,
  sort: ReportSortOption = "newest"
): Promise<ReportTableRow[]> {
  const { start, end } = resolveDateRange(
    partialParams.preset,
    partialParams.from,
    partialParams.to
  );
  // ساخت یک ReportQueryParams کامل با مقادیر پیش‌فرض برای فیلدهای pagination/sort
  // (در buildWhere فقط categoryId/subCategoryId/paymentMethod/search استفاده می‌شوند)
  const fullParams: ReportQueryParams = {
    ...partialParams,
    page: 1,
    pageSize: 1,
    sort,
  };
  const where = buildWhere(userId, fullParams, start, end);
  const orderBy = resolveOrderBy(sort);

  return db.expense.findMany({
    where,
    orderBy,
    select: {
      id: true,
      amount: true,
      description: true,
      date: true,
      paymentMethod: true,
      category: { select: { name: true } },
      subCategory: { select: { name: true } },
    },
  });
}

/** export برای استفاده در فاز ۶ (Excel/PDF) */
export { getJalaliYearMonths };
