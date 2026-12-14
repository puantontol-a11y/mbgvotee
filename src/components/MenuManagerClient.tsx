"use client";

import React, { useState } from "react";
import {
  Edit3,
  Plus,
  Search,
  Trash2,
  Upload,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { MENU_KATEGORI_LIST } from "@/lib/validation/schemas";
import type { MenuItem, MenuKategori } from "@/types/database";

interface BahanDraft {
  nama_bahan: string;
  jumlah: string;
  satuan: string;
}

export function MenuManagerClient({ initialMenus }: { initialMenus: MenuItem[] }) {
  const [menus, setMenus] = useState<MenuItem[]>(initialMenus);
  const [search, setSearch] = useState("");
  const [filterKategori, setFilterKategori] = useState<string>("Semua");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form state
  const [nama, setNama] = useState("");
  const [deskripsi, setDeskripsi] = useState("");
  const [kategori, setKategori] = useState<MenuKategori>("Paket Lengkap");
  const [fotoUrl, setFotoUrl] = useState("");
  const [statusAktif, setStatusAktif] = useState(true);
  const [energiKkal, setEnergiKkal] = useState("");
  const [proteinG, setProteinG] = useState("");
  const [karbohidratG, setKarbohidratG] = useState("");
  const [lemakG, setLemakG] = useState("");
  const [seratG, setSeratG] = useState("");
  const [catatanGizi, setCatatanGizi] = useState("");
  const [bahanList, setBahanList] = useState<BahanDraft[]>([]);

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  function openCreateModal() {
    setEditingId(null);
    setNama("");
    setDeskripsi("");
    setKategori("Paket Lengkap");
    setFotoUrl("");
    setStatusAktif(true);
    setEnergiKkal("");
    setProteinG("");
    setKarbohidratG("");
    setLemakG("");
    setSeratG("");
    setCatatanGizi("");
    setBahanList([]);
    setModalOpen(true);
  }

  function openEditModal(item: MenuItem) {
    setEditingId(item.id);
    setNama(item.nama);
    setDeskripsi(item.deskripsi);
    setKategori(item.kategori);
    setFotoUrl(item.foto_url ?? "");
    setStatusAktif(item.status_aktif);
    setEnergiKkal(item.menu_gizi?.energi_kkal != null ? String(item.menu_gizi.energi_kkal) : "");
    setProteinG(item.menu_gizi?.protein_g != null ? String(item.menu_gizi.protein_g) : "");
    setKarbohidratG(
      item.menu_gizi?.karbohidrat_g != null ? String(item.menu_gizi.karbohidrat_g) : ""
    );
    setLemakG(item.menu_gizi?.lemak_g != null ? String(item.menu_gizi.lemak_g) : "");
    setSeratG(item.menu_gizi?.serat_g != null ? String(item.menu_gizi.serat_g) : "");
    setCatatanGizi(item.menu_gizi?.catatan_gizi ?? "");
    setBahanList(
      (item.menu_bahan ?? []).map((b) => ({
        nama_bahan: b.nama_bahan,
        jumlah: b.jumlah != null ? String(b.jumlah) : "",
        satuan: b.satuan ?? "",
      }))
    );
    setModalOpen(true);
  }

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("bucket", "menu-photos");
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: "err", text: json.error || "Gagal mengunggah foto menu." });
        return;
      }
      setFotoUrl(json.url);
    } finally {
      setUploading(false);
    }
  }

  async function refreshMenus() {
    const res = await fetch("/api/menu");
    const json = await res.json();
    if (res.ok && Array.isArray(json.menus)) {
      setMenus(json.menus);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    const parseNum = (val: string) => (val.trim() === "" ? null : Number(val));
    const payload = {
      nama,
      deskripsi,
      kategori,
      foto_url: fotoUrl || null,
      status_aktif: statusAktif,
      gizi: {
        energi_kkal: parseNum(energiKkal),
        protein_g: parseNum(proteinG),
        karbohidrat_g: parseNum(karbohidratG),
        lemak_g: parseNum(lemakG),
        serat_g: parseNum(seratG),
        catatan_gizi: catatanGizi.trim() || null,
      },
      bahan: bahanList
        .filter((b) => b.nama_bahan.trim().length > 0)
        .map((b) => ({
          nama_bahan: b.nama_bahan.trim(),
          jumlah: parseNum(b.jumlah),
          satuan: b.satuan.trim() || null,
        })),
    };

    try {
      const endpoint = editingId ? `/api/menu/${editingId}` : "/api/menu";
      const method = editingId ? "PATCH" : "POST";
      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: "err", text: json.error || "Gagal menyimpan menu." });
        return;
      }
      await refreshMenus();
      setModalOpen(false);
      setFeedback({
        type: "ok",
        text: editingId ? "Menu berhasil diperbarui." : "Menu baru berhasil ditambahkan.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(item: MenuItem) {
    const res = await fetch(`/api/menu/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status_aktif: !item.status_aktif }),
    });
    if (res.ok) {
      setMenus((prev) =>
        prev.map((m) => (m.id === item.id ? { ...m, status_aktif: !m.status_aktif } : m))
      );
    }
  }

  async function handleDelete(item: MenuItem) {
    if (!window.confirm(`Hapus menu "${item.nama}"?`)) return;
    const res = await fetch(`/api/menu/${item.id}`, { method: "DELETE" });
    if (res.ok) {
      setMenus((prev) => prev.filter((m) => m.id !== item.id));
      setFeedback({ type: "ok", text: `Menu "${item.nama}" dihapus.` });
    } else {
      const json = await res.json().catch(() => ({}));
      setFeedback({ type: "err", text: json.error || "Gagal menghapus menu." });
    }
  }

  const filtered = menus.filter((m) => {
    const matchSearch =
      m.nama.toLowerCase().includes(search.toLowerCase()) ||
      m.deskripsi.toLowerCase().includes(search.toLowerCase());
    const matchCat = filterKategori === "Semua" || m.kategori === filterKategori;
    return matchSearch && matchCat;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Manajemen Menu SPPG</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Kelola katalog hidangan, foto, info gizi opsional, dan bahan makanan.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="btn-interactive inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Tambah Menu</span>
        </button>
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

      {/* Filter & Pencarian */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama atau deskripsi menu..."
            aria-label="Cari menu"
            className="w-full min-h-[44px] pl-10 pr-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm"
          />
        </div>
        <select
          value={filterKategori}
          onChange={(e) => setFilterKategori(e.target.value)}
          aria-label="Filter kategori menu"
          className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-700"
        >
          <option value="Semua">Semua Kategori</option>
          {MENU_KATEGORI_LIST.map((kat) => (
            <option key={kat} value={kat}>
              {kat}
            </option>
          ))}
        </select>
      </div>

      {/* Daftar Menu */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center space-y-3">
          <UtensilsCrossed className="w-8 h-8 text-sky-500 mx-auto" aria-hidden="true" />
          <p className="text-sm font-semibold text-slate-800">Belum ada menu yang sesuai</p>
          <p className="text-xs text-slate-500">
            Tambahkan menu pertama Anda untuk mulai membuat periode voting.
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="hover-card hover-photo rounded-2xl border border-slate-200 bg-white overflow-hidden flex flex-col"
            >
              <div className="aspect-[16/10] bg-sky-50 overflow-hidden">
                {item.foto_url ? (
                  <img
                    src={item.foto_url}
                    alt={item.nama}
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
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
                      {item.kategori}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleToggleActive(item)}
                      className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                        item.status_aktif
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-slate-100 text-slate-600 border-slate-200"
                      }`}
                    >
                      {item.status_aktif ? "Aktif" : "Nonaktif"}
                    </button>
                  </div>

                  <h2 className="text-base font-bold text-slate-900">{item.nama}</h2>
                  <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                    {item.deskripsi}
                  </p>

                  {item.menu_gizi?.energi_kkal != null && (
                    <p className="font-mono-num text-[11px] text-sky-700 font-medium">
                      {item.menu_gizi.energi_kkal} kkal
                      {item.menu_gizi.protein_g != null
                        ? ` • Protein ${item.menu_gizi.protein_g} g`
                        : ""}
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEditModal(item)}
                    className="btn-interactive flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-sky-50 hover:text-sky-700"
                  >
                    <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item)}
                    aria-label={`Hapus ${item.nama}`}
                    className="btn-interactive inline-flex items-center justify-center px-3 py-2 rounded-xl border border-rose-200 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Modal Tambah / Edit Menu */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="menu-modal-title"
            className="w-full max-w-2xl rounded-2xl bg-white border border-slate-200 shadow-xl my-8 overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 id="menu-modal-title" className="text-lg font-bold text-slate-900">
                {editingId ? "Edit Menu" : "Tambah Menu Baru"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Tutup modal"
                className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label htmlFor="m_nama" className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Menu *
                  </label>
                  <input
                    id="m_nama"
                    required
                    value={nama}
                    onChange={(e) => setNama(e.target.value)}
                    placeholder="Contoh: Nasi Ayam Teriyaki & Tumis Brokoli"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="m_kat" className="block text-xs font-semibold text-slate-700 mb-1">
                    Kategori *
                  </label>
                  <select
                    id="m_kat"
                    value={kategori}
                    onChange={(e) => setKategori(e.target.value as MenuKategori)}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  >
                    {MENU_KATEGORI_LIST.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-end">
                  <label className="inline-flex items-center gap-2.5 min-h-[44px] cursor-pointer text-sm font-medium text-slate-800">
                    <input
                      type="checkbox"
                      checked={statusAktif}
                      onChange={(e) => setStatusAktif(e.target.checked)}
                      className="w-4 h-4 rounded border-slate-300 text-sky-600"
                    />
                    <span>Menu aktif (dapat dipilih saat voting)</span>
                  </label>
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="m_desc" className="block text-xs font-semibold text-slate-700 mb-1">
                    Deskripsi Menu *
                  </label>
                  <textarea
                    id="m_desc"
                    required
                    rows={3}
                    value={deskripsi}
                    onChange={(e) => setDeskripsi(e.target.value)}
                    placeholder="Jelaskan komponen hidangan dan cita rasa menu..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div className="sm:col-span-2 space-y-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    Foto Menu (Opsional)
                  </label>
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="btn-interactive inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-sky-200 bg-sky-50 text-sky-700 text-xs font-semibold cursor-pointer hover:bg-sky-100">
                      <Upload className="w-4 h-4" aria-hidden="true" />
                      <span>{uploading ? "Mengunggah..." : "Unggah Foto"}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handlePhotoUpload}
                        className="sr-only"
                      />
                    </label>
                    {fotoUrl && (
                      <span className="text-xs text-emerald-700 font-medium truncate max-w-xs">
                        Foto terpasang
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Informasi Gizi Opsional */}
              <div className="pt-4 border-t border-slate-100 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-sky-700">
                  Informasi Gizi (Opsional)
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={energiKkal}
                    onChange={(e) => setEnergiKkal(e.target.value)}
                    placeholder="Energi (kkal)"
                    className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-xs"
                  />
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={proteinG}
                    onChange={(e) => setProteinG(e.target.value)}
                    placeholder="Protein (g)"
                    className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-xs"
                  />
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={karbohidratG}
                    onChange={(e) => setKarbohidratG(e.target.value)}
                    placeholder="Karbo (g)"
                    className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-xs"
                  />
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={lemakG}
                    onChange={(e) => setLemakG(e.target.value)}
                    placeholder="Lemak (g)"
                    className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-xs"
                  />
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={seratG}
                    onChange={(e) => setSeratG(e.target.value)}
                    placeholder="Serat (g)"
                    className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-xs"
                  />
                </div>
                <input
                  value={catatanGizi}
                  onChange={(e) => setCatatanGizi(e.target.value)}
                  placeholder="Catatan gizi singkat (opsional)"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>

              {/* Bahan Makanan Opsional */}
              <div className="pt-4 border-t border-slate-100 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-sky-700">
                    Bahan Makanan (Opsional)
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      setBahanList((prev) => [...prev, { nama_bahan: "", jumlah: "", satuan: "" }])
                    }
                    className="text-xs font-semibold text-sky-700 hover:underline py-1"
                  >
                    + Tambah Baris Bahan
                  </button>
                </div>

                {bahanList.map((row, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2">
                    <input
                      value={row.nama_bahan}
                      onChange={(e) =>
                        setBahanList((prev) =>
                          prev.map((r, i) => (i === idx ? { ...r, nama_bahan: e.target.value } : r))
                        )
                      }
                      placeholder="Nama bahan"
                      className="col-span-6 min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-xs"
                    />
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      value={row.jumlah}
                      onChange={(e) =>
                        setBahanList((prev) =>
                          prev.map((r, i) => (i === idx ? { ...r, jumlah: e.target.value } : r))
                        )
                      }
                      placeholder="Jumlah"
                      className="col-span-3 min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-xs"
                    />
                    <div className="col-span-3 flex gap-1">
                      <input
                        value={row.satuan}
                        onChange={(e) =>
                          setBahanList((prev) =>
                            prev.map((r, i) => (i === idx ? { ...r, satuan: e.target.value } : r))
                          )
                        }
                        placeholder="Satuan"
                        className="w-full min-h-[44px] px-2.5 py-2 rounded-xl border border-slate-300 text-xs"
                      />
                      <button
                        type="button"
                        aria-label="Hapus bahan"
                        onClick={() =>
                          setBahanList((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="px-2 rounded-xl text-rose-600 hover:bg-rose-50"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="btn-interactive px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-interactive px-5 py-2.5 rounded-xl bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 disabled:opacity-60"
                >
                  {saving ? "Menyimpan..." : editingId ? "Simpan Perubahan" : "Simpan Menu"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
