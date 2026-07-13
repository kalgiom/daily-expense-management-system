export default function TipsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">تجربیات کاربران</h1>
        <p className="text-muted mt-1">
          نکات و تجربیات کاربران برای مدیریت بهتر هزینه‌ها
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
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
          </div>
          <p className="text-muted text-sm">این بخش هنوز آماده نیست.</p>
          <p className="text-slate-400 text-xs mt-1">
            در فازهای بعدی، امکان مشاهده و ثبت تجربیات اضافه خواهد شد.
          </p>
        </div>
      </div>
    </div>
  );
}