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

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-64 bg-slate-900 text-white min-h-screen flex flex-col shrink-0">
      <div className="p-6 border-b border-slate-700">
        <h1 className="text-xl font-bold text-emerald-400">نظام إدارة الأسطول</h1>
        <p className="text-slate-400 text-sm mt-1">ERP عربي</p>
      </div>
      <nav className="flex-1 p-4 space-y-1">
        {navItems.map((item) => {
          const active = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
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
