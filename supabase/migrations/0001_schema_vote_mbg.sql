-- ============================================================================
-- VOTE MBG — Migration 0001: Skema Database Utama & Integritas Relasional
-- ============================================================================
-- Mencakup 10 tabel utama:
--   1. sppg
--   2. profil_pengguna
--   3. menu
--   4. menu_gizi
--   5. menu_bahan
--   6. periode_voting
--   7. periode_menu
--   8. kode_akses
--   9. suara
--  10. log_aktivitas
-- Serta bucket Supabase Storage untuk foto menu & logo SPPG.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Helper trigger function untuk memperbarui kolom updated_at otomatis
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 1. sppg (Satuan Pelayanan Pemenuhan Gizi - Tenant Utama)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.sppg (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kode_sppg text NOT NULL UNIQUE CHECK (kode_sppg ~ '^[a-z0-9-]{3,48}$'),
  nama text NOT NULL CHECK (char_length(trim(nama)) BETWEEN 3 AND 160),
  alamat_kecamatan text CHECK (alamat_kecamatan IS NULL OR char_length(trim(alamat_kecamatan)) <= 160),
  kota text CHECK (kota IS NULL OR char_length(trim(kota)) <= 100),
  logo_url text,
  kontak_email text CHECK (kontak_email IS NULL OR kontak_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  status_aktif boolean NOT NULL DEFAULT true,
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_sppg_status_aktif ON public.sppg (status_aktif);
CREATE INDEX IF NOT EXISTS idx_sppg_is_demo ON public.sppg (is_demo);

CREATE TRIGGER trg_sppg_updated_at
  BEFORE UPDATE ON public.sppg
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 2. profil_pengguna (Terhubung ke Supabase Auth auth.users)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profil_pengguna (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  sppg_id uuid REFERENCES public.sppg(id) ON DELETE RESTRICT,
  nama_lengkap text NOT NULL CHECK (char_length(trim(nama_lengkap)) BETWEEN 2 AND 120),
  email text NOT NULL UNIQUE CHECK (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  role text NOT NULL CHECK (role IN ('platform_admin', 'admin_sppg')),
  status_aktif boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_profil_sppg_role CHECK (
    (role = 'platform_admin') OR (role = 'admin_sppg' AND sppg_id IS NOT NULL)
  )
);

CREATE INDEX IF NOT EXISTS idx_profil_pengguna_sppg_id ON public.profil_pengguna (sppg_id);
CREATE INDEX IF NOT EXISTS idx_profil_pengguna_role ON public.profil_pengguna (role);

CREATE TRIGGER trg_profil_pengguna_updated_at
  BEFORE UPDATE ON public.profil_pengguna
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. menu
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.menu (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sppg_id uuid NOT NULL REFERENCES public.sppg(id) ON DELETE CASCADE,
  nama text NOT NULL CHECK (char_length(trim(nama)) BETWEEN 2 AND 140),
  deskripsi text NOT NULL CHECK (char_length(trim(deskripsi)) BETWEEN 5 AND 1000),
  kategori text NOT NULL CHECK (
    kategori IN ('Menu Utama', 'Lauk Protein', 'Sayuran', 'Buah & Pelengkap', 'Paket Lengkap')
  ),
  foto_url text,
  status_aktif boolean NOT NULL DEFAULT true,
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_menu_id_sppg UNIQUE (id, sppg_id)
);

CREATE INDEX IF NOT EXISTS idx_menu_sppg_aktif ON public.menu (sppg_id, status_aktif);
CREATE INDEX IF NOT EXISTS idx_menu_sppg_kategori ON public.menu (sppg_id, kategori);

CREATE TRIGGER trg_menu_updated_at
  BEFORE UPDATE ON public.menu
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. menu_gizi (Informasi gizi opsional 1-to-1 dengan menu, terikat sppg_id)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.menu_gizi (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  menu_id uuid NOT NULL UNIQUE,
  sppg_id uuid NOT NULL,
  energi_kkal numeric(7,2) CHECK (energi_kkal IS NULL OR energi_kkal >= 0),
  protein_g numeric(6,2) CHECK (protein_g IS NULL OR protein_g >= 0),
  karbohidrat_g numeric(6,2) CHECK (karbohidrat_g IS NULL OR karbohidrat_g >= 0),
  lemak_g numeric(6,2) CHECK (lemak_g IS NULL OR lemak_g >= 0),
  serat_g numeric(6,2) CHECK (serat_g IS NULL OR serat_g >= 0),
  catatan_gizi text CHECK (catatan_gizi IS NULL OR char_length(catatan_gizi) <= 400),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT fk_menu_gizi_menu_sppg
    FOREIGN KEY (menu_id, sppg_id) REFERENCES public.menu(id, sppg_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_menu_gizi_sppg_id ON public.menu_gizi (sppg_id);

CREATE TRIGGER trg_menu_gizi_updated_at
  BEFORE UPDATE ON public.menu_gizi
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 5. menu_bahan (Bahan makanan opsional 1-to-many dengan menu, terikat sppg_id)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.menu_bahan (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  menu_id uuid NOT NULL,
  sppg_id uuid NOT NULL,
  nama_bahan text NOT NULL CHECK (char_length(trim(nama_bahan)) BETWEEN 1 AND 120),
  jumlah numeric(8,2) CHECK (jumlah IS NULL OR jumlah >= 0),
  satuan text CHECK (satuan IS NULL OR char_length(trim(satuan)) <= 40),
  urutan integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT fk_menu_bahan_menu_sppg
    FOREIGN KEY (menu_id, sppg_id) REFERENCES public.menu(id, sppg_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_menu_bahan_menu_id ON public.menu_bahan (menu_id, urutan);
CREATE INDEX IF NOT EXISTS idx_menu_bahan_sppg_id ON public.menu_bahan (sppg_id);

-- ----------------------------------------------------------------------------
-- 6. periode_voting
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.periode_voting (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sppg_id uuid NOT NULL REFERENCES public.sppg(id) ON DELETE CASCADE,
  judul text NOT NULL CHECK (char_length(trim(judul)) BETWEEN 3 AND 160),
  deskripsi text CHECK (deskripsi IS NULL OR char_length(deskripsi) <= 1000),
  slug_publik text NOT NULL UNIQUE CHECK (slug_publik ~ '^[a-z0-9-]{4,96}$'),
  waktu_mulai timestamptz NOT NULL,
  waktu_selesai timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'draf' CHECK (status IN ('draf', 'aktif', 'ditutup', 'selesai')),
  mode_akses text NOT NULL DEFAULT 'publik' CHECK (mode_akses IN ('publik', 'token')),
  is_demo boolean NOT NULL DEFAULT false,
  created_by uuid REFERENCES public.profil_pengguna(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_periode_rentang_waktu CHECK (waktu_selesai > waktu_mulai),
  CONSTRAINT uq_periode_id_sppg UNIQUE (id, sppg_id)
);

CREATE INDEX IF NOT EXISTS idx_periode_voting_sppg_status ON public.periode_voting (sppg_id, status);
CREATE INDEX IF NOT EXISTS idx_periode_voting_slug ON public.periode_voting (slug_publik);
CREATE INDEX IF NOT EXISTS idx_periode_voting_waktu ON public.periode_voting (waktu_mulai, waktu_selesai);

CREATE TRIGGER trg_periode_voting_updated_at
  BEFORE UPDATE ON public.periode_voting
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 7. periode_menu (Menu yang diikutsertakan pada periode voting)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.periode_menu (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  periode_id uuid NOT NULL,
  menu_id uuid NOT NULL,
  sppg_id uuid NOT NULL,
  urutan integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT fk_periode_menu_periode_sppg
    FOREIGN KEY (periode_id, sppg_id) REFERENCES public.periode_voting(id, sppg_id) ON DELETE CASCADE,
  CONSTRAINT fk_periode_menu_menu_sppg
    FOREIGN KEY (menu_id, sppg_id) REFERENCES public.menu(id, sppg_id) ON DELETE CASCADE,
  CONSTRAINT uq_periode_menu_pair UNIQUE (periode_id, menu_id),
  CONSTRAINT uq_periode_menu_composite UNIQUE (periode_id, menu_id, sppg_id)
);

CREATE INDEX IF NOT EXISTS idx_periode_menu_periode ON public.periode_menu (periode_id, urutan);
CREATE INDEX IF NOT EXISTS idx_periode_menu_sppg ON public.periode_menu (sppg_id);

-- ----------------------------------------------------------------------------
-- 8. kode_akses (Token voting aman berbasis SHA-256 hash)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.kode_akses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  periode_id uuid NOT NULL,
  sppg_id uuid NOT NULL,
  token_hash text NOT NULL CHECK (char_length(token_hash) = 64),
  label_penerima text CHECK (label_penerima IS NULL OR char_length(label_penerima) <= 80),
  status_terpakai boolean NOT NULL DEFAULT false,
  waktu_terpakai timestamptz,
  aktif boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT fk_kode_akses_periode_sppg
    FOREIGN KEY (periode_id, sppg_id) REFERENCES public.periode_voting(id, sppg_id) ON DELETE CASCADE,
  CONSTRAINT uq_kode_akses_periode_hash UNIQUE (periode_id, token_hash),
  CONSTRAINT uq_kode_akses_composite UNIQUE (id, periode_id, sppg_id)
);

CREATE INDEX IF NOT EXISTS idx_kode_akses_lookup ON public.kode_akses (periode_id, token_hash) WHERE aktif = true;
CREATE INDEX IF NOT EXISTS idx_kode_akses_sppg ON public.kode_akses (sppg_id, periode_id);

-- ----------------------------------------------------------------------------
-- 9. suara (Pencatatan suara tervalidasi tanpa PII berlebih)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.suara (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  periode_id uuid NOT NULL,
  menu_id uuid NOT NULL,
  sppg_id uuid NOT NULL,
  kode_akses_id uuid,
  voter_fingerprint_hash text CHECK (
    voter_fingerprint_hash IS NULL OR char_length(voter_fingerprint_hash) = 64
  ),
  waktu_suara timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT fk_suara_periode_menu_sppg
    FOREIGN KEY (periode_id, menu_id, sppg_id)
    REFERENCES public.periode_menu(periode_id, menu_id, sppg_id) ON DELETE CASCADE,
  CONSTRAINT fk_suara_kode_akses
    FOREIGN KEY (kode_akses_id, periode_id, sppg_id)
    REFERENCES public.kode_akses(id, periode_id, sppg_id) ON DELETE RESTRICT,
  CONSTRAINT chk_suara_identitas_ada CHECK (
    kode_akses_id IS NOT NULL OR voter_fingerprint_hash IS NOT NULL
  ),
  CONSTRAINT uq_suara_periode_kode_akses UNIQUE (periode_id, kode_akses_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_suara_periode_fingerprint
  ON public.suara (periode_id, voter_fingerprint_hash)
  WHERE voter_fingerprint_hash IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_suara_periode_menu ON public.suara (periode_id, menu_id);
CREATE INDEX IF NOT EXISTS idx_suara_sppg_waktu ON public.suara (sppg_id, waktu_suara DESC);

-- ----------------------------------------------------------------------------
-- 10. log_aktivitas (Audit trail aktivitas penting)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.log_aktivitas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sppg_id uuid REFERENCES public.sppg(id) ON DELETE CASCADE,
  pengguna_id uuid REFERENCES public.profil_pengguna(id) ON DELETE SET NULL,
  aksi text NOT NULL CHECK (char_length(trim(aksi)) BETWEEN 2 AND 80),
  entitas text NOT NULL CHECK (char_length(trim(entitas)) BETWEEN 2 AND 80),
  entitas_id uuid,
  detail jsonb NOT NULL DEFAULT '{}'::jsonb,
  ip_hash text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_log_aktivitas_sppg_created ON public.log_aktivitas (sppg_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_log_aktivitas_created ON public.log_aktivitas (created_at DESC);

-- ----------------------------------------------------------------------------
-- Storage Buckets untuk foto menu dan logo SPPG
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('menu-photos', 'menu-photos', true, 3145728, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('sppg-logos', 'sppg-logos', true, 2097152, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'])
ON CONFLICT (id) DO NOTHING;
