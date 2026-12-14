"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Check,
  Copy,
  ExternalLink,
  KeyRound,
  Lock,
  Play,
  Plus,
  Trash2,
} from "lucide-react";
import { getEffectivePeriodStatusLabel } from "@/lib/voting/results";
import type { MenuItem, ModeAkses, PeriodeStatus, PeriodeVoting } from "@/types/database";

interface VotingManagerClientProps {
  initialPeriodes: PeriodeVoting[];
  activeMenus: MenuItem[];
}

export function VotingManagerClient({
  initialPeriodes,
  activeMenus,
}: VotingManagerClientProps) {
  const [periodes, setPeriodes] = useState<PeriodeVoting[]>(initialPeriodes);
  const [judul, setJudul] = useState("");
  const [deskripsi, setDeskripsi] = useState("");
  const [slugPublik, setSlugPublik] = useState("");
  const [waktuMulai, setWaktuMulai] = useState("");
  const [waktuSelesai, setWaktuSelesai] = useState("");
  const [modeAkses, setModeAkses] = useState<ModeAkses>("publik");
  const [selectedMenuIds, setSelectedMenuIds] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [generatedTokensModal, setGeneratedTokensModal] = useState<{
    judul: string;
    tokens: Array<{ token: string; label: string }>;
  } | null>(null);

  function autoSlugFromTitle(val: string) {
    setJudul(val);
    if (!slugPublik) {
      const slug = val
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, "")
        .trim()
        .replace(/\s+/g, "-")
        .slice(0, 48);
      if (slug.length >= 4) {
        setSlugPublik(`${slug}-${Math.floor(100 + Math.random() * 900)}`);
      }
    }
  }

  function toggleMenuChoice(menuId: string) {
    setSelectedMenuIds((prev) =>
      prev.includes(menuId) ? prev.filter((id) => id !== menuId) : [...prev, menuId]
    );
  }

  async function handleCreatePeriode(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    if (selectedMenuIds.length < 2) {
      setFeedback({ type: "err", text: "Pilih minimal 2 menu untuk divoting." });
      return;
    }

    setCreating(true);
    try {
      const res = await fetch("/api/voting", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          judul,
          deskripsi: deskripsi || null,
          slug_publik: slugPublik,
          waktu_mulai: new Date(waktuMulai).toISOString(),
          waktu_selesai: new Date(waktuSelesai).toISOString(),
          mode_akses: modeAkses,
          menu_ids: selectedMenuIds,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: "err", text: json.error || "Gagal membuat periode voting." });
        return;
      }
      setPeriodes((prev) => [
        { ...json.periode, menu_ids: selectedMenuIds, total_suara: 0 },
        ...prev,
      ]);
      setJudul("");
      setDeskripsi("");
      setSlugPublik("");
      setWaktuMulai("");
      setWaktuSelesai("");
      setSelectedMenuIds([]);
      setFeedback({
        type: "ok",
        text: "Periode voting dibuat (status Draf). Klik Buka Voting agar penerima dapat memilih.",
      });
    } finally {
      setCreating(false);
    }
  }

  async function updateStatus(id: string, status: PeriodeStatus) {
    const res = await fetch(`/api/voting/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const json = await res.json();
    if (res.ok && json.periode) {
      setPeriodes((prev) => prev.map((p) => (p.id === id ? { ...p, status: json.periode.status } : p)));
    } else {
      setFeedback({ type: "err", text: json.error || "Gagal memperbarui status." });
    }
  }

  async function handleDeleteDraft(p: PeriodeVoting) {
    if (!window.confirm(`Hapus periode draf "${p.judul}"?`)) return;
    const res = await fetch(`/api/voting/${p.id}`, { method: "DELETE" });
    if (res.ok) {
      setPeriodes((prev) => prev.filter((item) => item.id !== p.id));
    }
  }

  async function handleGenerateTokens(p: PeriodeVoting) {
    const countStr = window.prompt("Masukkan jumlah token akses yang ingin dibuat (1-200):", "10");
    if (!countStr) return;
    const jumlah = Number(countStr);
    if (!Number.isInteger(jumlah) || jumlah < 1 || jumlah > 200) {
      setFeedback({ type: "err", text: "Jumlah token harus antara 1 sampai 200." });
      return;
    }

    const res = await fetch(`/api/voting/${p.id}/tokens`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jumlah, prefix_label: "Penerima" }),
    });
    const json = await res.json();
    if (!res.ok) {
      setFeedback({ type: "err", text: json.error || "Gagal membuat token." });
      return;
    }
    setGeneratedTokensModal({ judul: p.judul, tokens: json.tokens });
  }

  async function copyLink(slug: string) {
    const fullUrl = `${window.location.origin}/vote/${slug}`;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopiedSlug(slug);
      setTimeout(() => setCopiedSlug(null), 2000);
    } catch {
      setFeedback({ type: "err", text: "Tautan gagal disalin. Salin URL halaman voting secara manual." });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Periode Voting</h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Atur jadwal voting, pilih menu kandidat, buka atau tutup akses, dan bagikan tautan.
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

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Form Buat Periode */}
        <form
          onSubmit={handleCreatePeriode}
          className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 space-y-4"
        >
          <div className="flex items-center gap-2">
            <Plus className="w-5 h-5 text-sky-600" aria-hidden="true" />
            <h2 className="text-base font-bold text-slate-900">Buat Periode Voting</h2>
          </div>

          <div className="space-y-3">
            <div>
              <label htmlFor="v_judul" className="block text-xs font-semibold text-slate-700 mb-1">
                Judul Periode *
              </label>
              <input
                id="v_judul"
                required
                value={judul}
                onChange={(e) => autoSlugFromTitle(e.target.value)}
                placeholder="Pemilihan Menu Pekan Ke-2"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label htmlFor="v_slug" className="block text-xs font-semibold text-slate-700 mb-1">
                Slug Tautan Publik *
              </label>
              <input
                id="v_slug"
                required
                value={slugPublik}
                onChange={(e) => setSlugPublik(e.target.value.toLowerCase())}
                placeholder="menu-pekan-2-coblong"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono-num"
              />
            </div>

            <div>
              <label htmlFor="v_desc" className="block text-xs font-semibold text-slate-700 mb-1">
                Deskripsi / Arahan Pemilih
              </label>
              <textarea
                id="v_desc"
                rows={2}
                value={deskripsi}
                onChange={(e) => setDeskripsi(e.target.value)}
                placeholder="Pilih satu menu terbaik untuk disajikan minggu depan."
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="v_start" className="block text-xs font-semibold text-slate-700 mb-1">
                  Waktu Mulai *
                </label>
                <input
                  id="v_start"
                  type="datetime-local"
                  required
                  value={waktuMulai}
                  onChange={(e) => setWaktuMulai(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>
              <div>
                <label htmlFor="v_end" className="block text-xs font-semibold text-slate-700 mb-1">
                  Waktu Selesai *
                </label>
                <input
                  id="v_end"
                  type="datetime-local"
                  required
                  value={waktuSelesai}
                  onChange={(e) => setWaktuSelesai(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>
            </div>

            <div>
              <label htmlFor="v_mode" className="block text-xs font-semibold text-slate-700 mb-1">
                Mode Akses Penerima Manfaat
              </label>
              <select
                id="v_mode"
                value={modeAkses}
                onChange={(e) => setModeAkses(e.target.value as ModeAkses)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              >
                <option value="publik">Tautan Publik (1 suara per sesi/perangkat)</option>
                <option value="token">Token Akses Unik (1 suara per token)</option>
              </select>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-100">
              <p className="text-xs font-semibold text-slate-700">
                Pilih Menu Kandidat ({selectedMenuIds.length} dipilih, min. 2)
              </p>
              {activeMenus.length === 0 ? (
                <p className="text-xs text-rose-600">
                  Belum ada menu aktif. Aktifkan minimal 2 menu di halaman Manajemen Menu.
                </p>
              ) : (
                <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                  {activeMenus.map((m) => (
                    <label
                      key={m.id}
                      className="flex items-center gap-2.5 p-2.5 rounded-xl border border-slate-200 hover:bg-sky-50/50 cursor-pointer text-xs"
                    >
                      <input
                        type="checkbox"
                        checked={selectedMenuIds.includes(m.id)}
                        onChange={() => toggleMenuChoice(m.id)}
                        className="w-4 h-4 rounded border-slate-300 text-sky-600"
                      />
                      <span className="font-semibold text-slate-800">{m.nama}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={creating || activeMenus.length < 2}
            className="btn-interactive w-full px-5 py-3 rounded-xl bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 disabled:opacity-60"
          >
            {creating ? "Menyimpan..." : "Simpan Periode Voting"}
          </button>
        </form>

        {/* Daftar Periode */}
        <div className="lg:col-span-7 space-y-4">
          {periodes.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-600">
              Belum ada periode voting. Buat periode baru di panel sebelah kiri.
            </div>
          ) : (
            periodes.map((p) => {
              const badge = getEffectivePeriodStatusLabel(p);
              const toneClass = {
                emerald: "bg-emerald-50 text-emerald-800 border-emerald-200",
                amber: "bg-amber-50 text-amber-800 border-amber-200",
                rose: "bg-rose-50 text-rose-800 border-rose-200",
                sky: "bg-sky-50 text-sky-800 border-sky-200",
                slate: "bg-slate-100 text-slate-700 border-slate-200",
              }[badge.tone];

              return (
                <article
                  key={p.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-base font-bold text-slate-900">{p.judul}</h3>
                        <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${toneClass}`}>
                          {badge.label}
                        </span>
                        <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
                          {p.mode_akses === "token" ? "Mode Token" : "Mode Publik"}
                        </span>
                      </div>
                      {p.deskripsi && <p className="text-xs text-slate-600">{p.deskripsi}</p>}
                    </div>

                    <div className="text-right">
                      <p className="font-mono-num text-lg font-extrabold text-sky-700">
                        {p.total_suara ?? 0} suara
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {(p.menu_ids ?? []).length} menu kandidat
                      </p>
                    </div>
                  </div>

                  <div className="text-xs text-slate-500 flex flex-wrap gap-x-4 gap-y-1">
                    <span>Mulai: {new Date(p.waktu_mulai).toLocaleString("id-ID")}</span>
                    <span>Selesai: {new Date(p.waktu_selesai).toLocaleString("id-ID")}</span>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => copyLink(p.slug_publik)}
                      className="btn-interactive inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-sky-200 bg-sky-50 text-sky-700 text-xs font-semibold hover:bg-sky-100"
                    >
                      {copiedSlug === p.slug_publik ? (
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>{copiedSlug === p.slug_publik ? "Tersalin" : "Salin Tautan"}</span>
                    </button>

                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(`Pilih menu pada periode ${p.judul}: ${typeof window !== "undefined" ? window.location.origin : ""}/vote/${p.slug_publik}`)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-interactive inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs font-semibold hover:bg-emerald-100"
                    >
                      <span>Bagikan WhatsApp</span>
                    </a>
                    <Link
                      href={`/vote/${p.slug_publik}`}
                      target="_blank"
                      className="btn-interactive inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50"
                    >
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Buka Halaman</span>
                    </Link>

                    {p.mode_akses === "token" && (
                      <button
                        type="button"
                        onClick={() => handleGenerateTokens(p)}
                        className="btn-interactive inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-sky-50"
                      >
                        <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Buat Token</span>
                      </button>
                    )}

                    {p.status !== "aktif" ? (
                      <button
                        type="button"
                        onClick={() => updateStatus(p.id, "aktif")}
                        className="btn-interactive inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                      >
                        <Play className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Buka Voting</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => updateStatus(p.id, "ditutup")}
                        className="btn-interactive inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
                      >
                        <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Tutup Voting</span>
                      </button>
                    )}

                    {p.status === "draf" && (
                      <button
                        type="button"
                        onClick={() => handleDeleteDraft(p)}
                        aria-label={`Hapus ${p.judul}`}
                        className="btn-interactive inline-flex items-center justify-center px-3 py-2 rounded-xl border border-rose-200 text-rose-700 text-xs hover:bg-rose-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>

      {/* Modal Token Baru */}
      {generatedTokensModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 p-6 space-y-4 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">
              Token Akses Dibuat — {generatedTokensModal.judul}
            </h3>
            <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3">
              Salin atau catat daftar token berikut sekarang. Demi keamanan, sistem hanya menyimpan
              hash SHA-256 dan tidak menampilkan ulang token asli setelah modal ini ditutup.
            </p>
            <div className="max-h-64 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
              {generatedTokensModal.tokens.map((t) => (
                <div key={t.token} className="px-3.5 py-2 flex items-center justify-between text-xs">
                  <span className="text-slate-600">{t.label}</span>
                  <span className="font-mono-num font-bold text-slate-900">{t.token}</span>
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  const text = generatedTokensModal.tokens
                    .map((t) => `${t.label}: ${t.token}`)
                    .join("\n");
                  navigator.clipboard.writeText(text);
                }}
                className="btn-interactive px-4 py-2 rounded-xl border border-sky-200 bg-sky-50 text-sky-700 text-xs font-semibold"
              >
                Salin Semua Token
              </button>
              <button
                type="button"
                onClick={() => setGeneratedTokensModal(null)}
                className="btn-interactive px-4 py-2 rounded-xl bg-sky-600 text-white text-xs font-semibold"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
