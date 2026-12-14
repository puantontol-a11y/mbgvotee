import type { HasilMenuItem, PeriodeVoting } from "@/types/database";

/**
 * Menghitung peringkat, persentase, dan rekap hasil voting dari suara mentah.
 */
export function computeVoteResults(
  menus: Array<{
    id: string;
    nama: string;
    kategori: HasilMenuItem["kategori"];
    foto_url: string | null;
  }>,
  votes: Array<{ menu_id: string }>
): { totalSuaraValid: number; items: HasilMenuItem[] } {
  const counts = new Map<string, number>();
  for (const menu of menus) {
    counts.set(menu.id, 0);
  }

  let totalSuaraValid = 0;
  for (const v of votes) {
    if (counts.has(v.menu_id)) {
      counts.set(v.menu_id, (counts.get(v.menu_id) ?? 0) + 1);
      totalSuaraValid += 1;
    }
  }

  const sorted = [...menus]
    .map((menu) => {
      const jumlah_suara = counts.get(menu.id) ?? 0;
      const persentase =
        totalSuaraValid > 0 ? Math.round((jumlah_suara / totalSuaraValid) * 1000) / 10 : 0;
      return {
        menu_id: menu.id,
        nama: menu.nama,
        kategori: menu.kategori,
        foto_url: menu.foto_url,
        jumlah_suara,
        persentase,
        peringkat: 0,
      };
    })
    .sort((a, b) => b.jumlah_suara - a.jumlah_suara || a.nama.localeCompare(b.nama, "id"));

  let currentRank = 1;
  for (let i = 0; i < sorted.length; i++) {
    if (i > 0 && sorted[i].jumlah_suara < sorted[i - 1].jumlah_suara) {
      currentRank = i + 1;
    }
    sorted[i].peringkat = currentRank;
  }

  return { totalSuaraValid, items: sorted };
}

export function getEffectivePeriodStatusLabel(
  periode: Pick<PeriodeVoting, "status" | "waktu_mulai" | "waktu_selesai">,
  now: Date = new Date()
): { label: string; tone: "sky" | "emerald" | "amber" | "slate" | "rose" } {
  if (periode.status === "draf") return { label: "Draf", tone: "slate" };
  if (periode.status === "ditutup") return { label: "Ditutup", tone: "rose" };
  if (periode.status === "selesai") return { label: "Selesai", tone: "slate" };

  const nowMs = now.getTime();
  const startMs = new Date(periode.waktu_mulai).getTime();
  const endMs = new Date(periode.waktu_selesai).getTime();

  if (nowMs < startMs) return { label: "Terjadwal", tone: "amber" };
  if (nowMs > endMs) return { label: "Berakhir", tone: "slate" };
  return { label: "Aktif", tone: "emerald" };
}
