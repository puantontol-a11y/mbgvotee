import React from "react";
import {
  getDemoDashboardSummary,
  getDemoPeriodResults,
  getDemoStore,
} from "@/lib/demo/demo-store";
import { DemoWorkspaceClient } from "@/components/DemoWorkspaceClient";

export const dynamic = "force-dynamic";

export default function DemoPage() {
  const store = getDemoStore();
  const sppg = store.sppgs[0];
  const menus = store.menus.filter((m) => m.sppg_id === sppg.id);
  const periodes = store.periodes
    .filter((p) => p.sppg_id === sppg.id)
    .map((p) => ({
      ...p,
      menu_ids: store.periodeMenus
        .filter((pm) => pm.periode_id === p.id)
        .map((pm) => pm.menu_id),
      total_suara: store.suara.filter((s) => s.periode_id === p.id).length,
    }));

  const results = periodes
    .map((p) => getDemoPeriodResults(p.id))
    .filter((r): r is NonNullable<typeof r> => r !== null);

  return (
    <DemoWorkspaceClient
      initialData={{
        is_demo: true,
        sppg,
        all_demo_sppgs: store.sppgs,
        summary: getDemoDashboardSummary(sppg.id),
        menus,
        periodes,
        results,
      }}
    />
  );
}
