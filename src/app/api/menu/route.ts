import crypto from "crypto";
import { NextResponse } from "next/server";
import { getCurrentAuthContext } from "@/lib/auth/session";
import { menuInputSchema } from "@/lib/validation/schemas";
import { addAuditLog, getDb, menusForSppg, persistDb } from "@/lib/local/store";
import type { MenuItem } from "@/types/database";

export async function GET(request: Request) {
  const ctx = await getCurrentAuthContext();
  if (!ctx) {
    return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 });
  }

  const url = new URL(request.url);
  const requestedSppgId = url.searchParams.get("sppg_id");
  const targetSppgId =
    ctx.profile.role === "platform_admin" && requestedSppgId
      ? requestedSppgId
      : ctx.profile.sppg_id;

  if (!targetSppgId) {
    return NextResponse.json({ menus: [] });
  }

  return NextResponse.json({ menus: menusForSppg(targetSppgId) });
}

export async function POST(request: Request) {
  const ctx = await getCurrentAuthContext();
  if (!ctx) {
    return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const targetSppgId =
    ctx.profile.role === "platform_admin" && typeof body?.sppg_id === "string"
      ? body.sppg_id
      : ctx.profile.sppg_id;

  if (!targetSppgId) {
    return NextResponse.json({ error: "Akun belum terhubung dengan SPPG." }, { status: 400 });
  }

  const parsed = menuInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Input menu tidak valid." },
      { status: 400 }
    );
  }

  const db = getDb();
  const now = new Date().toISOString();
  const menuId = crypto.randomUUID();

  let menuGizi: MenuItem["menu_gizi"] = null;
  if (parsed.data.gizi) {
    const g = parsed.data.gizi;
    const hasAnyGizi =
      g.energi_kkal != null ||
      g.protein_g != null ||
      g.karbohidrat_g != null ||
      g.lemak_g != null ||
      g.serat_g != null ||
      Boolean(g.catatan_gizi);

    if (hasAnyGizi) {
      menuGizi = {
        id: crypto.randomUUID(),
        menu_id: menuId,
        sppg_id: targetSppgId,
        energi_kkal: g.energi_kkal ?? null,
        protein_g: g.protein_g ?? null,
        karbohidrat_g: g.karbohidrat_g ?? null,
        lemak_g: g.lemak_g ?? null,
        serat_g: g.serat_g ?? null,
        catatan_gizi: g.catatan_gizi ?? null,
      };
    }
  }

  const createdMenu: MenuItem = {
    id: menuId,
    sppg_id: targetSppgId,
    nama: parsed.data.nama,
    deskripsi: parsed.data.deskripsi,
    kategori: parsed.data.kategori,
    foto_url: parsed.data.foto_url ?? null,
    status_aktif: parsed.data.status_aktif,
    is_demo: false,
    created_at: now,
    updated_at: now,
    menu_gizi: menuGizi,
    menu_bahan: (parsed.data.bahan ?? []).map((b, idx) => ({
      id: crypto.randomUUID(),
      menu_id: menuId,
      sppg_id: targetSppgId,
      nama_bahan: b.nama_bahan,
      jumlah: b.jumlah ?? null,
      satuan: b.satuan ?? null,
      urutan: idx + 1,
    })),
  };

  db.menus.unshift(createdMenu);

  addAuditLog({
    sppg_id: targetSppgId,
    pengguna_id: ctx.userId,
    aksi: "TAMBAH_MENU",
    entitas: "menu",
    entitas_id: createdMenu.id,
    detail: { nama: createdMenu.nama, kategori: createdMenu.kategori },
  });
  persistDb();

  return NextResponse.json({ menu: createdMenu }, { status: 201 });
}
