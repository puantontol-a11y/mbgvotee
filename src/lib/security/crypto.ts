import crypto from "crypto";

const DEFAULT_DEV_SALT = "vote-mbg-local-dev-salt-change-in-production";

function getSecuritySalt(): string {
  return process.env.VOTE_SECURITY_SALT?.trim() || DEFAULT_DEV_SALT;
}

/**
 * Menghasilkan hash SHA-256 hex (64 karakter) untuk token akses voting.
 * Token asli tidak pernah disimpan di database.
 */
export function hashAccessToken(plainToken: string): string {
  const normalized = plainToken.trim().toUpperCase();
  return crypto.createHash("sha256").update(normalized).digest("hex");
}

/**
 * Menghasilkan token akses acak kriptografis yang mudah dibaca namun kuat (contoh: MBG-8F3K-9P2Q).
 */
export function generateSecureAccessToken(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.randomBytes(8);
  let raw = "";
  for (let i = 0; i < 8; i++) {
    raw += alphabet[bytes[i] % alphabet.length];
  }
  return `MBG-${raw.slice(0, 4)}-${raw.slice(4, 8)}`;
}

/**
 * Hash anonim untuk identitas pemilih publik atau IP agar tidak menyimpan PII mentah.
 */
export function hashAnonymizedValue(rawValue: string): string {
  return crypto
    .createHmac("sha256", getSecuritySalt())
    .update(rawValue)
    .digest("hex");
}

export function generateVoterCookieId(): string {
  return crypto.randomBytes(24).toString("hex");
}
