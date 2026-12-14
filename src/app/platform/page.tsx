import React from "react";
import { requireAuthContext } from "@/lib/auth/session";
import { allSppgs } from "@/lib/local/store";
import { AppShell } from "@/components/AppShell";
import { PlatformAdminClient } from "@/components/PlatformAdminClient";

export const dynamic = "force-dynamic";

export default async function PlatformPage() {
  const ctx = await requireAuthContext(["platform_admin"]);

  return (
    <AppShell
      userName={ctx.profile.nama_lengkap}
      userRole={ctx.profile.role}
      sppgName={ctx.sppg?.nama}
      isPresentation={ctx.isPresentation}
    >
      <PlatformAdminClient initialSppgs={allSppgs()} />
    </AppShell>
  );
}
