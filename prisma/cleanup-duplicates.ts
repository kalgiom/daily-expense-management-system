/**
 * ════════════════════════════════════════════════════════════════
 *  اسکریپت پاکسازی دسته‌بندی‌های تکراری (یکبار اجرا)
 * ════════════════════════════════════════════════════════════════
 *
 *  هدف:
 *  - پاکسازی رکوردهای تکراری Category و SubCategory از دیتابیس فعلی
 *  - حفظ همه‌ی Expenseها (هیچ Expense‌ای حذف نمی‌شود)
 *  - ادغام دسته‌های مترادف به یک دسته‌ی استاندارد
 *
 *  الگوریتم:
 *  ۱. پشتیبان‌گیری از dev.db → dev.db.backup-{timestamp}
 *  ۲. ساخت/بازگرداندن دسته‌های استاندارد ۹‌گانه (اگر نبودند، ساخته می‌شوند)
 *  ۳. برای هر دسته‌ی غیر استاندارد:
 *     - نرمال‌سازی نام → نام استاندارد
 *     - انتخاب دسته‌ی اصلی (دسته‌ی استاندارد)
 *     - انتقال Expenseها از دسته‌ی قدیمی به دسته‌ی اصلی
 *     - انتقال/ادغام SubCategoryها
 *     - حذف دسته‌ی قدیمی
 *  ۴. پاکسازی SubCategory‌های تکراری داخل یک دسته‌ی استاندارد
 *
 *  همه‌ی عملیات در یک transaction اجرا می‌شود.
 *  اگر خطایی رخ دهد، rollback می‌شود و هیچ تغییری اعمال نمی‌گردد.
 *
 *  نحوه اجرا (از ریشه‌ی پروژه):
 *    npx tsx prisma/cleanup-duplicates.ts
 */

import * as fs from "fs";
import * as path from "path";
import * as dotenv from "dotenv";

/* بارگذاری .env از مسیر ریشه‌ی پروژه (relative به این فایل).
   override:true برای اینکه مقادیر موجود در process.env را با مقادیر
   فایل .env جایگزین کند (در صورت وجود .env در مسیرهای parent). */
dotenv.config({ path: path.resolve(__dirname, "../.env"), override: true });

import { PrismaClient, type Prisma } from "../src/generated/prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import {
  DEFAULT_CATEGORIES,
  normalizeCategoryName,
  STANDARD_CATEGORY_NAMES,
} from "./categories-data";

/* نوع تراکنش — از Prisma.TransactionClient استفاده می‌کنیم تا با
   callback غیرهم‌نوع در $transaction سازگار باشد. */
type Tx = Prisma.TransactionClient;

/* ═══════════════════ راه‌اندازی Prisma ═══════════════════ */

const adapter = new PrismaBetterSqlite3({
  url: process.env.DATABASE_URL || "file:./dev.db",
});
const db = new PrismaClient({ adapter });

/* ═══════════════════ پشتیبان‌گیری ═══════════════════ */

/**
 * ایجاد یک کپی پشتیبان از فایل دیتابیس.
 * مسیر فایل از DATABASE_URL استخراج می‌شود.
 */
function backupDatabase(): string {
  const dbUrl = process.env.DATABASE_URL || "file:./dev.db";
  const dbPath = dbUrl.replace(/^file:/, "");

  if (!fs.existsSync(dbPath)) {
    throw new Error(`فایل دیتابیس یافت نشد: ${dbPath}`);
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const backupPath = `${dbPath}.backup-${timestamp}`;

  fs.copyFileSync(dbPath, backupPath);
  console.log(`📦 پشتیبان‌گیری شد: ${backupPath}\n`);

  return backupPath;
}

/* ═══════════════════ نوع‌های کمکی ═══════════════════ */

interface CategoryWithStats {
  id: string;
  name: string;
  isDefault: boolean;
  userId: string | null;
  expenseCount: number;
  subCategories: { id: string; name: string }[];
}

/* ═══════════════════ لاگ‌گذاری رنگی ═══════════════════ */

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

/* ═══════════════════ تضمین وجود دسته‌های استاندارد ═══════════════════ */

/**
 * این تابع مطمئن می‌شود که هر ۹ دسته‌ی استاندارد با isDefault=true
 * و userId=NULL در دیتابیس وجود دارند. اگر نبودند، ساخته می‌شوند.
 *
 * نکته: اگر دسته‌ی استاندارد با isDefault=true اما با userId غیرNULL
 * وجود داشت، آن را نادیده می‌گیریم (دسته‌ی شخصی کاربر است).
 *
 * خروجی: نگاشت نام استاندارد → ID دسته‌ی استاندارد.
 */
async function ensureStandardCategories(
  tx: Tx
): Promise<Map<string, string>> {
  const standardIdMap = new Map<string, string>();

  for (const catDef of DEFAULT_CATEGORIES) {
    /* جستجوی دسته‌ی استاندارد با نام دقیق، isDefault=true، userId=NULL */
    let existing = await tx.category.findFirst({
      where: {
        name: catDef.name,
        isDefault: true,
        userId: null,
      },
      include: { subCategories: { select: { id: true, name: true } } },
    });

    if (!existing) {
      /* اگر نبود، بساز */
      existing = await tx.category.create({
        data: {
          name: catDef.name,
          icon: catDef.icon,
          isDefault: true,
          userId: null,
        },
        include: { subCategories: { select: { id: true, name: true } } },
      });
      logOk(`دسته‌ی استاندارد ساخته شد: "${catDef.name}"`);
    } else {
      /* اگر بود، آیکون را به‌روزرسانی کن تا با استاندارد همخوان باشد */
      if (existing.icon !== catDef.icon) {
        await tx.category.update({
          where: { id: existing.id },
          data: { icon: catDef.icon },
        });
        logInfo(`آیکون دسته‌ی "${catDef.name}" به‌روزرسانی شد: ${catDef.icon}`);
      }
    }

    standardIdMap.set(catDef.name, existing.id);
  }

  return standardIdMap;
}

/* ═══════════════════ پاکسازی دسته‌های تکراری ═══════════════════ */

/**
 * برای هر دسته‌ی غیر استاندارد:
 *  ۱. نام را نرمال‌سازی کن → نام استاندارد
 *  ۲. دسته‌ی اصلی = دسته‌ی استاندارد متناظر
 *  ۳. همه‌ی Expenseها را به دسته‌ی اصلی منتقل کن
 *  ۴. SubCategoryها را به دسته‌ی اصلی منتقل کن یا ادغام کن
 *  ۵. دسته‌ی قدیمی را حذف کن
 */
async function cleanupDuplicateCategories(
  tx: Tx,
  standardIdMap: Map<string, string>
): Promise<{ mergedCount: number; movedExpenses: number; movedSubs: number }> {
  let mergedCount = 0;
  let movedExpenses = 0;
  let movedSubs = 0;

  /* دریافت همه‌ی دسته‌ها به‌جز دسته‌های استاندارد */
  const standardIds = new Set(standardIdMap.values());

  const allCategories = await tx.category.findMany({
    include: {
      _count: { select: { expenses: true } },
      subCategories: { select: { id: true, name: true } },
    },
  });

  const nonStandardCategories = allCategories.filter(
    (c) => !standardIds.has(c.id)
  );

  logInfo(`تعداد دسته‌های غیر استاندارد برای بررسی: ${nonStandardCategories.length}`);

  for (const cat of nonStandardCategories) {
    const standardName = normalizeCategoryName(cat.name);

    /* اگر نام نرمال‌شده استاندارد است، با دسته‌ی استاندارد ادغام کن */
    if (STANDARD_CATEGORY_NAMES.has(standardName)) {
      const mainId = standardIdMap.get(standardName)!;

      logStep(`ادغام دسته‌ی "${cat.name}" → "${standardName}"`);

      /* ۱. انتقال SubCategoryها به دسته‌ی اصلی */
      for (const sub of cat.subCategories) {
        /* آیا زیردسته‌ی هم‌نام در دسته‌ی اصلی وجود دارد؟ */
        const existingSub = await tx.subCategory.findFirst({
          where: { name: sub.name, categoryId: mainId },
        });

        if (existingSub) {
          /* زیردسته‌ی مشابه وجود دارد → Expenseها را منتقل کن و این زیردسته را حذف کن */
          const moved = await tx.expense.updateMany({
            where: { subCategoryId: sub.id },
            data: { subCategoryId: existingSub.id },
          });
          if (moved.count > 0) {
            logInfo(`  ${moved.count} Expense از زیردسته‌ی "${sub.name}" به زیردسته‌ی استاندارد منتقل شد`);
            movedExpenses += moved.count;
          }
          await tx.subCategory.delete({ where: { id: sub.id } });
          logOk(`  زیردسته‌ی تکراری "${sub.name}" حذف شد (ادغام با زیردسته‌ی موجود)`);
        } else {
          /* زیردسته‌ی مشابه وجود ندارد → این زیردسته را به دسته‌ی اصلی منتقل کن */
          await tx.subCategory.update({
            where: { id: sub.id },
            data: { categoryId: mainId },
          });
          logOk(`  زیردسته‌ی "${sub.name}" به دسته‌ی "${standardName}" منتقل شد`);
          movedSubs++;
        }
      }

      /* ۲. انتقال Expenseهایی که هنوز به دسته‌ی قدیمی متصل‌اند (بدون زیردسته یا زیردسته‌ی حذف‌نشده) */
      const remainingExpenses = await tx.expense.updateMany({
        where: { categoryId: cat.id },
        data: { categoryId: mainId },
      });
      if (remainingExpenses.count > 0) {
        logInfo(`  ${remainingExpenses.count} Expense به دسته‌ی "${standardName}" منتقل شد`);
        movedExpenses += remainingExpenses.count;
      }

      /* ۳. حذف دسته‌ی قدیمی (حالا که همه‌ی روابط منتقل شده‌اند) */
      await tx.category.delete({ where: { id: cat.id } });
      logOk(`  دسته‌ی قدیمی "${cat.name}" حذف شد`);
      mergedCount++;
    } else {
      /* نام نرمال‌شده استاندارد نیست → یک دسته‌ی شخصی یا غیرمعمول است.
         اگر Expense دارد، آن را نگه می‌داریم (دسته‌ی شخصی کاربر).
         اگر Expense ندارد و isDefault=true است، حذفش می‌کنیم (دسته‌ی پیش‌فرض اضافی). */
      if (cat._count.expenses === 0 && cat.isDefault && cat.userId === null) {
        /* ابتدا زیردسته‌هایش را بررسی کنیم — اگر زیردسته‌ای Expense دارد، نباید حذف شود */
        const subsWithExpenses = await tx.subCategory.count({
          where: { categoryId: cat.id, expenses: { some: {} } },
        });
        if (subsWithExpenses === 0) {
          await tx.category.delete({ where: { id: cat.id } });
          logWarn(`  دسته‌ی پیش‌فرض بدون استفاده "${cat.name}" حذف شد`);
          mergedCount++;
        } else {
          logInfo(`  دسته‌ی "${cat.name}" نگه داشته شد (زیردسته‌هایش Expense دارند)`);
        }
      } else {
        logInfo(`  دسته‌ی "${cat.name}" نگه داشته شد (دسته‌ی شخصی یا دارای Expense)`);
      }
    }
  }

  return { mergedCount, movedExpenses, movedSubs };
}

/* ═══════════════════ پاکسازی زیردسته‌های تکراری ═══════════════════ */

/**
 * داخل هر دسته‌ی استاندارد، اگر چند زیردسته‌ی هم‌نام وجود داشت
 * (مثلاً بعد از انتقال‌ها)، آنها را ادغام کن.
 */
async function cleanupDuplicateSubCategories(
  tx: Tx,
  standardIdMap: Map<string, string>
): Promise<{ mergedSubsCount: number }> {
  let mergedSubsCount = 0;

  for (const [catName, catId] of standardIdMap.entries()) {
    /* دریافت همه‌ی زیردسته‌های این دسته */
    const subs = await tx.subCategory.findMany({
      where: { categoryId: catId },
      include: { _count: { select: { expenses: true } } },
    });

    /* گروه‌بندی بر اساس نام */
    const byName = new Map<string, typeof subs>();
    for (const sub of subs) {
      const arr = byName.get(sub.name) ?? [];
      arr.push(sub);
      byName.set(sub.name, arr);
    }

    for (const [subName, group] of byName.entries()) {
      if (group.length <= 1) continue;

      /* انتخاب زیردسته‌ی اصلی: بیشترین Expense */
      group.sort((a, b) => b._count.expenses - a._count.expenses);
      const mainSub = group[0];
      const dups = group.slice(1);

      logStep(`ادغام زیردسته‌ی تکراری "${catName} / ${subName}"`);

      for (const dup of dups) {
        /* انتقال Expenseها به زیردسته‌ی اصلی */
        const moved = await tx.expense.updateMany({
          where: { subCategoryId: dup.id },
          data: { subCategoryId: mainSub.id },
        });
        if (moved.count > 0) {
          logInfo(`  ${moved.count} Expense منتقل شد`);
        }
        await tx.subCategory.delete({ where: { id: dup.id } });
        logOk(`  زیردسته‌ی تکراری حذف شد`);
        mergedSubsCount++;
      }
    }
  }

  return { mergedSubsCount };
}

/* ═══════════════════ تضمین وجود زیردسته‌های استاندارد ═══════════════════ */

/**
 * برای هر دسته‌ی استاندارد، مطمئن می‌شود که همه‌ی زیردسته‌های
 * تعریف‌شده در categories-data.ts وجود دارند. اگر نبودند، ساخته می‌شوند.
 */
async function ensureStandardSubCategories(
  tx: Tx,
  standardIdMap: Map<string, string>
): Promise<void> {
  for (const catDef of DEFAULT_CATEGORIES) {
    const catId = standardIdMap.get(catDef.name);
    if (!catId) continue;

    for (const subName of catDef.subCategories) {
      const existing = await tx.subCategory.findFirst({
        where: { name: subName, categoryId: catId },
      });
      if (!existing) {
        await tx.subCategory.create({
          data: {
            name: subName,
            categoryId: catId,
            isDefault: true,
            userId: null,
          },
        });
        logOk(`زیردسته‌ی استاندارد ساخته شد: "${catDef.name} / ${subName}"`);
      }
    }
  }
}

/* ═══════════════════ گزارش نهایی ═══════════════════ */

async function printFinalReport(tx: Tx): Promise<void> {
  const totalCategories = await tx.category.count();
  const totalSubs = await tx.subCategory.count();
  const totalExpenses = await tx.expense.count();
  const totalUsers = await tx.user.count();

  console.log(`\n${"═".repeat(60)}`);
  console.log("  گزارش نهایی وضعیت دیتابیس");
  console.log(`${"═".repeat(60)}`);
  console.log(`  تعداد کاربران:    ${totalUsers}`);
  console.log(`  تعداد دسته‌ها:    ${totalCategories}`);
  console.log(`  تعداد زیردسته‌ها: ${totalSubs}`);
  console.log(`  تعداد هزینه‌ها:   ${totalExpenses}`);
  console.log(`${"═".repeat(60)}\n`);

  /* لیست نهایی دسته‌ها */
  const cats = await tx.category.findMany({
    include: { _count: { select: { expenses: true, subCategories: true } } },
    orderBy: { name: "asc" },
  });
  console.log("  لیست دسته‌های نهایی:");
  for (const c of cats) {
    console.log(
      `    • ${c.name} — ${c._count.subCategories} زیردسته، ${c._count.expenses} هزینه`
    );
  }
  console.log("");
}

/* ═══════════════════ تابع اصلی ═══════════════════ */

async function main() {
  console.log(`${"═".repeat(60)}`);
  console.log("  پاکسازی دسته‌بندی‌های تکراری");
  console.log(`${"═".repeat(60)}\n`);

  /* ۱. پشتیبان‌گیری */
  const backupPath = backupDatabase();

  /* ۲. اجرای کل cleanup در یک transaction */
  logStep("شروع transaction");
  const result = await db.$transaction(
    async (tx) => {
      /* ۲.۱. تضمین وجود دسته‌های استاندارد */
      logStep("گام ۱: تضمین وجود دسته‌های استاندارد");
      const standardIdMap = await ensureStandardCategories(tx);
      logOk(`${standardIdMap.size} دسته‌ی استاندارد تضمین شد`);

      /* ۲.۲. پاکسازی دسته‌های تکراری */
      logStep("گام ۲: ادغام دسته‌های تکراری");
      const catResult = await cleanupDuplicateCategories(tx, standardIdMap);
      logOk(
        `${catResult.mergedCount} دسته‌ی تکراری ادغام/حذف شد | ` +
          `${catResult.movedExpenses} Expense منتقل شد | ` +
          `${catResult.movedSubs} زیردسته منتقل شد`
      );

      /* ۲.۳. پاکسازی زیردسته‌های تکراری داخل هر دسته */
      logStep("گام ۳: ادغام زیردسته‌های تکراری");
      const subResult = await cleanupDuplicateSubCategories(tx, standardIdMap);
      logOk(`${subResult.mergedSubsCount} زیردسته‌ی تکراری ادغام شد`);

      /* ۲.۴. تضمین وجود زیردسته‌های استاندارد */
      logStep("گام ۴: تضمین وجود زیردسته‌های استاندارد");
      await ensureStandardSubCategories(tx, standardIdMap);

      /* ۲.۵. گزارش نهایی داخل transaction */
      await printFinalReport(tx);

      return {
        ...catResult,
        ...subResult,
      };
    },
    {
      timeout: 60000, /* ۶۰ ثانیه */
    }
  );

  logStep("پایان موفق");
  console.log(`\n${colors.green}✓ پاکسازی با موفقیت انجام شد.${colors.reset}`);
  console.log(`  دسته‌های ادغام/حذف شده: ${result.mergedCount}`);
  console.log(`  زیردسته‌های ادغام شده: ${result.mergedSubsCount}`);
  console.log(`  Expenseهای منتقل شده: ${result.movedExpenses}`);
  console.log(`  پشتیبان دیتابیس: ${backupPath}`);
  console.log(`\n${colors.gray}در صورت بروز مشکل، می‌توانید فایل پشتیبان را به dev.db برگردانید.${colors.reset}`);
}

main()
  .catch((e) => {
    logErr(`خطا در اجرای پاکسازی: ${e.message}`);
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
