"use client";

import { useState } from "react";

/* ═══════════════════ دکمه‌های Export (Excel/PDF) ═══════════════════ */

interface ExportButtonsProps {
  /** کوئری استرینگ فعلی فیلترها — برای ارسال به API */
  queryString: string;
}

export default function ExportButtons({ queryString }: ExportButtonsProps) {
  const [loadingExcel, setLoadingExcel] = useState(false);
  const [loadingPdf, setLoadingPdf] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleExport(format: "excel" | "pdf") {
    setError(null);
    if (format === "excel") setLoadingExcel(true);
    else setLoadingPdf(true);

    try {
      const url = `/api/reports/export-${format}${queryString ? `?${queryString}` : ""}`;
      const res = await fetch(url, { method: "GET" });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error || "خطا در تولید فایل");
      }

      // دریافت فایل به‌عنوان blob
      const blob = await res.blob();

      // استخراج نام فایل از Content-Disposition
      const contentDisposition = res.headers.get("Content-Disposition");
      let fileName = format === "excel" ? "report.xlsx" : "report.pdf";
      if (contentDisposition) {
        const match = contentDisposition.match(/filename\*?=(?:UTF-8'')?([^;\s]+)/i);
        if (match) {
          try {
            fileName = decodeURIComponent(match[1].replace(/"/g, ""));
          } catch {
            // اگر decode نشد، همان نام پیش‌فرض استفاده می‌شود
          }
        }
      }

      // دانلود فایل
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
    } catch (e) {
      setError(e instanceof Error ? e.message : "خطای ناشناخته");
    } finally {
      if (format === "excel") setLoadingExcel(false);
      else setLoadingPdf(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => handleExport("excel")}
        disabled={loadingExcel}
        className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
      >
        {loadingExcel ? (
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
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
        )}
        خروجی Excel
      </button>

      <button
        type="button"
        onClick={() => handleExport("pdf")}
        disabled={loadingPdf}
        className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
      >
        {loadingPdf ? (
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
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
        )}
        خروجی PDF
      </button>

      {error && (
        <p className="text-xs text-danger">{error}</p>
      )}
    </div>
  );
}
