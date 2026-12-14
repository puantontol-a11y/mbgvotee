"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  KeyRound,
  UtensilsCrossed,
} from "lucide-react";
import type { MenuKategori } from "@/types/database";

export interface PublicMenuOption {
  id: string;
  nama: string;
  deskripsi: string;
  kategori: MenuKategori;
  foto_url: string | null;
  gizi?: {
    energi_kkal?: number | null;
    protein_g?: number | null;
  } | null;
}

interface BeneficiaryVoteClientProps {
  periode: {
    id: string;
    judul: string;
    deskripsi: string | null;
    slug_publik: string;
    waktu_mulai: string;
    waktu_selesai: string;
    status: string;
    mode_akses: "publik" | "token";
    is_demo: boolean;
  };
  sppg: {
    nama: string;
    alamat_kecamatan: string | null;
    kota: string | null;
    logo_url: string | null;
  };
  menus: PublicMenuOption[];
  initialToken?: string;
}

export function BeneficiaryVoteClient({
  periode,
  sppg,
  menus,
  initialToken = "",
}: BeneficiaryVoteClientProps) {
  const [selectedMenu, setSelectedMenu] = useState<PublicMenuOption | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [token, setToken] = useState(initialToken);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<{
    suaraId: string;
    waktuSuara: string;
    menuNama: string;
  } | null>(null);

  const nowMs = Date.now();
  const startMs = new Date(periode.waktu_mulai).getTime();
  const endMs = new Date(periode.waktu_selesai).getTime();

  let statusBanner: { open: boolean; title: string; detail: string } = {
    open: true,
    title: "Voting Sedang Dibuka",
    detail: `Berakhir pada ${new Date(periode.waktu_selesai).toLocaleString("id-ID")}`,
  };

  if (periode.status !== "aktif") {
    statusBanner = {
      open: false,
      title: "Voting Ditutup",
      detail: "Pengumpulan suara untuk periode ini sedang tidak aktif.",
    };
  } else if (nowMs < startMs) {
    statusBanner = {
      open: false,
      title: "Voting Belum Dimulai",
      detail: `Akan dibuka pada ${new Date(periode.waktu_mulai).toLocaleString("id-ID")}`,
    };
  } else if (nowMs > endMs) {
    statusBanner = {
      open: false,
      title: "Periode Voting Berakhir",
      detail: `Telah berakhir pada ${new Date(periode.waktu_selesai).toLocaleString("id-ID")}`,
    };
  }

  function handlePickMenu(menu: PublicMenuOption) {
    setError(null);
    setSelectedMenu(menu);
    setConfirmOpen(true);
  }

  async function handleConfirmVote() {
    if (!selectedMenu) return;
    if (periode.mode_akses === "token" && !token.trim()) {
      setError("Masukkan token akses voting Anda sebelum mengonfirmasi.");
      setConfirmOpen(false);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/vote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: periode.slug_publik,
          menu_id: selectedMenu.id,
          token: periode.mode_akses === "token" ? token.trim() : undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || "Suara tidak dapat dicatat.");
        setConfirmOpen(false);
        return;
      }

      setConfirmOpen(false);
      setReceipt({
        suaraId: json.suara_id,
        waktuSuara: json.waktu_suara,
        menuNama: selectedMenu.nama,
      });
    } catch {
      setError("Koneksi terputus saat mengirim suara. Silakan coba lagi.");
      setConfirmOpen(false);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-sky-50/70 text-slate-900 pb-14">
      {/* Header Identitas SPPG */}
      <header className="bg-white border-b border-sky-200/80">
        <div className="max-w-3xl mx-auto px-4 py-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-2xl border border-sky-200 bg-sky-50 overflow-hidden flex items-center justify-center shrink-0">
              {sppg.logo_url ? (
                <img src={sppg.logo_url} alt={sppg.nama} className="w-full h-full object-cover" />
              ) : (
                <UtensilsCrossed className="w-5 h-5 text-sky-600" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-wider text-sky-700">VOTE MBG</p>
              <p className="text-base font-extrabold text-slate-900 truncate">{sppg.nama}</p>
              {(sppg.alamat_kecamatan || sppg.kota) && (
                <p className="text-xs text-slate-500 truncate">
                  {[sppg.alamat_kecamatan, sppg.kota].filter(Boolean).join(", ")}
                </p>
              )}
            </div>
          </div>

          {periode.is_demo && (
            <span className="shrink-0 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
              Demo
            </span>
          )}
        </div>
      </header>

      <main id="main-content" className="max-w-3xl mx-auto px-4 pt-6 space-y-6">
        {/* Kartu Judul & Status Periode */}
        <section className="rounded-2xl border border-sky-200 bg-white p-5 sm:p-6 space-y-3 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${
                statusBanner.open
                  ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                  : "bg-rose-50 text-rose-800 border-rose-200"
              }`}
            >
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{statusBanner.title}</span>
            </span>
            <span className="text-xs text-slate-500">{statusBanner.detail}</span>
          </div>

          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">{periode.judul}</h1>
          {periode.deskripsi && (
            <p className="text-sm text-slate-600 leading-relaxed">{periode.deskripsi}</p>
          )}
        </section>

        {/* Tampilan Suara Berhasil */}
        {receipt ? (
          <section
            role="status"
            className="rounded-2xl border border-emerald-200 bg-white p-6 sm:p-8 text-center space-y-4 shadow-sm"
          >
            <div className="w-14 h-14 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" aria-hidden="true" />
            </div>
            <h2 className="text-xl font-extrabold text-slate-900">
              Suara Anda Berhasil Dicatat
            </h2>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              Terima kasih telah berpartisipasi. Pilihan Anda untuk{" "}
              <strong className="text-slate-900">{receipt.menuNama}</strong> telah disimpan dengan
              aman di database.
            </p>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-xs text-slate-600 space-y-1 max-w-sm mx-auto">
              <p>
                Waktu:{" "}
                <span className="font-mono-num font-semibold text-slate-800">
                  {new Date(receipt.waktuSuara).toLocaleString("id-ID")}
                </span>
              </p>
              <p>
                Referensi:{" "}
                <span className="font-mono-num font-semibold text-slate-800">
                  {receipt.suaraId.slice(0, 14)}
                </span>
              </p>
            </div>
            <div className="pt-2">
              <Link
                href="/"
                className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl border border-sky-200 bg-sky-50 text-sky-700 text-xs font-semibold hover:bg-sky-100 min-h-[44px]"
              >
                Kembali ke Beranda VOTE MBG
              </Link>
            </div>
          </section>
        ) : (
          <>
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
              >
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            {periode.mode_akses === "token" && statusBanner.open && (
              <section className="rounded-2xl border border-sky-200 bg-white p-5 space-y-2">
                <label
                  htmlFor="token_input"
                  className="flex items-center gap-2 text-sm font-bold text-slate-900"
                >
                  <KeyRound className="w-4 h-4 text-sky-600" aria-hidden="true" />
                  <span>Token Akses Voting</span>
                </label>
                <input
                  id="token_input"
                  value={token}
                  onChange={(e) => setToken(e.target.value.toUpperCase())}
                  placeholder="Contoh: MBG-XXXX-XXXX"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono-num uppercase"
                />
                <p className="text-xs text-slate-500">
                  Setiap token hanya berlaku untuk satu kali pemberian suara.
                </p>
              </section>
            )}

            {/* Daftar Pilihan Menu */}
            <section aria-label="Daftar pilihan menu" className="space-y-4">
              <h2 className="text-base font-bold text-slate-900">
                Pilih Satu Menu Favorit ({menus.length} pilihan)
              </h2>

              <div className="grid sm:grid-cols-2 gap-4">
                {menus.map((menu) => (
                  <article
                    key={menu.id}
                    className="hover-card hover-photo rounded-2xl border border-slate-200 bg-white overflow-hidden flex flex-col"
                  >
                    <div className="aspect-[16/10] bg-sky-50 overflow-hidden">
                      {menu.foto_url ? (
                        <img
                          src={menu.foto_url}
                          alt={menu.nama}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-sky-400">
                          <UtensilsCrossed className="w-10 h-10" aria-hidden="true" />
                        </div>
                      )}
                    </div>

                    <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                      <div className="space-y-2">
                        <span className="inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
                          {menu.kategori}
                        </span>
                        <h3 className="text-base font-bold text-slate-900">{menu.nama}</h3>
                        <p className="text-xs text-slate-600 leading-relaxed">{menu.deskripsi}</p>
                        {menu.gizi?.energi_kkal != null && (
                          <p className="font-mono-num text-[11px] text-sky-700 font-medium">
                            {menu.gizi.energi_kkal} kkal
                            {menu.gizi.protein_g != null
                              ? ` • Protein ${menu.gizi.protein_g} g`
                              : ""}
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        disabled={!statusBanner.open}
                        onClick={() => handlePickMenu(menu)}
                        className="btn-interactive w-full px-4 py-3 rounded-xl bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 disabled:bg-slate-200 disabled:text-slate-500"
                      >
                        {statusBanner.open ? "Pilih Menu Ini" : "Voting Tidak Dibuka"}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </>
        )}
      </main>

      {/* Modal Konfirmasi Pilihan */}
      {confirmOpen && selectedMenu && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-end sm:items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-vote-title"
            className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-6 space-y-4 shadow-xl"
          >
            <h2 id="confirm-vote-title" className="text-lg font-extrabold text-slate-900">
              Konfirmasi Pilihan Anda
            </h2>
            <p className="text-sm text-slate-600">
              Anda akan memberikan suara untuk menu:
            </p>
            <div className="rounded-xl bg-sky-50 border border-sky-200 p-3.5">
              <p className="font-bold text-slate-900 text-sm">{selectedMenu.nama}</p>
              <p className="text-xs text-sky-700 mt-0.5">{selectedMenu.kategori}</p>
            </div>
            <p className="text-xs text-slate-500">
              Pilihan yang sudah dikirim tidak dapat diubah atau diulang kembali.
            </p>

            <div className="flex gap-3 pt-1">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setConfirmOpen(false)}
                className="btn-interactive flex-1 px-4 py-3 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmVote}
                className="btn-interactive flex-1 px-4 py-3 rounded-xl bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 disabled:opacity-60"
              >
                {submitting ? "Mengirim..." : "Kirim Suara"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
