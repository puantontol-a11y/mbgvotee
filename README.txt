VOTE MBG - PATCH PERBAIKAN API PERIODE VOTING

File yang diganti:
src/app/api/voting/route.ts

Alasan:
Tabel suara tidak memiliki foreign key langsung ke periode_voting. Relasi suara
terhubung melalui periode_menu menggunakan foreign key komposit. Endpoint GET
sekarang mengambil periode/menu terlebih dahulu, lalu menghitung suara melalui
query terpisah berdasarkan periode_id.

Jangan menimpa .env.local atau file lain.

SQL izin baca/tulis tabel detail menu (jalankan di Supabase SQL Editor):
GRANT SELECT, INSERT, UPDATE, DELETE
ON TABLE public.menu_gizi, public.menu_bahan
TO authenticated;

SQL izin baca tabel suara (diperlukan endpoint untuk menghitung total suara):
GRANT SELECT ON TABLE public.suara TO authenticated;

SQL ini hanya memberi privilege tabel. Kebijakan RLS yang sudah ada tetap berlaku.
