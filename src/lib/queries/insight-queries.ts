import { db } from "@/lib/db";
import {
  getCurrentJalaliMonthRange,
  getPreviousJalaliMonthRange,
  fromJalali,
  toJalaliParts,
  getPersianMonthName,
} from "@/lib/jalali";

/* ═══════════════════ تنظیمات قابل تنظیم ═══════════════════ */

/**
 * آستانه‌های قابل تنظیم برای منطق Insights.
 * این مقادیر در یک شیء متمرکز قرار دارند تا بعداً قابل تغییر باشند.
 */
export const INSIGHT_CONFIG = {
  /** درصد افزایشی که به‌عنوان «غیرعادی» تلقی می‌شود */
  anomalyThresholdPercent: 50,
  /** حداقل تعداد ماه‌های گذشته برای محاسبه میانگین */
  anomalyMinHistoryMonths: 1,
  /** حداقل مبلغ ماه قبل برای فعال شدن تشخیص anomaly (جلوگیری از نویز مبالغ کوچک) */
  anomalyMinBaselineAmount: 10000,
  /** تعداد ماه‌های گذشته برای محاسبه میانگین (۳ ماه اخیر) */
  averageLookbackMonths: 3,
} as const;

/* ═══════════════════ نوع‌های خروجی ═══════════════════ */

/** تحلیل دسته‌ها — بیشترین و کمترین */
export interface CategoryAnalysis {
  items: Array<{
    name: string;
    total: number;
    percent: number;
  }>;
  topCategory: { name: string; total: number; percent: number } | null;
  bottomCategory: { name: string; total: number; percent: number } | null;
}

/** مقایسه ماهانه */
export interface MonthlyComparison {
  currentMonth: {
    total: number;
    count: number;
    label: string;
  };
  previousMonth: {
    total: number;
    count: number;
    label: string;
  };
  /** درصد تغییر مثبت = افزایش، منفی = کاهش، null = غیرقابل محاسبه */
  changePercent: number | null;
  /** جهت تغییر */
  direction: "increase" | "decrease" | "stable" | "unknown";
}

/** آیتم تشخیص افزایش غیرعادی */
export interface AnomalyAlert {
  categoryName: string;
  currentAmount: number;
  averagePrevious: number;
  changePercent: number;
  /** شدت — برای styling UI */
  severity: "warning" | "critical";
}

/** پیشنهاد ساده برای کاربر */
export interface SuggestionItem {
  /** نوع پیشنهاد برای آیکون/استایل */
  type: "top_category" | "anomaly" | "comparison" | "general";
  /** متن فارسی پیشنهاد */
  text: string;
}

/** خروجی کلی Insights */
export interface InsightData {
  categoryAnalysis: CategoryAnalysis;
  monthlyComparison: MonthlyComparison;
  anomalies: AnomalyAlert[];
  suggestions: SuggestionItem[];
  /** آیا اصلاً داده‌ای موجود است؟ */
  hasData: boolean;
  /** مقایسه ناشناس با سایر کاربران (فاز ۶) */
  anonymousComparison: AnonymousComparison | null;
  /** ارزیابی وضعیت کلی هزینه (فاز ۶) */
  healthScore: HealthScore | null;
}

/* ═══════════════════ مقایسه ناشناس کاربران (فاز ۶) ═══════════════════ */

/**
 * مقایسه هزینه‌ی کاربر با میانگین همه‌ی کاربران.
 * هیچ اطلاعات شخصی کاربران دیگر نمایش داده نمی‌شود — فقط اعداد Aggregate.
 */
export interface AnonymousComparison {
  /** میانگین هزینه‌ی ماه جاری همه‌ی کاربران (بدون احتساب کاربر فعلی) */
  averageAmount: number;
  /** هزینه‌ی ماه جاری کاربر فعلی */
  userAmount: number;
  /** تعداد کل کاربرانی که در مقایسه بوده‌اند (شامل کاربر فعلی) */
  totalUsers: number;
  /** درصد اختلاف کاربر با میانگین — مثبت یعنی بیشتر، منفی یعنی کمتر */
  differencePercent: number | null;
  /** جهت اختلاف */
  direction: "above" | "below" | "average" | "unknown";
  /** لیست دسته‌هایی که کاربر در آن‌ها میانگین را بالاتر برده */
  aboveAverageCategories: Array<{
    name: string;
    userAmount: number;
    averageAmount: number;
    differencePercent: number;
  }>;
}

/* ═══════════════════ ارزیابی وضعیت هزینه (فاز ۶ — Health Score) ═══════════════════ */

export type HealthLevel = "excellent" | "good" | "average" | "poor";

export interface HealthScore {
  /** امتیاز از ۰ تا ۱۰۰ */
  score: number;
  /** سطح کیفی */
  level: HealthLevel;
  /** برچسب فارسی سطح */
  levelLabel: string;
  /** توضیح فارسی */
  description: string;
  /** رنگ برای UI */
  color: "emerald" | "blue" | "amber" | "rose";
}

/**
 * تنظیمات قابل تنظیم Health Score.
 */
export const HEALTH_SCORE_CONFIG = {
  /** وزن‌های هر فاکتور (مجموع = ۱) */
  weights: {
    /** روند ماهانه: کاهش مثبت، افزایش منفی */
    monthlyTrend: 0.4,
    /** تنوع دسته‌ها: تمرکز بیش از حد روی یک دسته منفی */
    distribution: 0.2,
    /** مقایسه با میانگین کاربران: کمتر از میانگین مثبت */
    comparison: 0.25,
    /** تعداد تراکنش‌ها: کم بودن تعداد نشانه‌ی ثبت منظم است */
    regularity: 0.15,
  },
  /** آستانه‌های سطح */
  thresholds: {
    excellent: 80,
    good: 60,
    average: 40,
  },
} as const;

/* ═══════════════════ کوئری ۱: تحلیل دسته‌ها در ماه جاری ═══════════════════ */

async function fetchCategoryAnalysis(
  userId: string,
  start: Date,
  end: Date
): Promise<CategoryAnalysis> {
  const groups = await db.expense.groupBy({
    by: ["categoryId"],
    where: { userId, date: { gte: start, lte: end } },
    _sum: { amount: true },
  });

  if (groups.length === 0) {
    return { items: [], topCategory: null, bottomCategory: null };
  }

  const categoryIds = groups.map((g) => g.categoryId);
  const categories = await db.category.findMany({
    where: { id: { in: categoryIds } },
    select: { id: true, name: true },
  });
  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));

  const totalAll = groups.reduce((s, g) => s + (g._sum.amount ?? 0), 0);
  if (totalAll === 0) {
    return { items: [], topCategory: null, bottomCategory: null };
  }

  const items = groups
    .map((g) => ({
      name: categoryMap.get(g.categoryId) ?? "نامشخص",
      total: g._sum.amount ?? 0,
      percent: Math.round(((g._sum.amount ?? 0) / totalAll) * 100),
    }))
    .sort((a, b) => b.total - a.total);

  return {
    items,
    topCategory: items[0] ?? null,
    bottomCategory: items[items.length - 1] ?? null,
  };
}

/* ═══════════════════ کوئری ۲: مقایسه ماه جاری با ماه قبل ═══════════════════ */

async function fetchMonthlyComparison(
  userId: string
): Promise<MonthlyComparison> {
  const currentRange = getCurrentJalaliMonthRange();
  const previousRange = getPreviousJalaliMonthRange();

  // تنظیم end روزها
  const currentEnd = new Date(currentRange.end);
  currentEnd.setHours(23, 59, 59, 999);
  const previousEnd = new Date(previousRange.end);
  previousEnd.setHours(23, 59, 59, 999);

  const [currentAgg, previousAgg] = await Promise.all([
    db.expense.aggregate({
      where: {
        userId,
        date: { gte: currentRange.start, lte: currentEnd },
      },
      _sum: { amount: true },
      _count: true,
    }),
    db.expense.aggregate({
      where: {
        userId,
        date: { gte: previousRange.start, lte: previousEnd },
      },
      _sum: { amount: true },
      _count: true,
    }),
  ]);

  const currentTotal = currentAgg._sum.amount ?? 0;
  const previousTotal = previousAgg._sum.amount ?? 0;

  const currentParts = toJalaliParts(new Date());
  const previousDate = new Date(previousRange.start);
  const previousParts = toJalaliParts(previousDate);

  let changePercent: number | null = null;
  let direction: MonthlyComparison["direction"] = "unknown";

  if (previousTotal > 0) {
    changePercent = Math.round(
      ((currentTotal - previousTotal) / previousTotal) * 100
    );
    if (changePercent > 0) direction = "increase";
    else if (changePercent < 0) direction = "decrease";
    else direction = "stable";
  } else if (currentTotal > 0) {
    // ماه قبل هیچ هزینه‌ای نبوده، این ماه هزینه ثبت شده
    direction = "increase";
    changePercent = 100;
  }

  return {
    currentMonth: {
      total: currentTotal,
      count: currentAgg._count,
      label: getPersianMonthName(currentParts.jm),
    },
    previousMonth: {
      total: previousTotal,
      count: previousAgg._count,
      label: getPersianMonthName(previousParts.jm),
    },
    changePercent,
    direction,
  };
}

/* ═══════════════════ کوئری ۳: تشخیص افزایش غیرعادی ═══════════════════ */

/**
 * منطق تشخیص:
 *   - برای هر دسته که در ماه جاری هزینه داشته:
 *     - محاسبه میانگین هزینه آن دسته در N ماه گذشته (پیش‌فرض ۳)
 *     - اگر ماه جاری > (میانگین × (۱ + آستانه/۱۰۰)) → افزایش غیرعادی
 *     - و میانگین گذشته >= حداقل baseline (جلوگیری از نویز مبالغ کوچک)
 *
 * شدت:
 *   - warning: افزایش بین آستانه و ۲× آستانه (50%-100%)
 *   - critical: افزایش بیشتر از ۲× آستانه (>100%)
 */
async function fetchAnomalies(userId: string): Promise<AnomalyAlert[]> {
  const currentRange = getCurrentJalaliMonthRange();
  const currentEnd = new Date(currentRange.end);
  currentEnd.setHours(23, 59, 59, 999);

  // ۱. هزینه‌ی ماه جاری به تفکیک دسته
  const currentGroups = await db.expense.groupBy({
    by: ["categoryId"],
    where: { userId, date: { gte: currentRange.start, lte: currentEnd } },
    _sum: { amount: true },
  });

  if (currentGroups.length === 0) return [];

  // ۲. محاسبه بازه N ماه گذشته (قبل از ماه جاری)
  const lookback = INSIGHT_CONFIG.averageLookbackMonths;
  const previousRange = getPreviousJalaliMonthRange();
  // شروع بازه lookback: N ماه قبل از ماه قبل
  let startLookback = new Date(previousRange.start);
  const startParts = toJalaliParts(startLookback);
  let ly = startParts.jy;
  let lm = startParts.jm - (lookback - 1);
  while (lm < 1) {
    lm += 12;
    ly -= 1;
  }
  startLookback = fromJalali(ly, lm, 1);

  // ۳. گروه‌بندی هزینه‌های N ماه گذشته به تفکیک دسته
  const pastGroups = await db.expense.groupBy({
    by: ["categoryId"],
    where: {
      userId,
      date: { gte: startLookback, lte: previousRange.end },
    },
    _sum: { amount: true },
  });

  // نگاشت categoryId → میانگین ماهانه گذشته
  const pastAvgMap = new Map<string, number>();
  for (const g of pastGroups) {
    pastAvgMap.set(g.categoryId, (g._sum.amount ?? 0) / lookback);
  }

  // ۴. دریافت نام دسته‌ها
  const categoryIds = currentGroups.map((g) => g.categoryId);
  const categories = await db.category.findMany({
    where: { id: { in: categoryIds } },
    select: { id: true, name: true },
  });
  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));

  // ۵. تشخیص افزایش غیرعادی
  const alerts: AnomalyAlert[] = [];
  const thresholdMultiplier = 1 + INSIGHT_CONFIG.anomalyThresholdPercent / 100;

  for (const g of currentGroups) {
    const currentAmount = g._sum.amount ?? 0;
    if (currentAmount === 0) continue;

    const avgPrev = pastAvgMap.get(g.categoryId) ?? 0;

    // اگر میانگین گذشته کمتر از حداقل baseline باشد، skip (نویز)
    if (avgPrev < INSIGHT_CONFIG.anomalyMinBaselineAmount) continue;

    // اگر افزایش نسبی کمتر از آستانه باشد، skip
    if (currentAmount <= avgPrev * thresholdMultiplier) continue;

    const changePercent = Math.round(((currentAmount - avgPrev) / avgPrev) * 100);
    const severity: AnomalyAlert["severity"] =
      changePercent >= INSIGHT_CONFIG.anomalyThresholdPercent * 2
        ? "critical"
        : "warning";

    alerts.push({
      categoryName: categoryMap.get(g.categoryId) ?? "نامشخص",
      currentAmount,
      averagePrevious: Math.round(avgPrev),
      changePercent,
      severity,
    });
  }

  // مرتب‌سازی بر اساس درصد تغییر نزولی
  return alerts.sort((a, b) => b.changePercent - a.changePercent);
}

/* ═══════════════════ تولید پیشنهادها ═══════════════════ */

function buildSuggestions(
  categoryAnalysis: CategoryAnalysis,
  comparison: MonthlyComparison,
  anomalies: AnomalyAlert[]
): SuggestionItem[] {
  const suggestions: SuggestionItem[] = [];

  // پیشنهاد بر اساس پرهزینه‌ترین دسته
  if (categoryAnalysis.topCategory) {
    const top = categoryAnalysis.topCategory;
    suggestions.push({
      type: "top_category",
      text: `بیشترین هزینه شما در ماه جاری مربوط به «${top.name}» است (${top.percent}٪ از کل هزینه‌ها). بررسی این بخش می‌تواند به کاهش هزینه‌ها کمک کند.`,
    });
  }

  // پیشنهاد بر اساس مقایسه ماهانه
  if (comparison.direction === "increase" && comparison.changePercent !== null) {
    suggestions.push({
      type: "comparison",
      text: `هزینه‌های شما نسبت به ماه قبل ${comparison.changePercent}٪ افزایش داشته است. ممکن است بخواهید علت این افزایش را بررسی کنید.`,
    });
  } else if (comparison.direction === "decrease" && comparison.changePercent !== null) {
    suggestions.push({
      type: "comparison",
      text: `هزینه‌های شما نسبت به ماه قبل ${Math.abs(comparison.changePercent)}٪ کاهش یافته است. این روند مثبت را ادامه دهید!`,
    });
  }

  // پیشنهاد بر اساس anomaly
  for (const alert of anomalies.slice(0, 2)) {
    suggestions.push({
      type: "anomaly",
      text: `هزینه «${alert.categoryName}» شما ${alert.changePercent}٪ نسبت به میانگین ماه‌های قبل افزایش داشته است. این افزایش غیرعادی است.`,
    });
  }

  // پیشنهاد عمومی اگر داده‌ای موجود است
  if (suggestions.length === 0 && categoryAnalysis.items.length > 0) {
    suggestions.push({
      type: "general",
      text: "برای تحلیل دقیق‌تر، چند ماه هزینه‌های خود را ثبت کنید تا Insights کامل‌تری دریافت کنید.",
    });
  }

  return suggestions;
}

/* ═══════════════════ کوئری اصلی: دریافت همه‌ی Insights ═══════════════════ */

export async function getInsights(userId: string): Promise<InsightData> {
  const currentRange = getCurrentJalaliMonthRange();
  const currentEnd = new Date(currentRange.end);
  currentEnd.setHours(23, 59, 59, 999);

  // بررسی آیا داده‌ای موجود است
  const totalCount = await db.expense.count({ where: { userId } });
  if (totalCount === 0) {
    return {
      categoryAnalysis: { items: [], topCategory: null, bottomCategory: null },
      monthlyComparison: {
        currentMonth: { total: 0, count: 0, label: "" },
        previousMonth: { total: 0, count: 0, label: "" },
        changePercent: null,
        direction: "unknown",
      },
      anomalies: [],
      suggestions: [],
      hasData: false,
      anonymousComparison: null,
      healthScore: null,
    };
  }

  const [categoryAnalysis, monthlyComparison, anomalies, anonymousComparison] =
    await Promise.all([
      fetchCategoryAnalysis(userId, currentRange.start, currentEnd),
      fetchMonthlyComparison(userId),
      fetchAnomalies(userId),
      fetchAnonymousComparison(userId),
    ]);

  const suggestions = buildSuggestions(
    categoryAnalysis,
    monthlyComparison,
    anomalies
  );

  const healthScore = computeHealthScore(
    monthlyComparison,
    categoryAnalysis,
    anonymousComparison
  );

  return {
    categoryAnalysis,
    monthlyComparison,
    anomalies,
    suggestions,
    hasData: true,
    anonymousComparison,
    healthScore,
  };
}

/* ═══════════════════ کوئری ۴: مقایسه ناشناس با سایر کاربران ═══════════════════ */

/**
 * مقایسه هزینه‌ی ماه جاری کاربر با میانگین همه‌ی کاربران.
 * هیچ داده‌ی شخصی کاربر دیگر بازگردانده نمی‌شود — فقط اعداد Aggregate.
 *
 * نکته امنیتی: این کوئری فقط aggregate می‌کند، هیچ رکورد شخصی
 * کاربر دیگر در خروجی نیست.
 */
async function fetchAnonymousComparison(
  userId: string
): Promise<AnonymousComparison | null> {
  const currentRange = getCurrentJalaliMonthRange();
  const currentEnd = new Date(currentRange.end);
  currentEnd.setHours(23, 59, 59, 999);

  // ۱. مجموع هزینه‌ی ماه جاری به تفکیک کاربر
  const userTotals = await db.expense.groupBy({
    by: ["userId"],
    where: { date: { gte: currentRange.start, lte: currentEnd } },
    _sum: { amount: true },
  });

  if (userTotals.length === 0) return null;

  // ۲. محاسبه میانگین همه‌ی کاربران و مقدار کاربر فعلی
  const userEntry = userTotals.find((u) => u.userId === userId);
  const userAmount = userEntry?._sum.amount ?? 0;

  const others = userTotals.filter((u) => u.userId !== userId);
  const othersSum = others.reduce((s, u) => s + (u._sum.amount ?? 0), 0);
  const othersCount = others.length;

  // میانگین سایر کاربران
  const averageAmount = othersCount > 0 ? Math.round(othersSum / othersCount) : 0;

  // درصد اختلاف
  let differencePercent: number | null = null;
  let direction: AnonymousComparison["direction"] = "unknown";

  if (othersCount > 0 && averageAmount > 0) {
    differencePercent = Math.round(
      ((userAmount - averageAmount) / averageAmount) * 100
    );
    if (differencePercent > 5) direction = "above";
    else if (differencePercent < -5) direction = "below";
    else direction = "average";
  }

  // ۳. مقایسه به تفکیک دسته
  // ابتدا میانگین هر دسته در همه‌ی کاربران
  const categoryTotals = await db.expense.groupBy({
    by: ["categoryId", "userId"],
    where: { date: { gte: currentRange.start, lte: currentEnd } },
    _sum: { amount: true },
  });

  // گرفتن نام دسته‌ها
  const categoryIds = Array.from(new Set(categoryTotals.map((c) => c.categoryId)));
  const categories = await db.category.findMany({
    where: { id: { in: categoryIds } },
    select: { id: true, name: true },
  });
  const categoryNameMap = new Map(categories.map((c) => [c.id, c.name]));

  // محاسبه میانگین هر دسته بین همه‌ی کاربران (بدون احتساب کاربر فعلی)
  const categoryAvgMap = new Map<string, { sum: number; count: number }>();
  for (const c of categoryTotals) {
    if (c.userId === userId) continue;
    const entry = categoryAvgMap.get(c.categoryId) ?? { sum: 0, count: 0 };
    entry.sum += c._sum.amount ?? 0;
    entry.count += 1;
    categoryAvgMap.set(c.categoryId, entry);
  }

  // محاسبه مبلغ هر دسته برای کاربر فعلی
  const userCategoryMap = new Map<string, number>();
  for (const c of categoryTotals) {
    if (c.userId !== userId) continue;
    userCategoryMap.set(c.categoryId, c._sum.amount ?? 0);
  }

  // ساخت لیست دسته‌هایی که کاربر بالاتر از میانگین است
  const aboveAverageCategories: AnonymousComparison["aboveAverageCategories"] = [];
  for (const [catId, userCat] of userCategoryMap.entries()) {
    const avg = categoryAvgMap.get(catId);
    if (!avg || avg.count === 0 || avg.sum === 0) continue;
    const catAvg = avg.sum / avg.count;
    if (userCat <= catAvg) continue;
    const diffPct = Math.round(((userCat - catAvg) / catAvg) * 100);
    if (diffPct <= 0) continue;
    aboveAverageCategories.push({
      name: categoryNameMap.get(catId) ?? "نامشخص",
      userAmount: userCat,
      averageAmount: Math.round(catAvg),
      differencePercent: diffPct,
    });
  }
  aboveAverageCategories.sort((a, b) => b.differencePercent - a.differencePercent);

  return {
    averageAmount,
    userAmount,
    totalUsers: userTotals.length,
    differencePercent,
    direction,
    aboveAverageCategories: aboveAverageCategories.slice(0, 3),
  };
}

/* ═══════════════════ کوئری ۵: محاسبه Health Score ═══════════════════ */

/**
 * محاسبه‌ی امتیاز وضعیت هزینه‌ی کاربر (۰ تا ۱۰۰).
 *
 * فاکتورها و وزن‌ها (قابل تنظیم در HEALTH_SCORE_CONFIG):
 *   ۱. روند ماهانه (۴۰٪): کاهش هزینه مثبت، افزایش منفی
 *   ۲. تنوع دسته‌ها (۲۰٪): تمرکز بیش از ۸۰٪ روی یک دسته منفی
 *   ۳. مقایسه با میانگین (۲۵٪): کمتر از میانگین مثبت
 *   ۴. تعداد تراکنش‌ها (۱۵٪): تعداد متعادل (۱۰-۳۰) مثبت
 */
function computeHealthScore(
  comparison: MonthlyComparison,
  analysis: CategoryAnalysis,
  anonymous: AnonymousComparison | null
): HealthScore {
  const w = HEALTH_SCORE_CONFIG.weights;
  let score = 0;

  /* ۱. روند ماهانه (۴۰٪) */
  let trendScore = 50; // خنثی
  if (comparison.direction === "decrease") {
    // کاهش بیشتر = امتیاز بیشتر (حداکثر ۱۰۰)
    const decreaseAmount = Math.abs(comparison.changePercent ?? 0);
    trendScore = Math.min(100, 60 + decreaseAmount);
  } else if (comparison.direction === "increase") {
    // افزایش = امتیاز کمتر (حداقل ۰)
    const increaseAmount = comparison.changePercent ?? 0;
    trendScore = Math.max(0, 60 - increaseAmount);
  } else if (comparison.direction === "stable") {
    trendScore = 60;
  }
  score += trendScore * w.monthlyTrend;

  /* ۲. تنوع دسته‌ها (۲۰٪) */
  let distScore = 50;
  if (analysis.items.length > 0) {
    const topPercent = analysis.topCategory?.percent ?? 0;
    if (topPercent < 40) distScore = 90; // توزیع عالی
    else if (topPercent < 60) distScore = 70; // توزیع خوب
    else if (topPercent < 80) distScore = 50; // تمرکز متوسط
    else distScore = 25; // تمرکز زیاد
  }
  score += distScore * w.distribution;

  /* ۳. مقایسه با میانگین (۲۵٪) */
  let cmpScore = 50;
  if (anonymous && anonymous.differencePercent !== null) {
    const diff = anonymous.differencePercent;
    if (diff < -20) cmpScore = 95; // خیلی کمتر از میانگین
    else if (diff < -5) cmpScore = 80;
    else if (diff < 5) cmpScore = 60; // حدود میانگین
    else if (diff < 20) cmpScore = 40;
    else if (diff < 50) cmpScore = 25;
    else cmpScore = 10; // خیلی بیشتر از میانگین
  }
  score += cmpScore * w.comparison;

  /* ۴. تعداد تراکنش‌ها (۱۵٪) */
  let regScore = 50;
  const count = comparison.currentMonth.count;
  if (count >= 5 && count <= 30) regScore = 80; // متعادل
  else if (count > 30) regScore = 40; // تراکنش زیاد (ممکن است پراکنده باشد)
  else if (count >= 1) regScore = 60; // کم ولی ثبت شده
  score += regScore * w.regularity;

  // نهایی — گرد به عدد صحیح
  const finalScore = Math.round(Math.max(0, Math.min(100, score)));

  // تعیین سطح
  const t = HEALTH_SCORE_CONFIG.thresholds;
  let level: HealthLevel;
  let levelLabel: string;
  let description: string;
  let color: HealthScore["color"];

  if (finalScore >= t.excellent) {
    level = "excellent";
    levelLabel = "عالی";
    description =
      "وضعیت هزینه‌های شما بسیار خوب است. روند فعلی را حفظ کنید.";
    color = "emerald";
  } else if (finalScore >= t.good) {
    level = "good";
    levelLabel = "خوب";
    description =
      "وضعیت هزینه‌های شما مطلوب است. با بررسی پیشنهادها می‌توانید بهتر شوید.";
    color = "blue";
  } else if (finalScore >= t.average) {
    level = "average";
    levelLabel = "متوسط";
    description =
      "وضعیت هزینه‌های شما متوسط است. بررسی دسته‌های پرهزینه پیشنهاد می‌شود.";
    color = "amber";
  } else {
    level = "poor";
    levelLabel = "بد";
    description =
      "وضعیت هزینه‌های شما نیاز به توجه دارد. افزایش هزینه‌ها را بررسی کنید.";
    color = "rose";
  }

  return {
    score: finalScore,
    level,
    levelLabel,
    description,
    color,
  };
}
