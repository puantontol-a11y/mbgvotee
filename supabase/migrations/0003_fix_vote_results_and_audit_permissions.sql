-- Vote MBG: pastikan query hasil voting dan audit log memiliki privilege SQL.
-- RLS tenant yang sudah ada tetap berlaku; GRANT tidak melewati kebijakan RLS.

GRANT USAGE ON SCHEMA public TO authenticated, service_role;

GRANT SELECT ON TABLE
  public.periode_voting,
  public.periode_menu,
  public.menu,
  public.suara,
  public.kode_akses,
  public.sppg
TO authenticated;

GRANT SELECT, INSERT ON TABLE public.log_aktivitas TO authenticated;

GRANT ALL PRIVILEGES ON TABLE
  public.periode_voting,
  public.periode_menu,
  public.menu,
  public.suara,
  public.kode_akses,
  public.log_aktivitas,
  public.sppg
TO service_role;

-- Hak akses sequence untuk kolom identity/serial jika kelak digunakan.
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated, service_role;
