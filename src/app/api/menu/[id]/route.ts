import crypto from "crypto";
import { NextResponse } from "next/server";
import { getCurrentAuthContext } from "@/lib/auth/session";
import { menuInputSchema } from "@/lib/validation/schemas";
import { addAuditLog, getDb, persistDb } from "@/lib/local/store";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getCurrentAuthContext();
  if (!ctx) {
    return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 });
  }

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const db = getDb();

  const idx = db.menus.findIndex((m) => m.id === id);
  const existing = idx >= 0 ? db.menus[idx] : null;

  if (!existing) {
    return NextResponse.json({ error: "Menu tidak ditemukan." }, { status: 404 });
  }

  if (ctx.profile.role !== "platform_admin" && existing.sppg_id !== ctx.profile.sppg_id) {
    return NextResponse.json({ error: "Akses lintas-SPPG ditolak." }, { status: 403 });
  }

  // Support toggle status cepat atau pembaruan penuh
  if (typeof body?.status_aktif === "boolean" && Object.keys(body).length === 1) {
    existing.status_aktif = body.status_aktif;
    existing.updated_at = new Date().toISOString();

    addAuditLog({
      sppg_id: existing.sppg_id,
      pengguna_id: ctx.userId,
      aksi: body.status_aktif ? "AKTIFKAN_MENU" : "NONAKTIFKAN_MENU",
      entitas: "menu",
      entitas_id: id,
      detail: { nama: existing.nama },
    });
    persistDb();

    return NextResponse.json({ menu: existing });
  }

  const parsed = menuInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Data menu tidak valid." },
      { status: 400 }
    );
  }

  existing.nama = parsed.data.nama;
  existing.deskripsi = parsed.data.deskripsi;
  existing.kategori = parsed.data.kategori;
  existing.foto_url = parsed.data.foto_url ?? null;
  existing.status_aktif = parsed.data.status_aktif;
  existing.updated_at = new Date().toISOString();

  if (parsed.data.gizi !== undefined) {
    const g = parsed.data.gizi;
    const hasAnyGizi =
      g &&
      (g.energi_kkal != null ||
        g.protein_g != null ||
        g.karbohidrat_g != null ||
        g.lemak_g != null ||
        g.serat_g != null ||
        Boolean(g.catatan_gizi));

    if (hasAnyGizi && g) {
      existing.menu_gizi = {
        id: existing.menu_gizi?.id ?? crypto.randomUUID(),
        menu_id: id,
        sppg_id: existing.sppg_id,
        energi_kkal: g.energi_kkal ?? null,
        protein_g: g.protein_g ?? null,
        karbohidrat_g: g.karbohidrat_g ?? null,
        lemak_g: g.lemak_g ?? null,
        serat_g: g.serat_g ?? null,
        catatan_gizi: g.catatan_gizi ?? null,
      };
    } else {
      existing.menu_gizi = null;
    }
  }

  if (parsed.data.bahan !== undefined) {
    existing.menu_bahan = parsed.data.bahan.map((b, bahanIdx) => ({
      id: crypto.randomUUID(),
      menu_id: id,
      sppg_id: existing.sppg_id,
      nama_bahan: b.nama_bahan,
      jumlah: b.jumlah ?? null,
      satuan: b.satuan ?? null,
      urutan: bahanIdx + 1,
    }));
  }

  addAuditLog({
    sppg_id: existing.sppg_id,
    pengguna_id: ctx.userId,
    aksi: "UBAH_MENU",
    entitas: "menu",
    entitas_id: id,
    detail: { nama: existing.nama },
  });
  persistDb();

  return NextResponse.json({ menu: existing });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getCurrentAuthContext();
  if (!ctx) {
    return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 });
  }

  const { id } = await context.params;
  const db = getDb();
  const idx = db.menus.findIndex((m) => m.id === id);
  const existing = idx >= 0 ? db.menus[idx] : null;

  if (!existing) {
    return NextResponse.json({ error: "Menu tidak ditemukan." }, { status: 404 });
  }

  if (ctx.profile.role !== "platform_admin" && existing.sppg_id !== ctx.profile.sppg_id) {
    return NextResponse.json({ error: "Akses lintas-SPPG ditolak." }, { status: 403 });
  }

  const nama = existing.nama;
  const sppgId = existing.sppg_id;
  db.menus.splice(idx, 1);

  addAuditLog({
    sppg_id: sppgId,
    pengguna_id: ctx.userId,
    aksi: "HAPUS_MENU",
    entitas: "menu",
    entitas_id: id,
    detail: { nama },
  });
  persistDb();

  return NextResponse.json({ ok: true });
}
