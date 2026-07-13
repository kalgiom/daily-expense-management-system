/* اسکلتون لودینگ — هم برای expenses/page و فیلترها استفاده می‌شود */

export default function ExpensesLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      {/* هدر */}
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-7 bg-slate-200 rounded-lg w-44" />
          <div className="h-4 bg-slate-200 rounded w-64" />
        </div>
        <div className="h-10 bg-slate-200 rounded-lg w-32" />
      </div>

      {/* فیلترها */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i}>
              <div className="h-3 bg-slate-200 rounded w-16 mb-1.5" />
              <div className="h-10 bg-slate-200 rounded-lg" />
            </div>
          ))}
        </div>
      </div>

      {/* جدول */}
      <div className="bg-white rounded-2xl border border-slate-200/80">
        <div className="p-5 space-y-4">
          <div className="flex gap-4">
            <div className="h-4 bg-slate-200 rounded w-6" />
            <div className="h-4 bg-slate-200 rounded flex-1" />
            <div className="h-4 bg-slate-200 rounded w-24" />
            <div className="h-4 bg-slate-200 rounded w-28" />
            <div className="h-4 bg-slate-200 rounded w-20" />
            <div className="h-4 bg-slate-200 rounded w-16" />
          </div>
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex gap-4">
              <div className="h-4 bg-slate-100 rounded w-6" />
              <div className="h-4 bg-slate-100 rounded flex-1" />
              <div className="h-4 bg-slate-100 rounded w-24" />
              <div className="h-4 bg-slate-100 rounded w-28" />
              <div className="h-4 bg-slate-100 rounded w-20" />
              <div className="h-4 bg-slate-100 rounded w-16" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}