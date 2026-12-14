import React from "react";
import { requireAuthContext } from "@/lib/auth/session";
import { fetchHasilForPeriode, fetchPeriodesForSppg } from "@/lib/data/queries";
import { AppShell } from "@/components/AppShell";
import { LaporanClient } from "@/components/LaporanClient";
import type { HasilPeriodeSummary } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function LaporanPage() {
  const ctx = await requireAuthContext();
  const periodes = await fetchPeriodesForSppg(ctx);

  const summariesRaw = await Promise.all(
    periodes.map((p) => fetchHasilForPeriode(ctx, p.id))
  );
  const summaries = summariesRaw.filter((s): s is HasilPeriodeSummary => s !== null);

  return (
    <AppShell
      userName={ctx.profile.nama_lengkap}
      userRole={ctx.profile.role}
      sppgName={ctx.sppg?.nama}
      isPresentation={ctx.isPresentation}
    >
      <LaporanClient summaries={summaries} />
    </AppShell>
  );
}
