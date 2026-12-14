/**
 * Token sesi HMAC-SHA256 murni Web Crypto API (edge-compatible).
 * Dipakai middleware (edge) + server actions/routes (Node).
 */
export const SESSION_COOKIE = "votembg_session";
const encoder = new TextEncoder();

function sessionSecret(): string {
  // ponytail: env hanya terbaca di server; middleware Edge membaca process.env juga.
  return process.env.VOTE_SECURITY_SALT?.trim() || "vote-mbg-local-dev-salt-change-in-production";
}

async function hmacHex(message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(sessionSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(message));
  return Buffer.from(new Uint8Array(sig)).toString("base64url");
}

export interface SessionPayload {
  userId: string;
  exp: number;
}

export async function createSessionToken(userId: string): Promise<string> {
  const payload: SessionPayload = {
    userId,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
  };
  const body = Buffer.from(JSON.stringify(payload), "utf-8").toString("base64url");
  const sig = await hmacHex(body);
  return `${body}.${sig}`;
}

// Sinkron fallback untuk verifikasi cepat di middleware tanpa await crypto.subtle per request?
// ponytail: tetap async — middleware Next mendukung async handler.
export async function verifySessionToken(token: string | undefined | null): Promise<SessionPayload | null> {
  if (!token) return null;
  const dot = token.indexOf(".");
  if (dot <= 0) return null;
  const body = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  if (!sig) return null;

  const expected = await hmacHex(body);
  if (expected.length !== sig.length) return null;

  // timing-safe compare sederhana
  let diff = 0;
  for (let i = 0; i < expected.length; i++) {
    diff |= expected.charCodeAt(i) ^ sig.charCodeAt(i);
  }
  if (diff !== 0) return null;

  try {
    const json = Buffer.from(body, "base64url").toString("utf-8");
    const payload = JSON.parse(json) as SessionPayload;
    if (!payload.userId || !payload.exp || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}
