-- ============================================================================
-- VOTE MBG — Migration 0002: Row Level Security (RLS) & Transactional RPC
-- ============================================================================
-- Menjamin isolasi ketat antar-SPPG, pencegahan akses lintas tenant,
-- dan transaksi atomik saat pencatatan suara penerima manfaat.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Helper Functions (SECURITY DEFINER agar tidak terjadi rekursi RLS)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.auth_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role
  FROM public.profil_pengguna
  WHERE id = auth.uid() AND status_aktif = true
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.auth_sppg_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT sppg_id
  FROM public.profil_pengguna
  WHERE id = auth.uid() AND status_aktif = true
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_platform_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profil_pengguna
    WHERE id = auth.uid()
      AND role = 'platform_admin'
      AND status_aktif = true
  );
$$;

-- ----------------------------------------------------------------------------
-- Aktifkan RLS pada seluruh 10 tabel
-- ----------------------------------------------------------------------------
ALTER TABLE public.sppg ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profil_pengguna ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_gizi ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_bahan ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.periode_voting ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.periode_menu ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kode_akses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.suara ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.log_aktivitas ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- Kebijakan RLS: sppg
-- ----------------------------------------------------------------------------
CREATE POLICY "sppg_select_own_or_platform_admin" ON public.sppg
  FOR SELECT TO authenticated
  USING (public.is_platform_admin() OR id = public.auth_sppg_id());

CREATE POLICY "sppg_insert_platform_admin" ON public.sppg
  FOR INSERT TO authenticated
  WITH CHECK (public.is_platform_admin());

CREATE POLICY "sppg_update_own_or_platform_admin" ON public.sppg
  FOR UPDATE TO authenticated
  USING (public.is_platform_admin() OR id = public.auth_sppg_id())
  WITH CHECK (public.is_platform_admin() OR id = public.auth_sppg_id());

CREATE POLICY "sppg_delete_platform_admin" ON public.sppg
  FOR DELETE TO authenticated
  USING (public.is_platform_admin());

-- ----------------------------------------------------------------------------
-- Kebijakan RLS: profil_pengguna
-- ----------------------------------------------------------------------------
CREATE POLICY "profil_select_self_sppg_or_platform_admin" ON public.profil_pengguna
  FOR SELECT TO authenticated
  USING (
    public.is_platform_admin()
    OR id = auth.uid()
    OR (sppg_id IS NOT NULL AND sppg_id = public.auth_sppg_id())
  );

CREATE POLICY "profil_insert_platform_admin" ON public.profil_pengguna
  FOR INSERT TO authenticated
  WITH CHECK (public.is_platform_admin());

CREATE POLICY "profil_update_self_or_platform_admin" ON public.profil_pengguna
  FOR UPDATE TO authenticated
  USING (public.is_platform_admin() OR id = auth.uid())
  WITH CHECK (
    public.is_platform_admin()
    OR (
      id = auth.uid()
      AND role = public.auth_role()
      AND sppg_id IS NOT DISTINCT FROM public.auth_sppg_id()
    )
  );

-- ----------------------------------------------------------------------------
-- Kebijakan RLS: menu, menu_gizi, menu_bahan (Ketat per sppg_id)
-- ----------------------------------------------------------------------------
CREATE POLICY "menu_select_tenant" ON public.menu
  FOR SELECT TO authenticated
  USING (public.is_platform_admin() OR sppg_id = public.auth_sppg_id());

CREATE POLICY "menu_insert_tenant" ON public.menu
  FOR INSERT TO authenticated
  WITH CHECK (public.is_platform_admin() OR sppg_id = public.auth_sppg_id());

CREATE POLICY "menu_update_tenant" ON public.menu
  FOR UPDATE TO authenticated
  USING (public.is_platform_admin() OR sppg_id = public.auth_sppg_id())
  WITH CHECK (public.is_platform_admin() OR sppg_id = public.auth_sppg_id());

CREATE POLICY "menu_delete_tenant" ON public.menu
  FOR DELETE TO authenticated
  USING (public.is_platform_admin() OR sppg_id = public.auth_sppg_id());

CREATE POLICY "menu_gizi_all_tenant" ON public.menu_gizi
  FOR ALL TO authenticated
  USING (public.is_platform_admin() OR sppg_id = public.auth_sppg_id())
  WITH CHECK (public.is_platform_admin() OR sppg_id = public.auth_sppg_id());

CREATE POLICY "menu_bahan_all_tenant" ON public.menu_bahan
  FOR ALL TO authenticated
  USING (public.is_platform_admin() OR sppg_id = public.auth_sppg_id())
  WITH CHECK (public.is_platform_admin() OR sppg_id = public.auth_sppg_id());

-- ----------------------------------------------------------------------------
-- Kebijakan RLS: periode_voting & periode_menu
-- ----------------------------------------------------------------------------
CREATE POLICY "periode_select_tenant" ON public.periode_voting
  FOR SELECT TO authenticated
  USING (public.is_platform_admin() OR sppg_id = public.auth_sppg_id());

CREATE POLICY "periode_insert_tenant" ON public.periode_voting
  FOR INSERT TO authenticated
  WITH CHECK (public.is_platform_admin() OR sppg_id = public.auth_sppg_id());

CREATE POLICY "periode_update_tenant" ON public.periode_voting
  FOR UPDATE TO authenticated
  USING (public.is_platform_admin() OR sppg_id = public.auth_sppg_id())
  WITH CHECK (public.is_platform_admin() OR sppg_id = public.auth_sppg_id());

CREATE POLICY "periode_delete_tenant" ON public.periode_voting
  FOR DELETE TO authenticated
  USING (public.is_platform_admin() OR sppg_id = public.auth_sppg_id());

CREATE POLICY "periode_menu_all_tenant" ON public.periode_menu
  FOR ALL TO authenticated
  USING (public.is_platform_admin() OR sppg_id = public.auth_sppg_id())
  WITH CHECK (public.is_platform_admin() OR sppg_id = public.auth_sppg_id());

-- ----------------------------------------------------------------------------
-- Kebijakan RLS: kode_akses & suara
-- Catatan: Penerima manfaat TIDAK membaca atau menulis tabel suara/kode_akses
-- secara langsung. Semua pengiriman suara wajib melewati RPC transaksional
-- submit_vote_transactional via server route tervalidasi.
-- ----------------------------------------------------------------------------
CREATE POLICY "kode_akses_all_tenant" ON public.kode_akses
  FOR ALL TO authenticated
  USING (public.is_platform_admin() OR sppg_id = public.auth_sppg_id())
  WITH CHECK (public.is_platform_admin() OR sppg_id = public.auth_sppg_id());

CREATE POLICY "suara_select_tenant" ON public.suara
  FOR SELECT TO authenticated
  USING (public.is_platform_admin() OR sppg_id = public.auth_sppg_id());

-- Tidak ada INSERT/UPDATE/DELETE langsung untuk user biasa pada suara
CREATE POLICY "suara_no_direct_write" ON public.suara
  FOR INSERT TO authenticated
  WITH CHECK (false);

-- ----------------------------------------------------------------------------
-- Kebijakan RLS: log_aktivitas
-- ----------------------------------------------------------------------------
CREATE POLICY "log_select_tenant" ON public.log_aktivitas
  FOR SELECT TO authenticated
  USING (public.is_platform_admin() OR sppg_id = public.auth_sppg_id());

CREATE POLICY "log_insert_tenant" ON public.log_aktivitas
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_platform_admin()
    OR (sppg_id = public.auth_sppg_id() AND pengguna_id = auth.uid())
  );

-- ----------------------------------------------------------------------------
-- Storage RLS Policies (folder prefix: <sppg_id>/<filename>)
-- ----------------------------------------------------------------------------
CREATE POLICY "storage_public_read_menu_photos" ON storage.objects
  FOR SELECT TO public
  USING (bucket_id IN ('menu-photos', 'sppg-logos'));

CREATE POLICY "storage_tenant_upload" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id IN ('menu-photos', 'sppg-logos')
    AND (
      public.is_platform_admin()
      OR (storage.foldername(name))[1] = public.auth_sppg_id()::text
    )
  );

CREATE POLICY "storage_tenant_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id IN ('menu-photos', 'sppg-logos')
    AND (
      public.is_platform_admin()
      OR (storage.foldername(name))[1] = public.auth_sppg_id()::text
    )
  );

-- ----------------------------------------------------------------------------
-- RPC 1: Ambil detail periode publik secara aman (tanpa bocor data sensitif)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_public_voting_period(p_slug text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_periode record;
  v_menus jsonb;
BEGIN
  SELECT
    pv.id,
    pv.sppg_id,
    pv.judul,
    pv.deskripsi,
    pv.slug_publik,
    pv.waktu_mulai,
    pv.waktu_selesai,
    pv.status,
    pv.mode_akses,
    pv.is_demo,
    s.nama AS sppg_nama,
    s.alamat_kecamatan AS sppg_alamat_kecamatan,
    s.kota AS sppg_kota,
    s.logo_url AS sppg_logo_url,
    s.status_aktif AS sppg_aktif
  INTO v_periode
  FROM public.periode_voting pv
  JOIN public.sppg s ON s.id = pv.sppg_id
  WHERE pv.slug_publik = lower(trim(p_slug))
  LIMIT 1;

  IF NOT FOUND OR NOT v_periode.sppg_aktif THEN
    RETURN jsonb_build_object('found', false);
  END IF;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', m.id,
        'nama', m.nama,
        'deskripsi', m.deskripsi,
        'kategori', m.kategori,
        'foto_url', m.foto_url,
        'urutan', pm.urutan,
        'gizi', CASE WHEN mg.id IS NOT NULL THEN jsonb_build_object(
          'energi_kkal', mg.energi_kkal,
          'protein_g', mg.protein_g,
          'karbohidrat_g', mg.karbohidrat_g,
          'lemak_g', mg.lemak_g,
          'serat_g', mg.serat_g
        ) ELSE NULL END
      )
      ORDER BY pm.urutan ASC, m.nama ASC
    ),
    '[]'::jsonb
  )
  INTO v_menus
  FROM public.periode_menu pm
  JOIN public.menu m ON m.id = pm.menu_id AND m.sppg_id = pm.sppg_id
  LEFT JOIN public.menu_gizi mg ON mg.menu_id = m.id AND mg.sppg_id = m.sppg_id
  WHERE pm.periode_id = v_periode.id
    AND m.status_aktif = true;

  RETURN jsonb_build_object(
    'found', true,
    'periode', jsonb_build_object(
      'id', v_periode.id,
      'sppg_id', v_periode.sppg_id,
      'judul', v_periode.judul,
      'deskripsi', v_periode.deskripsi,
      'slug_publik', v_periode.slug_publik,
      'waktu_mulai', v_periode.waktu_mulai,
      'waktu_selesai', v_periode.waktu_selesai,
      'status', v_periode.status,
      'mode_akses', v_periode.mode_akses,
      'is_demo', v_periode.is_demo,
      'server_now', now()
    ),
    'sppg', jsonb_build_object(
      'id', v_periode.sppg_id,
      'nama', v_periode.sppg_nama,
      'alamat_kecamatan', v_periode.sppg_alamat_kecamatan,
      'kota', v_periode.sppg_kota,
      'logo_url', v_periode.sppg_logo_url
    ),
    'menus', v_menus
  );
END;
$$;

-- ----------------------------------------------------------------------------
-- RPC 2: submit_vote_transactional
-- Validasi server-side + transaksi database atomik (FOR UPDATE lock)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.submit_vote_transactional(
  p_slug text,
  p_menu_id uuid,
  p_token_hash text DEFAULT NULL,
  p_fingerprint_hash text DEFAULT NULL,
  p_ip_hash text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now timestamptz := now();
  v_periode public.periode_voting%ROWTYPE;
  v_sppg_aktif boolean;
  v_menu_valid boolean;
  v_kode_akses public.kode_akses%ROWTYPE;
  v_suara_id uuid;
BEGIN
  -- 1. Kunci baris periode_voting agar perubahan status/token konsisten
  SELECT pv.* INTO v_periode
  FROM public.periode_voting pv
  WHERE pv.slug_publik = lower(trim(p_slug))
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'code', 'PERIOD_NOT_FOUND', 'message', 'Periode voting tidak ditemukan.');
  END IF;

  SELECT s.status_aktif INTO v_sppg_aktif
  FROM public.sppg s
  WHERE s.id = v_periode.sppg_id;

  IF COALESCE(v_sppg_aktif, false) = false THEN
    RETURN jsonb_build_object('ok', false, 'code', 'SPPG_INACTIVE', 'message', 'SPPG penyelenggara sedang tidak aktif.');
  END IF;

  -- 2. Validasi status & rentang waktu voting
  IF v_periode.status <> 'aktif' THEN
    RETURN jsonb_build_object('ok', false, 'code', 'PERIOD_CLOSED', 'message', 'Voting saat ini tidak dibuka atau sudah ditutup.');
  END IF;

  IF v_now < v_periode.waktu_mulai THEN
    RETURN jsonb_build_object('ok', false, 'code', 'PERIOD_NOT_STARTED', 'message', 'Periode voting belum dimulai.');
  END IF;

  IF v_now > v_periode.waktu_selesai THEN
    RETURN jsonb_build_object('ok', false, 'code', 'PERIOD_ENDED', 'message', 'Periode voting telah berakhir.');
  END IF;

  -- 3. Validasi bahwa menu yang dipilih memang bagian dari periode tersebut dan aktif
  SELECT EXISTS (
    SELECT 1
    FROM public.periode_menu pm
    JOIN public.menu m ON m.id = pm.menu_id AND m.sppg_id = pm.sppg_id
    WHERE pm.periode_id = v_periode.id
      AND pm.menu_id = p_menu_id
      AND pm.sppg_id = v_periode.sppg_id
      AND m.status_aktif = true
  ) INTO v_menu_valid;

  IF NOT v_menu_valid THEN
    RETURN jsonb_build_object('ok', false, 'code', 'INVALID_MENU', 'message', 'Menu yang dipilih tidak tersedia pada periode voting ini.');
  END IF;

  -- 4. Validasi identitas / token & cegah suara ganda
  IF v_periode.mode_akses = 'token' THEN
    IF p_token_hash IS NULL OR char_length(p_token_hash) <> 64 THEN
      RETURN jsonb_build_object('ok', false, 'code', 'TOKEN_REQUIRED', 'message', 'Token akses voting wajib diisi dan valid.');
    END IF;

    SELECT ka.* INTO v_kode_akses
    FROM public.kode_akses ka
    WHERE ka.periode_id = v_periode.id
      AND ka.sppg_id = v_periode.sppg_id
      AND ka.token_hash = p_token_hash
    FOR UPDATE;

    IF NOT FOUND OR NOT v_kode_akses.aktif THEN
      RETURN jsonb_build_object('ok', false, 'code', 'TOKEN_INVALID', 'message', 'Token akses tidak valid atau sudah dinonaktifkan.');
    END IF;

    IF v_kode_akses.status_terpakai THEN
      RETURN jsonb_build_object('ok', false, 'code', 'DUPLICATE_VOTE', 'message', 'Token ini sudah digunakan untuk memberikan suara.');
    END IF;

    UPDATE public.kode_akses
    SET status_terpakai = true,
        waktu_terpakai = v_now
    WHERE id = v_kode_akses.id;

    INSERT INTO public.suara (
      periode_id, menu_id, sppg_id, kode_akses_id, voter_fingerprint_hash, waktu_suara
    )
    VALUES (
      v_periode.id, p_menu_id, v_periode.sppg_id, v_kode_akses.id, NULL, v_now
    )
    RETURNING id INTO v_suara_id;
  ELSE
    IF p_fingerprint_hash IS NULL OR char_length(p_fingerprint_hash) <> 64 THEN
      RETURN jsonb_build_object('ok', false, 'code', 'IDENTITY_REQUIRED', 'message', 'Identitas sesi penerima manfaat tidak valid.');
    END IF;

    IF EXISTS (
      SELECT 1 FROM public.suara s
      WHERE s.periode_id = v_periode.id
        AND s.voter_fingerprint_hash = p_fingerprint_hash
    ) THEN
      RETURN jsonb_build_object('ok', false, 'code', 'DUPLICATE_VOTE', 'message', 'Anda sudah memberikan suara pada periode voting ini.');
    END IF;

    INSERT INTO public.suara (
      periode_id, menu_id, sppg_id, kode_akses_id, voter_fingerprint_hash, waktu_suara
    )
    VALUES (
      v_periode.id, p_menu_id, v_periode.sppg_id, NULL, p_fingerprint_hash, v_now
    )
    RETURNING id INTO v_suara_id;
  END IF;

  -- 5. Catat log audit tanpa menyimpan data pribadi penerima manfaat
  INSERT INTO public.log_aktivitas (
    sppg_id, pengguna_id, aksi, entitas, entitas_id, detail, ip_hash
  )
  VALUES (
    v_periode.sppg_id,
    NULL,
    'SUBMIT_VOTE',
    'suara',
    v_suara_id,
    jsonb_build_object(
      'periode_id', v_periode.id,
      'menu_id', p_menu_id,
      'mode_akses', v_periode.mode_akses
    ),
    p_ip_hash
  );

  RETURN jsonb_build_object(
    'ok', true,
    'suara_id', v_suara_id,
    'periode_id', v_periode.id,
    'menu_id', p_menu_id,
    'waktu_suara', v_now,
    'message', 'Suara Anda berhasil disimpan.'
  );
EXCEPTION
  WHEN unique_violation THEN
    RETURN jsonb_build_object('ok', false, 'code', 'DUPLICATE_VOTE', 'message', 'Suara ganda terdeteksi dan ditolak oleh sistem.');
END;
$$;

-- Izinkan eksekusi RPC voting publik dari service_role / server route
REVOKE ALL ON FUNCTION public.submit_vote_transactional(text, uuid, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_vote_transactional(text, uuid, text, text, text) TO service_role;

REVOKE ALL ON FUNCTION public.get_public_voting_period(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_voting_period(text) TO anon, authenticated, service_role;
