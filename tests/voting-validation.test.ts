import { describe, expect, it } from "vitest";
import { validateVoteEligibility, type VoteValidationInput } from "@/lib/voting/validator";
import { computeVoteResults } from "@/lib/voting/results";
import { hashAccessToken } from "@/lib/security/crypto";
import { getDemoStore, submitDemoVote } from "@/lib/demo/demo-store";

const SPPG_A = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const SPPG_B = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const PERIODE_1 = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const MENU_1 = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
const MENU_OTHER_SPPG = "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee";

function makeBaseInput(): VoteValidationInput {
  const now = new Date("2026-11-25T12:00:00Z");
  return {
    now,
    sppg: { id: SPPG_A, status_aktif: true },
    periode: {
      id: PERIODE_1,
      sppg_id: SPPG_A,
      waktu_mulai: "2026-11-25T00:00:00Z",
      waktu_selesai: "2026-11-26T00:00:00Z",
      status: "aktif",
      mode_akses: "publik",
    },
    allowedMenuIds: new Set([MENU_1]),
    activeMenusById: new Map([
      [MENU_1, { id: MENU_1, sppg_id: SPPG_A, status_aktif: true }],
      [MENU_OTHER_SPPG, { id: MENU_OTHER_SPPG, sppg_id: SPPG_B, status_aktif: true }],
    ]),
    selectedMenuId: MENU_1,
    fingerprintHash: hashAccessToken("voter-session-1"),
    hasExistingFingerprintVote: false,
  };
}

describe("Validasi Voting Server-Side", () => {
  it("menolak suara ketika periode belum dimulai", () => {
    const input = makeBaseInput();
    input.now = new Date("2026-11-24T23:59:59Z");
    const res = validateVoteEligibility(input);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.code).toBe("PERIOD_NOT_STARTED");
  });

  it("menolak suara setelah periode berakhir", () => {
    const input = makeBaseInput();
    input.now = new Date("2026-11-26T00:00:01Z");
    const res = validateVoteEligibility(input);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.code).toBe("PERIOD_ENDED");
  });

  it("menolak suara jika voting ditutup atau masih draf", () => {
    const input = makeBaseInput();
    input.periode!.status = "ditutup";
    const resClosed = validateVoteEligibility(input);
    expect(resClosed.ok).toBe(false);
    if (!resClosed.ok) expect(resClosed.code).toBe("PERIOD_CLOSED");

    input.periode!.status = "draf";
    const resDraft = validateVoteEligibility(input);
    expect(resDraft.ok).toBe(false);
    if (!resDraft.ok) expect(resDraft.code).toBe("PERIOD_CLOSED");
  });

  it("menolak menu yang tidak termasuk dalam periode atau milik SPPG lain", () => {
    const input = makeBaseInput();
    input.selectedMenuId = "ffffffff-ffff-4fff-8fff-ffffffffffff";
    const resUnknown = validateVoteEligibility(input);
    expect(resUnknown.ok).toBe(false);
    if (!resUnknown.ok) expect(resUnknown.code).toBe("INVALID_MENU");

    // Meskipun dimasukkan paksa ke allowedMenuIds, tetap ditolak karena beda SPPG
    input.allowedMenuIds.add(MENU_OTHER_SPPG);
    input.selectedMenuId = MENU_OTHER_SPPG;
    const resCrossTenant = validateVoteEligibility(input);
    expect(resCrossTenant.ok).toBe(false);
    if (!resCrossTenant.ok) expect(resCrossTenant.code).toBe("INVALID_MENU");
  });

  it("mencegah suara ganda pada mode publik", () => {
    const input = makeBaseInput();
    input.hasExistingFingerprintVote = true;
    const res = validateVoteEligibility(input);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.code).toBe("DUPLICATE_VOTE");
  });

  it("mencegah penggunaan ulang token pada mode token", () => {
    const tokenHash = hashAccessToken("MBG-ABCD-1234");
    const base = makeBaseInput();
    const input: VoteValidationInput = {
      ...base,
      periode: { ...base.periode!, mode_akses: "token" },
      tokenHash,
      matchedAccessToken: {
        id: "tok-1",
        periode_id: PERIODE_1,
        sppg_id: SPPG_A,
        aktif: true,
        status_terpakai: true,
      },
    };
    const res = validateVoteEligibility(input);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.code).toBe("DUPLICATE_VOTE");
  });

  it("mencatat suara demo valid dan menolak suara ulang dari pemilih sama", () => {
    const fp = hashAccessToken(`test-fp-${Date.now()}`);
    const first = submitDemoVote({
      slug: "demo-coblong-pekan-1",
      menuId: "22222222-2222-4222-8222-222222222201",
      fingerprintHash: fp,
    });
    expect(first.ok).toBe(true);

    const second = submitDemoVote({
      slug: "demo-coblong-pekan-1",
      menuId: "22222222-2222-4222-8222-222222222202",
      fingerprintHash: fp,
    });
    expect(second.ok).toBe(false);
    if (!second.ok) expect(second.code).toBe("DUPLICATE_VOTE");

    const store = getDemoStore();
    expect(store.logs[0]?.aksi).toBe("SUBMIT_VOTE");
  });
});

describe("Perhitungan Hasil & Peringkat", () => {
  it("menghitung persentase dan peringkat secara akurat", () => {
    const { totalSuaraValid, items } = computeVoteResults(
      [
        { id: "m1", nama: "Ayam", kategori: "Menu Utama", foto_url: null },
        { id: "m2", nama: "Ikan", kategori: "Menu Utama", foto_url: null },
        { id: "m3", nama: "Telur", kategori: "Menu Utama", foto_url: null },
      ],
      [
        { menu_id: "m2" },
        { menu_id: "m2" },
        { menu_id: "m2" },
        { menu_id: "m1" },
      ]
    );

    expect(totalSuaraValid).toBe(4);
    expect(items[0].menu_id).toBe("m2");
    expect(items[0].peringkat).toBe(1);
    expect(items[0].persentase).toBe(75);
    expect(items[1].menu_id).toBe("m1");
    expect(items[1].peringkat).toBe(2);
    expect(items[1].persentase).toBe(25);
    expect(items[2].peringkat).toBe(3);
    expect(items[2].jumlah_suara).toBe(0);
  });
});
