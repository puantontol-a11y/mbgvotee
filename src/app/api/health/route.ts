import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "VOTE MBG",
    supabaseConfigured: false,
    mode: "local",
    timestamp: new Date().toISOString(),
  });
}
