import {
  dashboardSummaryForSppg,
  hasilForPeriode,
  menusForSppg,
  periodesForSppg,
} from "@/lib/local/store";
import type { AuthContext } from "@/lib/auth/session";
import type {
  DashboardSummary,
  HasilPeriodeSummary,
  MenuItem,
  PeriodeVoting,
} from "@/types/database";

export function resolveTenantSppgId(ctx: AuthContext, requestedSppgId?: string | null): string | null {
  if (ctx.profile.role === "platform_admin") {
    return requestedSppgId || ctx.profile.sppg_id || null;
  }
  return ctx.profile.sppg_id;
}

export async function fetchDashboardData(ctx: AuthContext, requestedSppgId?: string | null): Promise<DashboardSummary> {
  const sppgId = resolveTenantSppgId(ctx, requestedSppgId);
  if (!sppgId) {
    return {
      total_menu: 0,
      total_suara: 0,
      voting_aktif: 0,
      voting_selesai: 0,
      menu_terbanyak: null,
      aktivitas_terbaru: [],
    };
  }
  return dashboardSummaryForSppg(sppgId);
}

export async function fetchMenusForSppg(ctx: AuthContext, requestedSppgId?: string | null): Promise<MenuItem[]> {
  const sppgId = resolveTenantSppgId(ctx, requestedSppgId);
  if (!sppgId) return [];
  return menusForSppg(sppgId);
}

export async function fetchPeriodesForSppg(ctx: AuthContext, requestedSppgId?: string | null): Promise<PeriodeVoting[]> {
  const sppgId = resolveTenantSppgId(ctx, requestedSppgId);
  if (!sppgId) return [];
  return periodesForSppg(sppgId);
}

export async function fetchHasilForPeriode(
  ctx: AuthContext,
  periodeId: string
): Promise<HasilPeriodeSummary | null> {
  const summary = hasilForPeriode(periodeId);
  if (!summary) return null;
  if (ctx.profile.role !== "platform_admin" && summary.periode.sppg_id !== ctx.profile.sppg_id) {
    return null;
  }
  return summary;
}
