export default function ProfilePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">پروفایل</h1>
        <p className="text-muted mt-1">
          مدیریت اطلاعات حساب کاربری شما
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
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
          </div>
          <p className="text-muted text-sm">این بخش هنوز آماده نیست.</p>
          <p className="text-slate-400 text-xs mt-1">
            در فازهای بعدی، امکان ویرایش پروفایل و تغییر رمز عبور اضافه خواهد شد.
          </p>
        </div>
      </div>
    </div>
  );
}