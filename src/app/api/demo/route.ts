import { NextResponse } from "next/server";
import {
  getDemoDashboardSummary,
  getDemoPeriodResults,
  getDemoStore,
} from "@/lib/demo/demo-store";
import { menuInputSchema, periodeInputSchema } from "@/lib/validation/schemas";
import { generateSecureAccessToken, hashAccessToken } from "@/lib/security/crypto";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const sppgId = url.searchParams.get("sppgId") || "11111111-1111-4111-8111-111111111101";
  const store = getDemoStore();

  const sppg = store.sppgs.find((s) => s.id === sppgId) ?? store.sppgs[0];
  const menus = store.menus.filter((m) => m.sppg_id === sppg.id);
  const periodes = store.periodes
    .filter((p) => p.sppg_id === sppg.id)
    .map((p) => ({
      ...p,
      menu_ids: store.periodeMenus
        .filter((pm) => pm.periode_id === p.id)
        .map((pm) => pm.menu_id),
      total_suara: store.suara.filter((s) => s.periode_id === p.id).length,
    }));

  const results = periodes
    .map((p) => getDemoPeriodResults(p.id))
    .filter((r) => r !== null);

  return NextResponse.json({
    is_demo: true,
    sppg,
    all_demo_sppgs: store.sppgs,
    summary: getDemoDashboardSummary(sppg.id),
    menus,
    periodes,
    results,
    tokens: store.kodeAkses
      .filter((k) => k.sppg_id === sppg.id)
      .map((k) => ({
        id: k.id,
        periode_id: k.periode_id,
        label_penerima: k.label_penerima,
        plain_hint: k.plain_hint,
        status_terpakai: k.status_terpakai,
        waktu_terpakai: k.waktu_terpakai,
      })),
  });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const action = body?.action;
  const store = getDemoStore();
  const sppgId =
    typeof body?.sppgId === "string" && store.sppgs.some((s) => s.id === body.sppgId)
      ? body.sppgId
      : store.sppgs[0].id;

  if (action === "create_menu") {
    const parsed = menuInputSchema.safeParse(body.payload);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data menu demo tidak valid." },
        { status: 400 }
      );
    }
    const id = `demo-menu-${Date.now()}`;
    const newMenu = {
      id,
      sppg_id: sppgId,
      nama: parsed.data.nama,
      deskripsi: parsed.data.deskripsi,
      kategori: parsed.data.kategori,
      foto_url: parsed.data.foto_url || "/images/demo/ayam-teriyaki.svg",
      status_aktif: parsed.data.status_aktif,
      is_demo: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    store.menus.unshift(newMenu);
    store.logs.unshift({
      id: `demo-log-${Date.now()}`,
      sppg_id: sppgId,
      pengguna_id: null,
      aksi: "TAMBAH_MENU",
      entitas: "menu",
      entitas_id: id,
      detail: { nama: newMenu.nama, is_demo: true },
      created_at: new Date().toISOString(),
    });
    return NextResponse.json({ menu: newMenu }, { status: 201 });
  }

  if (action === "toggle_menu") {
    const menu = store.menus.find((m) => m.id === body?.menuId && m.sppg_id === sppgId);
    if (!menu) {
      return NextResponse.json({ error: "Menu tidak ditemukan." }, { status: 404 });
    }
    menu.status_aktif = !menu.status_aktif;
    return NextResponse.json({ menu });
  }

  if (action === "create_periode") {
    const parsed = periodeInputSchema.safeParse(body.payload);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data periode demo tidak valid." },
        { status: 400 }
      );
    }
    const slug = parsed.data.slug_publik.startsWith("demo-")
      ? parsed.data.slug_publik
      : `demo-${parsed.data.slug_publik}`;
    if (store.periodes.some((p) => p.slug_publik === slug)) {
      return NextResponse.json({ error: "Slug sudah digunakan." }, { status: 400 });
    }
    const periodeId = `demo-periode-${Date.now()}`;
    const periode = {
      id: periodeId,
      sppg_id: sppgId,
      judul: parsed.data.judul,
      deskripsi: parsed.data.deskripsi ?? null,
      slug_publik: slug,
      waktu_mulai: parsed.data.waktu_mulai,
      waktu_selesai: parsed.data.waktu_selesai,
      status: "aktif" as const,
      mode_akses: parsed.data.mode_akses,
      is_demo: true,
      created_by: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    store.periodes.unshift(periode);
    parsed.data.menu_ids.forEach((mId, idx) => {
      store.periodeMenus.push({ periode_id: periodeId, menu_id: mId, sppg_id: sppgId, urutan: idx + 1 });
    });

    const generatedTokens: string[] = [];
    if (periode.mode_akses === "token") {
      for (let i = 1; i <= 5; i++) {
        const plain = generateSecureAccessToken();
        generatedTokens.push(plain);
        store.kodeAkses.push({
          id: `demo-tok-${Date.now()}-${i}`,
          periode_id: periodeId,
          sppg_id: sppgId,
          token_hash: hashAccessToken(plain),
          plain_hint: plain,
          label_penerima: `Penerima #${i}`,
          status_terpakai: false,
          waktu_terpakai: null,
          aktif: true,
          created_at: new Date().toISOString(),
        });
      }
    }

    return NextResponse.json({ periode, generatedTokens }, { status: 201 });
  }

  if (action === "toggle_periode_status") {
    const p = store.periodes.find((item) => item.id === body?.periodeId && item.sppg_id === sppgId);
    if (!p) {
      return NextResponse.json({ error: "Periode tidak ditemukan." }, { status: 404 });
    }
    p.status = p.status === "aktif" ? "ditutup" : "aktif";
    return NextResponse.json({ periode: p });
  }

  return NextResponse.json({ error: "Aksi demo tidak dikenali." }, { status: 400 });
}
