import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type { HasilPeriodeSummary } from "@/types/database";

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = String(value ?? "");
  // Lindungi dari CSV formula injection (=, +, -, @)
  const sanitized = /^[=+\-@]/.test(str) ? `'${str}` : str;
  if (/[",\r\n]/.test(sanitized)) {
    return `"${sanitized.replace(/"/g, '""')}"`;
  }
  return sanitized;
}

export function buildVotingReportCsv(summary: HasilPeriodeSummary): string {
  const headerMeta = [
    ["Laporan Rekapitulasi Voting VOTE MBG"],
    ["SPPG", summary.sppg.nama],
    ["Kode SPPG", summary.sppg.kode_sppg],
    ["Periode Voting", summary.periode.judul],
    ["Status Periode", summary.periode.status],
    ["Mode Akses", summary.periode.mode_akses],
    ["Waktu Mulai", summary.periode.waktu_mulai],
    ["Waktu Selesai", summary.periode.waktu_selesai],
    ["Total Suara Valid", summary.total_suara_valid],
    [],
    ["Peringkat", "Nama Menu", "Kategori", "Jumlah Suara", "Persentase (%)"],
  ];

  const rows = summary.items.map((item) => [
    item.peringkat,
    item.nama,
    item.kategori,
    item.jumlah_suara,
    item.persentase.toFixed(1),
  ]);

  const csvLines = [...headerMeta, ...rows].map((row) =>
    row.map((cell) => escapeCsvCell(cell)).join(",")
  );

  // UTF-8 BOM agar Excel di Windows membaca karakter dengan benar
  return "\uFEFF" + csvLines.join("\r\n");
}

export function buildVotingReportPdfBuffer(summary: HasilPeriodeSummary): Uint8Array {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

  // Header brand strip (biru muda profesional)
  doc.setFillColor(2, 132, 199);
  doc.rect(0, 0, 210, 26, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("VOTE MBG — Rekapitulasi Hasil Voting Menu", 14, 12);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(`${summary.sppg.nama} (${summary.sppg.kode_sppg})`, 14, 19);

  // Informasi periode
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text(summary.periode.judul, 14, 36);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  const startLabel = new Date(summary.periode.waktu_mulai).toLocaleString("id-ID");
  const endLabel = new Date(summary.periode.waktu_selesai).toLocaleString("id-ID");
  doc.text(`Rentang Waktu: ${startLabel} — ${endLabel}`, 14, 43);
  doc.text(
    `Mode Akses: ${summary.periode.mode_akses.toUpperCase()}  |  Status: ${summary.periode.status.toUpperCase()}  |  Total Suara Valid: ${summary.total_suara_valid}`,
    14,
    49
  );

  autoTable(doc, {
    startY: 56,
    head: [["Peringkat", "Nama Menu", "Kategori", "Jumlah Suara", "Persentase"]],
    body: summary.items.map((item) => [
      `#${item.peringkat}`,
      item.nama,
      item.kategori,
      String(item.jumlah_suara),
      `${item.persentase.toFixed(1)}%`,
    ]),
    headStyles: {
      fillColor: [14, 165, 233],
      textColor: [255, 255, 255],
      fontStyle: "bold",
    },
    alternateRowStyles: {
      fillColor: [240, 249, 255],
    },
    styles: {
      fontSize: 9.5,
      cellPadding: 3.5,
    },
  });

  const pageHeight = doc.internal.pageSize.getHeight();
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Dicetak oleh VOTE MBG pada ${new Date().toLocaleString("id-ID")}`,
    14,
    pageHeight - 10
  );

  const arrayBuffer = doc.output("arraybuffer");
  return new Uint8Array(arrayBuffer);
}
