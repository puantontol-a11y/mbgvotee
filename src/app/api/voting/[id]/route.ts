import { NextResponse } from "next/server";
import { getCurrentAuthContext } from "@/lib/auth/session";
import { periodeStatusSchema } from "@/lib/validation/schemas";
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
  const parsed = periodeStatusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Status periode tidak valid." }, { status: 400 });
  }

  const db = getDb();
  const existing = db.periodes.find((p) => p.id === id) ?? null;

  if (!existing) {
    return NextResponse.json({ error: "Periode voting tidak ditemukan." }, { status: 404 });
  }

  if (ctx.profile.role !== "platform_admin" && existing.sppg_id !== ctx.profile.sppg_id) {
    return NextResponse.json({ error: "Akses lintas-SPPG ditolak." }, { status: 403 });
  }

  const dari = existing.status;
  existing.status = parsed.data.status;
  existing.updated_at = new Date().toISOString();

  addAuditLog({
    sppg_id: existing.sppg_id,
    pengguna_id: ctx.userId,
    aksi: "UBAH_STATUS_PERIODE",
    entitas: "periode_voting",
    entitas_id: id,
    detail: { dari, ke: parsed.data.status },
  });
  persistDb();

  return NextResponse.json({ periode: existing });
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
  const idx = db.periodes.findIndex((p) => p.id === id);
  const existing = idx >= 0 ? db.periodes[idx] : null;

  if (!existing) {
    return NextResponse.json({ error: "Periode voting tidak ditemukan." }, { status: 404 });
  }

  if (ctx.profile.role !== "platform_admin" && existing.sppg_id !== ctx.profile.sppg_id) {
    return NextResponse.json({ error: "Akses lintas-SPPG ditolak." }, { status: 403 });
  }

  if (existing.status !== "draf") {
    return NextResponse.json(
      { error: "Hanya periode berstatus Draf yang dapat dihapus." },
      { status: 400 }
    );
  }

  const judul = existing.judul;
  const sppgId = existing.sppg_id;
  db.periodes.splice(idx, 1);
  db.periodeMenus = db.periodeMenus.filter((pm) => pm.periode_id !== id);

  addAuditLog({
    sppg_id: sppgId,
    pengguna_id: ctx.userId,
    aksi: "HAPUS_PERIODE_VOTING",
    entitas: "periode_voting",
    entitas_id: id,
    detail: { judul },
  });
  persistDb();

  return NextResponse.json({ ok: true });
}
