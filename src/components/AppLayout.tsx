"use client";

import { useEffect, useState } from "react";
import Sidebar from "@/components/Sidebar";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Mobile top bar */}
      <header className="lg:hidden sticky top-0 z-40 flex items-center gap-3 bg-slate-900 text-white px-4 py-3 shadow">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="p-2 rounded-lg hover:bg-slate-800"
          aria-label="فتح القائمة"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        <div>
          <p className="font-bold text-emerald-400 text-sm leading-tight">نظام إدارة الأسطول</p>
          <p className="text-slate-400 text-xs">ERP عربي</p>
        </div>
      </header>

      {/* Mobile overlay */}
      {open && (
        <button
          type="button"
          className="lg:hidden fixed inset-0 z-40 bg-black/50"
          aria-label="إغلاق القائمة"
          onClick={() => setOpen(false)}
        />
      )}

      <div className="flex min-h-[calc(100vh-56px)] lg:min-h-screen">
        <Sidebar open={open} onClose={() => setOpen(false)} />
        <main className="flex-1 w-full min-w-0 overflow-x-hidden">
          <div className="p-4 sm:p-6 max-w-7xl mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
}
