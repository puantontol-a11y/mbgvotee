import { NextResponse } from "next/server";
import { loginSchema } from "@/lib/validation/schemas";
import { checkRateLimit, getClientIpFromHeaders } from "@/lib/security/rate-limit";
import { hashAnonymizedValue } from "@/lib/security/crypto";
import { setSessionCookie } from "@/lib/auth/cookie-session";
import { addAuditLog, persistDb, userByEmail, verifyLocalPassword } from "@/lib/local/store";

export async function POST(request: Request) {
  const ip = getClientIpFromHeaders(request.headers);

  const rl = checkRateLimit(`login:${ip}`, {
    windowMs: 60_000,
    maxRequests: 10,
  });

  if (!rl.allowed) {
    return NextResponse.json(
      {
        error: "Terlalu banyak percobaan masuk. Coba lagi beberapa saat.",
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(rl.retryAfterSeconds),
        },
      }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ||
          "Data login tidak valid.",
      },
      { status: 400 }
    );
  }

  const user = userByEmail(parsed.data.email);
  if (!user || !verifyLocalPassword(parsed.data.password, user.password_hash)) {
    return NextResponse.json(
      { error: "Email atau kata sandi tidak sesuai." },
      { status: 401 }
    );
  }

  if (!user.status_aktif) {
    return NextResponse.json(
      {
        error:
          "Akun belum terdaftar pada profil pengguna atau sedang dinonaktifkan.",
      },
      { status: 403 }
    );
  }

  await setSessionCookie(user.id);

  addAuditLog({
    sppg_id: user.sppg_id,
    pengguna_id: user.id,
    aksi: "LOGIN",
    entitas: "profil_pengguna",
    entitas_id: user.id,
    detail: {
      role: user.role,
    },
    ip_hash: hashAnonymizedValue(ip),
  });
  persistDb();

  return NextResponse.json({
    ok: true,
    role: user.role,
    nama_lengkap: user.nama_lengkap,
  });
}
