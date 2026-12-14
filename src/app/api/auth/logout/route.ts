import { NextResponse } from "next/server";
import { clearSessionCookie } from "@/lib/auth/cookie-session";

export async function POST() {
  await clearSessionCookie();
  return NextResponse.json({ ok: true });
}
