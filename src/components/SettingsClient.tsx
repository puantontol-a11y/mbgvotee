"use client";

import React, { useState } from "react";
import { Save, Shield, Upload } from "lucide-react";
import type { ProfilPengguna, Sppg } from "@/types/database";

interface SettingsClientProps {
  sppg: Sppg | null;
  profile: ProfilPengguna;
  teamMembers: Array<Pick<ProfilPengguna, "id" | "nama_lengkap" | "email" | "role" | "status_aktif">>;
}

export function SettingsClient({ sppg, profile, teamMembers }: SettingsClientProps) {
  const [nama, setNama] = useState(sppg?.nama ?? "");
  const [alamatKecamatan, setAlamatKecamatan] = useState(sppg?.alamat_kecamatan ?? "");
  const [kota, setKota] = useState(sppg?.kota ?? "");
  const [kontakEmail, setKontakEmail] = useState(sppg?.kontak_email ?? "");
  const [logoUrl, setLogoUrl] = useState(sppg?.logo_url ?? "");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  async function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setFeedback(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("bucket", "sppg-logos");
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: "err", text: json.error || "Gagal mengunggah logo." });
        return;
      }
      setLogoUrl(json.url);
      setFeedback({ type: "ok", text: "Logo berhasil diunggah. Klik Simpan Profil untuk menerapkan." });
    } finally {
      setUploading(false);
    }
  }

  async function handleSaveSppg(e: React.FormEvent) {
    e.preventDefault();
    if (!sppg) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/sppg", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: sppg.id,
          nama,
          alamat_kecamatan: alamatKecamatan || null,
          kota: kota || null,
          kontak_email: kontakEmail || null,
          logo_url: logoUrl || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: "err", text: json.error || "Gagal menyimpan profil SPPG." });
        return;
      }
      setFeedback({ type: "ok", text: "Profil dan identitas SPPG berhasil diperbarui." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Pengaturan SPPG &amp; Akun</h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Kelola identitas SPPG yang tampil pada halaman pemilih serta pengelola akses akun.
        </p>
      </div>

      {feedback && (
        <div
          role="status"
          className={`rounded-xl border px-4 py-3 text-sm ${
            feedback.type === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSaveSppg}
          className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 space-y-5"
        >
          <h2 className="text-base font-bold text-slate-900">Profil &amp; Identitas SPPG</h2>

          {!sppg ? (
            <p className="text-sm text-slate-600">
              Akun Platform Admin tidak terikat pada satu SPPG tunggal. Gunakan menu Kelola SPPG.
            </p>
          ) : (
            <>
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl border border-sky-200 bg-sky-50 overflow-hidden flex items-center justify-center shrink-0">
                  {logoUrl ? (
                    <img src={logoUrl} alt={`Logo ${nama}`} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-sm font-bold text-sky-700">SPPG</span>
                  )}
                </div>
                <div>
                  <label className="btn-interactive inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-sky-200 bg-sky-50 text-sky-700 text-xs font-semibold cursor-pointer hover:bg-sky-100">
                    <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{uploading ? "Mengunggah..." : "Unggah Logo SPPG"}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleLogoUpload}
                      className="sr-only"
                    />
                  </label>
                  <p className="text-xs text-slate-500 mt-1">JPG, PNG, atau WebP maksimal 2 MB.</p>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label htmlFor="sppg_nama" className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama SPPG
                  </label>
                  <input
                    id="sppg_nama"
                    required
                    value={nama}
                    onChange={(e) => setNama(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="sppg_kec" className="block text-xs font-semibold text-slate-700 mb-1">
                    Jalan / Kecamatan
                  </label>
                  <input
                    id="sppg_kec"
                    value={alamatKecamatan}
                    onChange={(e) => setAlamatKecamatan(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="sppg_kota" className="block text-xs font-semibold text-slate-700 mb-1">
                    Kota / Kabupaten
                  </label>
                  <input
                    id="sppg_kota"
                    value={kota}
                    onChange={(e) => setKota(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="sppg_email" className="block text-xs font-semibold text-slate-700 mb-1">
                    Email Kontak SPPG
                  </label>
                  <input
                    id="sppg_email"
                    type="email"
                    value={kontakEmail}
                    onChange={(e) => setKontakEmail(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="btn-interactive inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 disabled:opacity-60"
              >
                <Save className="w-4 h-4" aria-hidden="true" />
                <span>{saving ? "Menyimpan..." : "Simpan Profil SPPG"}</span>
              </button>
            </>
          )}
        </form>

        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
            <div className="flex items-center gap-2 text-slate-900">
              <Shield className="w-5 h-5 text-sky-600" aria-hidden="true" />
              <h2 className="text-base font-bold">Pengaturan Akun Aktif</h2>
            </div>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between gap-2 py-1.5 border-b border-slate-100">
                <dt className="text-slate-500">Nama</dt>
                <dd className="font-semibold text-slate-900">{profile.nama_lengkap}</dd>
              </div>
              <div className="flex justify-between gap-2 py-1.5 border-b border-slate-100">
                <dt className="text-slate-500">Email</dt>
                <dd className="font-semibold text-slate-900">{profile.email}</dd>
              </div>
              <div className="flex justify-between gap-2 py-1.5">
                <dt className="text-slate-500">Peran Akses</dt>
                <dd className="font-semibold text-sky-700">
                  {profile.role === "platform_admin" ? "Platform Admin" : "Admin SPPG"}
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
            <h2 className="text-base font-bold text-slate-900">Pengelolaan Akses SPPG</h2>
            <p className="text-xs text-slate-500">
              Daftar pengguna yang memiliki akses ke SPPG ini sesuai kebijakan RLS.
            </p>
            <ul className="divide-y divide-slate-100">
              {teamMembers.map((m) => (
                <li key={m.id} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-800 truncate">{m.nama_lengkap}</p>
                    <p className="text-xs text-slate-500 truncate">{m.email}</p>
                  </div>
                  <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-sky-50 text-sky-700 shrink-0">
                    {m.status_aktif ? "Aktif" : "Nonaktif"}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
