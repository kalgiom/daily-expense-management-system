"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { signUp } from "@/lib/auth-client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

/* ─── اعتبارسنجی ─── */
const registerSchema = z
  .object({
    name: z
      .string()
      .min(2, "نام باید حداقل ۲ کاراکتر باشد")
      .max(60, "نام نمی‌تواند بیشتر از ۶۰ کاراکتر باشد"),
    email: z
      .string()
      .min(1, "ایمیل را وارد کنید")
      .email("فرمت ایمیل معتبر نیست"),
    password: z
      .string()
      .min(8, "رمز عبور باید حداقل ۸ کاراکتر باشد")
      .max(128, "رمز عبور نمی‌تواند بیشتر از ۱۲۸ کاراکتر باشد"),
    confirmPassword: z.string().min(1, "تکرار رمز عبور را وارد کنید"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "رمز عبور و تکرار آن یکسان نیستند",
    path: ["confirmPassword"],
  });

type RegisterForm = z.infer<typeof registerSchema>;

/* ─── نقشه خطاهای سرور ─── */
function getErrorMessage(code: string | undefined): string {
  switch (code) {
    case "USER_ALREADY_EXISTS":
      return "این ایمیل قبلاً ثبت شده است. اگر حساب دارید وارد شوید.";
    case "VALIDATION_ERROR":
      return "اطلاعات وارد شده معتبر نیست. لطفاً فرم را بررسی کنید.";
    default:
      return "خطایی در ثبت‌نام رخ داد. لطفاً دوباره تلاش کنید.";
  }
}

/* ─── کامپوننت دکمه نمایش/مخفی رمز ─── */
function PasswordToggle({
  visible,
  onClick,
}: {
  visible: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="absolute left-3 top-1/2 -translate-y-1/2 text-muted hover:text-foreground transition-colors"
      tabIndex={-1}
      aria-label={visible ? "مخفی کردن رمز عبور" : "نمایش رمز عبور"}
    >
      {visible ? (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
          <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
          <line x1="1" y1="1" x2="23" y2="23" />
        </svg>
      ) : (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      )}
    </button>
  );
}

/* ═══════════════════ صفحه اصلی ═══════════════════ */
export default function RegisterPage() {
  const router = useRouter();
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
  });

  async function onSubmit(data: RegisterForm) {
    setServerError("");
    setLoading(true);

    try {
      const result = await signUp.email({
        name: data.name,
        email: data.email,
        password: data.password,
      });

      if (result.error) {
        setServerError(getErrorMessage(result.error.code));
        return;
      }

      // با تنظیم autoSignIn: true در auth.ts، کاربر بعد از ثبت‌نام
      // به‌صورت خودکار وارد می‌شود.
      router.push("/dashboard");
    } catch {
      setServerError("خطا در ارتباط با سرور. اتصال اینترنت خود را بررسی کنید.");
    } finally {
      setLoading(false);
    }
  }

  /* استایل مشترک فیلدها */
  const fieldClass = (hasError: boolean) =>
    `w-full px-4 py-3 text-base rounded-lg border outline-none transition-colors ${
      hasError
        ? "border-danger focus:ring-2 focus:ring-danger/20 focus:border-danger"
        : "border-slate-300 focus:ring-2 focus:ring-primary/20 focus:border-primary"
    }`;

  return (
    <div>
      {/* عنوان فرم */}
      <h2 className="text-2xl font-bold text-center mb-1">ثبت‌نام در سامانه</h2>
      <p className="text-muted text-center mb-7">
        اطلاعات خود را وارد کنید
      </p>

      {/* پیام خطای سرور */}
      {serverError && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-5 text-sm leading-relaxed">
          {serverError}
        </div>
      )}

      {/* فرم */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
        {/* نام و نام خانوادگی */}
        <div>
          <label
            htmlFor="name"
            className="block text-sm font-medium text-foreground mb-1.5"
          >
            نام و نام خانوادگی
          </label>
          <input
            id="name"
            type="text"
            autoComplete="name"
            placeholder="مثلاً: علی محمدی"
            className={fieldClass(!!errors.name)}
            {...register("name")}
          />
          {errors.name && (
            <p className="text-danger text-xs mt-1.5">{errors.name.message}</p>
          )}
        </div>

        {/* ایمیل */}
        <div>
          <label
            htmlFor="email"
            className="block text-sm font-medium text-foreground mb-1.5"
          >
            ایمیل
          </label>
          <input
            id="email"
            type="email"
            dir="ltr"
            autoComplete="email"
            placeholder="example@email.com"
            className={`${fieldClass(!!errors.email)} text-left placeholder:text-slate-400`}
            {...register("email")}
          />
          {errors.email && (
            <p className="text-danger text-xs mt-1.5">{errors.email.message}</p>
          )}
        </div>

        {/* رمز عبور */}
        <div>
          <label
            htmlFor="password"
            className="block text-sm font-medium text-foreground mb-1.5"
          >
            رمز عبور
          </label>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="حداقل ۸ کاراکتر"
              className={fieldClass(!!errors.password)}
              {...register("password")}
            />
            <PasswordToggle
              visible={showPassword}
              onClick={() => setShowPassword((v) => !v)}
            />
          </div>
          {errors.password && (
            <p className="text-danger text-xs mt-1.5">{errors.password.message}</p>
          )}
        </div>

        {/* تکرار رمز عبور */}
        <div>
          <label
            htmlFor="confirmPassword"
            className="block text-sm font-medium text-foreground mb-1.5"
          >
            تکرار رمز عبور
          </label>
          <div className="relative">
            <input
              id="confirmPassword"
              type={showConfirm ? "text" : "password"}
              autoComplete="new-password"
              placeholder="رمز عبور را مجدداً وارد کنید"
              className={fieldClass(!!errors.confirmPassword)}
              {...register("confirmPassword")}
            />
            <PasswordToggle
              visible={showConfirm}
              onClick={() => setShowConfirm((v) => !v)}
            />
          </div>
          {errors.confirmPassword && (
            <p className="text-danger text-xs mt-1.5">
              {errors.confirmPassword.message}
            </p>
          )}
        </div>

        {/* دکمه ثبت‌نام */}
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-primary text-primary-foreground py-3 text-base rounded-lg font-medium hover:bg-primary/90 active:scale-[0.98] transition-all disabled:opacity-60 disabled:cursor-not-allowed disabled:active:scale-100"
        >
          {loading ? (
            <span className="inline-flex items-center gap-2">
              <svg
                className="animate-spin h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                />
              </svg>
              در حال ثبت‌نام…
            </span>
          ) : (
            "ثبت‌نام"
          )}
        </button>
      </form>

      {/* لینک ورود */}
      <p className="text-center text-muted mt-7">
        حساب کاربری دارید؟{" "}
        <Link
          href="/login"
          className="text-primary font-medium hover:underline underline-offset-2"
        >
          وارد شوید
        </Link>
      </p>
    </div>
  );
}