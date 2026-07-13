export default function ReportsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">گزارش‌ها</h1>
        <p className="text-muted mt-1">
          گزارش‌های مالی و خلاصه هزینه‌های شما
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm">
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
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
            </svg>
          </div>
          <p className="text-muted text-sm">این بخش هنوز آماده نیست.</p>
          <p className="text-slate-400 text-xs mt-1">
            در فازهای بعدی، گزارش‌های مالی به‌صورت نموداری نمایش داده خواهند شد.
          </p>
        </div>
      </div>
    </div>
  );
}