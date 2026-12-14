import crypto from "crypto";
import { NextResponse } from "next/server";
import { getCurrentAuthContext } from "@/lib/auth/session";
import { periodeInputSchema } from "@/lib/validation/schemas";
import { addAuditLog, getDb, persistDb } from "@/lib/local/store";
import type { PeriodeVoting } from "@/types/database";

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
    return NextResponse.json({ periodes: [] });
  }

  const db = getDb();
  const periodes = db.periodes
    .filter((p) => p.sppg_id === targetSppgId)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((p) => ({
      ...p,
      periode_menu: db.periodeMenus
        .filter((pm) => pm.periode_id === p.id)
        .sort((a, b) => a.urutan - b.urutan)
        .map((pm) => ({ menu_id: pm.menu_id, urutan: pm.urutan })),
    }));

  return NextResponse.json({ periodes });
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

  const parsed = periodeInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Data periode voting tidak valid." },
      { status: 400 }
    );
  }

  const db = getDb();

  // Pastikan seluruh menu_ids dimiliki oleh SPPG yang sama dan aktif
  const validMenus = db.menus.filter(
    (m) => m.sppg_id === targetSppgId && m.status_aktif && parsed.data.menu_ids.includes(m.id)
  );

  if (validMenus.length !== parsed.data.menu_ids.length) {
    return NextResponse.json(
      { error: "Sebagian menu tidak ditemukan, nonaktif, atau bukan milik SPPG ini." },
      { status: 400 }
    );
  }

  if (db.periodes.some((p) => p.slug_publik === parsed.data.slug_publik)) {
    return NextResponse.json(
      { error: "Tautan publik sudah digunakan. Pilih slug lain." },
      { status: 409 }
    );
  }

  const now = new Date().toISOString();
  const created: PeriodeVoting = {
    id: crypto.randomUUID(),
    sppg_id: targetSppgId,
    judul: parsed.data.judul,
    deskripsi: parsed.data.deskripsi ?? null,
    slug_publik: parsed.data.slug_publik,
    waktu_mulai: parsed.data.waktu_mulai,
    waktu_selesai: parsed.data.waktu_selesai,
    mode_akses: parsed.data.mode_akses,
    status: "draf",
    is_demo: false,
    created_by: ctx.userId,
    created_at: now,
    updated_at: now,
  };

  db.periodes.unshift(created);
  parsed.data.menu_ids.forEach((menuId, idx) => {
    db.periodeMenus.push({
      periode_id: created.id,
      menu_id: menuId,
      sppg_id: targetSppgId,
      urutan: idx + 1,
    });
  });

  addAuditLog({
    sppg_id: targetSppgId,
    pengguna_id: ctx.userId,
    aksi: "BUAT_PERIODE_VOTING",
    entitas: "periode_voting",
    entitas_id: created.id,
    detail: { judul: created.judul, slug_publik: created.slug_publik },
  });
  persistDb();

  return NextResponse.json({ periode: created }, { status: 201 });
}
