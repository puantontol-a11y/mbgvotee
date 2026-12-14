# VOTE MBG

Platform SaaS berbasis web untuk membantu **SPPG (Satuan Pelayanan Pemenuhan Gizi)** mengelola voting preferensi menu **Makan Bergizi Gratis (MBG)** secara terstruktur, aman, dan terisolasi per tenant SPPG.

## Fitur Utama
- **Multi-SPPG Terisolasi**: Pemisahan data ketat per `sppg_id` melalui Supabase Row Level Security (RLS), composite foreign keys, dan validasi otorisasi server.
- **Tiga Jenis Akses**: `Platform Admin` (`/platform`), `Admin SPPG` (`/dashboard`, `/menu`, `/voting`, `/hasil`, `/laporan`, `/pengaturan`), dan `Penerima Manfaat` (`/vote/[slug]`).
- **Manajemen Menu**: CRUD menu lengkap dengan foto (Supabase Storage), kategori, informasi gizi opsional (`menu_gizi`), daftar bahan makanan opsional (`menu_bahan`), serta status aktif/nonaktif.
- **Sistem Voting Tervalidasi Transaksional**:
  - Mendukung mode **Tautan Publik** dan **Token Akses Unik** (SHA-256 hashed).
  - Transaksi database PostgreSQL (`submit_vote_transactional` dengan `FOR UPDATE`) menolak suara sebelum waktu mulai, sesudah waktu berakhir, saat periode ditutup, untuk menu di luar periode, maupun suara ganda.
- **Hasil & Laporan**: Grafik perbandingan, peringkat, persentase, riwayat periode, serta ekspor **CSV** dan **PDF**.
- **Ruang Demo Terpisah**: Tersedia di `/demo` dan `/vote/demo-coblong-pekan-1` tanpa mencampur data demo dengan data produksi.

## Memulai Cepat

1. Salin `.env.example` menjadi `.env.local` dan isi kredensial proyek Supabase Anda:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (khusus server, jangan pernah diberi prefix `NEXT_PUBLIC_`)
   - `VOTE_SECURITY_SALT`
2. Jalankan migrasi SQL pada Supabase SQL Editor secara berurutan:
   - `supabase/migrations/0001_schema_vote_mbg.sql`
   - `supabase/migrations/0002_rls_and_rpc.sql`
   - (Opsional untuk lingkungan staging/demo) `supabase/seed_demo.sql`
3. Instal dependensi dan jalankan server:
   ```bash
   npm install
   npm run dev
   ```

## Verifikasi & Pengujian

```bash
npm run typecheck
npm run lint
npm run test
npm run build
```

Lihat panduan deployment lengkap di [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md).
