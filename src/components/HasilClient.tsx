"use client";

import React, { useState } from "react";
import { Award, BarChart3, History } from "lucide-react";
import { getEffectivePeriodStatusLabel } from "@/lib/voting/results";
import type { HasilPeriodeSummary } from "@/types/database";

export function HasilClient({
  summaries,
}: {
  summaries: HasilPeriodeSummary[];
}) {
  const [selectedId, setSelectedId] = useState<string>(summaries[0]?.periode.id ?? "");
  const active = summaries.find((s) => s.periode.id === selectedId) ?? summaries[0] ?? null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Hasil Voting Menu</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Peringkat, persentase suara valid, grafik perbandingan, dan riwayat periode.
          </p>
        </div>

        {summaries.length > 0 && (
          <select
            value={active?.periode.id ?? ""}
            onChange={(e) => setSelectedId(e.target.value)}
            aria-label="Filter periode voting"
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
          Belum ada periode voting yang memiliki data hasil.
        </div>
      ) : (
        <>
          {/* Ringkasan Periode Terpilih */}
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Total Suara Valid
              </p>
              <p className="font-mono-num text-3xl font-extrabold text-sky-700 mt-2">
                {active.total_suara_valid}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Menu Peringkat #1
              </p>
              <p className="text-base font-extrabold text-slate-900 mt-2 truncate">
                {active.items[0] && active.total_suara_valid > 0
                  ? active.items[0].nama
                  : "Belum ada suara"}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Mode &amp; Status
              </p>
              <p className="text-base font-bold text-slate-900 mt-2">
                {active.periode.mode_akses === "token" ? "Token Unik" : "Tautan Publik"} •{" "}
                {getEffectivePeriodStatusLabel(active.periode).label}
              </p>
            </div>
          </div>

          {/* Grafik Perbandingan & Peringkat */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-sky-600" aria-hidden="true" />
              <h2 className="text-base font-bold text-slate-900">
                Grafik Perbandingan Suara — {active.periode.judul}
              </h2>
            </div>

            <div className="space-y-4">
              {active.items.map((item) => (
                <div key={item.menu_id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`font-mono-num inline-flex items-center justify-center w-7 h-7 rounded-lg text-xs font-bold shrink-0 ${
                          item.peringkat === 1 && item.jumlah_suara > 0
                            ? "bg-sky-600 text-white"
                            : "bg-sky-50 text-sky-800 border border-sky-200"
                        }`}
                      >
                        #{item.peringkat}
                      </span>
                      <span className="font-bold text-slate-900 truncate">{item.nama}</span>
                      {item.peringkat === 1 && item.jumlah_suara > 0 && (
                        <Award className="w-4 h-4 text-sky-600 shrink-0" aria-hidden="true" />
                      )}
                    </div>
                    <div className="font-mono-num text-xs font-semibold text-slate-700 shrink-0">
                      {item.jumlah_suara} suara ({item.persentase.toFixed(1)}%)
                    </div>
                  </div>

                  <div className="h-3 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-sky-600 transition-all duration-300"
                      style={{ width: `${Math.max(item.persentase, item.jumlah_suara > 0 ? 3 : 0)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Riwayat Semua Periode */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex items-center gap-2">
              <History className="w-5 h-5 text-sky-600" aria-hidden="true" />
              <h2 className="text-base font-bold text-slate-900">Riwayat Periode Voting</h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <th className="py-2.5 pr-4">Judul Periode</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5 pr-4">Total Suara</th>
                    <th className="py-2.5">Menu Teratas</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {summaries.map((s) => (
                    <tr key={s.periode.id} className="hover:bg-sky-50/40">
                      <td className="py-3 pr-4 font-semibold text-slate-900">
                        <button
                          type="button"
                          onClick={() => setSelectedId(s.periode.id)}
                          className="text-left hover:text-sky-700 underline-offset-2 hover:underline"
                        >
                          {s.periode.judul}
                        </button>
                      </td>
                      <td className="py-3 pr-4 text-xs">
                        {getEffectivePeriodStatusLabel(s.periode).label}
                      </td>
                      <td className="py-3 pr-4 font-mono-num font-bold text-slate-800">
                        {s.total_suara_valid}
                      </td>
                      <td className="py-3 text-xs text-slate-600">
                        {s.items[0] && s.total_suara_valid > 0 ? s.items[0].nama : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
