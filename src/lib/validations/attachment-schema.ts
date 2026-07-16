import { z } from "zod";

/* ═══════════════════ Schema اعتبارسنجی فایل پیوست ═══════════════════ */

/** حداکثر حجم فایل: ۵ مگابایت */
export const MAX_FILE_SIZE = 5 * 1024 * 1024;

/** MIME type های مجاز */
export const ALLOWED_MIME_TYPES = [
  // تصاویر
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  // اسناد
  "application/pdf",
  // متن
  "text/plain",
  "text/csv",
  // آفیس (در عمل MIME ممکن است متفاوت باشد)
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
] as const;

/** پسوندهای مجاز (برای fallback اگر MIME تشخیص داده نشد) */
export const ALLOWED_EXTENSIONS = [
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
  ".gif",
  ".pdf",
  ".txt",
  ".csv",
  ".doc",
  ".docx",
  ".xls",
  ".xlsx",
] as const;

/**
 * Schema اعتبارسنجی آپلود فایل.
 * در Server Action استفاده می‌شود (پس از دریافت File از FormData).
 */
export const attachmentSchema = z.object({
  fileName: z.string().min(1, "نام فایل الزامی است").max(255, "نام فایل خیلی طولانی است"),
  fileSize: z
    .number()
    .int()
    .min(1, "فایل خالی است")
    .max(MAX_FILE_SIZE, "حجم فایل نباید بیش از ۵ مگابایت باشد"),
  mimeType: z.string().min(1, "نوع فایل الزامی است"),
});

export type AttachmentValidation = z.infer<typeof attachmentSchema>;

/**
 * بررسی امنیتی نوع فایل — هم MIME و هم پسوند.
 * این تابع در upload action قبل از ذخیره فایل صدا زده می‌شود.
 */
export function isAllowedFileType(
  fileName: string,
  mimeType: string
): boolean {
  // بررسی MIME
  const mimeOk = ALLOWED_MIME_TYPES.some((m) => m === mimeType.toLowerCase());

  // بررسی پسوند (fallback)
  const lowerName = fileName.toLowerCase();
  const extOk = ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));

  // برای امنیت بیشتر، هم MIME و هم پسوند فایل باید معتبر باشند
  return mimeOk && extOk;
}
