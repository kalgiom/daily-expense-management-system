import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { db } from "@/lib/db";
import { getApprovedTips, getApprovedTipsCount, getPendingTips, getPendingTipsCount } from "@/lib/queries/tip-queries";
import TipForm from "@/components/tips/tip-form";
import TipList from "@/components/tips/tip-list";
import TipModeration from "@/components/tips/tip-moderation";

const PAGE_SIZE = 10;

export default async function TipsPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  const userId = session?.user.id;

  const [tips, total] = await Promise.all([
    getApprovedTips(PAGE_SIZE, 0),
    getApprovedTipsCount(),
  ]);

  const serializedTips = tips.map((t) => ({
    id: t.id,
    content: t.content,
    createdAt: t.createdAt.toISOString(),
  }));

  /* بررسی نقش ادمین برای نمایش پنل مدیریت */
  let isAdmin = false;
  let pendingTips: Array<{ id: string; content: string; createdAt: string; userName: string | null }> = [];
  let pendingCount = 0;

  if (userId) {
    const user = await db.user.findUnique({
      where: { id: userId },
      select: { role: true },
    });
    isAdmin = user?.role === "admin";

    if (isAdmin) {
      const [pending, count] = await Promise.all([
        getPendingTips(20, 0),
        getPendingTipsCount(),
      ]);
      pendingTips = pending.map((t) => ({
        id: t.id,
        content: t.content,
        createdAt: t.createdAt.toISOString(),
        userName: t.userName,
      }));
      pendingCount = count;
    }
  }

  return (
    <div className="space-y-6">
      {/* عنوان صفحه */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">
          تجربیات کاربران
        </h1>
        <p className="text-muted mt-1">
          نکات و تجربیات کاربران برای مدیریت بهتر هزینه‌ها — کاملاً ناشناس
        </p>
      </div>

      {/* ─── پنل مدیریت ادمین ─── */}
      {isAdmin && (
        <section className="bg-amber-50/40 border border-amber-200/50 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="text-amber-600"
                >
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                </svg>
              </div>
              <div>
                <h2 className="text-base font-semibold text-foreground">
                  مدیریت تجربیات
                </h2>
                <p className="text-xs text-muted">
                  بررسی و تأیید/رد تجربیات ارسالی کاربران
                </p>
              </div>
            </div>
            {pendingCount > 0 && (
              <span className="inline-flex items-center px-2.5 py-1 text-xs font-bold rounded-full bg-amber-500 text-white">
                {new Intl.NumberFormat("fa-IR").format(pendingCount)} در انتظار
              </span>
            )}
          </div>
          <TipModeration pendingTips={pendingTips} />
        </section>
      )}

      {/* فرم ثبت تجربه */}
      {userId && <TipForm />}

      {/* لیست تجربیات تأییدشده */}
      <div>
        <h2 className="text-base font-semibold text-foreground mb-3">
          تجربیات ثبت‌شده
          {total > 0 && (
            <span className="text-sm font-normal text-slate-400 mr-2">
              ({new Intl.NumberFormat("fa-IR").format(total)} تجربه)
            </span>
          )}
        </h2>
        <TipList initialTips={serializedTips} total={total} />
      </div>
    </div>
  );
}