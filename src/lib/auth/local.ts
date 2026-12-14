import {
  ADMIN_ACCOUNT,
  LOCAL_SESSION_KEY,
  normalizeEmail,
} from "@/lib/auth/config";

export function isLoggedIn(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const raw = localStorage.getItem(LOCAL_SESSION_KEY);
    if (!raw) return false;
    const data = JSON.parse(raw) as { email?: string };
    return data.email === ADMIN_ACCOUNT.email;
  } catch {
    return false;
  }
}

export function verifyLocalLogin(email: string, password: string): boolean {
  return normalizeEmail(email) === ADMIN_ACCOUNT.email && password === ADMIN_ACCOUNT.password;
}

export function setLocalSession(): void {
  localStorage.setItem(
    LOCAL_SESSION_KEY,
    JSON.stringify({ email: ADMIN_ACCOUNT.email, loggedInAt: Date.now() }),
  );
}

export function clearLocalSession(): void {
  localStorage.removeItem(LOCAL_SESSION_KEY);
}
