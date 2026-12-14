# Perbaikan hasil voting dan audit log

Perubahan pada paket ini:

1. Memperbaiki pengambilan daftar periode. Sebelumnya query mencoba mengambil `suara(id)` sebagai relasi langsung dari `periode_voting`, padahal skema menghubungkan suara ke periode melalui `periode_menu`. Sekarang daftar periode dan jumlah suara diambil dengan dua query terpisah.
2. Menambahkan pilihan SPPG untuk akun `platform_admin` pada Dashboard, Hasil Voting, dan Laporan. Tanpa pilihan ini, akun platform admin yang `sppg_id`-nya `NULL` tidak memiliki tenant aktif untuk ditampilkan.
3. Membuat kegagalan membaca log audit tidak menghilangkan metrik utama dashboard.
4. Menambahkan migration SQL untuk hak akses baca data voting dan hak akses baca/tulis `log_aktivitas`. Kebijakan RLS tenant yang sudah ada tetap berlaku.

## Langkah penerapan

1. Buka Supabase project yang dipakai aplikasi.
2. Buka SQL Editor.
3. Salin seluruh isi `supabase/migrations/0003_fix_vote_results_and_audit_permissions.sql` lalu jalankan.
4. Pasang kode dari ZIP ini ke folder project (jangan menimpa `.env.local`).
5. Jalankan `npm run typecheck`, lalu `npm run build`. Jika keduanya lolos, jalankan `npm run dev` atau deploy ulang ke Vercel.
6. Login sebagai Platform Admin, lalu buka Dashboard dan pilih SPPG. Cek Hasil Voting untuk periode yang sama.

Catatan: migration hanya memperbaiki izin dan query. Data suara lama tidak dibuat ulang. Jika tabel `suara` memang kosong, hasil tetap akan menunjukkan 0 sampai ada suara yang berhasil tersimpan.

## Pemeriksaan keamanan

File `.env.local` sengaja tidak disertakan dalam ZIP perbaikan. Jangan membagikan file tersebut karena dapat berisi kunci Supabase server.
