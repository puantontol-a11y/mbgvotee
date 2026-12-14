import { z } from "zod";

export const MENU_KATEGORI_LIST = [
  "Menu Utama",
  "Lauk Protein",
  "Sayuran",
  "Buah & Pelengkap",
  "Paket Lengkap",
] as const;

export const menuGiziSchema = z
  .object({
    energi_kkal: z.number().min(0).max(5000).nullable().optional(),
    protein_g: z.number().min(0).max(500).nullable().optional(),
    karbohidrat_g: z.number().min(0).max(1000).nullable().optional(),
    lemak_g: z.number().min(0).max(500).nullable().optional(),
    serat_g: z.number().min(0).max(200).nullable().optional(),
    catatan_gizi: z.string().trim().max(400).nullable().optional(),
  })
  .optional();

export const menuBahanSchema = z.object({
  nama_bahan: z.string().trim().min(1, "Nama bahan wajib diisi").max(120),
  jumlah: z.number().min(0).max(100000).nullable().optional(),
  satuan: z.string().trim().max(40).nullable().optional(),
});

export const menuInputSchema = z.object({
  nama: z.string().trim().min(2, "Nama menu minimal 2 karakter").max(140),
  deskripsi: z.string().trim().min(5, "Deskripsi minimal 5 karakter").max(1000),
  kategori: z.enum(MENU_KATEGORI_LIST),
  foto_url: z.string().trim().max(500).nullable().optional(),
  status_aktif: z.boolean().default(true),
  gizi: menuGiziSchema,
  bahan: z.array(menuBahanSchema).max(40).optional(),
});

export const periodeInputSchema = z
  .object({
    judul: z.string().trim().min(3, "Judul minimal 3 karakter").max(160),
    deskripsi: z.string().trim().max(1000).nullable().optional(),
    slug_publik: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9-]{4,96}$/, "Slug hanya boleh huruf kecil, angka, dan tanda hubung (4-96 karakter)"),
    waktu_mulai: z.string().datetime({ offset: true, message: "Waktu mulai tidak valid" }),
    waktu_selesai: z.string().datetime({ offset: true, message: "Waktu selesai tidak valid" }),
    mode_akses: z.enum(["publik", "token"]).default("publik"),
    menu_ids: z.array(z.string().uuid("ID menu tidak valid")).min(2, "Pilih minimal 2 menu untuk divoting").max(30),
  })
  .refine((data) => new Date(data.waktu_selesai).getTime() > new Date(data.waktu_mulai).getTime(), {
    message: "Waktu selesai harus lebih akhir dari waktu mulai",
    path: ["waktu_selesai"],
  });

export const periodeStatusSchema = z.object({
  status: z.enum(["draf", "aktif", "ditutup", "selesai"]),
});

export const generateTokensSchema = z.object({
  jumlah: z.number().int().min(1).max(200),
  prefix_label: z.string().trim().max(40).optional(),
});

export const voteSubmissionSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]{4,96}$/, "Tautan voting tidak valid"),
  menu_id: z.string().uuid("Pilihan menu tidak valid"),
  token: z
    .string()
    .trim()
    .min(6)
    .max(64)
    .regex(/^[A-Za-z0-9-]+$/, "Format token akses tidak valid")
    .optional(),
});

export const sppgUpdateSchema = z.object({
  nama: z.string().trim().min(3).max(160),
  alamat_kecamatan: z.string().trim().max(160).nullable().optional(),
  kota: z.string().trim().max(100).nullable().optional(),
  kontak_email: z.string().trim().email("Email tidak valid").nullable().optional(),
  logo_url: z.string().trim().max(500).nullable().optional(),
});

export const sppgCreateSchema = sppgUpdateSchema.extend({
  kode_sppg: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]{3,48}$/, "Kode SPPG hanya huruf kecil, angka, dan tanda hubung"),
  admin_nama: z.string().trim().min(2).max(120).optional(),
  admin_email: z.string().trim().email().optional(),
  admin_password: z.string().min(8).max(72).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Masukkan alamat email yang valid"),
  password: z.string().min(6, "Kata sandi minimal 6 karakter").max(128),
});
