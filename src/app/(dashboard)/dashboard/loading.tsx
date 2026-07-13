/* ─── اسکلتون لودینگ داشبورد ─── */
/* Next.js هنگام رندر سروری این کامپوننت را به‌صورت خودکار نشان می‌دهد. */

export default function DashboardLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      {/* خوش‌آمدگویی */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 lg:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-3">
            <div className="h-7 bg-slate-200 rounded-lg w-44" />
            <div className="h-4 bg-slate-200 rounded w-80" />
          </div>
          <div className="h-10 bg-slate-200 rounded-xl w-44 shrink-0" />
        </div>
      </div>

      {/* کارت‌های آمار */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="bg-white rounded-2xl border border-slate-200/80 p-5"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="h-4 bg-slate-200 rounded w-24" />
              <div className="w-11 h-11 bg-slate-200 rounded-xl" />
            </div>
            <div className="h-7 bg-slate-200 rounded w-20 mb-2" />
            <div className="h-3 bg-slate-200 rounded w-32" />
          </div>
        ))}
      </div>

      {/* آخرین تراکنش‌ها */}
      <div className="bg-white rounded-2xl border border-slate-200/80">
        <div className="px-6 py-4 border-b border-slate-100">
          <div className="h-5 bg-slate-200 rounded w-32" />
        </div>
        <div className="p-6 space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4">
              <div className="h-4 bg-slate-200 rounded w-6" />
              <div className="h-4 bg-slate-200 rounded flex-1" />
              <div className="h-4 bg-slate-200 rounded w-24" />
              <div className="h-4 bg-slate-200 rounded w-28" />
              <div className="h-4 bg-slate-200 rounded w-20" />
            </div>
          ))}
        </div>
      </div>

      {/* تحلیل دسته‌بندی‌ها */}
      <div className="bg-white rounded-2xl border border-slate-200/80">
        <div className="px-6 py-4 border-b border-slate-100 space-y-2">
          <div className="h-5 bg-slate-200 rounded w-36" />
          <div className="h-3 bg-slate-200 rounded w-48" />
        </div>
        <div className="p-6">
          <div className="h-64 bg-slate-100 rounded-xl" />
        </div>
      </div>
    </div>
  );
}