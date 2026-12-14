import fs from "fs";
import path from "path";
import { describe, expect, it } from "vitest";
import { checkRateLimit, clearRateLimitsForTest } from "@/lib/security/rate-limit";
import { generateSecureAccessToken, hashAccessToken } from "@/lib/security/crypto";
import { resolveTenantSppgId } from "@/lib/data/queries";
import { buildVotingReportCsv, buildVotingReportPdfBuffer } from "@/lib/reports/export";
import { getDemoPeriodResults } from "@/lib/demo/demo-store";
import type { AuthContext } from "@/lib/auth/session";

describe("Keamanan Multi-SPPG, Token, Rate Limit & Ekspor", () => {
  it("mengisolasi admin_sppg agar tidak dapat mengakses SPPG lain melalui parameter", () => {
    const adminCtx: AuthContext = {
      userId: "u-1",
      email: "admin@sppg1.example",
      profile: {
        id: "u-1",
        sppg_id: "sppg-1",
        nama_lengkap: "Admin Satu",
        email: "admin@sppg1.example",
        role: "admin_sppg",
        status_aktif: true,
        created_at: "",
        updated_at: "",
      },
      sppg: null,
    };

    // Meskipun meminta sppg-2, harus tetap terkunci ke sppg-1
    expect(resolveTenantSppgId(adminCtx, "sppg-2")).toBe("sppg-1");

    const platformCtx: AuthContext = {
      ...adminCtx,
      profile: { ...adminCtx.profile, role: "platform_admin", sppg_id: null },
    };
    expect(resolveTenantSppgId(platformCtx, "sppg-2")).toBe("sppg-2");
  });

  it("menghasilkan token aman dan hash SHA-256 konsisten", () => {
    const token = generateSecureAccessToken();
    expect(token).toMatch(/^MBG-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
    const hash1 = hashAccessToken(token);
    const hash2 = hashAccessToken(token.toLowerCase());
    expect(hash1).toHaveLength(64);
    expect(hash1).toBe(hash2);
  });

  it("menerapkan rate limit pada endpoint sensitif", () => {
    clearRateLimitsForTest();
    const cfg = { windowMs: 60_000, maxRequests: 3 };
    expect(checkRateLimit("ip-1", cfg).allowed).toBe(true);
    expect(checkRateLimit("ip-1", cfg).allowed).toBe(true);
    expect(checkRateLimit("ip-1", cfg).allowed).toBe(true);
    const blocked = checkRateLimit("ip-1", cfg);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThanOrEqual(1);
  });

  it("menghasilkan ekspor CSV dan PDF yang valid", () => {
    const summary = getDemoPeriodResults("33333333-3333-4333-8333-333333333301");
    expect(summary).not.toBeNull();
    if (!summary) return;

    const csv = buildVotingReportCsv(summary);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain("Laporan Rekapitulasi Voting VOTE MBG");
    expect(csv).toContain("Nasi Ayam Teriyaki");

    const pdf = buildVotingReportPdfBuffer(summary);
    const pdfHeader = Buffer.from(pdf.slice(0, 5)).toString("ascii");
    expect(pdfHeader).toBe("%PDF-");
    expect(pdf.byteLength).toBeGreaterThan(1000);
  });

  it("memastikan tidak ada komponen client yang mengimpor service role key", () => {
    const srcDir = path.resolve(process.cwd(), "src");
    const files: string[] = [];

    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (/\.(ts|tsx)$/.test(entry.name)) files.push(full);
      }
    };
    walk(srcDir);

    for (const file of files) {
      const content = fs.readFileSync(file, "utf8");
      if (content.includes('"use client"') || content.includes("'use client'")) {
        expect(content).not.toContain("SUPABASE_SERVICE_ROLE_KEY");
        expect(content).not.toContain("supabase/admin");
      }
    }
  });
});
