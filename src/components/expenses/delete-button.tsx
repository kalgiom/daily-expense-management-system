"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteExpense } from "@/lib/actions/expense-actions";

/* ═══════════════════ دکمه حذف هزینه ═══════════════════ */

interface DeleteButtonProps {
  expenseId: string;
}

export default function DeleteButton({ expenseId }: DeleteButtonProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  async function handleDelete() {
    if (!confirm("آیا از حذف این هزینه اطمینان دارید؟")) return;

    setError(null);
    startTransition(async () => {
      const result = await deleteExpense(expenseId);
      if ("error" in result) {
        setError(result.error);
      } else {
        router.refresh();
      }
    });
  }

  return (
    <span className="inline-flex flex-col items-center">
      <button
        onClick={handleDelete}
        disabled={isPending}
        className="p-1.5 text-slate-400 hover:text-danger hover:bg-danger/5 rounded-lg transition-colors disabled:opacity-40 cursor-pointer"
        title="حذف"
      >
        {isPending ? (
          <svg
            className="animate-spin"
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
          >
            <circle
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="3"
              className="opacity-25"
            />
            <path
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
              fill="currentColor"
              className="opacity-75"
            />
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
            <line x1="10" y1="11" x2="10" y2="17" />
            <line x1="14" y1="11" x2="14" y2="17" />
          </svg>
        )}
      </button>
      {error && (
        <span className="text-[10px] text-danger mt-0.5 max-w-[80px] truncate">
          {error}
        </span>
      )}
    </span>
  );
}