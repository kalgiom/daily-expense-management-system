/**
 * ════════════════════════════════════════════════════════════════
 *  Seed اصلی پروژه — Idempotent
 * ════════════════════════════════════════════════════════════════
 *
 *  این اسکریپت دو کار انجام می‌دهد:
 *  ۱. ایجاد دسته‌بندی‌های پیش‌فرض استاندارد (از منبع واحد categories-data.ts)
 *  ۲. ایجاد حساب ادمین نمونه
 *
 *  ویژگی Idempotency:
 *  - چند بار اجرا شود، نتیجه نهایی همیشه یکسان است.
 *  - هیچ دسته‌ی تکراری ایجاد نمی‌کند.
 *  - از منطق find/update/create استفاده می‌کند (معادل upsert).
 *
 *  نکته: چون هنوز unique constraint روی (name, isDefault, userId) نداریم،
 *  از findFirst استفاده می‌کنیم. بعد از اضافه‌شدن unique constraint،
 *  می‌توان به upsert ارتقا داد.
 *
 *  نحوه اجرا (از ریشه‌ی پروژه):
 *    npm run db:seed
 *  یا:
 *    npx tsx prisma/seed.ts
 */

import * as path from "path";
import * as dotenv from "dotenv";
dotenv.config({ path: path.resolve(__dirname, "../.env"), override: true });

import { db } from "../src/lib/db";
import { auth } from "../src/lib/auth";
import {
  DEFAULT_CATEGORIES,
  STANDARD_CATEGORY_NAMES,
} from "./categories-data";

/* ═══════════════════ ثابت‌ها ═══════════════════ */

const ADMIN_EMAIL = "admin@example.com";
const ADMIN_PASSWORD = "Admin@12345";
const ADMIN_NAME = "مدیر سامانه";

/* ═══════════════════ لاگ‌گذاری رنگی ═══════════════════ */

const colors = {
  reset: "\x1b[0m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  cyan: "\x1b[36m",
};
const logOk = (m: string) => console.log(`${colors.green}✓${colors.reset} ${m}`);
const logInfo = (m: string) => console.log(`${colors.cyan}ℹ${colors.reset} ${m}`);
const logStep = (m: string) =>
  console.log(`\n${colors.cyan}── ${m} ──${colors.reset}`);

/* ═══════════════════ گام ۰: اطمینان از وجود partial unique index ═══════════════════ */

/**
 * اطمینان از وجود partial unique index برای جلوگیری از دسته‌های پیش‌فرض تکراری.
 *
 * نکته‌ی مهم: SQLite در unique constraint، مقادیر NULL را متفاوت در نظر می‌گیرد
 * (NULL ≠ NULL). به همین دلیل، @@unique([name, isDefault, userId]) در schema.prisma
 * به‌تنهایی برای جلوگیری از دسته‌های پیش‌فرض تکراری کافی نیست (چون userId در
 * دسته‌های پیش‌فرض NULL است).
 *
 * راه‌حل: یک partial unique index فقط روی رکوردهایی که isDefault=1 AND userId IS NULL
 * هستند. این index با $executeRawUnsafe ایجاد می‌شود و idempotent است
 * (با DROP IF EXISTS + CREATE).
 */
async function ensurePartialUniqueIndex() {
  logStep("اطمینان از وجود partial unique index");

  try {
    /* ابتدا index قبلی را حذف کن (اگر وجود دارد) — idempotent */
    await db.$executeRawUnsafe(
      'DROP INDEX IF EXISTS "category_default_name_unique"'
    );
    /* سپس index جدید را ایجاد کن */
    await db.$executeRawUnsafe(
      'CREATE UNIQUE INDEX "category_default_name_unique" ON "category"("name") WHERE "isDefault" = 1 AND "userId" IS NULL'
    );
    logOk("partial unique index تضمین شد");
  } catch (e) {
    logInfo(
      `partial index از قبل وجود دارد یا خطای غیربحرانی: ${(e as Error).message}`
    );
  }
}

/* ═══════════════════ گام ۱: Seed دسته‌بندی‌های پیش‌فرض ═══════════════════ */

/**
 * ایجاد دسته‌بندی‌های پیش‌فرض استاندارد به‌صورت idempotent.
 *
 * منطق:
 *  - برای هر دسته‌ی استاندارد:
 *    - اگر دسته‌ای با همان نام + isDefault=true + userId=NULL وجود داشت → آیکون را به‌روزرسانی کن
 *    - در غیر این صورت → بسازش
 *  - برای هر زیردسته‌ی استاندارد:
 *    - اگر زیردسته‌ای با همان نام + categoryId وجود داشت → چیزی نکن
 *    - در غیر این صورت → بسازش
 */
async function seedCategories() {
  logStep("ایجاد دسته‌بندی‌های پیش‌فرض استاندارد");

  let createdCats = 0;
  let updatedCats = 0;
  let createdSubs = 0;

  for (const catDef of DEFAULT_CATEGORIES) {
    /* جستجوی دسته‌ی استاندارد */
    const existing = await db.category.findFirst({
      where: {
        name: catDef.name,
        isDefault: true,
        userId: null,
      },
      include: { subCategories: { select: { id: true, name: true } } },
    });

    let categoryId: string;

    if (existing) {
      /* به‌روزرسانی آیکون اگر متفاوت است */
      if (existing.icon !== catDef.icon) {
        await db.category.update({
          where: { id: existing.id },
          data: { icon: catDef.icon },
        });
        logInfo(`آیکون "${catDef.name}" به‌روزرسانی شد: ${catDef.icon}`);
        updatedCats++;
      }
      categoryId = existing.id;
    } else {
      /* ایجاد دسته‌ی جدید */
      const created = await db.category.create({
        data: {
          name: catDef.name,
          icon: catDef.icon,
          isDefault: true,
          userId: null,
        },
      });
      logOk(`دسته ساخته شد: "${catDef.name}"`);
      createdCats++;
      categoryId = created.id;
    }

    /* ایجاد زیردسته‌ها به‌صورت idempotent */
    const existingSubNames = new Set(
      existing?.subCategories.map((s) => s.name) ?? []
    );

    for (const subName of catDef.subCategories) {
      if (existingSubNames.has(subName)) continue;

      await db.subCategory.create({
        data: {
          name: subName,
          categoryId,
          isDefault: true,
          userId: null,
        },
      });
      logOk(`زیردسته ساخته شد: "${catDef.name} / ${subName}"`);
      createdSubs++;
    }
  }

  logInfo(
    `خلاصه: ${createdCats} دسته‌ی جدید، ${updatedCats} دسته‌ی به‌روزرسانی‌شده، ${createdSubs} زیردسته‌ی جدید`
  );
}

/* ═══════════════════ گام ۲: Seed حساب ادمین ═══════════════════ */

/**
 * ایجاد حساب ادمین به‌صورت idempotent.
 * اگر حساب وجود داشت، چیزی نمی‌کند.
 */
async function seedAdmin() {
  logStep("ایجاد حساب ادمین نمونه");

  const existing = await db.user.findUnique({ where: { email: ADMIN_EMAIL } });
  if (existing) {
    logOk("حساب ادمین از قبل وجود دارد.");
    return;
  }

  /* ثبت‌نام از طریق Better Auth انجام می‌شود تا رمز عبور با همان
     الگوریتم داخلی هش شود؛ سپس نقش کاربر به «admin» ارتقا داده می‌شود. */
  await auth.api.signUpEmail({
    body: {
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
      name: ADMIN_NAME,
    },
  });

  await db.user.update({
    where: { email: ADMIN_EMAIL },
    data: { role: "admin", emailVerified: true },
  });

  logOk("حساب ادمین ساخته شد:");
  console.log(`  ایمیل: ${ADMIN_EMAIL}`);
  console.log(`  رمز عبور: ${ADMIN_PASSWORD}`);
  console.log("  (پیشنهاد می‌شود این رمز عبور را بعد از اولین ورود تغییر بدید)");
}

/* ═══════════════════ گزارش نهایی ═══════════════════ */

async function printReport() {
  logStep("گزارش نهایی");
  const catCount = await db.category.count();
  const subCount = await db.subCategory.count();

  console.log(`  دسته‌بندی‌ها: ${catCount}`);
  console.log(`  زیردسته‌ها:  ${subCount}`);

  /* بررسی یکپارچگی: آیا همه‌ی دسته‌ها استاندارد هستند؟ */
  const nonStandard = await db.category.findMany({
    where: { isDefault: true, userId: null, name: { notIn: [...STANDARD_CATEGORY_NAMES] } },
    select: { name: true },
  });
  if (nonStandard.length > 0) {
    console.log(`  ⚠ دسته‌های پیش‌فرض غیر استاندارد: ${nonStandard.map((c) => c.name).join(", ")}`);
  } else {
    console.log(`  ✓ همه‌ی دسته‌های پیش‌فرض استاندارد هستند`);
  }
}

/* ═══════════════════ اجرای اصلی ═══════════════════ */

async function main() {
  console.log("═══════════════════════════════════════════════════");
  console.log("  Seed اصلی پروژه (Idempotent)");
  console.log("═══════════════════════════════════════════════════");

  await ensurePartialUniqueIndex();
  await seedCategories();
  await seedAdmin();
  await printReport();
}

main()
  .catch((error) => {
    console.error("❌ خطا در اجرای seed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
