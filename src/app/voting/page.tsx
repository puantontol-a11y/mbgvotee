import React from "react";
import { requireAuthContext } from "@/lib/auth/session";
import { fetchMenusForSppg, fetchPeriodesForSppg } from "@/lib/data/queries";
import { AppShell } from "@/components/AppShell";
import { VotingManagerClient } from "@/components/VotingManagerClient";

export const dynamic = "force-dynamic";

export default async function VotingPage() {
  const ctx = await requireAuthContext();
  const [periodes, menus] = await Promise.all([
    fetchPeriodesForSppg(ctx),
    fetchMenusForSppg(ctx),
  ]);

  const activeMenus = menus.filter((m) => m.status_aktif);

  return (
    <AppShell
      userName={ctx.profile.nama_lengkap}
      userRole={ctx.profile.role}
      sppgName={ctx.sppg?.nama}
      isPresentation={ctx.isPresentation}
    >
      <VotingManagerClient initialPeriodes={periodes} activeMenus={activeMenus} />
    </AppShell>
  );
}
