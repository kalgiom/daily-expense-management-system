import { NextRequest, NextResponse } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

// نکته مهم: این فایل فقط یک لایه UX برای ریدایرکت سریع است، نه لایه امنیتی.
// proxy فقط وجود کوکی نشست را بررسی می‌کند
// بررسی واقعی هویت و نقش کاربر باید در هر Server Action و Route Handler
// به‌صورت جداگانه از طریق auth.api.getSession() انجام شود.

const AUTH_PAGES = ["/login", "/register"];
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
  const sessionCookie = getSessionCookie(request);

  const isAuthPage = AUTH_PAGES.some((p) => pathname.startsWith(p));
  const isProtected = PROTECTED_PREFIX.some((p) => pathname.startsWith(p));

  if (!sessionCookie && isProtected) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (sessionCookie && isAuthPage) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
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