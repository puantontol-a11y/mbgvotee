import crypto from "crypto";
import { NextResponse } from "next/server";
import { getCurrentAuthContext } from "@/lib/auth/session";
import { generateTokensSchema } from "@/lib/validation/schemas";
import { generateSecureAccessToken, hashAccessToken } from "@/lib/security/crypto";
import { checkRateLimit, getClientIpFromHeaders } from "@/lib/security/rate-limit";
import { addAuditLog, getDb, persistDb } from "@/lib/local/store";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getCurrentAuthContext();
  if (!ctx) {
    return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 });
  }

  const { id } = await context.params;
  const db = getDb();
  const periode = db.periodes.find((p) => p.id === id) ?? null;

  if (!periode) {
    return NextResponse.json({ error: "Periode tidak ditemukan." }, { status: 404 });
  }
  if (ctx.profile.role !== "platform_admin" && periode.sppg_id !== ctx.profile.sppg_id) {
    return NextResponse.json({ error: "Akses lintas-SPPG ditolak." }, { status: 403 });
  }

  const tokens = db.kodeAkses
    .filter((k) => k.periode_id === id && k.sppg_id === periode.sppg_id)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((k) => ({
      id: k.id,
      periode_id: k.periode_id,
      sppg_id: k.sppg_id,
      label_penerima: k.label_penerima,
      status_terpakai: k.status_terpakai,
      waktu_terpakai: k.waktu_terpakai,
      aktif: k.aktif,
      created_at: k.created_at,
    }));

  return NextResponse.json({ tokens });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getCurrentAuthContext();
  if (!ctx) {
    return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 });
  }

  const ip = getClientIpFromHeaders(request.headers);
  const rl = checkRateLimit(`tokens:${ctx.userId}:${ip}`, { windowMs: 60_000, maxRequests: 15 });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak permintaan pembuatan token." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = generateTokensSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Parameter pembuatan token tidak valid." },
      { status: 400 }
    );
  }

  const db = getDb();
  const periode = db.periodes.find((p) => p.id === id) ?? null;

  if (!periode) {
    return NextResponse.json({ error: "Periode tidak ditemukan." }, { status: 404 });
  }
  if (ctx.profile.role !== "platform_admin" && periode.sppg_id !== ctx.profile.sppg_id) {
    return NextResponse.json({ error: "Akses lintas-SPPG ditolak." }, { status: 403 });
  }

  const prefix = parsed.data.prefix_label?.trim() || "Penerima";
  const generatedPlain: Array<{ token: string; label: string }> = [];
  const now = new Date().toISOString();

  for (let i = 1; i <= parsed.data.jumlah; i++) {
    const plain = generateSecureAccessToken();
    const label = `${prefix} #${i}`;
    generatedPlain.push({ token: plain, label });
    db.kodeAkses.push({
      id: crypto.randomUUID(),
      periode_id: periode.id,
      sppg_id: periode.sppg_id,
      token_hash: hashAccessToken(plain),
      label_penerima: label,
      aktif: true,
      status_terpakai: false,
      waktu_terpakai: null,
      created_at: now,
    });
  }

  addAuditLog({
    sppg_id: periode.sppg_id,
    pengguna_id: ctx.userId,
    aksi: "BUAT_TOKEN_VOTING",
    entitas: "kode_akses",
    entitas_id: periode.id,
    detail: { jumlah: parsed.data.jumlah },
  });
  persistDb();

  // Token asli hanya dikembalikan SEKALI saat pembuatan untuk dicetak/dibagikan oleh Admin SPPG
  return NextResponse.json({ tokens: generatedPlain }, { status: 201 });
}
