/**
 * Konfigurasi akun admin lokal tunggal.
 * Ubah email/password di sini, lalu refresh aplikasi.
 */
export const ADMIN_ACCOUNT = {
  email: "admin@mbgvote.local",
  password: "MBGVote2026!",
} as const;

export const LOCAL_SESSION_KEY = "mbg_vote_session_v1";
export const LOCAL_APP_KEY = "mbg-vote-local-v1";
export const LOCAL_ADMIN_NAME = "Administrator VOTE MBG";

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}
