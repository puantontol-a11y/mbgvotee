import { cookies } from "next/headers";
import { getDb, userById } from "@/lib/local/store";
import { createSessionToken, SESSION_COOKIE, verifySessionToken } from "@/lib/auth/session-token";
import type { AuthContext } from "@/lib/auth/session";
import type { ProfilPengguna, Sppg } from "@/types/database";

export { SESSION_COOKIE, verifySessionToken };

export async function setSessionCookie(userId: string): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE, await createSessionToken(userId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

export async function getSessionUserId(): Promise<string | null> {
  const store = await cookies();
  const payload = await verifySessionToken(store.get(SESSION_COOKIE)?.value);
  return payload?.userId ?? null;
}

export function authContextForUser(userId: string): AuthContext | null {
  const user = userById(userId);
  if (!user || !user.status_aktif) return null;

  const profile: ProfilPengguna = {
    id: user.id,
    sppg_id: user.sppg_id,
    nama_lengkap: user.nama_lengkap,
    email: user.email,
    role: user.role,
    status_aktif: user.status_aktif,
    created_at: user.created_at,
    updated_at: user.updated_at,
  };

  const sppg: Sppg | null = user.sppg_id
    ? getDb().sppgs.find((s) => s.id === user.sppg_id) ?? null
    : null;

  return { userId: user.id, email: user.email, profile, sppg };
}
