import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  FileSpreadsheet,
  Lock,
  ShieldCheck,
  Sparkles,
  UtensilsCrossed,
  Vote,
} from "lucide-react";
import { BrandMark } from "@/components/BrandMark";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col">
      {/* Header navigasi sederhana */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200/80">
        <div className="wrap h-16 flex items-center justify-between gap-4">
          <Link href="/" className="inline-flex items-center min-h-[44px]">
            <BrandMark />
          </Link>

          <nav aria-label="Navigasi beranda" className="hidden md:flex items-center gap-6">
            <a
              href="#fitur"
              className="text-sm font-medium text-slate-600 hover:text-sky-700 py-2 min-h-[44px] inline-flex items-center"
            >
              Fitur Utama
            </a>
            <a
              href="#alur"
              className="text-sm font-medium text-slate-600 hover:text-sky-700 py-2 min-h-[44px] inline-flex items-center"
            >
              Alur Voting
            </a>
            <a
              href="#keamanan"
              className="text-sm font-medium text-slate-600 hover:text-sky-700 py-2 min-h-[44px] inline-flex items-center"
            >
              Isolasi Data
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/masuk"
              className="btn-interactive inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 shadow-sm"
            >
              Masuk SPPG
            </Link>
          </div>
        </div>
      </header>

      <main id="main-content" className="flex-1">
        {/* Screen 1: Hero dengan Live HTML UI App Frame */}
        <section className="relative overflow-hidden bg-gradient-to-b from-sky-50/90 via-white to-white py-12 sm:py-16 lg:py-20 border-b border-slate-100">
          <div className="wrap grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-6" data-enter>
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-sky-100/80 border border-sky-200 text-sky-800 text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5 text-sky-600" aria-hidden="true" />
                <span>Platform Voting Menu Makan Bergizi Gratis</span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-900 leading-[1.15]">
                Kelola voting preferensi menu MBG untuk setiap SPPG
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                Satu workspace terisolasi per SPPG untuk menyusun menu bergizi, membagikan
                tautan voting kepada penerima manfaat, mencegah suara ganda secara transaksional,
                dan mengunduh rekapitulasi CSV serta PDF.
              </p>

              <div className="flex flex-col sm:flex-row gap-3 pt-1">
                <Link
                  href="/masuk"
                  className="btn-interactive inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-sky-600 text-white font-semibold text-sm hover:bg-sky-700 shadow-sm"
                >
                  <span>Masuk ke Dasbor</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-3 border-t border-slate-200/80 max-w-lg">
                <div>
                  <p className="text-xs font-medium text-slate-500">Isolasi Tenant</p>
                  <p className="text-sm font-bold text-slate-900 mt-0.5">RLS per SPPG</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500">Validasi Suara</p>
                  <p className="text-sm font-bold text-slate-900 mt-0.5">Transaksi DB</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500">Ekspor Laporan</p>
                  <p className="text-sm font-bold text-slate-900 mt-0.5">CSV &amp; PDF</p>
                </div>
              </div>
            </div>

            {/* Live HTML App Frame: Tampilan asli produk VOTE MBG */}
            <div className="lg:col-span-6" data-enter>
              <div className="rounded-2xl border border-sky-200 bg-white shadow-xl shadow-sky-900/5 overflow-hidden">
                <div className="px-4 py-3 bg-sky-600 text-white flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-sky-200" aria-hidden="true" />
                    <span className="text-xs font-semibold tracking-wide">
                      SPPG Kecamatan Baleendah — Periode Pekan 1
                    </span>
                  </div>
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-white/20">
                    Voting Aktif
                  </span>
                </div>

                <div className="p-5 sm:p-6 space-y-4 bg-slate-50/50">
                  <div className="flex items-center justify-between text-xs text-slate-600">
                    <span>Total suara valid masuk</span>
                    <span className="font-mono-num font-bold text-slate-900">89 suara</span>
                  </div>

                  <div className="space-y-3">
                    <div className="p-3.5 rounded-xl bg-white border border-sky-200 shadow-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-slate-900">
                          1. Nasi Ayam Teriyaki &amp; Tumis Brokoli
                        </span>
                        <span className="font-mono-num text-xs font-bold text-sky-700 bg-sky-50 px-2 py-0.5 rounded-md">
                          47.2%
                        </span>
                      </div>
                      <div className="mt-2 h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div className="h-full bg-sky-600 rounded-full" style={{ width: "47.2%" }} />
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-white border border-slate-200">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-800">
                          2. Nasi Ikan Kembung Bakar &amp; Sayur Asem
                        </span>
                        <span className="font-mono-num text-xs font-semibold text-slate-700">
                          32.6%
                        </span>
                      </div>
                      <div className="mt-2 h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div className="h-full bg-sky-400 rounded-full" style={{ width: "32.6%" }} />
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-white border border-slate-200">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-800">
                          3. Nasi Telur Balado Lembut &amp; Sop Sayur
                        </span>
                        <span className="font-mono-num text-xs font-semibold text-slate-700">
                          20.2%
                        </span>
                      </div>
                      <div className="mt-2 h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div className="h-full bg-sky-300 rounded-full" style={{ width: "20.2%" }} />
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-1.5 text-xs text-emerald-700 font-medium">
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      Suara ganda dicegah otomatis di server
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Screen 2: Fitur Utama */}
        <section id="fitur" className="py-16 sm:py-20 bg-white border-b border-slate-100">
          <div className="wrap space-y-10">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-sky-600">
                Kapabilitas Inti
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                Fokus penuh pada manajemen menu dan akurasi voting SPPG
              </h2>
              <p className="text-slate-600 text-base">
                Dirancang ramping tanpa modul akuntansi atau stok yang membebani tim dapur SPPG.
              </p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[
                {
                  icon: UtensilsCrossed,
                  title: "Katalog Menu & Info Gizi",
                  desc: "Tambah, sunting, aktifkan menu dengan foto, kategori, catatan gizi opsional, dan daftar bahan makanan.",
                },
                {
                  icon: Vote,
                  title: "Periode & Token Voting",
                  desc: "Atur jadwal mulai hingga selesai, pilih menu kandidat, lalu bagikan tautan publik atau token akses unik.",
                },
                {
                  icon: ShieldCheck,
                  title: "Validasi Transaksional",
                  desc: "Setiap suara divalidasi di database: menolak sebelum mulai, sesudah berakhir, saat ditutup, dan mencegah suara ganda.",
                },
                {
                  icon: BarChart3,
                  title: "Peringkat & Statistik Real-Time",
                  desc: "Hitung total suara valid, persentase per menu, peringkat, dan perbandingan grafik lintas periode.",
                },
                {
                  icon: FileSpreadsheet,
                  title: "Ekspor Laporan CSV & PDF",
                  desc: "Unduh rekapitulasi resmi hasil voting per periode untuk dokumentasi perencanaan menu SPPG.",
                },
                {
                  icon: Lock,
                  title: "Pemisahan Multi-SPPG Ketat",
                  desc: "Setiap SPPG hanya dapat melihat dan mengelola menu, periode, suara, serta laporan miliknya sendiri.",
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <article
                    key={item.title}
                    className="hover-card rounded-2xl border border-slate-200 bg-white p-6 space-y-3"
                  >
                    <div className="w-11 h-11 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-600">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <h3 className="text-lg font-bold text-slate-900">{item.title}</h3>
                    <p className="text-sm text-slate-600 leading-relaxed">{item.desc}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Screen 3: Alur Kerja SPPG & Penerima Manfaat */}
        <section id="alur" className="py-16 sm:py-20 bg-sky-50/60 border-b border-sky-100">
          <div className="wrap space-y-10">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-sky-600">
                Alur Operasional
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                Tiga langkah dari penyusunan menu hingga rekap suara
              </h2>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              {[
                {
                  step: "01",
                  title: "Susun Daftar Menu SPPG",
                  desc: "Admin SPPG mengunggah foto hidangan, mengisi deskripsi ringkas, kategori, serta informasi gizi atau bahan opsional.",
                },
                {
                  step: "02",
                  title: "Buka Periode & Bagikan Tautan",
                  desc: "Tetapkan jadwal aktif dan mode akses publik atau token sekali pakai, lalu kirim tautan mobile-friendly ke penerima manfaat.",
                },
                {
                  step: "03",
                  title: "Pantau Hasil & Unduh Laporan",
                  desc: "Lihat peringkat menu terfavorit secara langsung dari database dan ekspor laporan CSV atau PDF per periode.",
                },
              ].map((s) => (
                <div
                  key={s.step}
                  className="rounded-2xl border border-sky-200/80 bg-white p-6 space-y-3"
                >
                  <span className="font-mono-num inline-flex items-center justify-center px-3 py-1 rounded-lg bg-sky-600 text-white text-xs font-bold">
                    Tahap {s.step}
                  </span>
                  <h3 className="text-lg font-bold text-slate-900">{s.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Screen 4: Keamanan & CTA Penutup */}
        <section id="keamanan" className="py-16 sm:py-20 bg-white">
          <div className="wrap">
            <div className="rounded-3xl bg-sky-600 text-white p-8 sm:p-12 grid lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-8 space-y-4">
                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                  Siap digunakan untuk uji coba SPPG dengan isolasi data terjamin
                </h2>
                <p className="text-sky-100 text-base max-w-2xl leading-relaxed">
                  Gunakan akun SPPG Anda untuk membuat periode voting, membagikan tautan publik,
                  dan memantau hasil pemilihan menu.
                </p>
              </div>
              <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col gap-3">
                <Link
                  href="/masuk"
                  className="btn-interactive inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-white text-sky-700 font-bold text-sm hover:bg-sky-50"
                >
                  <span>Masuk Admin SPPG</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-slate-50 py-8">
        <div className="wrap flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-sm text-slate-600">
          <div className="flex items-center gap-3">
            <BrandMark size={26} />
            <span>Platform Voting Preferensi Menu Makan Bergizi Gratis</span>
          </div>
          <p className="text-xs text-slate-500">
            © 2026 VOTE MBG. Platform voting preferensi menu untuk SPPG.
          </p>
        </div>
      </footer>
    </div>
  );
}
