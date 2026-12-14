import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { voteSubmissionSchema } from "@/lib/validation/schemas";
import { checkRateLimit, getClientIpFromHeaders } from "@/lib/security/rate-limit";
import {
  generateVoterCookieId,
  hashAnonymizedValue,
} from "@/lib/security/crypto";
import { submitDemoVote } from "@/lib/demo/demo-store";
import { submitLocalVote } from "@/lib/local/store";

const VOTER_COOKIE_NAME = "votembg_voter_sid";

export async function POST(request: Request) {
  const ip = getClientIpFromHeaders(request.headers);
  const body = await request.json().catch(() => null);
  const parsed = voteSubmissionSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || "Input voting tidak valid." },
      { status: 400 }
    );
  }

  const { slug, menu_id, token } = parsed.data;

  // Rate limiting per IP + slug pada endpoint publik sensitif
  const rl = checkRateLimit(`vote:${ip}:${slug}`, { windowMs: 60_000, maxRequests: 20 });
  if (!rl.allowed) {
    return NextResponse.json(
      {
        ok: false,
        code: "RATE_LIMITED",
        error: "Terlalu banyak percobaan pengiriman suara. Silakan tunggu sebentar.",
      },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  const cookieStore = await cookies();
  let voterSid = cookieStore.get(VOTER_COOKIE_NAME)?.value;
  let shouldSetCookie = false;
  if (!voterSid || voterSid.length < 20) {
    voterSid = generateVoterCookieId();
    shouldSetCookie = true;
  }

  const ua = request.headers.get("user-agent") || "unknown";
  // Identitas anonim ter-hash (tidak menyimpan IP/cookie mentah maupun data pribadi penerima)
  const fingerprintHash = hashAnonymizedValue(`${slug}:${voterSid}:${ip}:${ua.slice(0, 64)}`);
  const ipHash = hashAnonymizedValue(ip);

  // Jika slug adalah demo terpisah, gunakan store demo terisolasi
  if (slug.startsWith("demo-")) {
    const demoResult = submitDemoVote({
      slug,
      menuId: menu_id,
      tokenPlain: token,
      fingerprintHash,
    });

    if (!demoResult.ok) {
      return NextResponse.json(
        { ok: false, code: demoResult.code, error: demoResult.message },
        { status: demoResult.httpStatus }
      );
    }

    const res = NextResponse.json({
      ok: true,
      is_demo: true,
      suara_id: demoResult.suara_id,
      waktu_suara: demoResult.waktu_suara,
      message: demoResult.message,
    });
    if (shouldSetCookie) {
      res.cookies.set(VOTER_COOKIE_NAME, voterSid, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 60 * 24 * 30,
      });
    }
    return res;
  }

  const result = submitLocalVote({
    slug,
    menuId: menu_id,
    tokenPlain: token,
    fingerprintHash,
    ipHash,
  });

  if (!result.ok) {
    return NextResponse.json(
      { ok: false, code: result.code, error: result.message },
      { status: result.httpStatus }
    );
  }

  const res = NextResponse.json({
    ok: true,
    suara_id: result.suara_id,
    waktu_suara: result.waktu_suara,
    message: result.message || "Suara Anda berhasil disimpan.",
  });

  if (shouldSetCookie) {
    res.cookies.set(VOTER_COOKIE_NAME, voterSid, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
  }

  return res;
}
