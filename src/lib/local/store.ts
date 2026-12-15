import crypto from "crypto";
import fs from "fs";
import path from "path";
import { ADMIN_ACCOUNT, LOCAL_ADMIN_NAME } from "@/lib/auth/config";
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
  ProfilPengguna,
  Sppg,
  SuaraRecord,
} from "@/types/database";

/**
 * Prototype store lokal (tanpa Supabase): seluruh data disimpan di
 * data/local-db.json pada server yang sama. ponytail: satu proses Node,
 * tulis sinkron per mutasi — cukup untuk prototype/dev lokal; naik ke
 * SQLite/Postgres bila butuh multi-proses/produksi bersamaan.
 */
export interface LocalUser extends ProfilPengguna {
  password_hash: string;
}

export interface LocalKodeAkses extends KodeAkses {
  token_hash: string;
}

export interface LocalSuara extends SuaraRecord {
  voter_fingerprint_hash: string | null;
  ip_hash?: string | null;
}

export interface LocalLog extends LogAktivitas {
  ip_hash?: string | null;
}

export interface LocalDb {
  version: 1;
  sppgs: Sppg[];
  users: LocalUser[];
  menus: MenuItem[];
  periodes: PeriodeVoting[];
  periodeMenus: Array<{ periode_id: string; menu_id: string; sppg_id: string; urutan: number }>;
  kodeAkses: LocalKodeAkses[];
  suara: LocalSuara[];
  logs: LocalLog[];
}

export interface AuditInput {
  sppg_id: string | null;
  pengguna_id: string | null;
  aksi: string;
  entitas: string;
  entitas_id?: string | null;
  detail?: Record<string, unknown>;
  ip_hash?: string | null;
}

const globalForDb = globalThis as unknown as { __voteMbgLocalDb?: LocalDb };

function dbPath(): string {
  return process.env.LOCAL_DB_PATH?.trim() || path.join(process.cwd(), "data", "local-db.json");
}

export function hashLocalPassword(plain: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(plain, salt, 64).toString("hex");
  return `scrypt:${salt}:${hash}`;
}

export function verifyLocalPassword(plain: string, stored: string): boolean {
  const [scheme, salt, hash] = stored.split(":");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  const candidate = crypto.scryptSync(plain, salt, 64);
  const expected = Buffer.from(hash, "hex");
  return candidate.length === expected.length && crypto.timingSafeEqual(candidate, expected);
}

export function persistDb(): void {
  const db = getDb();
  const file = dbPath();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), "utf-8");
  fs.renameSync(tmp, file);
}

export function getDb(): LocalDb {
  if (globalForDb.__voteMbgLocalDb) return globalForDb.__voteMbgLocalDb;

  const file = dbPath();
  try {
    const parsed = JSON.parse(fs.readFileSync(file, "utf-8")) as LocalDb;
    if (parsed && parsed.version === 1 && Array.isArray(parsed.sppgs)) {
      globalForDb.__voteMbgLocalDb = parsed;
      return parsed;
    }
  } catch {
    // file belum ada / rusak -> seed ulang
  }

  globalForDb.__voteMbgLocalDb = createSeedDb();
  persistDb();
  return globalForDb.__voteMbgLocalDb;
}

export function addAuditLog(input: AuditInput): void {
  const db = getDb();
  db.logs.unshift({
    id: crypto.randomUUID(),
    sppg_id: input.sppg_id,
    pengguna_id: input.pengguna_id,
    aksi: input.aksi,
    entitas: input.entitas,
    entitas_id: input.entitas_id ?? null,
    detail: input.detail ?? {},
    ip_hash: input.ip_hash ?? null,
    created_at: new Date().toISOString(),
  });
}

export function sppgById(id: string): Sppg | null {
  return getDb().sppgs.find((s) => s.id === id) ?? null;
}

export function allSppgs(): Sppg[] {
  return [...getDb().sppgs].sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export function userByEmail(email: string): LocalUser | null {
  const normalized = email.trim().toLowerCase();
  return getDb().users.find((u) => u.email.toLowerCase() === normalized) ?? null;
}

export function userById(id: string): LocalUser | null {
  return getDb().users.find((u) => u.id === id) ?? null;
}

export function teamMembersForSppg(
  sppgId: string
): Array<Pick<ProfilPengguna, "id" | "nama_lengkap" | "email" | "role" | "status_aktif">> {
  return getDb()
    .users.filter((u) => u.sppg_id === sppgId)
    .map((u) => ({
      id: u.id,
      nama_lengkap: u.nama_lengkap,
      email: u.email,
      role: u.role,
      status_aktif: u.status_aktif,
    }));
}

export function menusForSppg(sppgId: string): MenuItem[] {
  return getDb()
    .menus.filter((m) => m.sppg_id === sppgId)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export function periodesForSppg(sppgId: string): PeriodeVoting[] {
  const db = getDb();
  return db.periodes
    .filter((p) => p.sppg_id === sppgId)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((p) => ({
      ...p,
      menu_ids: db.periodeMenus
        .filter((pm) => pm.periode_id === p.id)
        .sort((a, b) => a.urutan - b.urutan)
        .map((pm) => pm.menu_id),
      total_suara: db.suara.filter((s) => s.periode_id === p.id).length,
    }));
}

export function dashboardSummaryForSppg(sppgId: string): DashboardSummary {
  const db = getDb();
  const menus = db.menus.filter((m) => m.sppg_id === sppgId);
  const periodes = db.periodes.filter((p) => p.sppg_id === sppgId);
  const votes = db.suara.filter((s) => s.sppg_id === sppgId);

  const countByMenu = new Map<string, number>();
  for (const v of votes) countByMenu.set(v.menu_id, (countByMenu.get(v.menu_id) ?? 0) + 1);

  let topMenu: DashboardSummary["menu_terbanyak"] = null;
  for (const m of menus) {
    const count = countByMenu.get(m.id) ?? 0;
    if (!topMenu || count > topMenu.jumlah_suara) {
      topMenu = { menu_id: m.id, nama: m.nama, jumlah_suara: count };
    }
  }

  return {
    total_menu: menus.length,
    total_suara: votes.length,
    voting_aktif: periodes.filter((p) => p.status === "aktif").length,
    voting_selesai: periodes.filter((p) => p.status === "selesai" || p.status === "ditutup").length,
    menu_terbanyak: topMenu && topMenu.jumlah_suara > 0 ? topMenu : null,
    aktivitas_terbaru: db.logs.filter((l) => l.sppg_id === sppgId).slice(0, 8),
  };
}

export function hasilForPeriode(periodeId: string): HasilPeriodeSummary | null {
  const db = getDb();
  const periode = db.periodes.find((p) => p.id === periodeId);
  if (!periode) return null;
  const sppg = db.sppgs.find((s) => s.id === periode.sppg_id);
  if (!sppg) return null;

  const menus = db.periodeMenus
    .filter((pm) => pm.periode_id === periode.id)
    .sort((a, b) => a.urutan - b.urutan)
    .map((pm) => db.menus.find((m) => m.id === pm.menu_id))
    .filter((m): m is MenuItem => Boolean(m));

  const votes = db.suara.filter((s) => s.periode_id === periode.id);
  const { totalSuaraValid, items } = computeVoteResults(menus, votes);
  const tokens = db.kodeAkses.filter((k) => k.periode_id === periode.id);

  return {
    periode: { ...periode, menu_ids: menus.map((m) => m.id), total_suara: votes.length },
    sppg,
    total_suara_valid: totalSuaraValid,
    total_token_dibuat: tokens.length,
    total_token_terpakai: tokens.filter((t) => t.status_terpakai).length,
    items,
  };
}

export function publicPeriodBySlug(slug: string) {
  const db = getDb();
  const periode = db.periodes.find((p) => p.slug_publik === slug.trim().toLowerCase());
  if (!periode) return null;
  const sppg = db.sppgs.find((s) => s.id === periode.sppg_id);
  if (!sppg || !sppg.status_aktif) return null;

  const menus = db.periodeMenus
    .filter((pm) => pm.periode_id === periode.id)
    .sort((a, b) => a.urutan - b.urutan)
    .map((pm) => db.menus.find((m) => m.id === pm.menu_id && m.status_aktif))
    .filter((m): m is MenuItem => Boolean(m));

  return { periode, sppg, menus };
}

export function submitLocalVote(params: {
  slug: string;
  menuId: string;
  tokenPlain?: string;
  fingerprintHash?: string;
  ipHash?: string;
}) {
  const db = getDb();
  const periode = db.periodes.find((p) => p.slug_publik === params.slug.trim().toLowerCase()) ?? null;
  const sppg = periode ? db.sppgs.find((s) => s.id === periode.sppg_id) ?? null : null;

  const allowedMenuIds = new Set(
    periode ? db.periodeMenus.filter((pm) => pm.periode_id === periode.id).map((pm) => pm.menu_id) : []
  );
  const tokenHash = params.tokenPlain ? hashAccessToken(params.tokenPlain) : null;
  const matchedToken =
    periode && tokenHash
      ? db.kodeAkses.find((k) => k.periode_id === periode.id && k.token_hash === tokenHash) ?? null
      : null;
  const hasExistingFp =
    periode && params.fingerprintHash
      ? db.suara.some(
          (s) => s.periode_id === periode.id && s.voter_fingerprint_hash === params.fingerprintHash
        )
      : false;

  const validation = validateVoteEligibility({
    now: new Date(),
    sppg,
    periode,
    allowedMenuIds,
    activeMenusById: new Map(db.menus.map((m) => [m.id, m])),
    selectedMenuId: params.menuId,
    tokenHash,
    matchedAccessToken: matchedToken,
    fingerprintHash: params.fingerprintHash ?? null,
    hasExistingFingerprintVote: hasExistingFp,
  });

  if (!validation.ok) return validation;

  const nowIso = new Date().toISOString();
  if (periode!.mode_akses === "token" && matchedToken) {
    matchedToken.status_terpakai = true;
    matchedToken.waktu_terpakai = nowIso;
  }

  const suaraId = crypto.randomUUID();
  db.suara.push({
    id: suaraId,
    periode_id: periode!.id,
    menu_id: params.menuId,
    sppg_id: periode!.sppg_id,
    kode_akses_id: matchedToken ? matchedToken.id : null,
    voter_fingerprint_hash: matchedToken ? null : params.fingerprintHash ?? null,
    ip_hash: params.ipHash ?? null,
    waktu_suara: nowIso,
  });

  addAuditLog({
    sppg_id: periode!.sppg_id,
    pengguna_id: null,
    aksi: "SUBMIT_VOTE",
    entitas: "suara",
    entitas_id: suaraId,
    detail: { periode_id: periode!.id, menu_id: params.menuId },
    ip_hash: params.ipHash ?? null,
  });
  persistDb();

  return {
    ok: true as const,
    suara_id: suaraId,
    waktu_suara: nowIso,
    message: "Suara Anda berhasil disimpan.",
  };
}

const SPPG_1 = "11111111-1111-4111-8111-111111111101";
const SPPG_2 = "11111111-1111-4111-8111-111111111102";
const USER_PLATFORM = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01";
const USER_SPPG = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02";
const USER_DAPUR = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa03";

function createSeedDb(): LocalDb {
  const now = Date.now();
  const iso = (offsetHours: number) => new Date(now + offsetHours * 3600_000).toISOString();

  const sppgs: Sppg[] = [
    {
      id: SPPG_1,
      kode_sppg: "sppg-coblong",
      nama: "SPPG Kecamatan Baleendah",
      alamat_kecamatan: "Jl. Ir. H. Juanda, Baleendah",
      kota: "Bandung",
      logo_url: "/images/demo/sppg-coblong.svg",
      kontak_email: "coblong@sppg.local",
      status_aktif: true,
      is_demo: false,
      created_at: iso(-240),
      updated_at: iso(-24),
    },
    {
      id: SPPG_2,
      kode_sppg: "sppg-menteng",
      nama: "SPPG Kecamatan Menteng",
      alamat_kecamatan: "Jl. Teuku Umar, Menteng",
      kota: "Jakarta Pusat",
      logo_url: "/images/demo/sppg-coblong.svg",
      kontak_email: "menteng@sppg.local",
      status_aktif: true,
      is_demo: false,
      created_at: iso(-200),
      updated_at: iso(-20),
    },
  ];

  const users: LocalUser[] = [
    {
      id: USER_PLATFORM,
      sppg_id: null,
      nama_lengkap: LOCAL_ADMIN_NAME,
      email: ADMIN_ACCOUNT.email,
      password_hash: hashLocalPassword(ADMIN_ACCOUNT.password),
      role: "platform_admin",
      status_aktif: true,
      created_at: iso(-240),
      updated_at: iso(-24),
    },
    {
      id: USER_SPPG,
      sppg_id: SPPG_1,
      nama_lengkap: "Admin SPPG Baleendah",
      email: "sppg@coblong.local",
      password_hash: hashLocalPassword("SppgCoblong2026!"),
      role: "admin_sppg",
      status_aktif: true,
      created_at: iso(-240),
      updated_at: iso(-24),
    },
    {
      id: USER_DAPUR,
      sppg_id: SPPG_1,
      nama_lengkap: "Tim Dapur Baleendah",
      email: "dapur@coblong.local",
      password_hash: hashLocalPassword("SppgCoblong2026!"),
      role: "admin_sppg",
      status_aktif: true,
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
      sppg_id: SPPG_1,
      nama: "Nasi Ayam Teriyaki & Tumis Brokoli",
      deskripsi:
        "Nasi putih pulen dengan dada ayam panggang saus teriyaki rendah garam, tumis brokoli wortel, dan jeruk manis.",
      kategori: "Paket Lengkap",
      foto_url: "/images/demo/ayam-teriyaki.svg",
      status_aktif: true,
      is_demo: false,
      created_at: iso(-180),
      updated_at: iso(-12),
      menu_gizi: {
        id: "g-1",
        menu_id: m1,
        sppg_id: SPPG_1,
        energi_kkal: 640,
        protein_g: 28,
        karbohidrat_g: 78,
        lemak_g: 18,
        serat_g: 6.5,
        catatan_gizi: "Memenuhi standar kecukupan gizi anak sekolah.",
      },
      menu_bahan: [
        { id: "b-1", menu_id: m1, sppg_id: SPPG_1, nama_bahan: "Beras Putih", jumlah: 150, satuan: "gram", urutan: 1 },
        { id: "b-2", menu_id: m1, sppg_id: SPPG_1, nama_bahan: "Dada Ayam Tanpa Tulang", jumlah: 85, satuan: "gram", urutan: 2 },
        { id: "b-3", menu_id: m1, sppg_id: SPPG_1, nama_bahan: "Brokoli & Wortel", jumlah: 70, satuan: "gram", urutan: 3 },
      ],
    },
    {
      id: m2,
      sppg_id: SPPG_1,
      nama: "Nasi Ikan Kembung Bakar & Sayur Asem",
      deskripsi:
        "Ikan kembung bakar bumbu kuning kaya omega-3, sayur asem segar, tempe bacem panggang, dan potongan semangka.",
      kategori: "Paket Lengkap",
      foto_url: "/images/demo/ikan-kembung.svg",
      status_aktif: true,
      is_demo: false,
      created_at: iso(-160),
      updated_at: iso(-12),
      menu_gizi: {
        id: "g-2",
        menu_id: m2,
        sppg_id: SPPG_1,
        energi_kkal: 610,
        protein_g: 29,
        karbohidrat_g: 74,
        lemak_g: 16,
        serat_g: 7.0,
        catatan_gizi: "Tinggi protein hewani dan asam lemak esensial.",
      },
      menu_bahan: [
        { id: "b-4", menu_id: m2, sppg_id: SPPG_1, nama_bahan: "Ikan Kembung Segar", jumlah: 95, satuan: "gram", urutan: 1 },
        { id: "b-5", menu_id: m2, sppg_id: SPPG_1, nama_bahan: "Tempe Kedelai", jumlah: 45, satuan: "gram", urutan: 2 },
      ],
    },
    {
      id: m3,
      sppg_id: SPPG_1,
      nama: "Nasi Telur Balado Lembut & Sop Sayur",
      deskripsi:
        "Telur ayam rebus bumbu tomat tidak pedas, sop wortel buncis kentang, tahu kukus, dan pisang ambon.",
      kategori: "Paket Lengkap",
      foto_url: "/images/demo/telur-balado.svg",
      status_aktif: true,
      is_demo: false,
      created_at: iso(-140),
      updated_at: iso(-12),
      menu_gizi: {
        id: "g-3",
        menu_id: m3,
        sppg_id: SPPG_1,
        energi_kkal: 595,
        protein_g: 22,
        karbohidrat_g: 76,
        lemak_g: 17,
        serat_g: 5.8,
        catatan_gizi: "Ramah untuk anak usia SD kelas awal.",
      },
      menu_bahan: [
        { id: "b-6", menu_id: m3, sppg_id: SPPG_1, nama_bahan: "Telur Ayam", jumlah: 1, satuan: "butir", urutan: 1 },
        { id: "b-7", menu_id: m3, sppg_id: SPPG_1, nama_bahan: "Wortel & Buncis", jumlah: 80, satuan: "gram", urutan: 2 },
      ],
    },
    {
      id: m4,
      sppg_id: SPPG_2,
      nama: "Nasi Semur Daging Sapi & Capcay",
      deskripsi: "Daging sapi has dalam empuk bumbu semur manis dengan capcay sayuran segar.",
      kategori: "Paket Lengkap",
      foto_url: "/images/demo/ayam-teriyaki.svg",
      status_aktif: true,
      is_demo: false,
      created_at: iso(-120),
      updated_at: iso(-10),
      menu_gizi: null,
      menu_bahan: [],
    },
    {
      id: m5,
      sppg_id: SPPG_2,
      nama: "Nasi Ayam Kecap & Tumis Kacang Panjang",
      deskripsi:
        "Ayam suwir bumbu kecap manis gurih tidak pedas, tumis kacang panjang wortel, telur dadar iris, dan buah jeruk.",
      kategori: "Paket Lengkap",
      foto_url: "/images/demo/ayam-teriyaki.svg",
      status_aktif: true,
      is_demo: false,
      created_at: iso(-110),
      updated_at: iso(-10),
      menu_gizi: {
        id: "g-5",
        menu_id: m5,
        sppg_id: SPPG_2,
        energi_kkal: 625,
        protein_g: 26,
        karbohidrat_g: 75,
        lemak_g: 19,
        serat_g: 6.2,
        catatan_gizi: "Paket pendamping Nasi Semur Daging Sapi untuk uji voting SPPG Menteng.",
      },
      menu_bahan: [
        { id: "b-7", menu_id: m5, sppg_id: SPPG_2, nama_bahan: "Dada Ayam Tanpa Tulang", jumlah: 85, satuan: "gram", urutan: 1 },
        { id: "b-8", menu_id: m5, sppg_id: SPPG_2, nama_bahan: "Kacang Panjang & Wortel", jumlah: 70, satuan: "gram", urutan: 2 },
      ],
    },
  ];

  const p1 = "33333333-3333-4333-8333-333333333301";
  const p2 = "33333333-3333-4333-8333-333333333302";

  const periodes: PeriodeVoting[] = [
    {
      id: p1,
      sppg_id: SPPG_1,
      judul: "Pemilihan Menu Makan Bergizi Pekan Depan",
      deskripsi:
        "Pilih satu paket menu favorit yang akan diprioritaskan pada jadwal penyajian pekan depan di wilayah SPPG Kecamatan Baleendah.",
      slug_publik: "pilihan-menu-pekan-depan",
      waktu_mulai: iso(-48),
      waktu_selesai: iso(168),
      status: "aktif",
      mode_akses: "publik",
      is_demo: false,
      created_by: USER_SPPG,
      created_at: iso(-72),
      updated_at: iso(-48),
    },
    {
      id: p2,
      sppg_id: SPPG_1,
      judul: "Jajak Pendapat Menu Akhir Bulan",
      deskripsi: "Periode sebelumnya untuk pratinjau hasil dan ekspor laporan.",
      slug_publik: "menu-akhir-bulan-coblong",
      waktu_mulai: iso(-360),
      waktu_selesai: iso(-120),
      status: "selesai",
      mode_akses: "token",
      is_demo: false,
      created_by: USER_SPPG,
      created_at: iso(-380),
      updated_at: iso(-120),
    },
  ];

  const periodeMenus = [
    { periode_id: p1, menu_id: m1, sppg_id: SPPG_1, urutan: 1 },
    { periode_id: p1, menu_id: m2, sppg_id: SPPG_1, urutan: 2 },
    { periode_id: p1, menu_id: m3, sppg_id: SPPG_1, urutan: 3 },
    { periode_id: p2, menu_id: m1, sppg_id: SPPG_1, urutan: 1 },
    { periode_id: p2, menu_id: m2, sppg_id: SPPG_1, urutan: 2 },
    { periode_id: p2, menu_id: m3, sppg_id: SPPG_1, urutan: 3 },
  ];

  const suara: LocalSuara[] = [];
  const pushVotes = (periodeId: string, menuId: string, count: number) => {
    for (let i = 0; i < count; i++) {
      suara.push({
        id: crypto.randomUUID(),
        periode_id: periodeId,
        menu_id: menuId,
        sppg_id: SPPG_1,
        kode_akses_id: null,
        voter_fingerprint_hash: hashAccessToken(`LOCAL-VOTER-${periodeId}-${menuId}-${i}`),
        waktu_suara: iso(-Math.max(1, i % 24)),
      });
    }
  };
  pushVotes(p1, m1, 42);
  pushVotes(p1, m2, 29);
  pushVotes(p1, m3, 18);
  pushVotes(p2, m2, 64);
  pushVotes(p2, m1, 51);
  pushVotes(p2, m3, 33);

  const kodeAkses: LocalKodeAkses[] = ["MBG-LOKAL-1001", "MBG-LOKAL-1002", "MBG-LOKAL-1003"].map(
    (plain, idx) => ({
      id: crypto.randomUUID(),
      periode_id: p2,
      sppg_id: SPPG_1,
      token_hash: hashAccessToken(plain),
      label_penerima: `Penerima #${idx + 1}`,
      status_terpakai: false,
      waktu_terpakai: null,
      aktif: true,
      created_at: iso(-48),
    })
  );

  const logs: LocalLog[] = [
    {
      id: crypto.randomUUID(),
      sppg_id: SPPG_1,
      pengguna_id: null,
      aksi: "AKTIFKAN_PERIODE",
      entitas: "periode_voting",
      entitas_id: p1,
      detail: { judul: "Pemilihan Menu Makan Bergizi Pekan Depan" },
      created_at: iso(-48),
    },
    {
      id: crypto.randomUUID(),
      sppg_id: SPPG_1,
      pengguna_id: null,
      aksi: "TAMBAH_MENU",
      entitas: "menu",
      entitas_id: m1,
      detail: { nama: "Nasi Ayam Teriyaki & Tumis Brokoli" },
      created_at: iso(-72),
    },
  ];

  return { version: 1, sppgs, users, menus, periodes, periodeMenus, kodeAkses, suara, logs };
}
