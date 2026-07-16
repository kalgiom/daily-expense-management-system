import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { toJalaliDisplay } from "@/lib/jalali";
import { formatToman } from "@/lib/utils";
import { getProfileStats } from "@/lib/queries/profile-queries";
import { getWalletSources, getWalletTotalBalance } from "@/lib/queries/wallet-queries";
import WalletSection from "@/components/wallet/wallet-section";

/* ═══════════════════ صفحه پروفایل ═══════════════════ */
export default async function ProfilePage() {
  /* دریافت نشست کاربر */
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    redirect("/login");
  }

  const userId = session.user.id;
  const userName = session.user.name ?? "کاربر";
  const userEmail = session.user.email;
  const userRole = (session.user as Record<string, unknown>).role as string ?? "user";

  /* دریافت تاریخ ثبت‌نام از دیتابیس */
  const userRecord = await db.user.findUnique({
    where: { id: userId },
    select: { createdAt: true },
  });
  const createdAt = userRecord?.createdAt ?? null;

  /* دریافت آمار مالی */
  const stats = await getProfileStats(userId);

  /* دریافت اطلاعات کیف پول */
  const [walletSources, walletTotalBalance] = await Promise.all([
    getWalletSources(userId),
    getWalletTotalBalance(userId),
  ]);

  const roleLabel = userRole === "admin" ? "مدیر" : "کاربر عادی";

  return (
    <div className="space-y-6">
      {/* ─── عنوان صفحه ─── */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">پروفایل</h1>
        <p className="text-muted mt-1">
          مدیریت اطلاعات حساب کاربری شما
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* ─── کارت اطلاعات کاربری ─── */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm">
          {/* هدر کارت */}
          <div className="px-6 py-4 border-b border-slate-100">
            <h2 className="text-base font-semibold text-foreground">اطلاعات کاربری</h2>
          </div>

          <div className="p-6">
            {/* آواتار بزرگ */}
            <div className="flex flex-col items-center text-center mb-6">
              <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mb-4">
                <span className="text-primary font-bold text-3xl">
                  {userName?.charAt(0) ?? "?"}
                </span>
              </div>
              <h3 className="text-xl font-bold text-foreground">{userName}</h3>
              <p className="text-sm text-muted mt-1" dir="ltr">{userEmail}</p>
            </div>

            {/* جزئیات */}
            <div className="space-y-3">
              {/* نقش */}
              <div className="flex items-center justify-between py-2.5 px-3 rounded-lg bg-slate-50">
                <span className="text-sm text-muted">نقش</span>
                <span className="text-sm font-medium text-foreground">
                  {roleLabel}
                </span>
              </div>

              {/* تاریخ ثبت‌نام */}
              <div className="flex items-center justify-between py-2.5 px-3 rounded-lg bg-slate-50">
                <span className="text-sm text-muted">تاریخ ثبت‌نام</span>
                <span className="text-sm font-medium text-foreground">
                  {createdAt ? toJalaliDisplay(createdAt) : "—"}
                </span>
              </div>

              {/* شناسه کاربری */}
              <div className="flex items-center justify-between py-2.5 px-3 rounded-lg bg-slate-50">
                <span className="text-sm text-muted">شناسه کاربری</span>
                <span className="text-xs font-mono text-muted" dir="ltr">
                  {userId.slice(0, 12)}…
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* ─── کارت آمار مالی ─── */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm">
          {/* هدر کارت */}
          <div className="px-6 py-4 border-b border-slate-100">
            <h2 className="text-base font-semibold text-foreground">آمار مالی</h2>
          </div>

          <div className="p-6 space-y-4">
            {/* مجموع هزینه‌ها */}
            <div className="flex items-center justify-between py-3 px-4 rounded-xl bg-blue-50/70 border border-blue-100/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="text-blue-600"
                  >
                    <line x1="12" y1="1" x2="12" y2="23" />
                    <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
                  </svg>
                </div>
                <span className="text-sm text-slate-600">مجموع هزینه‌ها</span>
              </div>
              <span className="text-sm font-bold text-blue-700">
                {formatToman(stats.totalAmount)}
              </span>
            </div>

            {/* تعداد تراکنش‌ها */}
            <div className="flex items-center justify-between py-3 px-4 rounded-xl bg-purple-50/70 border border-purple-100/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="text-purple-600"
                  >
                    <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
                  </svg>
                </div>
                <span className="text-sm text-slate-600">تعداد تراکنش‌ها</span>
              </div>
              <span className="text-sm font-bold text-purple-700">
                {new Intl.NumberFormat("fa-IR").format(stats.transactionCount)} تراکنش
              </span>
            </div>

            {/* هزینه ماه جاری */}
            <div className="flex items-center justify-between py-3 px-4 rounded-xl bg-emerald-50/70 border border-emerald-100/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="text-emerald-600"
                  >
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                    <line x1="16" y1="2" x2="16" y2="6" />
                    <line x1="8" y1="2" x2="8" y2="6" />
                    <line x1="3" y1="10" x2="21" y2="10" />
                  </svg>
                </div>
                <span className="text-sm text-slate-600">هزینه ماه جاری</span>
              </div>
              <span className="text-sm font-bold text-emerald-700">
                {formatToman(stats.monthExpenses)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ─── کارت کیف پول ─── */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="text-base font-semibold text-foreground">کیف پول</h2>
          <p className="text-xs text-muted mt-0.5">
            مدیریت منابع مالی و موجودی
          </p>
        </div>
        <div className="p-6">
          <WalletSection
            sources={walletSources}
            totalBalance={walletTotalBalance}
          />
        </div>
      </div>
    </div>
  );
}