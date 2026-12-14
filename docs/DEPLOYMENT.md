# Panduan Deployment Produksi — VOTE MBG

## 1. Persiapan Database Supabase
1. Buat proyek baru di Supabase.
2. Buka **SQL Editor** dan jalankan:
   - `supabase/migrations/0001_schema_vote_mbg.sql`
   - `supabase/migrations/0002_rls_and_rpc.sql`
3. Verifikasi di menu **Database -> Tables** bahwa seluruh 10 tabel (`sppg`, `profil_pengguna`, `menu`, `menu_gizi`, `menu_bahan`, `periode_voting`, `periode_menu`, `kode_akses`, `suara`, `log_aktivitas`) telah aktif beserta kebijakan RLS-nya.
4. Verifikasi di menu **Storage** bahwa bucket `menu-photos` dan `sppg-logos` tersedia.

## 2. Membuat Akun Platform Admin Pertama
1. Buat user pertama di **Authentication -> Users** pada Dashboard Supabase.
2. Catat `UUID` user tersebut, lalu jalankan SQL berikut untuk menjadikannya `platform_admin`:
   ```sql
   INSERT INTO public.profil_pengguna (id, sppg_id, nama_lengkap, email, role, status_aktif)
   VALUES ('UUID-USER-ANDA', NULL, 'Nama Platform Admin', 'admin@domainanda.id', 'platform_admin', true);
   ```
3. Login ke `/masuk` menggunakan akun tersebut, lalu buka `/platform` untuk mendaftarkan SPPG dan Admin SPPG masing-masing.

## 3. Environment Variables Produksi (Vercel / Node Server)
Setel variabel berikut di platform hosting Anda:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` *(Server-only secret)*
- `VOTE_SECURITY_SALT` *(String acak minimal 32 karakter)*
- `NEXT_PUBLIC_APP_URL` *(Domain HTTPS aplikasi Anda)*

## 4. Checklist Keamanan Pra-Rilis
- Pastikan `supabase/seed_demo.sql` tidak dijalankan di database produksi kecuali untuk pengujian berlabel `is_demo = true`.
- Pastikan HTTPS aktif agar cookie sesi (`votembg_voter_sid` & Supabase SSR cookies) terkirim dengan atribut `Secure`.
- Jalankan `npm run typecheck && npm run test && npm run build` sebelum deploy.
