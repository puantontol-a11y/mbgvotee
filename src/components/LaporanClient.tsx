"use client";

import React, { useState } from "react";
import { Download, FileSpreadsheet, FileText } from "lucide-react";
import type { HasilPeriodeSummary } from "@/types/database";

export function LaporanClient({
  summaries,
  isDemo = false,
}: {
  summaries: HasilPeriodeSummary[];
  isDemo?: boolean;
}) {
  const [selectedId, setSelectedId] = useState<string>(summaries[0]?.periode.id ?? "");
  const active = summaries.find((s) => s.periode.id === selectedId) ?? summaries[0] ?? null;

  function buildExportUrl(format: "csv" | "pdf") {
    if (!active) return "#";
    const base = `/api/laporan/export?periodeId=${encodeURIComponent(active.periode.id)}&format=${format}`;
    return isDemo ? `${base}&demo=1` : base;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Laporan Rekapitulasi Voting</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Tinjau ringkasan per periode dan ekspor ke format CSV atau PDF siap cetak.
          </p>
        </div>

        {summaries.length > 0 && (
          <select
            value={active?.periode.id ?? ""}
            onChange={(e) => setSelectedId(e.target.value)}
            aria-label="Filter periode laporan"
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-800 max-w-xs"
          >
            {summaries.map((s) => (
              <option key={s.periode.id} value={s.periode.id}>
                {s.periode.judul}
              </option>
            ))}
          </select>
        )}
      </div>

      {!active ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-600">
          Belum ada periode voting yang dapat dibuatkan laporan.
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-100">
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-sky-600">
                {active.sppg.nama}
              </p>
              <h2 className="text-lg font-extrabold text-slate-900">{active.periode.judul}</h2>
              <p className="text-xs text-slate-500">
                {new Date(active.periode.waktu_mulai).toLocaleString("id-ID")} —{" "}
                {new Date(active.periode.waktu_selesai).toLocaleString("id-ID")}
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <a
                href={buildExportUrl("csv")}
                className="btn-interactive inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-sky-200 bg-sky-50 text-sky-700 text-xs font-semibold hover:bg-sky-100"
              >
                <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
                <span>Ekspor CSV</span>
              </a>
              <a
                href={buildExportUrl("pdf")}
                className="btn-interactive inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700"
              >
                <FileText className="w-4 h-4" aria-hidden="true" />
                <span>Ekspor PDF</span>
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2.5 pr-4">Peringkat</th>
                  <th className="py-2.5 pr-4">Nama Menu</th>
                  <th className="py-2.5 pr-4">Kategori</th>
                  <th className="py-2.5 pr-4 text-right">Jumlah Suara</th>
                  <th className="py-2.5 text-right">Persentase</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {active.items.map((item) => (
                  <tr key={item.menu_id}>
                    <td className="py-3 pr-4 font-mono-num font-bold text-sky-700">
                      #{item.peringkat}
                    </td>
                    <td className="py-3 pr-4 font-semibold text-slate-900">{item.nama}</td>
                    <td className="py-3 pr-4 text-xs text-slate-600">{item.kategori}</td>
                    <td className="py-3 pr-4 font-mono-num font-bold text-slate-900 text-right">
                      {item.jumlah_suara}
                    </td>
                    <td className="py-3 font-mono-num text-slate-700 text-right">
                      {item.persentase.toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-slate-200 font-bold text-slate-900">
                  <td colSpan={3} className="py-3 pr-4">
                    Total Suara Valid
                  </td>
                  <td className="py-3 pr-4 font-mono-num text-right">
                    {active.total_suara_valid}
                  </td>
                  <td className="py-3 font-mono-num text-right">
                    {active.total_suara_valid > 0 ? "100.0%" : "0.0%"}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
