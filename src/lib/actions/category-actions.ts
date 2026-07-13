"use server";

import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import {
  categoryFormSchema,
  subCategoryFormSchema,
  type CategoryFormValues,
  type SubCategoryFormValues,
} from "@/lib/validations/category-schema";

/* ═══════════════════ نوع خروجی مشترک ═══════════════════ */

/**
 * نوع استاندارد خروجی همه‌ی Server Actionهای این فایل.
 * مطابق با الگوی expense-actions.ts:
 *   - در موفقیت: { success: true }
 *   - در خطا:    { error: "پیام فارسی" }
 */
type ActionResult = { success: true } | { error: string };

/* ═══════════════════辅助: بررسی مالکیت دسته ═══════════════════ */

/**
 * پیدا کردن یک Category شخصی متعلق به کاربر فعلی.
 *
 * این تابع فقط Categoryهایی را برمی‌گرداند که:
 *   - id مطابقت داشته باشد
 *   - userId برابر با کاربر فعلی باشد
 *   - isDefault=false باشد (یعنی شخصی، نه سیستمی)
 *
 * اگر Category سیستمی باشد یا متعلق به کاربر دیگری باشد،
 * null برمی‌گرداند → این یعنی «دسترسی ندارید».
 *
 * این الگو دقیقاً مطابق getExpenseById در expense-queries.ts است.
 */
async function findOwnedCategory(id: string, userId: string) {
  return db.category.findFirst({
    where: {
      id,
      userId,
      isDefault: false,
    },
    include: {
      _count: {
        select: {
          expenses: true,
          subCategories: true,
        },
      },
    },
  });
}

/**
 * پیدا کردن یک SubCategory شخصی متعلق به کاربر فعلی.
 *
 * فقط SubCategoryهایی را برمی‌گرداند که:
 *   - id مطابقت داشته باشد
 *   - userId برابر با کاربر فعلی باشد
 *   - isDefault=false باشد
 *
 * اگر SubCategory سیستمی باشد یا متعلق به کاربر دیگری باشد،
 * null برمی‌گرداند.
 */
async function findOwnedSubCategory(id: string, userId: string) {
  return db.subCategory.findFirst({
    where: {
      id,
      userId,
      isDefault: false,
    },
    include: {
      _count: {
        select: { expenses: true },
      },
    },
  });
}

/* ═══════════════════ Category: CREATE ═══════════════════ */

/**
 * ایجاد دسته‌ی شخصی جدید.
 *
 * الگوی ۴ مرحله‌ای:
 *   ۱. Session check
 *   ۲. Zod validation
 *   ۳. بررسی duplicate در سطح application
 *   ۴. Insert در دیتابیس
 *
 * قوانین:
 *   - کاربر باید لاگین باشد
 *   - نام دسته نباید تکراری باشد (برای همین کاربر)
 *   - isDefault همیشه false می‌شود (کاربر نمی‌تواند دسته‌ی سیستمی بسازد)
 *   - userId همیشه session.user.id می‌شود
 */
export async function createCategory(
  values: CategoryFormValues
): Promise<ActionResult> {
  /* ۱. Session check */
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { error: "لطفاً وارد حساب کاربری خود شوید" };

  /* ۲. Zod validation */
  const parsed = categoryFormSchema.safeParse(values);
  if (!parsed.success) {
    return { error: "داده‌های ورودی نامعتبر است" };
  }

  const { name, icon } = parsed.data;

  /* ۳. بررسی duplicate در سطح application
   *    نکته: SQLite با NULL در unique constraint رفتار غیرقابل اعتمادی دارد،
   *    به همین دلیل علاوه بر unique constraint دیتابیس، اینجا هم بررسی می‌کنیم.
   *    این defense in depth است. */
  const existing = await db.category.findFirst({
    where: {
      name,
      userId: session.user.id,
      isDefault: false,
    },
    select: { id: true },
  });
  if (existing) {
    return { error: "شما قبلاً دسته‌ای با این نام ساخته‌اید" };
  }

  /* ۴. Insert در دیتابیس */
  try {
    await db.category.create({
      data: {
        name,
        icon,
        isDefault: false,
        userId: session.user.id,
      },
    });
  } catch (e) {
    /* احتمالاً خطای unique constraint (در صورت race condition) */
    return {
      error: "خطا در ایجاد دسته. ممکن است نام تکراری باشد.",
    };
  }

  /* به‌روزرسانی کش صفحات مرتبط */
  revalidatePath("/categories");
  revalidatePath("/expenses");

  return { success: true };
}

/* ═══════════════════ Category: UPDATE ═══════════════════ */

/**
 * ویرایش دسته‌ی شخصی.
 *
 * الگوی ۴ مرحله‌ای:
 *   ۱. Session check
 *   ۲. Zod validation
 *   ۳. Ownership check (دسته باید شخصی و متعلق به کاربر باشد)
 *   ۴. بررسی duplicate نام جدید (با استثنای رکورد فعلی)
 *   ۵. Update در دیتابیس
 *
 * قوانین:
 *   - دسته‌های سیستمی (isDefault=true) قابل ویرایش نیستند
 *   - دسته‌های شخصی کاربران دیگر قابل ویرایش نیستند (User Isolation)
 *   - نام جدید نباید با نام دسته‌ی شخصی دیگر همین کاربر تداخل داشته باشد
 */
export async function updateCategory(
  id: string,
  values: CategoryFormValues
): Promise<ActionResult> {
  /* ۱. Session check */
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { error: "لطفاً وارد حساب کاربری خود شوید" };

  /* ۲. Zod validation */
  const parsed = categoryFormSchema.safeParse(values);
  if (!parsed.success) {
    return { error: "داده‌های ورودی نامعتبر است" };
  }

  /* ۳. Ownership check
   *    findOwnedCategory فقط رکوردهایی را برمی‌گرداند که isDefault=false
   *    و userId=current باشند. پس اگر دسته سیستمی باشد یا متعلق به
   *    کاربر دیگری باشد، null برمی‌گرداند و ما با خطای «دسترسی» پاسخ می‌دهیم. */
  const existing = await findOwnedCategory(id, session.user.id);
  if (!existing) {
    return { error: "دسته مورد نظر یافت نشد یا دسترسی ندارید" };
  }

  /* ۴. بررسی duplicate نام جدید
   *    نام جدید نباید با نام دسته‌ی شخصی دیگر همین کاربر تکراری باشد.
   *    رکورد فعلی (id) از بررسی مستثنی می‌شود. */
  const { name, icon } = parsed.data;
  if (name !== existing.name) {
    const duplicate = await db.category.findFirst({
      where: {
        name,
        userId: session.user.id,
        isDefault: false,
        NOT: { id },
      },
      select: { id: true },
    });
    if (duplicate) {
      return { error: "شما قبلاً دسته‌ای با این نام دارید" };
    }
  }

  /* ۵. Update در دیتابیس */
  try {
    await db.category.update({
      where: { id: existing.id },
      data: {
        name,
        icon,
      },
    });
  } catch (e) {
    return { error: "خطا در به‌روزرسانی دسته" };
  }

  revalidatePath("/categories");
  revalidatePath("/expenses");

  return { success: true };
}

/* ═══════════════════ Category: DELETE ═══════════════════ */

/**
 * حذف دسته‌ی شخصی.
 *
 * الگوی ۴ مرحله‌ای:
 *   ۱. Session check
 *   ۲. Ownership check
 *   ۳. بررسی Expense و SubCategory (قوانین کسب‌وکار)
 *   ۴. Delete در دیتابیس
 *
 * قوانین:
 *   - دسته‌های سیستمی قابل حذف نیستند
 *   - دسته‌های شخصی کاربران دیگر قابل حذف نیستند (User Isolation)
 *   - اگر دسته دارای Expense باشد → حذف ممنوع
 *   - اگر دسته دارای SubCategory شخصی باشد → حذف ممنوع (ابتدا زیردسته‌ها حذف شوند)
 *
 * نکته: این اکشن cascade ناخواسته ایجاد نمی‌کند چون قبل از حذف،
 * هیچ SubCategory و Expenseی به این Category متصل نیست.
 */
export async function deleteCategory(id: string): Promise<ActionResult> {
  /* ۱. Session check */
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { error: "لطفاً وارد حساب کاربری خود شوید" };

  /* ۲. Ownership check */
  const existing = await findOwnedCategory(id, session.user.id);
  if (!existing) {
    return { error: "دسته مورد نظر یافت نشد یا دسترسی ندارید" };
  }

  /* ۳. بررسی Expense
   *    اگر دسته دارای Expense باشد، حذف ممنوع است.
   *    کاربر باید ابتدا Expenseها را حذف یا به دسته‌ی دیگر منتقل کند. */
  if (existing._count.expenses > 0) {
    return {
      error: `این دسته دارای ${existing._count.expenses} هزینه است و قابل حذف نیست. ابتدا هزینه‌ها را حذف یا منتقل کنید.`,
    };
  }

  /* ۳. بررسی SubCategory
   *    اگر دسته دارای SubCategory باشد، حذف ممنوع است.
   *    کاربر باید ابتدا SubCategoryها را حذف کند.
   *    این قانون مطابق تصمیم ۵ فاز ۴ است. */
  if (existing._count.subCategories > 0) {
    return {
      error: "ابتدا زیردسته‌های این دسته را حذف کنید",
    };
  }

  /* ۴. Delete در دیتابیس */
  try {
    await db.category.delete({
      where: { id: existing.id },
    });
  } catch (e) {
    return { error: "خطا در حذف دسته" };
  }

  /* به‌روزرسانی کش صفحات مرتبط */
  revalidatePath("/categories");
  revalidatePath("/expenses");
  revalidatePath("/dashboard");

  return { success: true };
}

/* ═══════════════════ SubCategory: CREATE ═══════════════════ */

/**
 * ایجاد زیردسته‌ی شخصی جدید.
 *
 * الگوی ۴ مرحله‌ای:
 *   ۱. Session check
 *   ۲. Zod validation
 *   ۳. Ownership check روی Category والد
 *   ۴. بررسی duplicate نام در همان Category
 *   ۵. Insert در دیتابیس
 *
 * قوانین:
 *   - کاربر باید لاگین باشد
 *   - Category والد باید شخصی و متعلق به همین کاربر باشد
 *   - به دسته‌های سیستمی نمی‌توان زیردسته‌ی شخصی اضافه کرد (تصمیم ۲)
 *   - نام زیردسته نباید در همان Category تکراری باشد
 *   - isDefault همیشه false و userId همیشه session.user.id می‌شود
 */
export async function createSubCategory(
  values: SubCategoryFormValues
): Promise<ActionResult> {
  /* ۱. Session check */
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { error: "لطفاً وارد حساب کاربری خود شوید" };

  /* ۲. Zod validation */
  const parsed = subCategoryFormSchema.safeParse(values);
  if (!parsed.success) {
    return { error: "داده‌های ورودی نامعتبر است" };
  }

  const { name, categoryId } = parsed.data;

  /* ۳. Ownership check روی Category والد
   *    Category والد باید شخصی و متعلق به همین کاربر باشد.
   *    findOwnedCategory این بررسی را انجام می‌دهد:
   *      - اگر Category سیستمی باشد → null
   *      - اگر متعلق به کاربر دیگری باشد → null
   *      - اگر شخصی و متعلق به کاربر باشد → رکورد برمی‌گردد */
  const parentCategory = await findOwnedCategory(categoryId, session.user.id);
  if (!parentCategory) {
    return {
      error: "به دسته‌های سیستمی نمی‌توان زیردسته شخصی اضافه کرد",
    };
  }

  /* ۴. بررسی duplicate نام در همان Category
   *    unique constraint در schema: @@unique([name, categoryId])
   *    اما برای پیام خطای بهتر، اینجا هم بررسی می‌کنیم. */
  const existing = await db.subCategory.findFirst({
    where: {
      name,
      categoryId,
    },
    select: { id: true },
  });
  if (existing) {
    return { error: "زیردسته‌ای با این نام در این دسته وجود دارد" };
  }

  /* ۵. Insert در دیتابیس */
  try {
    await db.subCategory.create({
      data: {
        name,
        categoryId,
        isDefault: false,
        userId: session.user.id,
      },
    });
  } catch (e) {
    return { error: "خطا در ایجاد زیردسته" };
  }

  revalidatePath("/categories");
  revalidatePath("/expenses");

  return { success: true };
}

/* ═══════════════════ SubCategory: UPDATE ═══════════════════ */

/**
 * ویرایش زیردسته‌ی شخصی.
 *
 * الگوی ۴ مرحله‌ای:
 *   ۱. Session check
 *   ۲. Zod validation
 *   ۳. Ownership check روی SubCategory
 *   ۴. در صورت تغییر categoryId، Ownership check روی Category والد جدید
 *   ۵. بررسی duplicate نام
 *   ۶. Update در دیتابیس
 *
 * قوانین:
 *   - زیردسته‌های سیستمی قابل ویرایش نیستند
 *   - زیردسته‌های شخصی کاربران دیگر قابل ویرایش نیستند
 *   - اگر categoryId تغییر کند، Category والد جدید هم باید شخصی و
 *     متعلق به همین کاربر باشد
 *   - نام جدید نباید در Category مقصد تکراری باشد
 */
export async function updateSubCategory(
  id: string,
  values: SubCategoryFormValues
): Promise<ActionResult> {
  /* ۱. Session check */
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { error: "لطفاً وارد حساب کاربری خود شوید" };

  /* ۲. Zod validation */
  const parsed = subCategoryFormSchema.safeParse(values);
  if (!parsed.success) {
    return { error: "داده‌های ورودی نامعتبر است" };
  }

  /* ۳. Ownership check روی SubCategory */
  const existing = await findOwnedSubCategory(id, session.user.id);
  if (!existing) {
    return { error: "زیردسته مورد نظر یافت نشد یا دسترسی ندارید" };
  }

  const { name, categoryId } = parsed.data;

  /* ۴. در صورت تغییر categoryId، Ownership check روی Category والد جدید */
  if (categoryId !== existing.categoryId) {
    const newParent = await findOwnedCategory(categoryId, session.user.id);
    if (!newParent) {
      return {
        error: "دسته‌ی والد جدید یافت نشد یا دسترسی ندارید",
      };
    }
  }

  /* ۵. بررسی duplicate نام در Category مقصد
   *    رکورد فعلی (id) از بررسی مستثنی می‌شود. */
  if (name !== existing.name || categoryId !== existing.categoryId) {
    const duplicate = await db.subCategory.findFirst({
      where: {
        name,
        categoryId,
        NOT: { id },
      },
      select: { id: true },
    });
    if (duplicate) {
      return { error: "زیردسته‌ای با این نام در این دسته وجود دارد" };
    }
  }

  /* ۶. Update در دیتابیس */
  try {
    await db.subCategory.update({
      where: { id: existing.id },
      data: {
        name,
        categoryId,
      },
    });
  } catch (e) {
    return { error: "خطا در به‌روزرسانی زیردسته" };
  }

  revalidatePath("/categories");
  revalidatePath("/expenses");

  return { success: true };
}

/* ═══════════════════ SubCategory: DELETE ═══════════════════ */

/**
 * حذف زیردسته‌ی شخصی.
 *
 * الگوی ۴ مرحله‌ای:
 *   ۱. Session check
 *   ۲. Ownership check
 *   ۳. بررسی Expense
 *   ۴. Delete در دیتابیس
 *
 * قوانین:
 *   - زیردسته‌های سیستمی قابل حذف نیستند
 *   - زیردسته‌های شخصی کاربران دیگر قابل حذف نیستند
 *   - اگر زیردسته دارای Expense باشد → حذف ممنوع
 */
export async function deleteSubCategory(id: string): Promise<ActionResult> {
  /* ۱. Session check */
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { error: "لطفاً وارد حساب کاربری خود شوید" };

  /* ۲. Ownership check */
  const existing = await findOwnedSubCategory(id, session.user.id);
  if (!existing) {
    return { error: "زیردسته مورد نظر یافت نشد یا دسترسی ندارید" };
  }

  /* ۳. بررسی Expense
   *    اگر زیردسته دارای Expense باشد، حذف ممنوع است.
   *    کاربر باید ابتدا Expenseها را حذف یا به زیردسته‌ی دیگر منتقل کند. */
  if (existing._count.expenses > 0) {
    return {
      error: `این زیردسته دارای ${existing._count.expenses} هزینه است و قابل حذف نیست. ابتدا هزینه‌ها را حذف یا منتقل کنید.`,
    };
  }

  /* ۴. Delete در دیتابیس */
  try {
    await db.subCategory.delete({
      where: { id: existing.id },
    });
  } catch (e) {
    return { error: "خطا در حذف زیردسته" };
  }

  revalidatePath("/categories");
  revalidatePath("/expenses");

  return { success: true };
}
