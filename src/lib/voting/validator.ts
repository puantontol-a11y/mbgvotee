import type { KodeAkses, MenuItem, PeriodeVoting, Sppg } from "@/types/database";

export type VoteValidationCode =
  | "PERIOD_NOT_FOUND"
  | "SPPG_INACTIVE"
  | "PERIOD_CLOSED"
  | "PERIOD_NOT_STARTED"
  | "PERIOD_ENDED"
  | "INVALID_MENU"
  | "TOKEN_REQUIRED"
  | "TOKEN_INVALID"
  | "IDENTITY_REQUIRED"
  | "DUPLICATE_VOTE";

export interface VoteValidationInput {
  now: Date;
  sppg: Pick<Sppg, "id" | "status_aktif"> | null;
  periode: Pick<
    PeriodeVoting,
    "id" | "sppg_id" | "waktu_mulai" | "waktu_selesai" | "status" | "mode_akses"
  > | null;
  allowedMenuIds: Set<string>;
  activeMenusById: Map<string, Pick<MenuItem, "id" | "sppg_id" | "status_aktif">>;
  selectedMenuId: string;
  tokenHash?: string | null;
  matchedAccessToken?: Pick<
    KodeAkses,
    "id" | "periode_id" | "sppg_id" | "aktif" | "status_terpakai"
  > | null;
  fingerprintHash?: string | null;
  hasExistingFingerprintVote?: boolean;
}

export type VoteValidationResult =
  | { ok: true }
  | { ok: false; code: VoteValidationCode; message: string; httpStatus: number };

/**
 * Validasi aturan bisnis pemberian suara secara ketat di sisi server.
 * Mencerminkan logika yang sama dengan RPC PostgreSQL `submit_vote_transactional`.
 */
export function validateVoteEligibility(input: VoteValidationInput): VoteValidationResult {
  if (!input.periode) {
    return {
      ok: false,
      code: "PERIOD_NOT_FOUND",
      message: "Periode voting tidak ditemukan.",
      httpStatus: 404,
    };
  }

  if (!input.sppg || !input.sppg.status_aktif) {
    return {
      ok: false,
      code: "SPPG_INACTIVE",
      message: "SPPG penyelenggara sedang tidak aktif.",
      httpStatus: 403,
    };
  }

  if (input.periode.status !== "aktif") {
    return {
      ok: false,
      code: "PERIOD_CLOSED",
      message: "Voting saat ini tidak dibuka atau sudah ditutup.",
      httpStatus: 409,
    };
  }

  const startMs = new Date(input.periode.waktu_mulai).getTime();
  const endMs = new Date(input.periode.waktu_selesai).getTime();
  const nowMs = input.now.getTime();

  if (nowMs < startMs) {
    return {
      ok: false,
      code: "PERIOD_NOT_STARTED",
      message: "Periode voting belum dimulai.",
      httpStatus: 409,
    };
  }

  if (nowMs > endMs) {
    return {
      ok: false,
      code: "PERIOD_ENDED",
      message: "Periode voting telah berakhir.",
      httpStatus: 409,
    };
  }

  const menu = input.activeMenusById.get(input.selectedMenuId);
  if (
    !input.allowedMenuIds.has(input.selectedMenuId) ||
    !menu ||
    !menu.status_aktif ||
    menu.sppg_id !== input.periode.sppg_id
  ) {
    return {
      ok: false,
      code: "INVALID_MENU",
      message: "Menu yang dipilih tidak termasuk dalam periode voting ini.",
      httpStatus: 400,
    };
  }

  if (input.periode.mode_akses === "token") {
    if (!input.tokenHash || input.tokenHash.length !== 64) {
      return {
        ok: false,
        code: "TOKEN_REQUIRED",
        message: "Token akses voting wajib diisi dan valid.",
        httpStatus: 400,
      };
    }

    if (
      !input.matchedAccessToken ||
      !input.matchedAccessToken.aktif ||
      input.matchedAccessToken.periode_id !== input.periode.id ||
      input.matchedAccessToken.sppg_id !== input.periode.sppg_id
    ) {
      return {
        ok: false,
        code: "TOKEN_INVALID",
        message: "Token akses tidak valid atau sudah dinonaktifkan.",
        httpStatus: 403,
      };
    }

    if (input.matchedAccessToken.status_terpakai) {
      return {
        ok: false,
        code: "DUPLICATE_VOTE",
        message: "Token ini sudah digunakan untuk memberikan suara.",
        httpStatus: 409,
      };
    }

    return { ok: true };
  }

  if (!input.fingerprintHash || input.fingerprintHash.length !== 64) {
    return {
      ok: false,
      code: "IDENTITY_REQUIRED",
      message: "Identitas sesi pemilih tidak valid.",
      httpStatus: 400,
    };
  }

  if (input.hasExistingFingerprintVote) {
    return {
      ok: false,
      code: "DUPLICATE_VOTE",
      message: "Anda sudah memberikan suara pada periode voting ini.",
      httpStatus: 409,
    };
  }

  return { ok: true };
}
