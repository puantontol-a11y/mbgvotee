import { NextResponse } from "next/server";
import { getCurrentAuthContext } from "@/lib/auth/session";
import { buildVotingReportCsv, buildVotingReportPdfBuffer } from "@/lib/reports/export";
import { getDemoPeriodResults } from "@/lib/demo/demo-store";
import { addAuditLog, hasilForPeriode, persistDb } from "@/lib/local/store";
import type { HasilPeriodeSummary } from "@/types/database";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const periodeId = url.searchParams.get("periodeId")?.trim();
  const format = url.searchParams.get("format") === "pdf" ? "pdf" : "csv";
  const isDemoQuery = url.searchParams.get("demo") === "1";

  if (!periodeId) {
    return NextResponse.json({ error: "Parameter periodeId wajib diisi." }, { status: 400 });
  }

  let summary: HasilPeriodeSummary | null = null;

  if (isDemoQuery) {
    summary = getDemoPeriodResults(periodeId);
    if (!summary) {
      return NextResponse.json({ error: "Periode demo tidak ditemukan." }, { status: 404 });
    }
  } else {
    const ctx = await getCurrentAuthContext();
    if (!ctx) {
      return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 });
    }

    summary = hasilForPeriode(periodeId);

    if (!summary) {
      return NextResponse.json({ error: "Periode voting tidak ditemukan." }, { status: 404 });
    }

    if (ctx.profile.role !== "platform_admin" && summary.periode.sppg_id !== ctx.profile.sppg_id) {
      return NextResponse.json({ error: "Akses lintas-SPPG ditolak." }, { status: 403 });
    }

    addAuditLog({
      sppg_id: summary.periode.sppg_id,
      pengguna_id: ctx.userId,
      aksi: `EKSPOR_LAPORAN_${format.toUpperCase()}`,
      entitas: "periode_voting",
      entitas_id: periodeId,
      detail: { total_suara_valid: summary.total_suara_valid },
    });
    persistDb();
  }

  const safeSlug = summary.periode.slug_publik.replace(/[^a-z0-9-]/gi, "-");

  if (format === "pdf") {
    const pdfBytes = buildVotingReportPdfBuffer(summary);
    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="laporan-voting-${safeSlug}.pdf"`,
        "Cache-Control": "no-store",
      },
    });
  }

  const csvContent = buildVotingReportCsv(summary);
  return new NextResponse(csvContent, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="laporan-voting-${safeSlug}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
