"use client";

import { useState, useTransition } from "react";
import { createTip } from "@/lib/actions/tip-actions";

const inputCls =
  "w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors";

const MIN_LENGTH = 10;
const MAX_LENGTH = 2000;

export default function TipForm() {
  const [content, setContent] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    const trimmed = content.trim();
    if (trimmed.length < MIN_LENGTH) {
      setError("متن تجربه باید حداقل ۱۰ کاراکتر باشد");
      return;
    }
    if (trimmed.length > MAX_LENGTH) {
      setError("متن تجربه حداکثر ۲۰۰۰ کاراکتر است");
      return;
    }

    startTransition(async () => {
      const result = await createTip(trimmed);
      if ("error" in result) {
        setError(result.error);
      } else {
        setSuccess(true);
        setContent("");
        // بعد از ۴ ثانیه پیام موفقیت محو می‌شود
        setTimeout(() => setSuccess(false), 4000);
      }
    });
  }

  const charCount = content.length;
  const persianCount = new Intl.NumberFormat("fa-IR").format(charCount);
  const isOverLimit = charCount > MAX_LENGTH;

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
      <h2 className="text-base font-semibold text-foreground mb-4">
        ثبت تجربه جدید
      </h2>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* پیام موفقیت */}
        {success && (
          <div className="flex items-center gap-2 p-3.5 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-700 text-sm">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="shrink-0"
            >
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
            <span>
              تجربه شما با موفقیت ثبت شد و پس از بررسی نمایش داده می‌شود
            </span>
          </div>
        )}

        {/* پیام خطا */}
        {error && (
          <div className="flex items-center gap-2 p-3.5 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="shrink-0"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="15" y1="9" x2="9" y2="15" />
              <line x1="9" y1="9" x2="15" y2="15" />
            </svg>
            <span>{error}</span>
          </div>
        )}

        {/* فیلد متن */}
        <div>
          <label
            htmlFor="tip-content"
            className="block text-sm font-medium text-slate-700 mb-1.5"
          >
            تجربه یا نکته خود را بنویسید
          </label>
          <textarea
            id="tip-content"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={4}
            placeholder="مثلاً: برای کاهش هزینه‌های خوراکی، هر هفته لیست خرید بنویسید و فقط همان موارد را بخرید…"
            className={`${inputCls} resize-none`}
            disabled={isPending}
          />
          {/* شمارنده کاراکتر */}
          <div className="flex justify-start mt-1.5">
            <span
              className={`text-xs ${
                isOverLimit ? "text-red-500" : "text-slate-400"
              }`}
            >
              {persianCount} / {new Intl.NumberFormat("fa-IR").format(MAX_LENGTH)}
            </span>
          </div>
        </div>

        {/* دکمه ثبت */}
        <button
          type="submit"
          disabled={isPending || charCount < MIN_LENGTH || isOverLimit}
          className="w-full sm:w-auto px-6 py-2.5 text-sm font-medium text-white bg-primary rounded-lg hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary/30 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {isPending ? (
            <>
              <svg
                className="animate-spin h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                />
              </svg>
              <span>در حال ثبت…</span>
            </>
          ) : (
            <span>ثبت تجربه</span>
          )}
        </button>
      </form>
    </div>
  );
}