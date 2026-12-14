import React from "react";
import { requireAuthContext } from "@/lib/auth/session";
import { fetchMenusForSppg } from "@/lib/data/queries";
import { AppShell } from "@/components/AppShell";
import { MenuManagerClient } from "@/components/MenuManagerClient";

export const dynamic = "force-dynamic";

export default async function MenuPage() {
  const ctx = await requireAuthContext();
  const menus = await fetchMenusForSppg(ctx);

  return (
    <AppShell
      userName={ctx.profile.nama_lengkap}
      userRole={ctx.profile.role}
      sppgName={ctx.sppg?.nama}
      isPresentation={ctx.isPresentation}
    >
      <MenuManagerClient initialMenus={menus} />
    </AppShell>
  );
}
