"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Award,
  BarChart3,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Plus,
  UtensilsCrossed,
  Vote,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { MENU_KATEGORI_LIST } from "@/lib/validation/schemas";
import type {
  DashboardSummary,
  HasilPeriodeSummary,
  MenuItem,
  MenuKategori,
  PeriodeVoting,
  Sppg,
} from "@/types/database";

interface DemoPayload {
  is_demo: boolean;
  sppg: Sppg;
  all_demo_sppgs: Sppg[];
  summary: DashboardSummary;
  menus: MenuItem[];
  periodes: PeriodeVoting[];
  results: HasilPeriodeSummary[];
}

export function DemoWorkspaceClient({ initialData }: { initialData: DemoPayload }) {
  const [data, setData] = useState<DemoPayload>(initialData);
  const [selectedSppgId, setSelectedSppgId] = useState(initialData.sppg.id);
  const [tab, setTab] = useState<"dashboard" | "menu" | "voting" | "hasil">("dashboard");

  // Quick create menu demo form
  const [menuNama, setMenuNama] = useState("");
  const [menuDesc, setMenuDesc] = useState("");
  const [menuKat, setMenuKat] = useState<MenuKategori>("Paket Lengkap");
  const [notice, setNotice] = useState<string | null>(null);

  async function reload(sppgId: string) {
    const res = await fetch(`/api/demo?sppgId=${encodeURIComponent(sppgId)}`);
    if (res.ok) {
      const json = await res.json();
      setData(json);
    }
  }

  useEffect(() => {
    if (selectedSppgId !== data.sppg.id) {
      reload(selectedSppgId);
    }
  }, [selectedSppgId, data.sppg.id]);

  async function handleAddDemoMenu(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    const res = await fetch("/api/demo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "create_menu",
        sppgId: selectedSppgId,
        payload: {
          nama: menuNama,
          deskripsi: menuDesc,
          kategori: menuKat,
          status_aktif: true,
        },
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setNotice(json.error || "Gagal menambah menu demo.");
      return;
    }
    setMenuNama("");
    setMenuDesc("");
    setNotice("Menu demo ditambahkan.");
    await reload(selectedSppgId);
  }

  async function handleToggleDemoPeriode(periodeId: string) {
    await fetch("/api/demo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "toggle_periode_status",
        sppgId: selectedSppgId,
        periodeId,
      }),
    });
    await reload(selectedSppgId);
  }

  const activeResult = data.results[0] ?? null;

  return (
    <AppShell
      userName="Operator Demo"
      userRole="admin_sppg"
      sppgName={data.sppg.nama}
      isDemo
    >
      <div className="space-y-6">
        {/* Banner tegas pemisahan Demo vs Produksi */}
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-xs sm:text-sm text-amber-900">
              <p className="font-bold">Lingkungan Demo Terpisah (Bukan Data Produksi)</p>
              <p className="text-amber-800 mt-0.5">
                Anda sedang melihat data contoh terisolasi. Untuk data SPPG sungguhan, hubungkan
                Supabase pada <code className="font-mono-num">.env.local</code> dan masuk melalui{" "}
                <Link href="/masuk" className="underline font-semibold">
                  halaman login produksi
                </Link>
                .
              </p>
            </div>
          </div>

          <div className="shrink-0">
            <label htmlFor="demo_sppg_switch" className="sr-only">
              Pilih tenant SPPG demo
            </label>
            <select
              id="demo_sppg_switch"
              value={selectedSppgId}
              onChange={(e) => setSelectedSppgId(e.target.value)}
              className="min-h-[44px] px-3 py-2 rounded-xl border border-amber-300 bg-white text-xs font-semibold text-slate-800"
            >
              {data.all_demo_sppgs.map((s) => (
                <option key={s.id} value={s.id}>
                  Tenant: {s.nama}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Sub-navigasi Demo */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
          {[
            { id: "dashboard", label: "Dashboard" },
            { id: "menu", label: `Menu (${data.menus.length})` },
            { id: "voting", label: `Periode Voting (${data.periodes.length})` },
            { id: "hasil", label: "Hasil & Laporan" },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as typeof tab)}
              className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
                tab === item.id
                  ? "bg-sky-600 text-white"
                  : "bg-white border border-slate-200 text-slate-700 hover:bg-sky-50"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {notice && (
          <div className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-sm text-sky-800">
            {notice}
          </div>
        )}

        {tab === "dashboard" && (
          <div className="space-y-6">
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-semibold text-slate-500 uppercase">Total Menu</p>
                <p className="font-mono-num text-3xl font-extrabold text-slate-900 mt-2">
                  {data.summary.total_menu}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-semibold text-slate-500 uppercase">Total Suara</p>
                <p className="font-mono-num text-3xl font-extrabold text-sky-700 mt-2">
                  {data.summary.total_suara}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-semibold text-slate-500 uppercase">Voting Aktif</p>
                <p className="font-mono-num text-3xl font-extrabold text-emerald-700 mt-2">
                  {data.summary.voting_aktif}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-semibold text-slate-500 uppercase">Voting Selesai</p>
                <p className="font-mono-num text-3xl font-extrabold text-slate-700 mt-2">
                  {data.summary.voting_selesai}
                </p>
              </div>
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-6 space-y-2">
                <div className="flex items-center gap-2 text-sky-800">
                  <Award className="w-5 h-5 text-sky-600" aria-hidden="true" />
                  <h2 className="text-base font-bold">Menu Suara Terbanyak</h2>
                </div>
                <p className="text-lg font-extrabold text-slate-900">
                  {data.summary.menu_terbanyak?.nama ?? "Belum ada suara"}
                </p>
                {data.summary.menu_terbanyak && (
                  <p className="text-sm text-slate-600">
                    {data.summary.menu_terbanyak.jumlah_suara} suara valid pada tenant demo ini.
                  </p>
                )}
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
                <h2 className="text-base font-bold text-slate-900">Uji Halaman Pemilih Publik</h2>
                <p className="text-sm text-slate-600">
                  Buka tautan voting penerima manfaat untuk mencoba pemilihan menu dan validasi
                  anti-suara-ganda secara langsung.
                </p>
                <Link
                  href="/vote/demo-coblong-pekan-1"
                  className="btn-interactive inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700"
                >
                  <Vote className="w-4 h-4" aria-hidden="true" />
                  <span>Buka Halaman Voting Demo</span>
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        )}

        {tab === "menu" && (
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handleAddDemoMenu}
              className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-5 space-y-3"
            >
              <div className="flex items-center gap-2">
                <Plus className="w-4 h-4 text-sky-600" aria-hidden="true" />
                <h2 className="text-sm font-bold text-slate-900">Tambah Menu Demo</h2>
              </div>
              <input
                required
                value={menuNama}
                onChange={(e) => setMenuNama(e.target.value)}
                placeholder="Nama menu"
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <select
                value={menuKat}
                onChange={(e) => setMenuKat(e.target.value as MenuKategori)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm"
              >
                {MENU_KATEGORI_LIST.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
              <textarea
                required
                rows={3}
                value={menuDesc}
                onChange={(e) => setMenuDesc(e.target.value)}
                placeholder="Deskripsi singkat menu..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <button
                type="submit"
                className="btn-interactive w-full px-4 py-2.5 rounded-xl bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700"
              >
                Simpan Menu Demo
              </button>
            </form>

            <div className="lg:col-span-8 grid sm:grid-cols-2 gap-4">
              {data.menus.map((m) => (
                <div
                  key={m.id}
                  className="rounded-2xl border border-slate-200 bg-white overflow-hidden"
                >
                  <div className="aspect-[16/9] bg-sky-50">
                    {m.foto_url ? (
                      <img src={m.foto_url} alt={m.nama} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-sky-400">
                        <UtensilsCrossed className="w-8 h-8" />
                      </div>
                    )}
                  </div>
                  <div className="p-4 space-y-1.5">
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-sky-50 text-sky-700">
                      {m.kategori}
                    </span>
                    <h3 className="text-sm font-bold text-slate-900">{m.nama}</h3>
                    <p className="text-xs text-slate-600">{m.deskripsi}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "voting" && (
          <div className="space-y-4">
            {data.periodes.map((p) => (
              <div
                key={p.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-slate-900">{p.judul}</h3>
                    <span className="text-xs px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 font-semibold">
                      {p.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    Slug: <code className="font-mono-num">/vote/{p.slug_publik}</code> •{" "}
                    {p.total_suara ?? 0} suara
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Link
                    href={`/vote/${p.slug_publik}`}
                    className="btn-interactive inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-sky-200 bg-sky-50 text-sky-700 text-xs font-semibold"
                  >
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Buka Halaman Pemilih</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleToggleDemoPeriode(p.id)}
                    className="btn-interactive px-3.5 py-2 rounded-xl bg-slate-800 text-white text-xs font-semibold"
                  >
                    {p.status === "aktif" ? "Tutup Voting" : "Buka Voting"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "hasil" && (
          <div className="space-y-5">
            {!activeResult ? (
              <p className="text-sm text-slate-600">
                Belum ada periode hasil pada tenant demo ini.
              </p>
            ) : (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-sky-600" aria-hidden="true" />
                    <h2 className="text-base font-bold text-slate-900">
                      {activeResult.periode.judul} ({activeResult.total_suara_valid} suara)
                    </h2>
                  </div>

                  <div className="flex gap-2">
                    <a
                      href={`/api/laporan/export?periodeId=${encodeURIComponent(activeResult.periode.id)}&format=csv&demo=1`}
                      className="btn-interactive inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-sky-200 bg-sky-50 text-sky-700 text-xs font-semibold"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Unduh CSV</span>
                    </a>
                    <a
                      href={`/api/laporan/export?periodeId=${encodeURIComponent(activeResult.periode.id)}&format=pdf&demo=1`}
                      className="btn-interactive inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 text-white text-xs font-semibold"
                    >
                      <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Unduh PDF</span>
                    </a>
                  </div>
                </div>

                <div className="space-y-3">
                  {activeResult.items.map((item) => (
                    <div key={item.menu_id} className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span className="font-semibold text-slate-900">
                          #{item.peringkat} {item.nama}
                        </span>
                        <span className="font-mono-num text-xs font-bold text-sky-700">
                          {item.jumlah_suara} ({item.persentase.toFixed(1)}%)
                        </span>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full bg-sky-600 rounded-full"
                          style={{ width: `${item.persentase}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
