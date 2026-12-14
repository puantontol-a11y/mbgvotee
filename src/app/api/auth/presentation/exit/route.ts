import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { PRESENTATION_COOKIE } from "@/lib/auth/presentation";

/** Keluar presentasi: hapus hanya cookie presentasi. Sesi login asli tidak berubah. */
export async function POST() {
  const store = await cookies();
  store.delete(PRESENTATION_COOKIE);
  return NextResponse.json({ ok: true });
}
