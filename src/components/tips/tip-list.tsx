"use client";

import { useEffect, useState } from "react";
import { formatRelativeTime } from "@/lib/utils";

export interface TipItem {
  id: string;
  content: string;
  createdAt: string; // ISO string from server
}

interface TipListProps {
  initialTips: TipItem[];
  total: number;
}

const PAGE_SIZE = 10;

export default function TipList({ initialTips, total }: TipListProps) {
  const [tips, setTips] = useState<TipItem[]>(initialTips);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);

  const hasMore = page * PAGE_SIZE < total;
  const totalPages = Math.ceil(total / PAGE_SIZE);

  async function loadMore() {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/tips?limit=${PAGE_SIZE}&offset=${page * PAGE_SIZE}`
      );
      if (res.ok) {
        const data: TipItem[] = await res.json();
        setTips((prev) => [...prev, ...data]);
        setPage((p) => p + 1);
      }
    } catch {
      // خطا در بارگذاری — بی‌خبر می‌گذاریم
    } finally {
      setLoading(false);
    }
  }

  // رندر safelist تا از خطای hydration جلوگیری شود
  // (زمان نسبی ممکن است سمت کلاینت متفاوت باشد)
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  if (tips.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-10 text-center">
        <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg
            width="28"
            height="28"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-slate-400"
          >
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </svg>
        </div>
        <p className="text-slate-500 text-sm">
          هنوز تجربه‌ای ثبت نشده است.
        </p>
        <p className="text-slate-400 text-xs mt-1">
          اولین نفری باشید که تجربه خود را به اشتراک می‌گذارید!
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* لیست تجربیات */}
      <div className="space-y-3 max-h-[600px] overflow-y-auto">
        {tips.map((tip) => (
          <div
            key={tip.id}
            className="bg-white rounded-xl border border-slate-200 shadow-sm p-5"
          >
            <p className="text-sm leading-7 text-slate-700 whitespace-pre-wrap">
              {tip.content}
            </p>
            <p className="text-xs text-slate-400 mt-3">
              {mounted
                ? formatRelativeTime(new Date(tip.createdAt))
                : ""}
            </p>
          </div>
        ))}
      </div>

      {/* صفحه‌بندی / بارگذاری بیشتر */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center pt-2">
          {hasMore ? (
            <button
              onClick={loadMore}
              disabled={loading}
              className="px-5 py-2 text-sm font-medium text-primary border border-primary/20 rounded-lg hover:bg-primary/5 transition-colors disabled:opacity-50"
            >
              {loading ? "در حال بارگذاری…" : "نمایش بیشتر"}
            </button>
          ) : (
            <p className="text-xs text-slate-400">
              همه تجربیات نمایش داده شد
            </p>
          )}
        </div>
      )}
    </div>
  );
}