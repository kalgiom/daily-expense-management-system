"use client";
import { useRouter } from "next/navigation";
import { useState, useRef, type ChangeEvent } from "react";
import {
  uploadAttachment,
  deleteAttachment,
} from "@/lib/actions/attachment-actions";
import type { AttachmentItem } from "@/lib/queries/attachment-queries";

/* ═══════════════════ مدیریت پیوست‌های هزینه ═══════════════════ */

interface AttachmentManagerProps {
  expenseId: string;
  initialAttachments: AttachmentItem[];
}

/** فرمت حجم فایل به فارسی */
function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${new Intl.NumberFormat("fa-IR").format(bytes)} بایت`;
  if (bytes < 1024 * 1024)
    return `${new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 1 }).format(bytes / 1024)} کیلوبایت`;
  return `${new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 1 }).format(bytes / (1024 * 1024))} مگابایت`;
}

/** آیکون فایل بر اساس نوع */
function FileIcon({ mimeType }: { mimeType: string }) {
  let path = (
    <>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
    </>
  );
  if (mimeType.startsWith("image/")) {
    path = (
      <>
        <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
        <circle cx="8.5" cy="8.5" r="1.5" />
        <polyline points="21 15 16 10 5 21" />
      </>
    );
  }
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {path}
    </svg>
  );
}

export default function AttachmentManager({
  expenseId,
  initialAttachments,
}: AttachmentManagerProps) {
  const [attachments, setAttachments] =
    useState<AttachmentItem[]>(initialAttachments);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const result = await uploadAttachment(expenseId, formData);
      if ("error" in result) {
        setError(result.error);
      } else {
        // رفرش لیست — fetch جدیدترین پیوست‌ها
        // روش ساده‌تر: اضافه کردن به state با فرض موفقیت
        // اما چون uploadAttachment attachmentId برمی‌گرداند و نه اطلاعات کامل،
        // صفحه را رفرش می‌کنیم با revalidatePath که در action صدا زده شد
        // و سپس دستی fetch می‌کنیم. روش جایگزین: reload صفحه.
        // برای سادگی، صفحه reload می‌شود:
        router.refresh();
      }
    } catch {
      setError("خطا در آپلود فایل");
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("آیا از حذف این فایل مطمئن هستید؟")) return;
    setDeletingId(id);
    setError(null);
    try {
      const result = await deleteAttachment(id);
      if ("error" in result) {
        setError(result.error);
      } else {
        setAttachments((prev) => prev.filter((a) => a.id !== id));
      }
    } catch {
      setError("خطا در حذف فایل");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm">
      {/* هدر */}
      <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
        <div>
          <h2 className="font-bold text-foreground text-base">
            فایل‌های پیوست
          </h2>
          <p className="text-xs text-muted mt-0.5">
            رسید، فاکتور یا هر فایل مرتبط با این هزینه
          </p>
        </div>
        <div>
          <input
            ref={fileInputRef}
            type="file"
            id="attachment-upload"
            className="hidden"
            onChange={handleFileChange}
            disabled={uploading}
            accept="image/*,application/pdf,text/plain,.doc,.docx,.xls,.xlsx,.csv"
          />
          <label
            htmlFor="attachment-upload"
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-white bg-primary hover:bg-primary/90 rounded-lg transition-colors cursor-pointer ${
              uploading ? "opacity-60 pointer-events-none" : ""
            }`}
          >
            {uploading ? (
              <svg
                className="animate-spin"
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M21 12a9 9 0 1 1-6.219-8.56" />
              </svg>
            ) : (
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="17 8 12 3 7 8" />
                <line x1="12" y1="3" x2="12" y2="15" />
              </svg>
            )}
            {uploading ? "در حال آپلود..." : "افزودن فایل"}
          </label>
        </div>
      </div>

      {/* بدنه */}
      <div className="p-6">
        {error && (
          <div className="mb-4 px-4 py-3 bg-rose-50 border border-rose-200 rounded-lg text-sm text-rose-700">
            {error}
          </div>
        )}

        {attachments.length === 0 ? (
          <div className="py-8 text-center">
            <div className="w-14 h-14 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="text-slate-400"
              >
                <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
              </svg>
            </div>
            <p className="text-sm text-muted">هنوز فایلی پیوست نشده است.</p>
            <p className="text-xs text-slate-400 mt-1">
              حداکثر حجم هر فایل: ۵ مگابایت — نوع‌های مجاز: تصاویر، PDF، اسناد
            </p>
          </div>
        ) : (
          <ul className="space-y-2">
            {attachments.map((att) => (
              <li
                key={att.id}
                className="flex items-center gap-3 p-3 border border-slate-200 rounded-lg hover:bg-slate-50/50 transition-colors"
              >
                <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <FileIcon mimeType={att.mimeType} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">
                    {att.fileName}
                  </p>
                  <p className="text-xs text-muted">
                    {formatFileSize(att.fileSize)}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <a
                    href={`/api/attachments/${att.id}/download`}
                    className="p-1.5 text-slate-400 hover:text-primary hover:bg-primary/5 rounded-lg transition-colors"
                    title="دانلود"
                  >
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                      <polyline points="7 10 12 15 17 10" />
                      <line x1="12" y1="15" x2="12" y2="3" />
                    </svg>
                  </a>
                  <button
                    type="button"
                    onClick={() => handleDelete(att.id)}
                    disabled={deletingId === att.id}
                    className="p-1.5 text-slate-400 hover:text-danger hover:bg-danger/5 rounded-lg transition-colors disabled:opacity-60"
                    title="حذف"
                  >
                    {deletingId === att.id ? (
                      <svg
                        className="animate-spin"
                        width="15"
                        height="15"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                      </svg>
                    ) : (
                      <svg
                        width="15"
                        height="15"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <polyline points="3 6 5 6 21 6" />
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                      </svg>
                    )}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
