import { NextRequest, NextResponse } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

// مسیرهای احراز هویت — کاربر واردشده نباید این صفحات را ببیند
const AUTH_PAGES = ["/login", "/register"];

// پیشوندهای مسیرهای محافظت‌شده — کاربر باید وارد شده باشد
const PROTECTED_PREFIX = [
  "/dashboard",
  "/expenses",
  "/categories",
  "/reports",
  "/insights",
  "/tips",
  "/profile",
  "/admin",
];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const sessionCookie =
  request.cookies.get("expense-tracker.session_token")?.value ??
  request.cookies.get("__Secure-expense-tracker.session_token")?.value;

  const isAuthPage = AUTH_PAGES.some((p) => pathname.startsWith(p));
  const isProtected = PROTECTED_PREFIX.some((p) => pathname.startsWith(p));

  // کاربر وارد نشده و مسیر محافظت‌شده است → ریدایرکت به ورود
  if (!sessionCookie && isProtected) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // کاربر وارد شده و در صفحه ورود/ثبت‌نام است → ریدایرکت به داشبورد
  if (sessionCookie && isAuthPage) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  // افزودن هدرهای امنیتی برای همه پاسخ‌ها
  const response = NextResponse.next();

  // جلوگیری از clickjacking
  response.headers.set("X-Frame-Options", "DENY");

  // جلوگیری از MIME sniffing
  response.headers.set("X-Content-Type-Options", "nosniff");

  // فعال‌سازی XSS Protection
  response.headers.set("X-XSS-Protection", "1; mode=block");

  // Referrer Policy
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");

  return response;
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/expenses/:path*",
    "/categories/:path*",
    "/reports/:path*",
    "/insights/:path*",
    "/tips/:path*",
    "/profile/:path*",
    "/admin/:path*",
    "/login",
    "/register",
  ],
};
