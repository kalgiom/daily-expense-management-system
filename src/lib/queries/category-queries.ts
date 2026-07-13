import { db } from "@/lib/db";

/* ═══════════════════ نوع‌های خروجی ═══════════════════ */

/**
 * زیردسته به همراه تعداد Expenseهای متصل به آن.
 * در نمایش لیست دسته‌ها استفاده می‌شود.
 */
export interface SubCategoryWithStats {
  id: string;
  name: string;
  isDefault: boolean;
  userId: string | null;
  _count: { expenses: number };
}

/**
 * دسته به همراه زیردسته‌ها و تعداد Expenseهای متصل.
 * این نوع در صفحه‌ی مدیریت دسته‌بندی‌ها استفاده می‌شود.
 */
export interface CategoryWithStats {
  id: string;
  name: string;
  icon: string | null;
  isDefault: boolean;
  userId: string | null;
  createdAt: Date;
  updatedAt: Date;
  subCategories: SubCategoryWithStats[];
  _count: {
    expenses: number;
    subCategories: number;
  };
}

/**
 * جزئیات یک دسته برای صفحه‌ی ویرایش.
 * شامل همان اطلاعات CategoryWithStats اما برای یک رکورد خاص.
 */
export interface CategoryDetail {
  id: string;
  name: string;
  icon: string | null;
  isDefault: boolean;
  userId: string | null;
  subCategories: SubCategoryWithStats[];
}

/**
 * جزئیات یک زیردسته به همراه اطلاعات Category والد.
 * در فرم ویرایش زیردسته استفاده می‌شود.
 */
export interface SubCategoryDetail {
  id: string;
  name: string;
  isDefault: boolean;
  userId: string | null;
  categoryId: string;
  category: {
    id: string;
    name: string;
    isDefault: boolean;
    userId: string | null;
  };
}

/* ═══════════════════ کوئری ۱: لیست دسته‌ها با آمار ═══════════════════ */

/**
 * دریافت همه‌ی دسته‌های قابل مشاهده توسط کاربر به همراه آمار.
 *
 * منطق User Isolation:
 *   - دسته‌های پیش‌فرض سیستم (isDefault=true) → قابل مشاهده توسط همه
 *   - دسته‌های شخصی کاربر (isDefault=false AND userId=current) → فقط توسط مالک
 *   - دسته‌های شخصی کاربران دیگر → هرگز برگردانده نمی‌شوند
 *
 * خروجی شامل:
 *   - اطلاعات اصلی دسته (id, name, icon, isDefault, userId, timestamps)
 *   - زیردسته‌های هر دسته به همراه تعداد Expense
 *   - تعداد کل Expenseها و SubCategoryهای هر دسته
 *
 * ترتیب نمایش:
 *   ۱. ابتدا دسته‌های پیش‌فرض (بر اساس نام)
 *   ۲. سپس دسته‌های شخصی کاربر (بر اساس نام)
 */
export async function getCategoriesWithSubsAndStats(
  userId: string
): Promise<CategoryWithStats[]> {
  return db.category.findMany({
    where: {
      OR: [
        { isDefault: true },
        { isDefault: false, userId },
      ],
    },
    include: {
      subCategories: {
        orderBy: { name: "asc" },
        include: {
          _count: { select: { expenses: true } },
        },
      },
      _count: {
        select: {
          expenses: true,
          subCategories: true,
        },
      },
    },
    orderBy: [{ isDefault: "desc" }, { name: "asc" }],
  });
}

/* ═══════════════════ کوئری ۲: جزئیات یک دسته ═══════════════════ */

/**
 * دریافت جزئیات یک دسته خاص با بررسی مالکیت.
 *
 * منطق User Isolation:
 *   - اگر isDefault=true → قابل مشاهده (سیستمی، فقط خواندنی)
 *   - اگر isDefault=false و userId=current → قابل مشاهده و ویرایش
 *   - اگر isDefault=false و userId=دیگری → برگرداندن null
 *   - اگر id یافت نشد → برگرداندن null
 *
 * @param id شناسه‌ی دسته
 * @param userId شناسه‌ی کاربر فعلی (از session)
 */
export async function getCategoryById(
  id: string,
  userId: string
): Promise<CategoryDetail | null> {
  return db.category.findFirst({
    where: {
      id,
      OR: [
        { isDefault: true },
        { isDefault: false, userId },
      ],
    },
    select: {
      id: true,
      name: true,
      icon: true,
      isDefault: true,
      userId: true,
      subCategories: {
        orderBy: { name: "asc" },
        select: {
          id: true,
          name: true,
          isDefault: true,
          userId: true,
          _count: { select: { expenses: true } },
        },
      },
    },
  });
}

/* ═══════════════════ کوئری ۳: جزئیات یک زیردسته ═══════════════════ */

/**
 * دریافت جزئیات یک زیردسته با بررسی مالکیت.
 *
 * منطق User Isolation:
 *   - اگر isDefault=true → قابل مشاهده (سیستمی، فقط خواندنی)
 *   - اگر isDefault=false و userId=current → قابل مشاهده و ویرایش
 *   - اگر isDefault=false و userId=دیگری → برگرداندن null
 *   - اگر id یافت نشد → برگرداندن null
 *
 * همچنین اطلاعات Category والد هم برگردانده می‌شود تا در فرم ویرایش
 * بتوانیم بررسی کنیم آیا Category والد هم شخصی و متعلق به کاربر است یا خیر.
 *
 * @param id شناسه‌ی زیردسته
 * @param userId شناسه‌ی کاربر فعلی (از session)
 */
export async function getSubCategoryById(
  id: string,
  userId: string
): Promise<SubCategoryDetail | null> {
  return db.subCategory.findFirst({
    where: {
      id,
      OR: [
        { isDefault: true },
        { isDefault: false, userId },
      ],
    },
    select: {
      id: true,
      name: true,
      isDefault: true,
      userId: true,
      categoryId: true,
      category: {
        select: {
          id: true,
          name: true,
          isDefault: true,
          userId: true,
        },
      },
    },
  });
}
