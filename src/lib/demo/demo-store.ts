import { hashAccessToken } from "@/lib/security/crypto";
import { validateVoteEligibility } from "@/lib/voting/validator";
import { computeVoteResults } from "@/lib/voting/results";
import type {
  DashboardSummary,
  HasilPeriodeSummary,
  KodeAkses,
  LogAktivitas,
  MenuItem,
  PeriodeVoting,
  Sppg,
  SuaraRecord,
} from "@/types/database";

/**
 * STORE DEMO TERPISAH (is_demo = true)
 * Digunakan HANYA untuk mode demonstrasi (/demo & /vote/demo-*) ketika
 * proyek belum terhubung ke instance Supabase produksi atau saat pratinjau demo.
 * Selalu terpisah dari data produksi SPPG.
 */
interface DemoStoreState {
  sppgs: Sppg[];
  menus: MenuItem[];
  periodes: PeriodeVoting[];
  periodeMenus: Array<{ periode_id: string; menu_id: string; sppg_id: string; urutan: number }>;
  kodeAkses: Array<KodeAkses & { token_hash: string; plain_hint: string }>;
  suara: Array<SuaraRecord & { voter_fingerprint_hash: string | null }>;
  logs: LogAktivitas[];
}

const DEMO_SPPG_1 = "11111111-1111-4111-8111-111111111101";
const DEMO_SPPG_2 = "11111111-1111-4111-8111-111111111102";

const globalForDemo = globalThis as unknown as { __voteMbgDemoStore?: DemoStoreState };

function createInitialDemoState(): DemoStoreState {
  const now = Date.now();
  const iso = (offsetHours: number) => new Date(now + offsetHours * 3600_000).toISOString();

  const sppgs: Sppg[] = [
    {
      id: DEMO_SPPG_1,
      kode_sppg: "demo-coblong",
      nama: "SPPG Kecamatan Baleendah (Demo)",
      alamat_kecamatan: "Jl. Ir. H. Juanda, Baleendah",
      kota: "Bandung",
      logo_url: "/images/demo/sppg-coblong.svg",
      kontak_email: "coblong.demo@votembg.example",
      status_aktif: true,
      is_demo: true,
      created_at: iso(-240),
      updated_at: iso(-24),
    },
    {
      id: DEMO_SPPG_2,
      kode_sppg: "demo-menteng",
      nama: "SPPG Kecamatan Menteng (Demo)",
      alamat_kecamatan: "Jl. Teuku Umar, Menteng",
      kota: "Jakarta Pusat",
      logo_url: "/images/demo/sppg-coblong.svg",
      kontak_email: "menteng.demo@votembg.example",
      status_aktif: true,
      is_demo: true,
      created_at: iso(-200),
      updated_at: iso(-20),
    },
  ];

  const m1 = "22222222-2222-4222-8222-222222222201";
  const m2 = "22222222-2222-4222-8222-222222222202";
  const m3 = "22222222-2222-4222-8222-222222222203";
  const m4 = "22222222-2222-4222-8222-222222222204";
  const m5 = "22222222-2222-4222-8222-222222222205";

  const menus: MenuItem[] = [
    {
      id: m1,
      sppg_id: DEMO_SPPG_1,
      nama: "Nasi Ayam Teriyaki & Tumis Brokoli",
      deskripsi:
        "Nasi putih pulen dengan dada ayam panggang saus teriyaki rendah garam, tumis brokoli wortel, dan jeruk manis.",
      kategori: "Paket Lengkap",
      foto_url: "/images/demo/ayam-teriyaki.svg",
      status_aktif: true,
      is_demo: true,
      created_at: iso(-180),
      updated_at: iso(-12),
      menu_gizi: {
        id: "g-1",
        menu_id: m1,
        sppg_id: DEMO_SPPG_1,
        energi_kkal: 640,
        protein_g: 28,
        karbohidrat_g: 78,
        lemak_g: 18,
        serat_g: 6.5,
        catatan_gizi: "Memenuhi standar kecukupan gizi anak sekolah.",
      },
      menu_bahan: [
        { id: "b-1", menu_id: m1, sppg_id: DEMO_SPPG_1, nama_bahan: "Beras Putih", jumlah: 150, satuan: "gram", urutan: 1 },
        { id: "b-2", menu_id: m1, sppg_id: DEMO_SPPG_1, nama_bahan: "Dada Ayam Tanpa Tulang", jumlah: 85, satuan: "gram", urutan: 2 },
        { id: "b-3", menu_id: m1, sppg_id: DEMO_SPPG_1, nama_bahan: "Brokoli & Wortel", jumlah: 70, satuan: "gram", urutan: 3 },
      ],
    },
    {
      id: m2,
      sppg_id: DEMO_SPPG_1,
      nama: "Nasi Ikan Kembung Bakar & Sayur Asem",
      deskripsi:
        "Ikan kembung bakar bumbu kuning kaya omega-3, sayur asem segar, tempe bacem panggang, dan potongan semangka.",
      kategori: "Paket Lengkap",
      foto_url: "/images/demo/ikan-kembung.svg",
      status_aktif: true,
      is_demo: true,
      created_at: iso(-160),
      updated_at: iso(-12),
      menu_gizi: {
        id: "g-2",
        menu_id: m2,
        sppg_id: DEMO_SPPG_1,
        energi_kkal: 610,
        protein_g: 29,
        karbohidrat_g: 74,
        lemak_g: 16,
        serat_g: 7.0,
        catatan_gizi: "Tinggi protein hewani dan asam lemak esensial.",
      },
      menu_bahan: [
        { id: "b-4", menu_id: m2, sppg_id: DEMO_SPPG_1, nama_bahan: "Ikan Kembung Segar", jumlah: 95, satuan: "gram", urutan: 1 },
        { id: "b-5", menu_id: m2, sppg_id: DEMO_SPPG_1, nama_bahan: "Tempe Kedelai", jumlah: 45, satuan: "gram", urutan: 2 },
      ],
    },
    {
      id: m3,
      sppg_id: DEMO_SPPG_1,
      nama: "Nasi Telur Balado Lembut & Sop Sayur",
      deskripsi:
        "Telur ayam rebus bumbu tomat tidak pedas, sop wortel buncis kentang, tahu kukus, dan pisang ambon.",
      kategori: "Paket Lengkap",
      foto_url: "/images/demo/telur-balado.svg",
      status_aktif: true,
      is_demo: true,
      created_at: iso(-140),
      updated_at: iso(-12),
      menu_gizi: {
        id: "g-3",
        menu_id: m3,
        sppg_id: DEMO_SPPG_1,
        energi_kkal: 595,
        protein_g: 22,
        karbohidrat_g: 76,
        lemak_g: 17,
        serat_g: 5.8,
        catatan_gizi: "Ramah untuk anak usia SD kelas awal.",
      },
      menu_bahan: [
        { id: "b-6", menu_id: m3, sppg_id: DEMO_SPPG_1, nama_bahan: "Telur Ayam", jumlah: 1, satuan: "butir", urutan: 1 },
        { id: "b-7", menu_id: m3, sppg_id: DEMO_SPPG_1, nama_bahan: "Wortel & Buncis", jumlah: 80, satuan: "gram", urutan: 2 },
      ],
    },
    {
      id: m4,
      sppg_id: DEMO_SPPG_2,
      nama: "Nasi Semur Daging Sapi & Capcay",
      deskripsi: "Daging sapi has dalam empuk bumbu semur manis dengan capcay sayuran segar.",
      kategori: "Paket Lengkap",
      foto_url: "/images/demo/ayam-teriyaki.svg",
      status_aktif: true,
      is_demo: true,
      created_at: iso(-120),
      updated_at: iso(-10),
    },
    {
      id: m5,
      sppg_id: DEMO_SPPG_2,
      nama: "Nasi Ayam Kecap & Tumis Kacang Panjang",
      deskripsi:
        "Ayam suwir bumbu kecap manis gurih tidak pedas, tumis kacang panjang wortel, telur dadar iris, dan buah jeruk.",
      kategori: "Paket Lengkap",
      foto_url: "/images/demo/ayam-teriyaki.svg",
      status_aktif: true,
      is_demo: true,
      created_at: iso(-110),
      updated_at: iso(-10),
      menu_gizi: {
        id: "g-5",
        menu_id: m5,
        sppg_id: DEMO_SPPG_2,
        energi_kkal: 625,
        protein_g: 26,
        karbohidrat_g: 75,
        lemak_g: 19,
        serat_g: 6.2,
        catatan_gizi: "Paket pendamping Nasi Semur Daging Sapi untuk uji voting SPPG Menteng.",
      },
      menu_bahan: [
        { id: "b-7", menu_id: m5, sppg_id: DEMO_SPPG_2, nama_bahan: "Dada Ayam Tanpa Tulang", jumlah: 85, satuan: "gram", urutan: 1 },
        { id: "b-8", menu_id: m5, sppg_id: DEMO_SPPG_2, nama_bahan: "Kacang Panjang & Wortel", jumlah: 70, satuan: "gram", urutan: 2 },
      ],
    },
  ];

  const p1 = "33333333-3333-4333-8333-333333333301";
  const p2 = "33333333-3333-4333-8333-333333333302";

  const periodes: PeriodeVoting[] = [
    {
      id: p1,
      sppg_id: DEMO_SPPG_1,
      judul: "Pemilihan Menu Makan Bergizi Pekan Depan",
      deskripsi:
        "Pilih satu paket menu favorit yang akan diprioritaskan pada jadwal penyajian pekan depan di wilayah SPPG Kecamatan Baleendah.",
      slug_publik: "demo-coblong-pekan-1",
      waktu_mulai: iso(-48),
      waktu_selesai: iso(168),
      status: "aktif",
      mode_akses: "publik",
      is_demo: true,
      created_by: null,
      created_at: iso(-72),
      updated_at: iso(-48),
    },
    {
      id: p2,
      sppg_id: DEMO_SPPG_1,
      judul: "Jajak Pendapat Menu Akhir Bulan (Demo Selesai)",
      deskripsi: "Periode demo yang telah selesai untuk pratinjau hasil dan ekspor laporan.",
      slug_publik: "demo-coblong-arsip",
      waktu_mulai: iso(-360),
      waktu_selesai: iso(-120),
      status: "selesai",
      mode_akses: "token",
      is_demo: true,
      created_by: null,
      created_at: iso(-380),
      updated_at: iso(-120),
    },
  ];

  const periodeMenus = [
    { periode_id: p1, menu_id: m1, sppg_id: DEMO_SPPG_1, urutan: 1 },
    { periode_id: p1, menu_id: m2, sppg_id: DEMO_SPPG_1, urutan: 2 },
    { periode_id: p1, menu_id: m3, sppg_id: DEMO_SPPG_1, urutan: 3 },
    { periode_id: p2, menu_id: m1, sppg_id: DEMO_SPPG_1, urutan: 1 },
    { periode_id: p2, menu_id: m2, sppg_id: DEMO_SPPG_1, urutan: 2 },
    { periode_id: p2, menu_id: m3, sppg_id: DEMO_SPPG_1, urutan: 3 },
  ];

  const suara: Array<SuaraRecord & { voter_fingerprint_hash: string | null }> = [];
  const pushDemoVotes = (periodeId: string, menuId: string, count: number) => {
    for (let i = 0; i < count; i++) {
      suara.push({
        id: `demo-vote-${periodeId}-${menuId}-${i}`,
        periode_id: periodeId,
        menu_id: menuId,
        sppg_id: DEMO_SPPG_1,
        kode_akses_id: null,
        voter_fingerprint_hash: hashAccessToken(`DEMO-VOTER-${periodeId}-${menuId}-${i}`),
        waktu_suara: iso(-Math.max(1, i % 24)),
      });
    }
  };

  pushDemoVotes(p1, m1, 42);
  pushDemoVotes(p1, m2, 29);
  pushDemoVotes(p1, m3, 18);
  pushDemoVotes(p2, m2, 64);
  pushDemoVotes(p2, m1, 51);
  pushDemoVotes(p2, m3, 33);

  const demoTokens = ["MBG-DEMO-1001", "MBG-DEMO-1002", "MBG-DEMO-1003"];
  const kodeAkses = demoTokens.map((plain, idx) => ({
    id: `demo-tok-${idx + 1}`,
    periode_id: p1,
    sppg_id: DEMO_SPPG_1,
    token_hash: hashAccessToken(plain),
    plain_hint: plain,
    label_penerima: `Penerima Demo #${idx + 1}`,
    status_terpakai: false,
    waktu_terpakai: null,
    aktif: true,
    created_at: iso(-48),
  }));

  const logs: LogAktivitas[] = [
    {
      id: "demo-log-1",
      sppg_id: DEMO_SPPG_1,
      pengguna_id: null,
      aksi: "AKTIFKAN_PERIODE",
      entitas: "periode_voting",
      entitas_id: p1,
      detail: { judul: "Pemilihan Menu Makan Bergizi Pekan Depan" },
      created_at: iso(-48),
    },
    {
      id: "demo-log-2",
      sppg_id: DEMO_SPPG_1,
      pengguna_id: null,
      aksi: "TAMBAH_MENU",
      entitas: "menu",
      entitas_id: m1,
      detail: { nama: "Nasi Ayam Teriyaki & Tumis Brokoli" },
      created_at: iso(-72),
    },
  ];

  return { sppgs, menus, periodes, periodeMenus, kodeAkses, suara, logs };
}

export function getDemoStore(): DemoStoreState {
  if (!globalForDemo.__voteMbgDemoStore) {
    globalForDemo.__voteMbgDemoStore = createInitialDemoState();
  }
  return globalForDemo.__voteMbgDemoStore;
}

export function getDemoDashboardSummary(sppgId: string = DEMO_SPPG_1): DashboardSummary {
  const store = getDemoStore();
  const sppgMenus = store.menus.filter((m) => m.sppg_id === sppgId);
  const sppgPeriodes = store.periodes.filter((p) => p.sppg_id === sppgId);
  const sppgVotes = store.suara.filter((v) => v.sppg_id === sppgId);

  const countByMenu = new Map<string, number>();
  for (const v of sppgVotes) {
    countByMenu.set(v.menu_id, (countByMenu.get(v.menu_id) ?? 0) + 1);
  }

  let topMenu: DashboardSummary["menu_terbanyak"] = null;
  for (const menu of sppgMenus) {
    const c = countByMenu.get(menu.id) ?? 0;
    if (!topMenu || c > topMenu.jumlah_suara) {
      topMenu = { menu_id: menu.id, nama: menu.nama, jumlah_suara: c };
    }
  }

  return {
    total_menu: sppgMenus.length,
    total_suara: sppgVotes.length,
    voting_aktif: sppgPeriodes.filter((p) => p.status === "aktif").length,
    voting_selesai: sppgPeriodes.filter((p) => p.status === "selesai" || p.status === "ditutup").length,
    menu_terbanyak: topMenu && topMenu.jumlah_suara > 0 ? topMenu : null,
    aktivitas_terbaru: store.logs.filter((l) => l.sppg_id === sppgId).slice(0, 8),
  };
}

export function getDemoPublicPeriod(slug: string) {
  const store = getDemoStore();
  const periode = store.periodes.find((p) => p.slug_publik === slug.trim().toLowerCase());
  if (!periode) return null;

  const sppg = store.sppgs.find((s) => s.id === periode.sppg_id);
  if (!sppg || !sppg.status_aktif) return null;

  const pmLinks = store.periodeMenus
    .filter((pm) => pm.periode_id === periode.id)
    .sort((a, b) => a.urutan - b.urutan);

  const menus = pmLinks
    .map((pm) => store.menus.find((m) => m.id === pm.menu_id && m.status_aktif))
    .filter((m): m is MenuItem => Boolean(m));

  return { periode, sppg, menus };
}

export function submitDemoVote(params: {
  slug: string;
  menuId: string;
  tokenPlain?: string;
  fingerprintHash?: string;
}) {
  const store = getDemoStore();
  const periode = store.periodes.find((p) => p.slug_publik === params.slug.trim().toLowerCase()) ?? null;
  const sppg = periode ? store.sppgs.find((s) => s.id === periode.sppg_id) ?? null : null;

  const allowedMenuIds = new Set(
    periode ? store.periodeMenus.filter((pm) => pm.periode_id === periode.id).map((pm) => pm.menu_id) : []
  );
  const activeMenusById = new Map(store.menus.map((m) => [m.id, m]));
  const tokenHash = params.tokenPlain ? hashAccessToken(params.tokenPlain) : null;
  const matchedToken =
    periode && tokenHash
      ? store.kodeAkses.find((k) => k.periode_id === periode.id && k.token_hash === tokenHash) ?? null
      : null;

  const hasExistingFp =
    periode && params.fingerprintHash
      ? store.suara.some(
          (s) => s.periode_id === periode.id && s.voter_fingerprint_hash === params.fingerprintHash
        )
      : false;

  const validation = validateVoteEligibility({
    now: new Date(),
    sppg,
    periode,
    allowedMenuIds,
    activeMenusById,
    selectedMenuId: params.menuId,
    tokenHash,
    matchedAccessToken: matchedToken,
    fingerprintHash: params.fingerprintHash ?? null,
    hasExistingFingerprintVote: hasExistingFp,
  });

  if (!validation.ok) {
    return validation;
  }

  const nowIso = new Date().toISOString();
  if (periode!.mode_akses === "token" && matchedToken) {
    matchedToken.status_terpakai = true;
    matchedToken.waktu_terpakai = nowIso;
  }

  const suaraId = `demo-vote-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  store.suara.push({
    id: suaraId,
    periode_id: periode!.id,
    menu_id: params.menuId,
    sppg_id: periode!.sppg_id,
    kode_akses_id: matchedToken ? matchedToken.id : null,
    voter_fingerprint_hash: matchedToken ? null : params.fingerprintHash ?? null,
    waktu_suara: nowIso,
  });

  store.logs.unshift({
    id: `demo-log-${Date.now()}`,
    sppg_id: periode!.sppg_id,
    pengguna_id: null,
    aksi: "SUBMIT_VOTE",
    entitas: "suara",
    entitas_id: suaraId,
    detail: { periode_id: periode!.id, menu_id: params.menuId, is_demo: true },
    created_at: nowIso,
  });

  return {
    ok: true as const,
    suara_id: suaraId,
    waktu_suara: nowIso,
    message: "Suara demo berhasil dicatat.",
  };
}

export function getDemoPeriodResults(periodeId: string): HasilPeriodeSummary | null {
  const store = getDemoStore();
  const periode = store.periodes.find((p) => p.id === periodeId);
  if (!periode) return null;
  const sppg = store.sppgs.find((s) => s.id === periode.sppg_id);
  if (!sppg) return null;

  const pmLinks = store.periodeMenus.filter((pm) => pm.periode_id === periode.id);
  const menus = pmLinks
    .map((pm) => store.menus.find((m) => m.id === pm.menu_id))
    .filter((m): m is MenuItem => Boolean(m));

  const votes = store.suara.filter((v) => v.periode_id === periode.id);
  const { totalSuaraValid, items } = computeVoteResults(menus, votes);
  const tokens = store.kodeAkses.filter((k) => k.periode_id === periode.id);

  return {
    periode,
    sppg,
    total_suara_valid: totalSuaraValid,
    total_token_dibuat: tokens.length,
    total_token_terpakai: tokens.filter((t) => t.status_terpakai).length,
    items,
  };
}
