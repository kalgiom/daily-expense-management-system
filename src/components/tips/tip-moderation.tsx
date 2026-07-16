"use client";

import { useState, useTransition } from "react";
import { approveTip, rejectTip } from "@/lib/actions/tip-actions";

/* ═══════════════════ نوع‌ها ═══════════════════ */

export interface PendingTipItem {
  id: string;
  content: string;
  createdAt: string;
  userName: string | null;
}

interface TipModerationProps {
  pendingTips: PendingTipItem[];
}

/* ═══════════════════ کامپوننت اصلی ═══════════════════ */

export default function TipModeration({ pendingTips: initialTips }: TipModerationProps) {
  const [tips, setTips] = useState(initialTips);
  const [isPending, startTransition] = useTransition();
  const [actionError, setActionError] = useState<string | null>(null);

  /* ─── تأیید ─── */
  function handleApprove(id: string) {
    setActionError(null);
    startTransition(async () => {
      const result = await approveTip(id);
      if ("error" in result && result.error) {
        setActionError(result.error);
      } else {
        setTips((prev) => prev.filter((t) => t.id !== id));
      }
    });
  }

  /* ─── رد ─── */
  function handleReject(id: string) {
    setActionError(null);
    startTransition(async () => {
      const result = await rejectTip(id);
      if ("error" in result && result.error) {
        setActionError(result.error);
      } else {
        setTips((prev) => prev.filter((t) => t.id !== id));
      }
    });
  }

  if (tips.length === 0) {
    return (
      <div className="bg-amber-50/60 border border-amber-200/50 rounded-xl p-8 text-center">
        <div className="w-12 h-12 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-3">
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-amber-500"
          >
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
            <polyline points="22 4 12 14.01 9 11.01" />
          </svg>
        </div>
        <p className="text-sm font-medium text-amber-800">
          نکته‌ای در انتظار بررسی نیست
        </p>
        <p className="text-xs text-amber-600/80 mt-1">
          تمام تجربیات ارسالی بررسی شده‌اند
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* خطای عملیات */}
      {actionError && (
        <div className="bg-danger/5 border border-danger/20 text-danger text-sm rounded-lg px-4 py-3">
          {actionError}
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="float-left text-danger/70 hover:text-danger cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {tips.map((tip) => (
        <div
          key={tip.id}
          className="bg-white rounded-xl border border-amber-200/60 shadow-sm p-5"
        >
          {/* محتوا */}
          <p className="text-sm leading-7 text-slate-700 whitespace-pre-wrap">
            {tip.content}
          </p>

          {/* متادیتا + دکمه‌ها */}
          <div className="flex items-center justify-between gap-3 mt-4 pt-3 border-t border-slate-100">
            <div className="flex items-center gap-2 text-xs text-muted">
              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 font-medium">
                در انتظار بررسی
              </span>
              {tip.userName && (
                <span>ارسال‌کننده: {tip.userName}</span>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleApprove(tip.id)}
                disabled={isPending}
                className="px-3.5 py-1.5 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
              >
                تأیید
              </button>
              <button
                type="button"
                onClick={() => handleReject(tip.id)}
                disabled={isPending}
                className="px-3.5 py-1.5 text-xs font-medium text-danger border border-danger/30 hover:bg-danger/5 rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
              >
                رد
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}