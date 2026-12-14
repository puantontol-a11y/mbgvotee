/**
 * Presentasi: sesi lokal terpisah dari autentikasi akun (Supabase/lokal).
 *
 * ponytail: cookie sendiri (`votembg_presentation`) + payload bertanda
 * `mode:"presentation"` dan ditandatangani HMAC dengan payload berbeda dari
 * sesi login — token presentasi tidak pernah lolos `verifySessionToken`
 * dan sesi login tidak lolos `verifyPresentationToken`. Upgrade path:
 * hapus file ini + fallback di `session.ts`/`middleware.ts` bila tidak lagi
 * perlu bypass presentasi.
 */
import type { AuthContext } from "@/lib/auth/session";
import type { Sppg } from "@/types/database";

export const PRESENTATION_COOKIE = "votembg_presentation";
export const PRESENTATION_MAX_AGE_SECONDS = 60 * 60 * 24;

export const PRESENTATION_USER_ID = "00000000-0000-4000-8000-000000000999";
export const PRESENTATION_EMAIL = "presentasi@vote-mbg.local";
export const PRESENTATION_NAME = "Presentasi";

const encoder = new TextEncoder();

function presentationSecret(): string {
  return process.env.VOTE_SECURITY_SALT?.trim() || "vote-mbg-local-dev-salt-change-in-production";
}

async function hmacHex(message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(presentationSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(message));
  return Buffer.from(new Uint8Array(sig)).toString("base64url");
}

export interface PresentationPayload {
  mode: "presentation";
  exp: number;
}

export async function createPresentationToken(): Promise<string> {
  const payload: PresentationPayload = {
    mode: "presentation",
    exp: Date.now() + PRESENTATION_MAX_AGE_SECONDS * 1000,
  };
  const body = Buffer.from(JSON.stringify(payload), "utf-8").toString("base64url");
  const sig = await hmacHex(body);
  return `${body}.${sig}`;
}

export async function verifyPresentationToken(
  token: string | undefined | null
): Promise<PresentationPayload | null> {
  if (!token) return null;
  const dot = token.indexOf(".");
  if (dot <= 0) return null;
  const body = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  if (!sig) return null;

  const expected = await hmacHex(body);
  if (expected.length !== sig.length) return null;

  let diff = 0;
  for (let i = 0; i < expected.length; i++) {
    diff |= expected.charCodeAt(i) ^ sig.charCodeAt(i);
  }
  if (diff !== 0) return null;

  try {
    const json = Buffer.from(body, "base64url").toString("utf-8");
    const payload = JSON.parse(json) as PresentationPayload;
    if (payload.mode !== "presentation" || !payload.exp || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

/**
 * Konteks sintetis khusus presentasi. Bukan akun sungguhan: id/email tidak
 * ada di daftar pengguna, tidak membaca/mengubah data sesi login siapa pun.
 * Dibatasi ke satu SPPG (yang pertama) dengan role `admin_sppg` agar semua
 * halaman terproteksi biasa (dashboard/menu/voting/hasil/laporan/pengaturan)
 * dapat dibuka; `platform_admin` tetap tertutup.
 */
export function buildPresentationContext(sppg: Sppg | null): AuthContext {
  const now = new Date().toISOString();
  return {
    userId: PRESENTATION_USER_ID,
    email: PRESENTATION_EMAIL,
    isPresentation: true,
    profile: {
      id: PRESENTATION_USER_ID,
      sppg_id: sppg?.id ?? null,
      nama_lengkap: PRESENTATION_NAME,
      email: PRESENTATION_EMAIL,
      role: "admin_sppg",
      status_aktif: true,
      created_at: now,
      updated_at: now,
    },
    sppg,
  };
}
