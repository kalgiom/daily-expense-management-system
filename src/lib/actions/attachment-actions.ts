"use server";

import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import {
  buildAttachmentRelativePath,
  storeFile,
  removeFile,
} from "@/lib/storage";
import { randomUUID } from "crypto";
import {
  isAllowedFileType,
  MAX_FILE_SIZE,
} from "@/lib/validations/attachment-schema";

/* ═══════════════════ Server Action: آپلود پیوست ═══════════════════ */

export type UploadResult =
  | { success: true; attachmentId: string }
  | { error: string };

/**
 * آپلود یک فایل پیوست برای هزینه‌ی مشخص.
 *
 * امنیت:
 *   - بررسی نشست
 *   - بررسی مالکیت هزینه
 *   - بررسی نوع فایل (MIME + پسوند)
 *   - بررسی حجم فایل (≤ ۵ مگابایت)
 *   - تولید نام تصادفی برای ذخیره (جلوگیری از path traversal)
 *   - ذخیره فایل از طریق لایه انتزاع Storage (local / Supabase)
 */
export async function uploadAttachment(
  expenseId: string,
  formData: FormData
): Promise<UploadResult> {
  /* ۱. بررسی نشست */
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { error: "لطفاً وارد حساب کاربری خود شوید" };

  /* ۲. بررسی مالکیت هزینه */
  const expense = await db.expense.findFirst({
    where: { id: expenseId, userId: session.user.id },
    select: { id: true },
  });
  if (!expense) {
    return { error: "هزینه مورد نظر یافت نشد یا دسترسی ندارید" };
  }

  /* ۳. استخراج فایل از FormData */
  const file = formData.get("file");
  if (!(file instanceof File)) {
    return { error: "فایلی ارسال نشده است" };
  }

  if (file.size === 0) {
    return { error: "فایل خالی است" };
  }

  if (file.size > MAX_FILE_SIZE) {
    return { error: "حجم فایل نباید بیش از ۵ مگابایت باشد" };
  }

  /* ۴. بررسی نوع فایل */
  if (!isAllowedFileType(file.name, file.type)) {
    return { error: "نوع فایل مجاز نیست (فقط تصاویر، PDF و اسناد مجازند)" };
  }

  /* ۵. تولید نام ذخیره‌سازی امن */
  const originalName = file.name.replace(/\\/g, "/").split("/").pop() || "file";
  const ext = (originalName.match(/\.[^.]+$/) || [])[0]?.toLowerCase() || "";
  const storedName = `${randomUUID()}${ext}`;

  const now = new Date();
  const yearMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const filePath = buildAttachmentRelativePath(yearMonth, storedName);

  /* ۶. ذخیره فایل از طریق لایه انتزاع Storage */
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  const result = await storeFile(buffer, filePath);
  if (!result.success) {
    return { error: result.error };
  }

  /* ۷. ثبت در دیتابیس */
  try {
    const attachment = await db.attachment.create({
      data: {
        fileName: originalName,
        storedName,
        filePath,
        fileSize: file.size,
        mimeType: file.type || "application/octet-stream",
        expenseId,
        userId: session.user.id,
      },
    });

    revalidatePath(`/expenses/${expenseId}/edit`);
    return { success: true, attachmentId: attachment.id };
  } catch (err) {
    // برگرداندن فایل ذخیره‌شده در صورت خطای دیتابیس
    await removeFile(filePath).catch(() => {});
    const msg = err instanceof Error ? err.message : "خطای ناشناخته";
    return { error: `خطا در ثبت پیوست: ${msg}` };
  }
}

/* ═══════════════════ Server Action: حذف پیوست ═══════════════════ */

export type DeleteAttachmentResult =
  | { success: true }
  | { error: string };

export async function deleteAttachment(
  attachmentId: string
): Promise<DeleteAttachmentResult> {
  /* ۱. بررسی نشست */
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { error: "لطفاً وارد حساب کاربری خود شوید" };

  /* ۲. بررسی مالکیت پیوست */
  const attachment = await db.attachment.findFirst({
    where: { id: attachmentId, userId: session.user.id },
  });
  if (!attachment) {
    return { error: "پیوست یافت نشد یا دسترسی ندارید" };
  }

  /* ۳. حذف فایل از ذخیره‌سازی */
  await removeFile(attachment.filePath);

  /* ۴. حذف رکورد از دیتابیس */
  await db.attachment.delete({
    where: { id: attachment.id },
  });

  revalidatePath(`/expenses/${attachment.expenseId}/edit`);
  return { success: true };
}