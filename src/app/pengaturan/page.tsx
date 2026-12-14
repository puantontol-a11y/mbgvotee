import React from "react";
import { requireAuthContext } from "@/lib/auth/session";
import { teamMembersForSppg } from "@/lib/local/store";
import { AppShell } from "@/components/AppShell";
import { SettingsClient } from "@/components/SettingsClient";
import type { ProfilPengguna } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function PengaturanPage() {
  const ctx = await requireAuthContext();

  let teamMembers: Array<
    Pick<ProfilPengguna, "id" | "nama_lengkap" | "email" | "role" | "status_aktif">
  > = [
    {
      id: ctx.profile.id,
      nama_lengkap: ctx.profile.nama_lengkap,
      email: ctx.profile.email,
      role: ctx.profile.role,
      status_aktif: ctx.profile.status_aktif,
    },
  ];

  if (ctx.profile.sppg_id) {
    const data = teamMembersForSppg(ctx.profile.sppg_id);
    if (data.length > 0) {
      teamMembers = data;
    }
  }

  return (
    <AppShell
      userName={ctx.profile.nama_lengkap}
      userRole={ctx.profile.role}
      sppgName={ctx.sppg?.nama}
      isPresentation={ctx.isPresentation}
    >
      <SettingsClient sppg={ctx.sppg} profile={ctx.profile} teamMembers={teamMembers} />
    </AppShell>
  );
}
