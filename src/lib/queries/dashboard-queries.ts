import { db } from "@/lib/db";
import { getCurrentJalaliMonthRange } from "@/lib/jalali";

/* ─── نوع‌های خروجی ─── */

export interface DashboardStats {
  totalExpenses: number;
  monthExpenses: number;
  transactionCount: number;
  topCategoryName: string | null;
}

export interface RecentExpense {
  id: string;
  amount: number;
  description: string | null;
  date: Date;
  category: { name: string } | null;
  subCategory: { name: string } | null;
}

export interface CategoryBreakdownItem {
  name: string;
  total: number;
  percent: number;
  color: string;
}

/* ═══════════════════ کوئری ۱: آمار کلی داشبورد ═══════════════════ */

export async function getDashboardStats(
  userId: string
): Promise<DashboardStats> {
  /* مجموع کل + تعداد */
  const aggregate = await db.expense.aggregate({
    where: { userId },
    _sum: { amount: true },
    _count: true,
  });

  const totalExpenses = aggregate._sum.amount ?? 0;
  const transactionCount = aggregate._count;

  /* هزینه ماه جاری شمسی */
  const { start, end } = getCurrentJalaliMonthRange();
  const endOfDay = new Date(end);
  endOfDay.setHours(23, 59, 59, 999);

  const monthAggregate = await db.expense.aggregate({
    where: {
      userId,
      date: { gte: start, lte: endOfDay },
    },
    _sum: { amount: true },
  });

  const monthExpenses = monthAggregate._sum.amount ?? 0;

  /* پرهزینه‌ترین دسته‌بندی */
  let topCategoryName: string | null = null;

  if (transactionCount > 0) {
    const topGroup = await db.expense.groupBy({
      by: ["categoryId"],
      where: { userId },
      _sum: { amount: true },
      orderBy: { _sum: { amount: "desc" } },
      take: 1,
    });

    if (topGroup.length > 0 && topGroup[0]._sum.amount) {
      const category = await db.category.findUnique({
        where: { id: topGroup[0].categoryId },
        select: { name: true },
      });
      topCategoryName = category?.name ?? null;
    }
  }

  return { totalExpenses, monthExpenses, transactionCount, topCategoryName };
}

/* ═══════════════════ کوئری ۲: آخرین تراکنش‌ها ═══════════════════ */

export async function getRecentExpenses(
  userId: string
): Promise<RecentExpense[]> {
  return db.expense.findMany({
    where: { userId },
    orderBy: { date: "desc" },
    take: 5,
    select: {
      id: true,
      amount: true,
      description: true,
      date: true,
      category: { select: { name: true } },
      subCategory: { select: { name: true } },
    },
  });
}

/* ═══════════════════ کوئری ۳: سهم دسته‌بندی‌ها ═══════════════════ */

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

export async function getCategoryBreakdown(
  userId: string
): Promise<CategoryBreakdownItem[]> {
  const groups = await db.expense.groupBy({
    by: ["categoryId"],
    where: { userId },
    _sum: { amount: true },
  });

  if (groups.length === 0) return [];

  /* دریافت نام دسته‌بندی‌ها */
  const categoryIds = groups.map((g) => g.categoryId);
  const categories = await db.category.findMany({
    where: { id: { in: categoryIds } },
    select: { id: true, name: true },
  });

  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));

  const totalAll = groups.reduce(
    (sum, g) => sum + (g._sum.amount ?? 0),
    0
  );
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