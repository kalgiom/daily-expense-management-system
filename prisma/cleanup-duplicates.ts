/**
 * ════════════════════════════════════════════════════════════════
 *  اسکریپت پاکسازی دسته‌بندی‌های تکراری — سازگار با PostgreSQL
 * ════════════════════════════════════════════════════════════════
 *
 *  این نسخه، وابستگی SQLite را حذف می‌کند و با Prisma + PostgreSQL اجرا می‌شود.
 *  هدف:
 *  - ادغام دسته‌ها و زیردسته‌های تکراریِ دیتای سیستمی (userId = null)
 *  - حفظ Expenseها با جابه‌جایی به رکوردهای استاندارد
 *  - تضمین وجود ۹ دسته‌ی استاندارد و زیردسته‌های آن‌ها
 *
 *  نحوه اجرا (از ریشه‌ی پروژه):
 *    npx tsx prisma/cleanup-duplicates.ts
 *
 *  نکته:
 *  - این اسکریپت فایل دیتابیس محلی را کپی نمی‌کند، چون PostgreSQL فایل
 *    قابل‌کپی ندارد. اگر می‌خواهید روی دیتابیس واقعی اجرا کنید، قبلش backup
 *    مناسب از سرویس میزبان بگیرید.
 */

import { db } from "../src/lib/db";
import type { Prisma } from "../src/generated/prisma/client";
import { DEFAULT_CATEGORIES, normalizeCategoryName } from "./categories-data";

type Tx = Prisma.TransactionClient;

const colors = {
  reset: "\x1b[0m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  red: "\x1b[31m",
  cyan: "\x1b[36m",
  gray: "\x1b[90m",
};

function logOk(msg: string) {
  console.log(`${colors.green}✓${colors.reset} ${msg}`);
}
function logInfo(msg: string) {
  console.log(`${colors.cyan}ℹ${colors.reset} ${msg}`);
}
function logWarn(msg: string) {
  console.log(`${colors.yellow}⚠${colors.reset} ${msg}`);
}
function logErr(msg: string) {
  console.log(`${colors.red}✗${colors.reset} ${msg}`);
}
function logStep(msg: string) {
  console.log(`\n${colors.cyan}── ${msg} ──${colors.reset}`);
}

type StandardCategoryMap = Map<string, string>; // normalized category name -> category id

function keyOf(name: string): string {
  return normalizeCategoryName(name);
}

async function ensureStandardCategories(tx: Tx): Promise<StandardCategoryMap> {
  logStep("گام ۱: تضمین دسته‌های استاندارد");

  const standardMap: StandardCategoryMap = new Map();

  const existingStandardCategories = await tx.category.findMany({
    where: { isDefault: true, userId: null },
    include: {
      subCategories: {
        where: { userId: null },
        select: { id: true, name: true, isDefault: true, userId: true },
      },
    },
  });

  let createdCount = 0;

  for (const catDef of DEFAULT_CATEGORIES) {
    const normalized = keyOf(catDef.name);

    const existing = existingStandardCategories.find(
      (c) => keyOf(c.name) === normalized
    );

    if (existing) {
      standardMap.set(normalized, existing.id);
      continue;
    }

    const created = await tx.category.create({
      data: {
        name: catDef.name,
        icon: catDef.icon,
        isDefault: true,
        userId: null,
      },
    });

    standardMap.set(normalized, created.id);
    createdCount++;
    logOk(`دسته ساخته شد: "${catDef.name}"`);
  }

  logInfo(`خلاصه: ${createdCount} دسته‌ی استاندارد جدید ایجاد شد`);
  return standardMap;
}

function pickSurvivor(
  group: Array<{
    id: string;
    name: string;
    isDefault: boolean;
    userId: string | null;
  }>,
  standardIdMap: StandardCategoryMap
) {
  const normalized = keyOf(group[0].name);
  const standardId = standardIdMap.get(normalized);

  if (standardId) {
    const standard = group.find((item) => item.id === standardId);
    if (standard) return standard;
  }

  const defaultCandidate = group.find((item) => item.isDefault && item.userId === null);
  return defaultCandidate ?? group[0];
}

async function cleanupDuplicateCategories(
  tx: Tx,
  standardIdMap: StandardCategoryMap
): Promise<{ mergedCount: number; movedExpenses: number; movedSubs: number }> {
  logStep("گام ۲: ادغام دسته‌های تکراری");

  const categories = await tx.category.findMany({
    where: { userId: null },
    include: {
      subCategories: {
        where: { userId: null },
        select: { id: true, name: true, isDefault: true, userId: true },
      },
    },
  });

  const groups = new Map<string, typeof categories>();
  for (const category of categories) {
    const normalized = keyOf(category.name);
    const list = groups.get(normalized) ?? [];
    list.push(category);
    groups.set(normalized, list);
  }

  let mergedCount = 0;
  let movedExpenses = 0;
  let movedSubs = 0;

  for (const [normalized, group] of groups.entries()) {
    if (group.length < 2) continue;

    const survivor = pickSurvivor(group, standardIdMap);
    const survivorSubs = await tx.subCategory.findMany({
      where: { categoryId: survivor.id, userId: null },
      select: { id: true, name: true },
    });

    const survivorSubMap = new Map(
      survivorSubs.map((sub) => [keyOf(sub.name), sub] as const)
    );

    logInfo(`ادغام گروه "${normalized}" → دسته‌ی نگهدارنده: "${survivor.name}"`);

    for (const duplicate of group) {
      if (duplicate.id === survivor.id) continue;

      const catExpenseMove = await tx.expense.updateMany({
        where: { categoryId: duplicate.id },
        data: { categoryId: survivor.id },
      });
      movedExpenses += catExpenseMove.count;

      for (const sub of duplicate.subCategories) {
        const subKey = keyOf(sub.name);
        const existingSub = survivorSubMap.get(subKey);

        if (existingSub) {
          const subExpenseMove = await tx.expense.updateMany({
            where: { subCategoryId: sub.id },
            data: { subCategoryId: existingSub.id },
          });
          movedExpenses += subExpenseMove.count;

          await tx.subCategory.delete({ where: { id: sub.id } });
          movedSubs++;
          continue;
        }

        await tx.subCategory.update({
          where: { id: sub.id },
          data: {
            categoryId: survivor.id,
            isDefault: sub.isDefault,
            userId: sub.userId,
          },
        });

        survivorSubMap.set(subKey, { id: sub.id, name: sub.name });
      }

      await tx.category.delete({ where: { id: duplicate.id } });
      mergedCount++;
    }
  }

  logOk(
    `${mergedCount} دسته‌ی تکراری ادغام/حذف شد | ${movedExpenses} Expense منتقل شد | ${movedSubs} زیردسته حذف شد`
  );

  return { mergedCount, movedExpenses, movedSubs };
}

async function cleanupDuplicateSubCategories(
  tx: Tx
): Promise<{ mergedSubsCount: number; movedExpenses: number }> {
  logStep("گام ۳: ادغام زیردسته‌های تکراری");

  const subCategories = await tx.subCategory.findMany({
    where: { userId: null },
    select: { id: true, name: true, categoryId: true, isDefault: true, userId: true },
  });

  const groups = new Map<string, typeof subCategories>();
  for (const sub of subCategories) {
    const normalized = `${sub.categoryId}::${keyOf(sub.name)}`;
    const list = groups.get(normalized) ?? [];
    list.push(sub);
    groups.set(normalized, list);
  }

  let mergedSubsCount = 0;
  let movedExpenses = 0;

  for (const [groupKey, group] of groups.entries()) {
    if (group.length < 2) continue;

    const survivor =
      group.find((item) => item.isDefault && item.userId === null) ?? group[0];

    logInfo(`ادغام زیردسته‌های تکراری: ${groupKey} → نگهدارنده "${survivor.name}"`);

    for (const duplicate of group) {
      if (duplicate.id === survivor.id) continue;

      const expenseMove = await tx.expense.updateMany({
        where: { subCategoryId: duplicate.id },
        data: { subCategoryId: survivor.id },
      });
      movedExpenses += expenseMove.count;

      await tx.subCategory.delete({ where: { id: duplicate.id } });
      mergedSubsCount++;
    }
  }

  logOk(
    `${mergedSubsCount} زیردسته‌ی تکراری ادغام شد | ${movedExpenses} Expense منتقل شد`
  );

  return { mergedSubsCount, movedExpenses };
}

async function ensureStandardSubCategories(
  tx: Tx,
  standardIdMap: StandardCategoryMap
): Promise<number> {
  logStep("گام ۴: تضمین وجود زیردسته‌های استاندارد");

  let createdCount = 0;

  for (const catDef of DEFAULT_CATEGORIES) {
    const categoryId = standardIdMap.get(keyOf(catDef.name));
    if (!categoryId) continue;

    const existingSubs = await tx.subCategory.findMany({
      where: { categoryId, userId: null },
      select: { name: true },
    });

    const existingSet = new Set(existingSubs.map((s) => keyOf(s.name)));

    for (const subName of catDef.subCategories) {
      const normalizedSub = keyOf(subName);
      if (existingSet.has(normalizedSub)) continue;

      await tx.subCategory.create({
        data: {
          name: subName,
          categoryId,
          isDefault: true,
          userId: null,
        },
      });

      existingSet.add(normalizedSub);
      createdCount++;
      logOk(`زیردسته ساخته شد: "${catDef.name} / ${subName}"`);
    }
  }

  logInfo(`خلاصه: ${createdCount} زیردسته‌ی استاندارد جدید ایجاد شد`);
  return createdCount;
}

async function printFinalReport(tx: Tx) {
  const [categoryCount, subCategoryCount, expenseCount] = await Promise.all([
    tx.category.count(),
    tx.subCategory.count(),
    tx.expense.count(),
  ]);

  console.log(`\n${colors.gray}گزارش نهایی:${colors.reset}`);
  console.log(`  دسته‌ها:     ${categoryCount}`);
  console.log(`  زیردسته‌ها:  ${subCategoryCount}`);
  console.log(`  Expenseها:   ${expenseCount}`);
}

async function main() {
  console.log("═══════════════════════════════════════════════════");
  console.log("  پاکسازی دسته‌بندی‌های تکراری (PostgreSQL)");
  console.log("═══════════════════════════════════════════════════");

  const result = await db.$transaction(
    async (tx) => {
      const standardIdMap = await ensureStandardCategories(tx);
      const catResult = await cleanupDuplicateCategories(tx, standardIdMap);
      const subResult = await cleanupDuplicateSubCategories(tx);
      const stdSubCreated = await ensureStandardSubCategories(tx, standardIdMap);
      await printFinalReport(tx);

      return {
        ...catResult,
        ...subResult,
        stdSubCreated,
      };
    },
    {
      timeout: 60000,
    }
  );

  console.log(`\n${colors.green}✓ پاکسازی با موفقیت انجام شد.${colors.reset}`);
  console.log(`  دسته‌های ادغام/حذف شده: ${result.mergedCount}`);
  console.log(`  زیردسته‌های ادغام شده: ${result.mergedSubsCount}`);
  console.log(`  Expenseهای منتقل شده: ${result.movedExpenses}`);
  console.log(`  زیردسته‌های استاندارد جدید: ${result.stdSubCreated}`);
}

main()
  .catch((e: unknown) => {
    const message = e instanceof Error ? e.message : String(e);
    logErr(`خطا در اجرای پاکسازی: ${message}`);
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
