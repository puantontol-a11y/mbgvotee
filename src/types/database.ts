export type UserRole = "platform_admin" | "admin_sppg";

export type MenuKategori =
  | "Menu Utama"
  | "Lauk Protein"
  | "Sayuran"
  | "Buah & Pelengkap"
  | "Paket Lengkap";

export type PeriodeStatus = "draf" | "aktif" | "ditutup" | "selesai";

export type ModeAkses = "publik" | "token";

export interface Sppg {
  id: string;
  kode_sppg: string;
  nama: string;
  alamat_kecamatan: string | null;
  kota: string | null;
  logo_url: string | null;
  kontak_email: string | null;
  status_aktif: boolean;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProfilPengguna {
  id: string;
  sppg_id: string | null;
  nama_lengkap: string;
  email: string;
  role: UserRole;
  status_aktif: boolean;
  created_at: string;
  updated_at: string;
  sppg?: Sppg | null;
}

export interface MenuGizi {
  id: string;
  menu_id: string;
  sppg_id: string;
  energi_kkal: number | null;
  protein_g: number | null;
  karbohidrat_g: number | null;
  lemak_g: number | null;
  serat_g: number | null;
  catatan_gizi: string | null;
}

export interface MenuBahan {
  id: string;
  menu_id: string;
  sppg_id: string;
  nama_bahan: string;
  jumlah: number | null;
  satuan: string | null;
  urutan: number;
}

export interface MenuItem {
  id: string;
  sppg_id: string;
  nama: string;
  deskripsi: string;
  kategori: MenuKategori;
  foto_url: string | null;
  status_aktif: boolean;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
  menu_gizi?: MenuGizi | null;
  menu_bahan?: MenuBahan[];
}

export interface PeriodeVoting {
  id: string;
  sppg_id: string;
  judul: string;
  deskripsi: string | null;
  slug_publik: string;
  waktu_mulai: string;
  waktu_selesai: string;
  status: PeriodeStatus;
  mode_akses: ModeAkses;
  is_demo: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  menu_ids?: string[];
  total_suara?: number;
}

export interface KodeAkses {
  id: string;
  periode_id: string;
  sppg_id: string;
  label_penerima: string | null;
  status_terpakai: boolean;
  waktu_terpakai: string | null;
  aktif: boolean;
  created_at: string;
}

export interface SuaraRecord {
  id: string;
  periode_id: string;
  menu_id: string;
  sppg_id: string;
  kode_akses_id: string | null;
  waktu_suara: string;
}

export interface LogAktivitas {
  id: string;
  sppg_id: string | null;
  pengguna_id: string | null;
  aksi: string;
  entitas: string;
  entitas_id: string | null;
  detail: Record<string, unknown>;
  created_at: string;
}

export interface HasilMenuItem {
  menu_id: string;
  nama: string;
  kategori: MenuKategori;
  foto_url: string | null;
  jumlah_suara: number;
  persentase: number;
  peringkat: number;
}

export interface HasilPeriodeSummary {
  periode: PeriodeVoting;
  sppg: Pick<Sppg, "id" | "nama" | "kode_sppg" | "alamat_kecamatan" | "kota">;
  total_suara_valid: number;
  total_token_dibuat: number;
  total_token_terpakai: number;
  items: HasilMenuItem[];
}

export interface DashboardSummary {
  total_menu: number;
  total_suara: number;
  voting_aktif: number;
  voting_selesai: number;
  menu_terbanyak: {
    menu_id: string;
    nama: string;
    jumlah_suara: number;
  } | null;
  aktivitas_terbaru: LogAktivitas[];
}
