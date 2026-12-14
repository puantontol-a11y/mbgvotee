import { existsSync, readFileSync } from "fs";
import path from "path";
import { describe, expect, it } from "vitest";
import {
  buildPresentationContext,
  createPresentationToken,
  verifyPresentationToken,
} from "@/lib/auth/presentation";
import { createSessionToken, verifySessionToken } from "@/lib/auth/session-token";
import type { Sppg } from "@/types/database";

const sppg: Sppg = {
  id: "11111111-1111-4111-8111-111111111101",
  kode_sppg: "sppg-coblong",
  nama: "SPPG Kecamatan Coblong",
  alamat_kecamatan: "Jl. Ir. H. Juanda, Coblong",
  kota: "Bandung",
  logo_url: null,
  kontak_email: "coblong@sppg.local",
  status_aktif: true,
  is_demo: false,
  created_at: "2026-01-01T00:00:00.000Z",
  updated_at: "2026-01-01T00:00:00.000Z",
};

function readSrc(rel: string): string {
  return readFileSync(path.join(process.cwd(), "src", rel), "utf-8");
}

describe("Mode Presentasi (isolasi dari sesi login)", () => {
  it("token presentasi valid", async () => {
    const token = await createPresentationToken();
    const payload = await verifyPresentationToken(token);
    expect(payload?.mode).toBe("presentation");
  });

  it("token presentasi TIDAK lolos verifikasi sesi login", async () => {
    const token = await createPresentationToken();
    expect(await verifySessionToken(token)).toBeNull();
  });

  it("token sesi login TIDAK lolos verifikasi presentasi", async () => {
    const sessionToken = await createSessionToken("aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02");
    expect(await verifyPresentationToken(sessionToken)).toBeNull();
  });

  it("konteks presentasi sintetis: admin_sppg, satu SPPG, bukan platform_admin", () => {
    const ctx = buildPresentationContext(sppg);
    expect(ctx.isPresentation).toBe(true);
    expect(ctx.profile.role).toBe("admin_sppg");
    expect(ctx.profile.sppg_id).toBe(sppg.id);
    expect(ctx.sppg?.nama).toBe("SPPG Kecamatan Coblong");
  });

  it("endpoint enter/exit ada dan terpisah dari login/logout normal", () => {
    expect(existsSync(path.join(process.cwd(), "src/app/api/auth/presentation/enter/route.ts"))).toBe(true);
    expect(existsSync(path.join(process.cwd(), "src/app/api/auth/presentation/exit/route.ts"))).toBe(true);

    const enter = readSrc("app/api/auth/presentation/enter/route.ts");
    expect(enter).toContain("PRESENTATION_COOKIE");
    expect(enter).not.toContain("SESSION_COOKIE");
    expect(enter).not.toContain("setSessionCookie");

    const exit = readSrc("app/api/auth/presentation/exit/route.ts");
    expect(exit).not.toContain("clearSessionCookie");
  });

  it("middleware + session hanya memakai presentasi sebagai fallback", () => {
    const middleware = readSrc("middleware.ts");
    expect(middleware).toContain("verifyPresentationToken");
    expect(middleware).toContain("isLoggedIn || isPresentation");

    const session = readSrc("lib/auth/session.ts");
    expect(session).toContain("verifyPresentationToken");
    expect(session).toContain("isPresentation");
  });
});
