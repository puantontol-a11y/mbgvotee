import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { authContextForUser, getSessionUserId } from "@/lib/auth/cookie-session";
import {
  buildPresentationContext,
  PRESENTATION_COOKIE,
  verifyPresentationToken,
} from "@/lib/auth/presentation";
import { allSppgs } from "@/lib/local/store";
import type { ProfilPengguna, Sppg, UserRole } from "@/types/database";

export interface AuthContext {
  userId: string;
  email: string;
  profile: ProfilPengguna;
  sppg: Sppg | null;
  /** ponytail: true hanya untuk konteks sintetis presentasi (cookie terpisah). */
  isPresentation?: boolean;
}

export async function getCurrentAuthContext(): Promise<AuthContext | null> {
  const userId = await getSessionUserId();
  if (userId) {
    return authContextForUser(userId);
  }

  // Fallback presentasi: cookie terpisah, tidak pernah menggantikan sesi login.
  const store = await cookies();
  const presentation = await verifyPresentationToken(store.get(PRESENTATION_COOKIE)?.value);
  if (!presentation) {
    return null;
  }
  return buildPresentationContext(allSppgs()[0] ?? null);
}

export async function requireAuthContext(allowedRoles?: UserRole[]): Promise<AuthContext> {
  const ctx = await getCurrentAuthContext();
  if (!ctx) {
    redirect("/masuk");
    throw new Error("Unauthenticated context");
  }
  if (allowedRoles && !allowedRoles.includes(ctx.profile.role)) {
    redirect("/dashboard");
  }
  return ctx;
}
