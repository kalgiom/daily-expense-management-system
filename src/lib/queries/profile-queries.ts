import { db } from "@/lib/db";
import { getCurrentJalaliMonthRange } from "@/lib/jalali";

export interface ProfileStats {
  totalExpenses: number;
  totalAmount: number;
  monthExpenses: number;
  transactionCount: number;
}

export async function getProfileStats(
  userId: string
): Promise<ProfileStats> {
  /* مجموع کل + تعداد تراکنش‌ها */
  const aggregate = await db.expense.aggregate({
    where: { userId },
    _sum: { amount: true },
    _count: true,
  });

  const totalAmount = aggregate._sum.amount ?? 0;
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
    _count: true,
  });

  const monthExpenses = monthAggregate._sum.amount ?? 0;
  const totalExpenses = transactionCount;

  return { totalExpenses, totalAmount, monthExpenses, transactionCount };
}