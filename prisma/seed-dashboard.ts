/**
 * ════════════════════════════════════════════════════════════════
 *  Seed داده‌های تستی داشبورد — Idempotent
 * ════════════════════════════════════════════════════════════════
 *
 *  این اسکریپت داده‌های تستی برای داشبورد ایجاد می‌کند:
 *  - کاربر تستی (اگر هیچ کاربری وجود نداشت)
 *  - دسته‌بندی‌ها و زیردسته‌های استاندارد (از منبع واحد categories-data.ts)
 *  - هزینه‌های نمونه‌ی ماه جاری و ماه قبل شمسی
 *
 *  ویژگی Idempotency:
 *  - چند بار اجرا شود، نتیجه نهایی همیشه یکسان است.
 *  - هیچ دسته‌ی تکراری ایجاد نمی‌کند.
 *  - هیچ هزینه‌ی تکراری ایجاد نمی‌کند (بر اساس userId+description+amount).
 *
 *  نکته: این اسکریپت از همان منبع categories-data.ts استفاده می‌کند
 *  که seed.ts — هیچ اختلافی بین دو seed در تعریف دسته‌بندی‌ها وجود ندارد.
 *
 *  نحوه اجرا (از ریشه‌ی پروژه):
 *    npx tsx prisma/seed-dashboard.ts
 *
 *  پیش‌نیاز: فایل dev.db وجود داشته باشد (حداقل یک‌بار
 *  npx prisma db push اجرا شده باشد).
 */

import * as path from "path";
import * as dotenv from "dotenv";
dotenv.config({ path: path.resolve(__dirname, "../.env"), override: true });

import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import {
  DEFAULT_CATEGORIES,
  CURRENT_MONTH_SAMPLE_EXPENSES,
  PREVIOUS_MONTH_SAMPLE_EXPENSES,
  type SampleExpenseDef,
} from "./categories-data";

/* ═══════════════════ راه‌اندازی Prisma ═══════════════════ */

const adapter = new PrismaBetterSqlite3({
  url: process.env.DATABASE_URL || "file:./dev.db",
});
const db = new PrismaClient({ adapter });

/* ═══════════════════ لاگ‌گذاری رنگی ═══════════════════ */

const colors = {
  reset: "\x1b[0m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  red: "\x1b[31m",
  cyan: "\x1b[36m",
  gray: "\x1b[90m",
};
const logOk = (m: string) => console.log(`${colors.green}✓${colors.reset} ${m}`);
const logInfo = (m: string) => console.log(`${colors.cyan}ℹ${colors.reset} ${m}`);
const logWarn = (m: string) => console.log(`${colors.yellow}⚠${colors.reset} ${m}`);
const logStep = (m: string) =>
  console.log(`\n${colors.cyan}── ${m} ──${colors.reset}`);

/* ═══════════════════ گام ۱: یافتن یا ایجاد کاربر ═══════════════════ */

async function findOrCreateUser(): Promise<{ id: string; name: string; email: string }> {
  const users = await db.user.findMany({
    select: { id: true, name: true, email: true },
    take: 1,
  });

  if (users.length > 0) {
    logOk(`کاربر: ${users[0].name} (${users[0].email})`);
    return users[0];
  }

  logWarn("هیچ کاربری وجود ندارد — حساب تستی ایجاد می‌شود");
  const user = await db.user.create({
    data: {
      name: "کاربر تست",
      email: "test@test.com",
      role: "user",
    },
  });
  logOk(`حساب تستی ساخته شد: ${user.email}`);
  return user;
}

/* ═══════════════════ گام ۲: Seed دسته‌بندی‌ها (idempotent) ═══════════════════ */

interface CategoryMaps {
  categoryMap: Map<string, string>; // نام دسته → ID
  subCategoryMap: Map<string, Map<string, string>>; // نام دسته → (نام زیردسته → ID)
}

/**
 * ایجاد دسته‌بندی‌های پیش‌فرض استاندارد به‌صورت idempotent.
 * خروجی: نگاشت نام دسته → ID و نام زیردسته → ID
 */
async function seedCategories(): Promise<CategoryMaps> {
  logStep("ایجاد دسته‌بندی‌های استاندارد");

  const categoryMap = new Map<string, string>();
  const subCategoryMap = new Map<string, Map<string, string>>();

  let createdCats = 0;
  let createdSubs = 0;

  for (const catDef of DEFAULT_CATEGORIES) {
    /* جستجوی دسته‌ی استاندارد */
    let category = await db.category.findFirst({
      where: {
        name: catDef.name,
        isDefault: true,
        userId: null,
      },
      include: { subCategories: { select: { id: true, name: true } } },
    });

    if (!category) {
      category = await db.category.create({
        data: {
          name: catDef.name,
          icon: catDef.icon,
          isDefault: true,
          userId: null,
        },
        include: { subCategories: { select: { id: true, name: true } } },
      });
      logOk(`دسته ساخته شد: "${catDef.name}"`);
      createdCats++;
    }

    categoryMap.set(catDef.name, category.id);

    /* ایجاد زیردسته‌ها به‌صورت idempotent */
    const subMap = new Map<string, string>();
    const existingSubNames = new Set(category.subCategories.map((s) => s.name));

    for (const subName of catDef.subCategories) {
      const existingSub = category.subCategories.find((s) => s.name === subName);
      if (existingSub) {
        subMap.set(subName, existingSub.id);
      } else {
        const createdSub = await db.subCategory.create({
          data: {
            name: subName,
            categoryId: category.id,
            isDefault: true,
            userId: null,
          },
        });
        subMap.set(subName, createdSub.id);
        logOk(`زیردسته ساخته شد: "${catDef.name} / ${subName}"`);
        createdSubs++;
      }
    }

    subCategoryMap.set(catDef.name, subMap);
  }

  logInfo(
    `خلاصه: ${createdCats} دسته‌ی جدید، ${createdSubs} زیردسته‌ی جدید`
  );

  return { categoryMap, subCategoryMap };
}

/* ═══════════════════ گام ۳: Seed هزینه‌های نمونه (idempotent) ═══════════════════ */

/**
 * تولید لیست هزینه‌های نمونه از تعاریف categories-data.ts.
 * تبدیل نام دسته/زیردسته به ID.
 */
function buildExpenses(
  userId: string,
  maps: CategoryMaps
): {
  description: string;
  amount: number;
  date: Date;
  paymentMethod: "CASH" | "CARD" | "ONLINE" | "OTHER";
  userId: string;
  categoryId: string;
  subCategoryId?: string;
}[] {
  const allItems: SampleExpenseDef[] = [
    ...CURRENT_MONTH_SAMPLE_EXPENSES,
    ...PREVIOUS_MONTH_SAMPLE_EXPENSES,
  ];
  const now = new Date();
  const result: {
    description: string;
    amount: number;
    date: Date;
    paymentMethod: "CASH" | "CARD" | "ONLINE" | "OTHER";
    userId: string;
    categoryId: string;
    subCategoryId?: string;
  }[] = [];

  for (const item of allItems) {
    const catId = maps.categoryMap.get(item.cat);
    if (!catId) continue;

    const subMap = maps.subCategoryMap.get(item.cat);
    const subId = item.sub ? subMap?.get(item.sub) : undefined;

    const date = new Date(now);
    date.setDate(date.getDate() - item.daysAgo);
    /* ساعت ثابت برای قابل‌بازتولید بودن (به‌جای random) */
    date.setHours(10, 0, 0, 0);

    result.push({
      description: item.desc,
      amount: item.amount,
      date,
      paymentMethod: item.pay ?? "OTHER",
      userId,
      categoryId: catId,
      subCategoryId: subId,
    });
  }

  return result;
}

/**
 * ایجاد هزینه‌های نمونه به‌صورت idempotent.
 * یک هزینه تکراری محسوب می‌شود اگر userId + description + amount یکسان باشد.
 */
async function seedExpenses(
  userId: string,
  maps: CategoryMaps
): Promise<void> {
  logStep("ایجاد هزینه‌های نمونه");

  const expenses = buildExpenses(userId, maps);
  let createdCount = 0;
  let skippedCount = 0;

  for (const exp of expenses) {
    /* بررسی تکرار */
    const exists = await db.expense.findFirst({
      where: {
        userId: exp.userId,
        description: exp.description,
        amount: exp.amount,
      },
    });
    if (exists) {
      skippedCount++;
      continue;
    }

    await db.expense.create({ data: exp });
    createdCount++;
  }

  logOk(
    `${createdCount} هزینه‌ی جدید ایجاد شد` +
      (skippedCount > 0 ? ` | ${skippedCount} مورد تکراری رد شد` : "")
  );
}

/* ═══════════════════ گزارش نهایی ═══════════════════ */

async function printReport() {
  logStep("گزارش نهایی");
  const catCount = await db.category.count();
  const subCount = await db.subCategory.count();
  const expCount = await db.expense.count();
  const userCount = await db.user.count();

  console.log(`  کاربران:     ${userCount}`);
  console.log(`  دسته‌ها:     ${catCount}`);
  console.log(`  زیردسته‌ها:  ${subCount}`);
  console.log(`  هزینه‌ها:    ${expCount}`);
}

/* ═══════════════════ اجرای اصلی ═══════════════════ */

async function main() {
  console.log("═══════════════════════════════════════════════════");
  console.log("  Seed داده‌های تستی داشبورد (Idempotent)");
  console.log("═══════════════════════════════════════════════════\n");

  /* گام ۱: کاربر */
  logStep("بررسی کاربر");
  const user = await findOrCreateUser();

  /* گام ۲: دسته‌بندی‌ها */
  const maps = await seedCategories();

  /* گام ۳: هزینه‌ها */
  await seedExpenses(user.id, maps);

  /* گزارش */
  await printReport();

  console.log(
    `\n${colors.green}✓ Seed داشبورد با موفقیت انجام شد.${colors.reset}`
  );
}

main()
  .catch((e) => {
    console.error("❌ خطا در اجرای seed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
