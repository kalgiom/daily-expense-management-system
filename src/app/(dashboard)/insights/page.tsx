export default function InsightsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">تحلیل مصرف</h1>
        <p className="text-muted mt-1">
          تحلیل الگوهای هزینه و ارائه پیشنهادات بهینه‌سازی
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
              <line x1="18" y1="20" x2="18" y2="10" />
              <line x1="12" y1="20" x2="12" y2="4" />
              <line x1="6" y1="20" x2="6" y2="14" />
            </svg>
          </div>
          <p className="text-muted text-sm">این بخش هنوز آماده نیست.</p>
          <p className="text-slate-400 text-xs mt-1">
            در فازهای بعدی، نمودارها و تحلیل‌های هوشمند مصرف اضافه خواهند شد.
          </p>
        </div>
      </div>
    </div>
  );
}