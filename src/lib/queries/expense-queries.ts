import { db } from "@/lib/db";
import { fromJalali } from "@/lib/jalali";

/* ═══════════════════ نوع‌ها ═══════════════════ */

export interface CategoryWithSubs {
  id: string;
  name: string;
  subCategories: { id: string; name: string }[];
}

export interface ExpenseRow {
  id: string;
  amount: number;
  description: string | null;
  date: Date;
  createdAt: Date;
  category: { name: string } | null;
  subCategory: { name: string } | null;
}

export interface ExpenseDetail extends ExpenseRow {
  categoryId: string;
  subCategoryId: string | null;
  paymentMethod: string;
  walletSourceId: string | null;
}


/** گزینه‌های مرتب‌سازی لیست هزینه‌ها */
export type ExpenseSortOption =
  | "newest"        // جدیدترین (پیش‌فرض)
  | "oldest"        // قدیمی‌ترین
  | "amount_desc"   // بیشترین مبلغ
  | "amount_asc";   // کمترین مبلغ

export interface ExpenseQueryParams {
  page: number;
  pageSize: number;
  from?: string;       // شمسی "1405/04/01"
  to?: string;         // شمسی "1405/04/31"
  categoryId?: string;
  subCategoryId?: string;
  search?: string;
  /** حداقل مبلغ (تومان) — عدد خام */
  minAmount?: number;
  /** حداکثر مبلغ (تومان) — عدد خام */
  maxAmount?: number;
  /** روش پرداخت — پیش‌فرض یا شناسه سفارشی */
  paymentMethod?: string;
  /** گزینه‌ی مرتب‌سازی — پیش‌فرض: "newest" */
  sort?: ExpenseSortOption;
}

export interface ExpenseListResult {
  expenses: ExpenseRow[];
  total: number;
  totalPages: number;
}

/* ═══════════════════ کوئری ۱: لیست هزینه‌ها (با فیلتر + pagination) ═══════════════════ */

/** نگاشت گزینه‌ی sort به Prisma orderBy */
function resolveOrderBy(sort?: ExpenseSortOption) {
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

export async function getExpenses(
  userId: string,
  params: ExpenseQueryParams
): Promise<ExpenseListResult> {
  const {
    page,
    pageSize,
    from,
    to,
    categoryId,
    subCategoryId,
    search,
    minAmount,
    maxAmount,
    paymentMethod,
    sort,
  } = params;

  /* ساخت where داینامیک */
  const where: Record<string, unknown> = { userId };

  /* ─── فیلتر بازه تاریخ (شمسی → میلادی) ─── */
  if (from || to) {
    const dateFilter: Record<string, Date> = {};
    if (from) {
      const parts = from.split("/").map(Number);
      dateFilter.gte = fromJalali(parts[0], parts[1], parts[2]);
    }
    if (to) {
      const parts = to.split("/").map(Number);
      const endDate = fromJalali(parts[0], parts[1], parts[2]);
      endDate.setHours(23, 59, 59, 999);
      dateFilter.lte = endDate;
    }
    where.date = dateFilter;
  }

  /* ─── فیلتر دسته‌بندی و زیردسته ─── */
  if (categoryId) where.categoryId = categoryId;
  if (subCategoryId) where.subCategoryId = subCategoryId;

  /* ─── فیلتر جستجو در توضیح ─── */
  if (search) {
    where.description = { contains: search };
  }

  /* ─── فیلتر روش پرداخت ─── */
  if (paymentMethod) {
    where.paymentMethod = paymentMethod;
  }

  /* ─── فیلتر بازه مبلغ ─── */
  /* اعتبارسنجی: مقادیر نامعتبر (NaN، صفر یا منفی) نادیده گرفته می‌شوند */
  const hasMin = typeof minAmount === "number" && isFinite(minAmount) && minAmount > 0;
  const hasMax = typeof maxAmount === "number" && isFinite(maxAmount) && maxAmount > 0;
  if (hasMin || hasMax) {
    const amountFilter: Record<string, number> = {};
    if (hasMin) amountFilter.gte = minAmount!;
    if (hasMax) amountFilter.lte = maxAmount!;
    where.amount = amountFilter;
  }

  /* ─── مرتب‌سازی ─── */
  const orderBy = resolveOrderBy(sort);

  const [expenses, total] = await Promise.all([
    db.expense.findMany({
      where,
      orderBy,
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        amount: true,
        description: true,
        date: true,
        createdAt: true,
        category: { select: { name: true } },
        subCategory: { select: { name: true } },
      },
    }),
    db.expense.count({ where }),
  ]);

  return {
    expenses,
    total,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

/* ═══════════════════ کوئری ۲: جزئیات یک هزینه ═══════════════════ */

export async function getExpenseById(
  id: string,
  userId: string
): Promise<ExpenseDetail | null> {
  return db.expense.findFirst({
    where: { id, userId },
    select: {
  id: true,
  amount: true,
  description: true,
  date: true,
  createdAt: true,
  categoryId: true,
  subCategoryId: true,
  paymentMethod: true,
  walletSourceId: true,
  category: { select: { id: true, name: true } },
  subCategory: { select: { id: true, name: true } },
},
  });
}

/* ═══════════════════ کوئری ۳: دسته‌بندی‌ها با زیردسته‌ها ═══════════════════ */

export async function getCategoriesWithSubs(
  userId: string
): Promise<CategoryWithSubs[]> {
  return db.category.findMany({
    where: {
      OR: [{ isDefault: true }, { userId }],
    },
    include: {
      subCategories: {
        orderBy: { name: "asc" },
      },
    },
    orderBy: { name: "asc" },
  });
}