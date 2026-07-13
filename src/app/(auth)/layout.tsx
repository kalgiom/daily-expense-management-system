export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-slate-100 to-blue-50 p-4">
      <div className="w-full max-w-lg">
        {/* هدر — نام و توضیح سامانه */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-primary/10 rounded-2xl mb-4">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="32"
              height="32"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-primary"
            >
              <line x1="12" y1="1" x2="12" y2="23" />
              <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
            </svg>
          </div>
          <h1 className="text-2xl font-extrabold text-foreground">
            سامانه ثبت هزینه‌های روزانه
          </h1>
          <p className="text-muted text-sm mt-2">
            مدیریت و تحلیل هزینه‌های شخصی
          </p>
        </div>

        {/* کارت اصلی فرم */}
        <div className="bg-white rounded-2xl shadow-xl shadow-slate-200/50 p-10 border border-slate-100">
          {children}
        </div>

        {/* پاورقی */}
        <p className="text-center text-xs text-muted mt-6">
          پروژه پایان ترم &mdash; سامانه مدیریت هزینه‌ها
        </p>
      </div>
    </div>
  );
}