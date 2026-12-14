import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  createPresentationToken,
  PRESENTATION_COOKIE,
  PRESENTATION_MAX_AGE_SECONDS,
} from "@/lib/auth/presentation";

/* Masuk presentasi: hanya menanam cookie presentasi terpisah. */
export async function POST() {
  const store = await cookies();
  store.set(PRESENTATION_COOKIE, await createPresentationToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: PRESENTATION_MAX_AGE_SECONDS,
  });

  return NextResponse.json({ ok: true, mode: "presentation" });
}
