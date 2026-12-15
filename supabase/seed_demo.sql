-- ============================================================================
-- VOTE MBG — Data Demo Terpisah (is_demo = true)
-- ============================================================================
-- Catatan: File ini HANYA untuk lingkungan demo / pengujian terisolasi.
-- Semua baris SPPG, menu, dan periode diberi flag is_demo = true agar mudah
-- dipisahkan dan dibersihkan dari data produksi SPPG sungguhan.
-- ============================================================================

INSERT INTO public.sppg (id, kode_sppg, nama, alamat_kecamatan, kota, kontak_email, status_aktif, is_demo)
VALUES
  (
    '11111111-1111-4111-8111-111111111101',
    'demo-coblong',
    'SPPG Kecamatan Baleendah (Demo)',
    'Jl. Ir. H. Juanda, Baleendah',
    'Bandung',
    'coblong.demo@votembg.example',
    true,
    true
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    'demo-menteng',
    'SPPG Kecamatan Menteng (Demo)',
    'Jl. Teuku Umar, Menteng',
    'Jakarta Pusat',
    'menteng.demo@votembg.example',
    true,
    true
  )
ON CONFLICT (id) DO NOTHING;

-- Menu Demo untuk SPPG Baleendah
INSERT INTO public.menu (id, sppg_id, nama, deskripsi, kategori, foto_url, status_aktif, is_demo)
VALUES
  (
    '22222222-2222-4222-8222-222222222201',
    '11111111-1111-4111-8111-111111111101',
    'Nasi Ayam Teriyaki & Tumis Brokoli',
    'Nasi putih hangat dengan potongan dada ayam panggang saus teriyaki rendah garam, tumis brokoli wortel, dan buah jeruk manis.',
    'Paket Lengkap',
    '/images/demo/ayam-teriyaki.svg',
    true,
    true
  ),
  (
    '22222222-2222-4222-8222-222222222202',
    '11111111-1111-4111-8111-111111111101',
    'Nasi Ikan Kembung Bakar & Sayur Asem',
    'Ikan kembung segar bakar bumbu kuning kaya omega-3, sayur asem segar, tempe bacem, dan potongan semangka.',
    'Paket Lengkap',
    '/images/demo/ikan-kembung.svg',
    true,
    true
  ),
  (
    '22222222-2222-4222-8222-222222222203',
    '11111111-1111-4111-8111-111111111101',
    'Nasi Telur Balado & Sop Sayur Komplit',
    'Telur ayam rebus bumbu balado lembut tidak pedas, sop wortel buncis kentang, tahu kukus, dan pisang ambon.',
    'Paket Lengkap',
    '/images/demo/telur-balado.svg',
    true,
    true
  )
ON CONFLICT (id) DO NOTHING;

-- Gizi Demo
INSERT INTO public.menu_gizi (menu_id, sppg_id, energi_kkal, protein_g, karbohidrat_g, lemak_g, serat_g, catatan_gizi)
VALUES
  ('22222222-2222-4222-8222-222222222201', '11111111-1111-4111-8111-111111111101', 640, 28, 78, 18, 6.5, 'Sesuai standar kecukupan gizi anak sekolah.'),
  ('22222222-2222-4222-8222-222222222202', '11111111-1111-4111-8111-111111111101', 610, 29, 74, 16, 7.0, 'Tinggi protein hewani & omega-3.'),
  ('22222222-2222-4222-8222-222222222203', '11111111-1111-4111-8111-111111111101', 595, 22, 76, 17, 5.8, 'Cocok untuk siswa sekolah dasar.')
ON CONFLICT (menu_id) DO NOTHING;

-- Bahan Demo
INSERT INTO public.menu_bahan (menu_id, sppg_id, nama_bahan, jumlah, satuan, urutan)
VALUES
  ('22222222-2222-4222-8222-222222222201', '11111111-1111-4111-8111-111111111101', 'Beras Putih', 150, 'gram', 1),
  ('22222222-2222-4222-8222-222222222201', '11111111-1111-4111-8111-111111111101', 'Dada Ayam Tanpa Tulang', 85, 'gram', 2),
  ('22222222-2222-4222-8222-222222222201', '11111111-1111-4111-8111-111111111101', 'Brokoli & Wortel', 70, 'gram', 3);

-- Periode Voting Demo
INSERT INTO public.periode_voting (id, sppg_id, judul, deskripsi, slug_publik, waktu_mulai, waktu_selesai, status, mode_akses, is_demo)
VALUES
  (
    '33333333-3333-4333-8333-333333333301',
    '11111111-1111-4111-8111-111111111101',
    'Pemilihan Menu Makan Bergizi Pekan Pertama',
    'Pilih satu paket menu favorit untuk disajikan pada pekan depan di wilayah layanan SPPG Baleendah.',
    'demo-coblong-pekan-1',
    now() - interval '2 days',
    now() + interval '7 days',
    'aktif',
    'publik',
    true
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.periode_menu (periode_id, menu_id, sppg_id, urutan)
VALUES
  ('33333333-3333-4333-8333-333333333301', '22222222-2222-4222-8222-222222222201', '11111111-1111-4111-8111-111111111101', 1),
  ('33333333-3333-4333-8333-333333333301', '22222222-2222-4222-8222-222222222202', '11111111-1111-4111-8111-111111111101', 2),
  ('33333333-3333-4333-8333-333333333301', '22222222-2222-4222-8222-222222222203', '11111111-1111-4111-8111-111111111101', 3)
ON CONFLICT (periode_id, menu_id) DO NOTHING;
