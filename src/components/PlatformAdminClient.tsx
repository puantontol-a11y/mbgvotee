"use client";

import React, { useState } from "react";
import { Building2, CheckCircle2, Plus, Power } from "lucide-react";
import type { Sppg } from "@/types/database";

export function PlatformAdminClient({ initialSppgs }: { initialSppgs: Sppg[] }) {
  const [sppgs, setSppgs] = useState<Sppg[]>(initialSppgs);
  const [kodeSppg, setKodeSppg] = useState("");
  const [nama, setNama] = useState("");
  const [alamatKecamatan, setAlamatKecamatan] = useState("");
  const [kota, setKota] = useState("");
  const [kontakEmail, setKontakEmail] = useState("");
  const [adminNama, setAdminNama] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch("/api/sppg", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kode_sppg: kodeSppg,
          nama,
          alamat_kecamatan: alamatKecamatan || null,
          kota: kota || null,
          kontak_email: kontakEmail || null,
          admin_nama: adminNama || undefined,
          admin_email: adminEmail || undefined,
          admin_password: adminPassword || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setMessage({ type: "err", text: json.error || "Gagal membuat SPPG." });
        return;
      }
      setSppgs((prev) => [json.sppg, ...prev]);
      setKodeSppg("");
      setNama("");
      setAlamatKecamatan("");
      setKota("");
      setKontakEmail("");
      setAdminNama("");
      setAdminEmail("");
      setAdminPassword("");
      setMessage({
        type: "ok",
        text: json.warning || "SPPG baru berhasil didaftarkan.",
      });
    } finally {
      setLoading(false);
    }
  }

  async function toggleStatus(item: Sppg) {
    const res = await fetch("/api/sppg", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: item.id,
        nama: item.nama,
        alamat_kecamatan: item.alamat_kecamatan,
        kota: item.kota,
        kontak_email: item.kontak_email,
        status_aktif: !item.status_aktif,
      }),
    });
    const json = await res.json();
    if (res.ok && json.sppg) {
      setSppgs((prev) => prev.map((s) => (s.id === item.id ? json.sppg : s)));
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Kelola SPPG Platform</h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Daftarkan unit SPPG baru dan tetapkan Admin SPPG dengan pemisahan data terisolasi.
        </p>
      </div>

      {message && (
        <div
          role="status"
          className={`rounded-xl border px-4 py-3 text-sm ${
            message.type === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          {message.text}
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleCreate}
          className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 space-y-4"
        >
          <div className="flex items-center gap-2 text-slate-900">
            <Plus className="w-5 h-5 text-sky-600" aria-hidden="true" />
            <h2 className="text-base font-bold">Tambah SPPG Baru</h2>
          </div>

          <div className="space-y-3">
            <div>
              <label htmlFor="kode_sppg" className="block text-xs font-semibold text-slate-700 mb-1">
                Kode SPPG (unik, huruf kecil/angka/strip)
              </label>
              <input
                id="kode_sppg"
                required
                value={kodeSppg}
                onChange={(e) => setKodeSppg(e.target.value)}
                placeholder="sppg-cidadap"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label htmlFor="nama_sppg" className="block text-xs font-semibold text-slate-700 mb-1">
                Nama SPPG
              </label>
              <input
                id="nama_sppg"
                required
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                placeholder="SPPG Kecamatan Cidadap"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="kecamatan" className="block text-xs font-semibold text-slate-700 mb-1">
                  Kecamatan / Jalan
                </label>
                <input
                  id="kecamatan"
                  value={alamatKecamatan}
                  onChange={(e) => setAlamatKecamatan(e.target.value)}
                  placeholder="Kec. Cidadap"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label htmlFor="kota" className="block text-xs font-semibold text-slate-700 mb-1">
                  Kota / Kabupaten
                </label>
                <input
                  id="kota"
                  value={kota}
                  onChange={(e) => setKota(e.target.value)}
                  placeholder="Bandung"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="kontak_email" className="block text-xs font-semibold text-slate-700 mb-1">
                Email Resmi SPPG
              </label>
              <input
                id="kontak_email"
                type="email"
                value={kontakEmail}
                onChange={(e) => setKontakEmail(e.target.value)}
                placeholder="cidadap@sppg.example"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-3">
              <p className="text-xs font-bold text-sky-700 uppercase tracking-wide">
                Akun Admin SPPG Awal (Opsional)
              </p>
              <input
                value={adminNama}
                onChange={(e) => setAdminNama(e.target.value)}
                placeholder="Nama lengkap admin SPPG"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <input
                type="email"
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                placeholder="Email login admin SPPG"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <input
                type="password"
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                placeholder="Kata sandi awal (min. 8 karakter)"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-interactive w-full px-5 py-3 rounded-xl bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 disabled:opacity-60"
          >
            {loading ? "Menyimpan..." : "Daftarkan SPPG"}
          </button>
        </form>

        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-sky-600" aria-hidden="true" />
            <h2 className="text-base font-bold text-slate-900">
              Daftar SPPG Terdaftar ({sppgs.length})
            </h2>
          </div>

          <div className="divide-y divide-slate-100">
            {sppgs.map((s) => (
              <div key={s.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-bold text-slate-900">{s.nama}</p>
                    <span className="font-mono-num text-xs px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                      {s.kode_sppg}
                    </span>
                    {s.is_demo && (
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                        Demo
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    {[s.alamat_kecamatan, s.kota, s.kontak_email].filter(Boolean).join(" • ") ||
                      "Belum ada detail lokasi"}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => toggleStatus(s)}
                  className={`btn-interactive inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border ${
                    s.status_aktif
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                      : "border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {s.status_aktif ? (
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Power className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>{s.status_aktif ? "Aktif" : "Nonaktif"}</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
