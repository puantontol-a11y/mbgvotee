import React from "react";
import Link from "next/link";
import {
  Activity,
  Award,
  CheckCircle2,
  Clock,
  Plus,
  UtensilsCrossed,
  Vote,
} from "lucide-react";
import { requireAuthContext } from "@/lib/auth/session";
import { fetchDashboardData } from "@/lib/data/queries";
import { AppShell } from "@/components/AppShell";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const ctx = await requireAuthContext();
  const summary = await fetchDashboardData(ctx);

  const stats = [
    {
      label: "Total Menu",
      value: summary.total_menu,
      icon: UtensilsCrossed,
      tone: "bg-sky-50 text-sky-700 border-sky-200",
    },
    {
      label: "Total Suara Masuk",
      value: summary.total_suara,
      icon: Vote,
      tone: "bg-emerald-50 text-emerald-700 border-emerald-200",
    },
    {
      label: "Voting Aktif",
      value: summary.voting_aktif,
      icon: Clock,
      tone: "bg-sky-50 text-sky-700 border-sky-200",
    },
    {
      label: "Voting Selesai",
      value: summary.voting_selesai,
      icon: CheckCircle2,
      tone: "bg-slate-100 text-slate-700 border-slate-200",
    },
  ];

  return (
    <AppShell
      userName={ctx.profile.nama_lengkap}
      userRole={ctx.profile.role}
      sppgName={ctx.sppg?.nama}
      isPresentation={ctx.isPresentation}
    >
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">Dashboard SPPG</h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Ringkasan langsung data menu, periode voting, dan perolehan suara dari database.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/menu"
              className="btn-interactive inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-sky-200 bg-white text-sky-700 text-sm font-semibold hover:bg-sky-50"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Kelola Menu</span>
            </Link>
            <Link
              href="/voting"
              className="btn-interactive inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700"
            >
              <Vote className="w-4 h-4" aria-hidden="true" />
              <span>Buat Periode Voting</span>
            </Link>
          </div>
        </div>

        {/* Kartu Ringkasan */}
        <section aria-label="Metrik utama" className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {stats.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="rounded-2xl border border-slate-200 bg-white p-5 flex items-start justify-between gap-4"
              >
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    {item.label}
                  </p>
                  <p className="font-mono-num text-3xl font-extrabold text-slate-900 mt-2">
                    {item.value}
                  </p>
                </div>
                <div
                  className={`w-11 h-11 rounded-xl border flex items-center justify-center ${item.tone}`}
                >
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </div>
              </div>
            );
          })}
        </section>

        <div className="grid lg:grid-cols-12 gap-6">
          {/* Menu Suara Terbanyak */}
          <section className="lg:col-span-5 rounded-2xl border border-sky-200 bg-gradient-to-br from-sky-50 to-white p-6 space-y-4">
            <div className="flex items-center gap-2.5 text-sky-800">
              <Award className="w-5 h-5 text-sky-600" aria-hidden="true" />
              <h2 className="text-base font-bold">Menu dengan Suara Terbanyak</h2>
            </div>

            {summary.menu_terbanyak ? (
              <div className="rounded-xl bg-white border border-sky-100 p-4 space-y-2">
                <p className="text-lg font-extrabold text-slate-900">
                  {summary.menu_terbanyak.nama}
                </p>
                <p className="text-sm text-slate-600">
                  Memperoleh{" "}
                  <span className="font-mono-num font-bold text-sky-700">
                    {summary.menu_terbanyak.jumlah_suara} suara
                  </span>{" "}
                  valid di seluruh periode SPPG ini.
                </p>
                <Link
                  href="/hasil"
                  className="inline-flex items-center text-xs font-semibold text-sky-700 hover:underline pt-1"
                >
                  Lihat rincian peringkat →
                </Link>
              </div>
            ) : (
              <div className="rounded-xl bg-white border border-slate-200 p-4 text-sm text-slate-600">
                Belum ada suara yang tercatat. Buat periode voting aktif dan bagikan tautan ke
                penerima manfaat.
              </div>
            )}
          </section>

          {/* Aktivitas Terbaru */}
          <section className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <Activity className="w-5 h-5 text-sky-600" aria-hidden="true" />
              <h2 className="text-base font-bold text-slate-900">Aktivitas Terbaru</h2>
            </div>

            {summary.aktivitas_terbaru.length === 0 ? (
              <p className="text-sm text-slate-500">Belum ada aktivitas tercatat.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {summary.aktivitas_terbaru.map((log) => (
                  <li key={log.id} className="py-3 flex items-center justify-between gap-4 text-sm">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-800 truncate">{log.aksi}</p>
                      <p className="text-xs text-slate-500 truncate">
                        Entitas: {log.entitas}
                      </p>
                    </div>
                    <time className="font-mono-num text-xs text-slate-500 shrink-0">
                      {new Date(log.created_at).toLocaleString("id-ID")}
                    </time>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </AppShell>
  );
}
