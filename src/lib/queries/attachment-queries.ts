import { db } from "@/lib/db";

/* ═══════════════════ نوع‌های خروجی ═══════════════════ */

export interface AttachmentItem {
  id: string;
  fileName: string;
  storedName: string;
  filePath: string;
  fileSize: number;
  mimeType: string;
  expenseId: string;
  createdAt: Date;
}

/* ═══════════════════ کوئری ۱: دریافت پیوست‌های یک هزینه ═══════════════════ */

/**
 * دریافت همه‌ی پیوست‌های یک هزینه.
 * منطق User Isolation: فقط پیوست‌های متعلق به کاربر فعلی برگردانده می‌شوند.
 */
export async function getAttachmentsByExpenseId(
  expenseId: string,
  userId: string
): Promise<AttachmentItem[]> {
  // ابتدا مالکیت هزینه بررسی شود
  const expense = await db.expense.findFirst({
    where: { id: expenseId, userId },
    select: { id: true },
  });
  if (!expense) return [];

  return db.attachment.findMany({
    where: { expenseId, userId },
    orderBy: { createdAt: "asc" },
  });
}

/* ═══════════════════ کوئری ۲: دریافت یک پیوست (برای دانلود) ═══════════════════ */

/**
 * دریافت یک پیوست خاص با بررسی مالکیت.
 * در Route Handler دانلود فایل استفاده می‌شود.
 */
export async function getAttachmentById(
  attachmentId: string,
  userId: string
): Promise<AttachmentItem | null> {
  return db.attachment.findFirst({
    where: { id: attachmentId, userId },
  });
}
