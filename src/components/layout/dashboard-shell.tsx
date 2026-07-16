"use client";

import { useState, useCallback, useEffect } from "react";
import Sidebar from "./sidebar";
import Header from "./header";

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
}

export default function DashboardShell({
  user,
  children,
}: {
  user: User;
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const closeSidebar = useCallback(() => setSidebarOpen(false), []);
  const toggleSidebar = useCallback(() => setSidebarOpen((v) => !v), []);

  /* بستن سایدبار با کلید Escape */
  useEffect(() => {
    if (!sidebarOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setSidebarOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sidebarOpen]);

  return (
    <div className="h-screen overflow-hidden bg-background flex">
      {/* ─── اورلی سایدبار (کشویی) ─── */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 sidebar-overlay-enter">
          {/* پس‌زمینه تاریک */}
          <div
            className="absolute inset-0 bg-black/40 sidebar-backdrop-enter"
            onClick={closeSidebar}
          />
          {/* پنل سایدبار — از راست وارد می‌شود */}
          <div className="absolute inset-y-0 right-0 w-72 sidebar-panel-enter">
            <Sidebar onClose={closeSidebar} />
          </div>
        </div>
      )}

      {/* ─── بخش اصلی ─── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header user={user} onMenuToggle={toggleSidebar} />
        <main className="flex-1 overflow-y-auto p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}