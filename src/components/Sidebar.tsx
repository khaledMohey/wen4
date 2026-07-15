"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { href: "/", label: "الرئيسية", icon: "🏠" },
  { href: "/vehicles", label: "العربيات", icon: "🚗" },
  { href: "/companies", label: "الشركات", icon: "🏢" },
  { href: "/monthly-expenses", label: "المصاريف الشهرية", icon: "📊" },
  { href: "/employees", label: "الموظفين", icon: "👥" },
];

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export default function Sidebar({ open, onClose }: SidebarProps) {
  const pathname = usePathname();

  return (
    <aside
      className={`fixed lg:sticky top-0 right-0 z-50 h-full lg:h-screen w-72 max-w-[85vw] bg-slate-900 text-white flex flex-col shrink-0 transition-transform duration-300 lg:translate-x-0 ${
        open ? "translate-x-0" : "translate-x-full lg:translate-x-0"
      }`}
    >
      <div className="p-5 border-b border-slate-700 flex items-start justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-emerald-400">نظام إدارة الأسطول</h1>
          <p className="text-slate-400 text-sm mt-1">ERP عربي</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="lg:hidden p-2 rounded-lg hover:bg-slate-800 text-slate-300"
          aria-label="إغلاق القائمة"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const active =
            pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onClose}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                active
                  ? "bg-emerald-600 text-white"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              }`}
            >
              <span className="text-lg">{item.icon}</span>
              <span className="font-medium">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-700 text-slate-500 text-xs text-center">
        © 2026 نظام ERP
      </div>
    </aside>
  );
}
