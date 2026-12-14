"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Building2,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  UtensilsCrossed,
  Vote,
  X,
} from "lucide-react";
import { BrandMark } from "./BrandMark";
import type { UserRole } from "@/types/database";

interface AppShellProps {
  children: React.ReactNode;
  userName: string;
  userRole: UserRole;
  sppgName?: string | null;
  isDemo?: boolean;
  isPresentation?: boolean;
}

export function AppShell({
  children,
  userName,
  userRole,
  sppgName,
  isDemo = false,
  isPresentation = false,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const navItems = isDemo
    ? [
        { href: "/demo", label: "Ringkasan Demo", icon: LayoutDashboard },
      ]
    : [
        { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
        { href: "/menu", label: "Manajemen Menu", icon: UtensilsCrossed },
        { href: "/voting", label: "Periode Voting", icon: Vote },
        { href: "/hasil", label: "Hasil Voting", icon: BarChart3 },
        { href: "/laporan", label: "Laporan", icon: FileSpreadsheet },
        { href: "/pengaturan", label: "Pengaturan", icon: Settings },
        ...(userRole === "platform_admin"
          ? [{ href: "/platform", label: "Kelola SPPG", icon: Building2 }]
          : []),
      ];

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/masuk");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  async function handleExitPresentation() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/presentation/exit", { method: "POST" });
      router.push("/masuk");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:flex lg:w-68 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-slate-200">
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-100">
          <Link href={isDemo ? "/demo" : "/dashboard"} className="inline-flex items-center">
            <BrandMark />
          </Link>
        </div>

        <div className="px-4 py-4 border-b border-slate-100 bg-sky-50/70">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-sky-700">
            {userRole === "platform_admin" ? "Platform Admin" : "Admin SPPG"}
          </p>
          <p className="mt-1 text-sm font-semibold text-slate-900 truncate">
            {sppgName || "Operasional Platform"}
          </p>
          <p className="text-xs text-slate-600 truncate">{userName}</p>
        </div>

        <nav aria-label="Navigasi utama" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium min-h-[44px] transition-colors ${
                  active
                    ? "bg-sky-600 text-white shadow-sm"
                    : "text-slate-700 hover:bg-sky-50 hover:text-sky-700"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-100">
          {isDemo ? (
            <Link
              href="/masuk"
              className="btn-interactive flex items-center justify-center gap-2 w-full px-3.5 py-2.5 rounded-xl border border-sky-200 bg-sky-50 text-sky-700 text-sm font-semibold hover:bg-sky-100"
            >
              <span>Masuk Akun Produksi</span>
            </Link>
          ) : isPresentation ? (
            <button
              type="button"
              onClick={handleExitPresentation}
              disabled={loggingOut}
              className="btn-interactive flex items-center gap-2.5 w-full px-3.5 py-2.5 rounded-xl text-sm font-medium text-blue-700 hover:bg-blue-50 hover:text-blue-700"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>{loggingOut ? "Keluar..." : "Keluar"}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="btn-interactive flex items-center gap-2.5 w-full px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-rose-50 hover:text-rose-700"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>{loggingOut ? "Keluar..." : "Keluar Akun"}</span>
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-68 flex flex-col min-w-0">
        {/* Topbar Mobile & Context Header */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Buka menu navigasi"
              aria-expanded={mobileOpen}
              className="inline-flex items-center justify-center w-11 h-11 rounded-xl border border-slate-200 text-slate-700 hover:bg-sky-50"
            >
              <Menu className="w-5 h-5" />
            </button>
            <Link href={isDemo ? "/demo" : "/dashboard"}>
              <BrandMark size={30} />
            </Link>
          </div>

          <div className="hidden lg:flex items-center gap-2 text-sm text-slate-600">
            <span className="inline-block w-2 h-2 rounded-full bg-sky-500" aria-hidden="true" />
            <span className="font-medium text-slate-800">
              {sppgName || "VOTE MBG SaaS Workspace"}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {isDemo && (
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                Lingkungan Produksi
              </span>
            )}
            <Link
              href="/"
              className="inline-flex items-center px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-sky-700 hover:bg-sky-50 min-h-[44px]"
            >
              Beranda
            </Link>
          </div>
        </header>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-slate-900/40"
              onClick={() => setMobileOpen(false)}
              aria-hidden="true"
            />
            <div className="relative w-72 max-w-[85vw] bg-white h-full flex flex-col shadow-xl">
              <div className="h-16 px-4 flex items-center justify-between border-b border-slate-100">
                <BrandMark size={30} />
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Tutup menu navigasi"
                  className="inline-flex items-center justify-center w-11 h-11 rounded-xl text-slate-600 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="px-4 py-3 bg-sky-50 border-b border-sky-100">
                <p className="text-xs font-semibold text-sky-700">
                  {sppgName || "Platform Admin"}
                </p>
                <p className="text-xs text-slate-600 truncate">{userName}</p>
              </div>
              <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium min-h-[44px] ${
                        active
                          ? "bg-sky-600 text-white"
                          : "text-slate-700 hover:bg-sky-50"
                      }`}
                    >
                      <Icon className="w-4 h-4" aria-hidden="true" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
              <div className="p-3 border-t border-slate-100">
                {!isDemo &&
                  (isPresentation ? (
                    <button
                      type="button"
                      onClick={handleExitPresentation}
                      className="flex items-center gap-2.5 w-full px-3.5 py-3 rounded-xl text-sm font-medium text-blue-700 bg-blue-50 min-h-[44px]"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>{loggingOut ? "Keluar..." : "Keluar"}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex items-center gap-2.5 w-full px-3.5 py-3 rounded-xl text-sm font-medium text-rose-700 bg-rose-50 min-h-[44px]"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Keluar Akun</span>
                    </button>
                  ))}
              </div>
            </div>
          </div>
        )}

        <main id="main-content" className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
