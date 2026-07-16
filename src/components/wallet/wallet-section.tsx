"use client";

import { useState, useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { formatToman } from "@/lib/utils";
import {
  walletSourceSchema,
  type WalletSourceFormValues,
} from "@/lib/validations/wallet-schema";
import {
  createWalletSource,
  updateWalletSource,
  deleteWalletSource,
} from "@/lib/actions/wallet-actions";
import type { WalletSourceItem } from "@/lib/queries/wallet-queries";

/* ═══════════════════ نوع‌ها ═══════════════════ */

interface WalletSectionProps {
  sources: WalletSourceItem[];
  totalBalance: number;
}

const inputCls =
  "w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors";

/* ═══════════════════ کامپوننت اصلی ═══════════════════ */

export default function WalletSection({
  sources: initialSources,
  totalBalance: initialTotalBalance,
}: WalletSectionProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  /* وضعیت‌ها — با props سینک می‌شوند تا بعد از router.refresh داده جدید نمایش داده شود */
  const [sources, setSources] = useState(initialSources);
  const [totalBalance, setTotalBalance] = useState(initialTotalBalance);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  /* سینک state با props بعد از هر router.refresh() */
  useEffect(() => {
    setSources(initialSources);
    setTotalBalance(initialTotalBalance);
  }, [initialSources, initialTotalBalance]);

  /* فرم ایجاد */
  const {
    register: registerCreate,
    handleSubmit: handleCreateSubmit,
    reset: resetCreate,
    formState: { errors: createErrors },
  } = useForm<WalletSourceFormValues>({
    resolver: zodResolver(walletSourceSchema),
    defaultValues: { name: "", balance: 0, description: "" },
  });

  /* فرم ویرایش */
  const {
    register: registerEdit,
    handleSubmit: handleEditSubmit,
    setValue: setEditValue,
    reset: resetEdit,
    formState: { errors: editErrors },
  } = useForm<WalletSourceFormValues>({
    resolver: zodResolver(walletSourceSchema),
  });

  /* ─── ایجاد منبع جدید ─── */
  function onCreate(values: WalletSourceFormValues) {
    setServerError(null);
    startTransition(async () => {
      const result = await createWalletSource(values);
      if ("error" in result && result.error) {
        setServerError(result.error);
      } else {
        resetCreate();
        setShowForm(false);
        router.refresh();
      }
    });
  }

  /* ─── شروع ویرایش ─── */
  function startEdit(source: WalletSourceItem) {
    setEditingId(source.id);
    setServerError(null);
    setEditValue("name", source.name);
    setEditValue("balance", source.balance);
    setEditValue("description", source.description ?? "");
  }

  /* ─── ذخیره ویرایش ─── */
  function onEdit(values: WalletSourceFormValues) {
    if (!editingId) return;
    setServerError(null);
    startTransition(async () => {
      const result = await updateWalletSource(editingId, values);
      if ("error" in result && result.error) {
        setServerError(result.error);
      } else {
        setEditingId(null);
        resetEdit();
        router.refresh();
      }
    });
  }

  /* ─── انصراف ویرایش ─── */
  function cancelEdit() {
    setEditingId(null);
    resetEdit();
    setServerError(null);
  }

  /* ─── حذف ─── */
  function onDelete(id: string) {
    setServerError(null);
    startTransition(async () => {
      const result = await deleteWalletSource(id);
      if ("error" in result && result.error) {
        setServerError(result.error);
      } else {
        setDeleteConfirmId(null);
        router.refresh();
      }
    });
  }

  /* منبع در حال ویرایش */
  const editingSource = sources.find((s) => s.id === editingId);

  return (
    <div className="space-y-5">
      {/* ─── کارت موجودی کل ─── */}
      <div className="bg-gradient-to-bl from-emerald-500 to-emerald-700 rounded-2xl p-6 text-white shadow-lg">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-emerald-100 text-sm font-medium">موجودی کل کیف پول</p>
            <p className="text-3xl font-bold mt-2">
              {formatToman(totalBalance)}
            </p>
          </div>
          <div className="w-14 h-14 bg-white/15 rounded-2xl flex items-center justify-center">
            <svg
              width="28"
              height="28"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="2" y="5" width="20" height="14" rx="2" />
              <path d="M2 10h20" />
            </svg>
          </div>
        </div>
      </div>

      {/* ─── خطای سرور ─── */}
      {serverError && (
        <div className="bg-danger/5 border border-danger/20 text-danger text-sm rounded-lg px-4 py-3">
          {serverError}
          <button
            type="button"
            onClick={() => setServerError(null)}
            className="float-left text-danger/70 hover:text-danger cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* ─── دکمه افزودن ─── */}
      {!showForm && (
        <button
          type="button"
          onClick={() => {
            setShowForm(true);
            setServerError(null);
          }}
          className="w-full py-3 text-sm font-medium text-primary border-2 border-dashed border-primary/30 rounded-xl hover:bg-primary/5 transition-colors cursor-pointer"
        >
          + افزودن منبع مالی
        </button>
      )}

      {/* ─── فرم ایجاد ─── */}
      {showForm && (
        <form
          onSubmit={handleCreateSubmit(onCreate)}
          className="bg-white rounded-xl border border-slate-200/80 p-5 space-y-4"
        >
          <h3 className="text-sm font-semibold text-foreground">منبع مالی جدید</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">
                نام <span className="text-danger">*</span>
              </label>
              <input
                type="text"
                placeholder="مثلاً حساب بانکی ملت"
                maxLength={50}
                className={`${inputCls} ${createErrors.name ? "border-danger" : ""}`}
                {...registerCreate("name")}
              />
              {createErrors.name && (
                <p className="text-xs text-danger mt-1">{createErrors.name.message}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">
                موجودی اولیه (تومان)
              </label>
              <input
                type="number"
                step="1"
                min="0"
                placeholder="۰"
                className={`${inputCls} ${createErrors.balance ? "border-danger" : ""}`}
                {...registerCreate("balance")}
              />
              {createErrors.balance && (
                <p className="text-xs text-danger mt-1">{createErrors.balance.message}</p>
              )}
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">
              توضیحات
            </label>
            <input
              type="text"
              placeholder="توضیح کوتاه (اختیاری)"
              maxLength={200}
              className={inputCls}
              {...registerCreate("description")}
            />
            {createErrors.description && (
              <p className="text-xs text-danger mt-1">{createErrors.description.message}</p>
            )}
          </div>
          <div className="flex items-center gap-2 pt-1">
            <button
              type="submit"
              disabled={isPending}
              className="px-5 py-2 text-sm font-medium text-white bg-primary hover:bg-primary/90 rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
            >
              {isPending ? "در حال ذخیره..." : "ایجاد"}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                resetCreate();
                setServerError(null);
              }}
              className="px-4 py-2 text-sm text-muted hover:text-foreground border border-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              انصراف
            </button>
          </div>
        </form>
      )}

      {/* ─── لیست منابع مالی ─── */}
      {sources.length === 0 && !showForm && (
        <div className="text-center py-10">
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
              <rect x="2" y="5" width="20" height="14" rx="2" />
              <path d="M2 10h20" />
            </svg>
          </div>
          <p className="text-muted text-sm">هنوز منبع مالی‌ای ایجاد نکرده‌اید</p>
        </div>
      )}

      <div className="space-y-3">
        {sources.map((source) => (
          <div
            key={source.id}
            className={`bg-white rounded-xl border border-slate-200/80 p-4 transition-shadow hover:shadow-sm ${
              !source.isActive ? "opacity-60" : ""
            }`}
          >
            {/* ─── حالت نمایش ─── */}
            {editingId !== source.id && (
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm font-semibold text-foreground truncate">
                      {source.name}
                    </h3>
                    {source.isActive ? (
                      <span className="inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/50">
                        فعال
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-full bg-slate-100 text-slate-500 border border-slate-200/50">
                        غیرفعال
                      </span>
                    )}
                  </div>
                  {source.description && (
                    <p className="text-xs text-muted mt-1 truncate">
                      {source.description}
                    </p>
                  )}
                  <p className="text-lg font-bold text-foreground mt-2">
                    {formatToman(source.balance)}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {deleteConfirmId === source.id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onDelete(source.id)}
                        disabled={isPending}
                        className="px-3 py-1.5 text-xs font-medium text-white bg-danger hover:bg-danger/90 rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
                      >
                        {isPending ? "..." : "تأیید حذف"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteConfirmId(null)}
                        className="px-3 py-1.5 text-xs text-muted border border-slate-200 rounded-lg hover:text-foreground transition-colors cursor-pointer"
                      >
                        لغو
                      </button>
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => startEdit(source)}
                        className="p-2 text-muted hover:text-foreground hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                        title="ویرایش"
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                        </svg>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteConfirmId(source.id);
                          setServerError(null);
                        }}
                        className="p-2 text-muted hover:text-danger hover:bg-danger/5 rounded-lg transition-colors cursor-pointer"
                        title="حذف"
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M3 6h18" />
                          <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                          <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                        </svg>
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* ─── حالت ویرایش ─── */}
            {editingId === source.id && editingSource && (
              <form
                onSubmit={handleEditSubmit(onEdit)}
                className="space-y-4"
              >
                <h3 className="text-sm font-semibold text-foreground">
                  ویرایش: {editingSource.name}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">
                      نام <span className="text-danger">*</span>
                    </label>
                    <input
                      type="text"
                      maxLength={50}
                      className={`${inputCls} ${editErrors.name ? "border-danger" : ""}`}
                      {...registerEdit("name")}
                    />
                    {editErrors.name && (
                      <p className="text-xs text-danger mt-1">{editErrors.name.message}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">
                      موجودی (تومان)
                    </label>
                    <input
                      type="number"
                      step="1"
                      min="0"
                      className={`${inputCls} ${editErrors.balance ? "border-danger" : ""}`}
                      {...registerEdit("balance")}
                    />
                    {editErrors.balance && (
                      <p className="text-xs text-danger mt-1">{editErrors.balance.message}</p>
                    )}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    توضیحات
                  </label>
                  <input
                    type="text"
                    maxLength={200}
                    className={inputCls}
                    {...registerEdit("description")}
                  />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={isPending}
                    className="px-5 py-2 text-sm font-medium text-white bg-primary hover:bg-primary/90 rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {isPending ? "در حال ذخیره..." : "ذخیره"}
                  </button>
                  <button
                    type="button"
                    onClick={cancelEdit}
                    className="px-4 py-2 text-sm text-muted hover:text-foreground border border-slate-200 rounded-lg transition-colors cursor-pointer"
                  >
                    انصراف
                  </button>
                </div>
              </form>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}