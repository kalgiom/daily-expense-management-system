import { db } from "@/lib/db";

/* ═══════════════════ نوع‌ها ═══════════════════ */

/** نکته تأییدشده — فقط فیلدهای عمومی (بدون هیچ اطلاعات کاربری) */
export interface ApprovedTip {
  id: string;
  content: string;
  createdAt: Date;
}

/** نکته متعلق به کاربر — شامل وضعیت */
export interface UserTip {
  id: string;
  content: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  createdAt: Date;
}

/** نکته در انتظار بررسی — برای پنل ادمین */
export interface PendingTip {
  id: string;
  content: string;
  createdAt: Date;
  userName: string | null;
}

/* ═══════════════════ کوئری ۱: دریافت نکات تأییدشده ═══════════════════ */

/**
 * دریافت لیست نکات تأییدشده (بدون هیچ اطلاعات هویتی).
 * جدیدترین‌ها اول نشان داده می‌شوند.
 */
export async function getApprovedTips(
  limit = 10,
  offset = 0
): Promise<ApprovedTip[]> {
  return db.tip.findMany({
    where: { status: "APPROVED" },
    select: {
      id: true,
      content: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
    take: limit,
    skip: offset,
  });
}

/* ═══════════════════ کوئری ۲: تعداد نکات تأییدشده ═══════════════════ */

/**
 * تعداد کل نکات تأییدشده — برای صفحه‌بندی.
 */
export async function getApprovedTipsCount(): Promise<number> {
  return db.tip.count({
    where: { status: "APPROVED" },
  });
}

/* ═══════════════════ کوئری ۳: نکات کاربر (همه وضعیت‌ها) ═══════════════════ */

/**
 * دریافت نکات متعلق به یک کاربر — شامل وضعیت (برای نمای شخصی).
 */
export async function getUserTips(userId: string): Promise<UserTip[]> {
  return db.tip.findMany({
    where: { userId },
    select: {
      id: true,
      content: true,
      status: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
  });
}

/* ═══════════════════ کوئری ۴: تعداد نکات در انتظار بررسی ═══════════════════ */

/**
 * تعداد نکات کاربر که هنوز بررسی نشده‌اند.
 */
export async function getUserPendingTipCount(userId: string): Promise<number> {
  return db.tip.count({
    where: { userId, status: "PENDING" },
  });
}

/* ═══════════════════ کوئری ۵: نکات در انتظار بررسی (برای ادمین) ═══════════════════ */

/**
 * دریافت لیست نکات در انتظار بررسی — فقط ادمین دسترسی دارد.
 * شامل نام کاربر برای کمک به تصمیم‌گیری.
 */
export async function getPendingTips(
  limit = 20,
  offset = 0
): Promise<PendingTip[]> {
  const tips = await db.tip.findMany({
    where: { status: "PENDING" },
    select: {
      id: true,
      content: true,
      createdAt: true,
      user: {
        select: {
          name: true,
        },
      },
    },
    orderBy: { createdAt: "asc" },
    take: limit,
    skip: offset,
  });

  return tips.map((t) => ({
    id: t.id,
    content: t.content,
    createdAt: t.createdAt,
    userName: t.user.name,
  }));
}

/* ═══════════════════ کوئری ۶: تعداد نکات در انتظار بررسی (برای ادمین) ═══════════════════ */

export async function getPendingTipsCount(): Promise<number> {
  return db.tip.count({
    where: { status: "PENDING" },
  });
}