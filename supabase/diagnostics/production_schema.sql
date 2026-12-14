-- VOTE MBG production diagnostics. Read-only; run in Supabase SQL Editor.
-- Does not alter schema, RLS, policies, buckets, or data.

-- 1. Actual columns and types for app tables
SELECT
  table_name,
  ordinal_position,
  column_name,
  data_type,
  udt_name,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name IN (
    'sppg', 'profil_pengguna', 'menu', 'menu_gizi', 'menu_bahan',
    'periode_voting', 'periode_menu', 'suara', 'catatan_sisa', 'log_aktivitas'
  )
ORDER BY table_name, ordinal_position;

-- 2. Table constraints, including primary, unique, check, and foreign keys
SELECT
  tc.table_name,
  tc.constraint_name,
  tc.constraint_type,
  pg_get_constraintdef(c.oid, true) AS definition
FROM information_schema.table_constraints tc
JOIN pg_constraint c
  ON c.conname = tc.constraint_name
JOIN pg_namespace n
  ON n.oid = c.connamespace AND n.nspname = tc.table_schema
WHERE tc.table_schema = 'public'
  AND tc.table_name IN (
    'sppg', 'profil_pengguna', 'menu', 'menu_gizi', 'menu_bahan',
    'periode_voting', 'periode_menu', 'suara', 'catatan_sisa', 'log_aktivitas'
  )
ORDER BY tc.table_name, tc.constraint_type, tc.constraint_name;

-- 3. Foreign-key column mapping, used by Supabase embedded selects
SELECT
  tc.table_name,
  tc.constraint_name,
  kcu.column_name,
  ccu.table_name AS foreign_table_name,
  ccu.column_name AS foreign_column_name,
  kcu.ordinal_position
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu
  ON tc.constraint_catalog = kcu.constraint_catalog
 AND tc.constraint_schema = kcu.constraint_schema
 AND tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage ccu
  ON tc.constraint_catalog = ccu.constraint_catalog
 AND tc.constraint_schema = ccu.constraint_schema
 AND tc.constraint_name = ccu.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY'
  AND tc.table_schema = 'public'
  AND tc.table_name IN ('profil_pengguna', 'menu', 'menu_gizi', 'menu_bahan', 'periode_voting', 'periode_menu', 'suara', 'log_aktivitas')
ORDER BY tc.table_name, tc.constraint_name, kcu.ordinal_position;

-- 4. RLS enabled/forced state
SELECT
  schemaname,
  tablename,
  rowsecurity AS rls_enabled,
  forcerowsecurity AS rls_forced
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN (
    'sppg', 'profil_pengguna', 'menu', 'menu_gizi', 'menu_bahan',
    'periode_voting', 'periode_menu', 'suara', 'catatan_sisa', 'log_aktivitas'
  )
ORDER BY tablename;

-- 5. Public-table RLS policies
SELECT
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual AS using_expression,
  with_check AS with_check_expression
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN (
    'sppg', 'profil_pengguna', 'menu', 'menu_gizi', 'menu_bahan',
    'periode_voting', 'periode_menu', 'suara', 'catatan_sisa', 'log_aktivitas'
  )
ORDER BY tablename, policyname;

-- 6. Storage bucket configuration
SELECT
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types,
  created_at,
  updated_at
FROM storage.buckets
WHERE id IN ('menu-photos', 'sppg-logos')
ORDER BY id;

-- 7. Storage object policies for upload/read/delete authorization
SELECT
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual AS using_expression,
  with_check AS with_check_expression
FROM pg_policies
WHERE schemaname = 'storage'
  AND tablename = 'objects'
ORDER BY policyname;
