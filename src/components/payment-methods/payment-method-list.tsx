"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  createPaymentMethod,
  updatePaymentMethod,
  deletePaymentMethod,
} from "@/lib/actions/payment-method-actions";

/* ═══════════════════ نوع‌ها ═══════════════════ */

interface CustomMethod {
  id: string;
  name: string;
  isActive: boolean;
  createdAt: Date;
}

interface PaymentMethodListProps {
  customMethods: CustomMethod[];
}

/* ═══════════════════ ثابت‌ها ═══════════════════ */

const DEFAULT_METHODS = [
  { value: "CASH", label: "نقدی" },
  { value: "CARD", label: "کارت" },
  { value: "ONLINE", label: "آنلاین" },
  { value: "OTHER", label: "سایر" },
];

const inputCls =
  "w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors";

/* ═══════════════════ کامپوننت اصلی ═══════════════════ */

export default function PaymentMethodList({
  customMethods: initialMethods,
}: PaymentMethodListProps) {
  const [methods, setMethods] = useState(initialMethods);
  const router = useRouter();
  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editActive, setEditActive] = useState(true);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  /* ─── ایجاد روش جدید ─── */
  function handleCreate() {
    if (!newName.trim()) return;
    setServerError(null);
    startTransition(async () => {
      const result = await createPaymentMethod(newName.trim());
      if ("error" in result && result.error) {
        setServerError(result.error);
      } else {
        setNewName("");
        /* id واقعی از سرور دریافت می‌شود */
        const realId = "id" in result && result.id ? result.id : "";
        if (realId) {
          setMethods((prev) => [
            ...prev,
            {
              id: realId,
              name: newName.trim(),
              isActive: true,
              createdAt: new Date(),
            },
          ]);
        }
      }
    });
  }

  /* ─── ویرایش ─── */
  function startEdit(method: CustomMethod) {
    setEditingId(method.id);
    setEditName(method.name);
    setEditActive(method.isActive);
    setServerError(null);
  }

  function handleUpdate() {
    if (!editingId || !editName.trim()) return;
    setServerError(null);
    startTransition(async () => {
      const result = await updatePaymentMethod(
        editingId,
        editName.trim(),
        editActive
      );
      if ("error" in result && result.error) {
        setServerError(result.error);
      } else {
        setMethods((prev) =>
          prev.map((m) =>
            m.id === editingId
              ? { ...m, name: editName.trim(), isActive: editActive }
              : m
          )
        );
        setEditingId(null);
      }
    });
  }

  /* ─── حذف ─── */
  function handleDelete(id: string) {
    setServerError(null);
    startTransition(async () => {
      const result = await deletePaymentMethod(id);
      if ("error" in result && result.error) {
        setServerError(result.error);
      } else {
        setMethods((prev) => prev.filter((m) => m.id !== id));
      }
    });
  }

  /* ─── لغو ویرایش ─── */
  function cancelEdit() {
    setEditingId(null);
    setEditName("");
    setEditActive(true);
  }

  return (
    <div className="space-y-8">
      {/* ════════ بخش ۱: روش‌های پیش‌فرض ════════ */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <h2 className="text-lg font-bold text-foreground">روش‌های پیش‌فرض</h2>
          <span className="text-xs text-muted bg-slate-100 px-2 py-0.5 rounded-md">
            {new Intl.NumberFormat("fa-IR").format(DEFAULT_METHODS.length)} روش
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {DEFAULT_METHODS.map((method) => (
            <div
              key={method.value}
              className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-4 flex items-center gap-3"
            >
              <div className="w-9 h-9 bg-slate-100 rounded-lg flex items-center justify-center shrink-0">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="text-slate-500"
                >
                  <rect x="1" y="4" width="22" height="16" rx="2" ry="2" />
                  <line x1="1" y1="10" x2="23" y2="10" />
                </svg>
              </div>
              <span className="text-sm font-medium text-foreground">
                {method.label}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* ════════ بخش ۲: روش‌های سفارشی ════════ */}
      <section>
        <div className="flex items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-foreground">
              روش‌های سفارشی شما
            </h2>
            <span className="text-xs text-muted bg-slate-100 px-2 py-0.5 rounded-md">
              {new Intl.NumberFormat("fa-IR").format(methods.length)} روش
            </span>
          </div>
        </div>

        {/* ─── فرم افزودن ─── */}
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-4 mb-4">
          <div className="flex gap-3">
            <input
              type="text"
              placeholder="نام روش پرداخت جدید..."
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleCreate();
              }}
              className={inputCls}
              maxLength={50}
              disabled={isPending}
            />
            <button
              type="button"
              onClick={handleCreate}
              disabled={isPending || !newName.trim()}
              className="px-4 py-2.5 text-sm font-medium text-white bg-primary hover:bg-primary/90 rounded-lg transition-colors disabled:opacity-50 shrink-0 cursor-pointer"
            >
              {isPending ? "در حال ذخیره..." : "افزودن"}
            </button>
          </div>
        </div>

        {/* ─── خطای سرور ─── */}
        {serverError && (
          <div className="bg-danger/5 border border-danger/20 text-danger text-sm rounded-lg px-4 py-3 mb-4">
            {serverError}
          </div>
        )}

        {/* ─── لیست روش‌های سفارشی ─── */}
        {methods.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {methods.map((method) => (
              <div
                key={method.id}
                className={`bg-white rounded-xl border shadow-sm p-4 transition-colors ${
                  !method.isActive
                    ? "border-slate-200/50 opacity-60"
                    : "border-slate-200/80"
                }`}
              >
                {editingId === method.id ? (
                  /* ─── حالت ویرایش ─── */
                  <div className="space-y-3">
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className={inputCls}
                      maxLength={50}
                      autoFocus
                    />
                    <label className="flex items-center gap-2 text-sm cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editActive}
                        onChange={(e) => setEditActive(e.target.checked)}
                        className="w-4 h-4 rounded border-slate-300 text-primary focus:ring-primary/20"
                      />
                      <span className="text-muted">فعال</span>
                    </label>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={handleUpdate}
                        disabled={isPending || !editName.trim()}
                        className="px-3 py-1.5 text-xs font-medium text-white bg-primary hover:bg-primary/90 rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
                      >
                        ذخیره
                      </button>
                      <button
                        type="button"
                        onClick={cancelEdit}
                        className="px-3 py-1.5 text-xs text-muted hover:text-foreground border border-slate-200 rounded-lg transition-colors cursor-pointer"
                      >
                        انصراف
                      </button>
                    </div>
                  </div>
                ) : (
                  /* ─── حالت نمایش ─── */
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                          method.isActive
                            ? "bg-primary/10"
                            : "bg-slate-100"
                        }`}
                      >
                        <svg
                          width="18"
                          height="18"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className={
                            method.isActive
                              ? "text-primary"
                              : "text-slate-400"
                          }
                        >
                          <rect x="1" y="4" width="22" height="16" rx="2" ry="2" />
                          <line x1="1" y1="10" x2="23" y2="10" />
                        </svg>
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">
                          {method.name}
                        </p>
                        {!method.isActive && (
                          <p className="text-[10px] text-slate-400">غیرفعال</p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEdit(method)}
                        className="p-1.5 text-slate-400 hover:text-primary hover:bg-primary/5 rounded-lg transition-colors cursor-pointer"
                        title="ویرایش"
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
                          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                          <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                        </svg>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(method.id)}
                        className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                        title="حذف"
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
                          <polyline points="3 6 5 6 21 6" />
                          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                        </svg>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm">
            <div className="p-10 text-center">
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
                  <rect x="1" y="4" width="22" height="16" rx="2" ry="2" />
                  <line x1="1" y1="10" x2="23" y2="10" />
                </svg>
              </div>
              <p className="text-sm font-medium text-foreground">
                هنوز روش پرداخت سفارشی نساخته‌اید.
              </p>
              <p className="text-xs text-muted mt-1.5 leading-relaxed max-w-sm mx-auto">
                برای ثبت هزینه‌ها با روش‌های دلخواه، می‌توانید روش پرداخت جدید
                ایجاد کنید.
              </p>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}