"use client";

import Link from "next/link";
import { signOut } from "@/lib/auth-client";

interface HeaderProps {
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
  onMenuToggle: () => void;
}

export default function Header({ user, onMenuToggle }: HeaderProps) {
  async function handleSignOut() {
    await signOut();
    window.location.href = "/login";
  }

  return (
    <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 lg:px-8 shrink-0 sticky top-0 z-30">
      {/* سمت راست */}
      <div className="flex items-center gap-3">
        {/* دکمه منو — همیشه نمایش داده شود */}
        <button
          onClick={onMenuToggle}
          className="p-2 rounded-lg text-muted hover:bg-slate-100 hover:text-foreground transition-colors cursor-pointer"
          aria-label="باز کردن منو"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>

        <span className="text-sm text-muted">
          سامانه ثبت هزینه‌های روزانه
        </span>
      </div>

      {/* سمت چپ — اطلاعات کاربر */}
      <div className="flex items-center gap-3">
        {/* آواتار + نام — لینک به پروفایل */}
        <Link
          href="/profile"
          className="flex items-center gap-2.5 rounded-lg hover:bg-slate-50 px-1.5 py-1 -mx-1.5 transition-colors cursor-pointer"
        >
          <div className="w-9 h-9 bg-primary/10 rounded-full flex items-center justify-center">
            <span className="text-primary font-bold text-sm">
              {user.name?.charAt(0) ?? "?"}
            </span>
          </div>
          <div className="hidden sm:block">
            <p className="text-sm font-medium text-foreground leading-tight">
              {user.name}
            </p>
            <p className="text-xs text-muted" dir="ltr">
              {user.email}
            </p>
          </div>
        </Link>

        {/* جداکننده */}
        <div className="w-px h-8 bg-slate-200 hidden sm:block" />

        {/* دکمه خروج */}
        <button
          onClick={handleSignOut}
          className="text-sm text-danger border border-danger/30 bg-danger/5 hover:bg-danger hover:text-white hover:border-danger rounded-lg px-3 py-2 cursor-pointer transition-all duration-200 active:scale-95 whitespace-nowrap"
        >
          خروج
        </button>
      </div>
    </header>
  );
}