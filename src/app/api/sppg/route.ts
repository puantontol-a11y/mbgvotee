import crypto from "crypto";
import { NextResponse } from "next/server";
import { getCurrentAuthContext } from "@/lib/auth/session";
import { sppgCreateSchema, sppgUpdateSchema } from "@/lib/validation/schemas";
import { addAuditLog, allSppgs, getDb, hashLocalPassword, persistDb, sppgById } from "@/lib/local/store";
import type { Sppg } from "@/types/database";

export async function GET() {
  const ctx = await getCurrentAuthContext();
  if (!ctx) {
    return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 });
  }

  if (ctx.profile.role === "platform_admin") {
    return NextResponse.json({ sppgs: allSppgs() });
  }

  if (!ctx.profile.sppg_id) {
    return NextResponse.json({ error: "SPPG tidak ditemukan untuk akun ini." }, { status: 403 });
  }

  const data = sppgById(ctx.profile.sppg_id);

  if (!data) {
    return NextResponse.json({ error: "Data SPPG tidak ditemukan." }, { status: 404 });
  }

  return NextResponse.json({ sppg: data });
}

export async function POST(request: Request) {
  const ctx = await getCurrentAuthContext();
  if (!ctx) {
    return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 });
  }
  if (ctx.profile.role !== "platform_admin") {
    return NextResponse.json(
      { error: "Hanya Platform Admin yang dapat mendaftarkan SPPG baru." },
      { status: 403 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = sppgCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Input SPPG tidak valid." },
      { status: 400 }
    );
  }

  const db = getDb();

  if (db.sppgs.some((s) => s.kode_sppg === parsed.data.kode_sppg)) {
    return NextResponse.json(
      { error: "Kode SPPG sudah digunakan." },
      { status: 409 }
    );
  }

  const now = new Date().toISOString();
  const createdSppg: Sppg = {
    id: crypto.randomUUID(),
    kode_sppg: parsed.data.kode_sppg,
    nama: parsed.data.nama,
    alamat_kecamatan: parsed.data.alamat_kecamatan ?? null,
    kota: parsed.data.kota ?? null,
    kontak_email: parsed.data.kontak_email ?? null,
    logo_url: parsed.data.logo_url ?? null,
    status_aktif: true,
    is_demo: false,
    created_at: now,
    updated_at: now,
  };

  db.sppgs.unshift(createdSppg);

  // Opsional: langsung buat akun Admin SPPG awal bila disertakan
  if (parsed.data.admin_email && parsed.data.admin_password && parsed.data.admin_nama) {
    if (db.users.some((u) => u.email.toLowerCase() === parsed.data.admin_email!.toLowerCase())) {
      addAuditLog({
        sppg_id: createdSppg.id,
        pengguna_id: ctx.userId,
        aksi: "TAMBAH_SPPG",
        entitas: "sppg",
        entitas_id: createdSppg.id,
        detail: { kode_sppg: createdSppg.kode_sppg, nama: createdSppg.nama },
      });
      persistDb();
      return NextResponse.json(
        {
          sppg: createdSppg,
          warning: `SPPG berhasil dibuat, namun gagal membuat akun admin: Email sudah terdaftar.`,
        },
        { status: 201 }
      );
    }

    db.users.push({
      id: crypto.randomUUID(),
      sppg_id: createdSppg.id,
      nama_lengkap: parsed.data.admin_nama,
      email: parsed.data.admin_email,
      password_hash: hashLocalPassword(parsed.data.admin_password),
      role: "admin_sppg",
      status_aktif: true,
      created_at: now,
      updated_at: now,
    });
  }

  addAuditLog({
    sppg_id: createdSppg.id,
    pengguna_id: ctx.userId,
    aksi: "TAMBAH_SPPG",
    entitas: "sppg",
    entitas_id: createdSppg.id,
    detail: { kode_sppg: createdSppg.kode_sppg, nama: createdSppg.nama },
  });
  persistDb();

  return NextResponse.json({ sppg: createdSppg }, { status: 201 });
}

export async function PATCH(request: Request) {
  const ctx = await getCurrentAuthContext();
  if (!ctx) {
    return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const targetSppgId =
    ctx.profile.role === "platform_admin" && typeof body?.id === "string"
      ? body.id
      : ctx.profile.sppg_id;

  if (!targetSppgId) {
    return NextResponse.json({ error: "SPPG target tidak valid." }, { status: 400 });
  }

  // Admin SPPG hanya boleh memperbarui SPPG miliknya sendiri
  if (ctx.profile.role !== "platform_admin" && targetSppgId !== ctx.profile.sppg_id) {
    return NextResponse.json({ error: "Akses lintas-SPPG ditolak." }, { status: 403 });
  }

  const parsed = sppgUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Data pembaruan SPPG tidak valid." },
      { status: 400 }
    );
  }

  const db = getDb();
  const existing = db.sppgs.find((s) => s.id === targetSppgId) ?? null;

  if (!existing) {
    return NextResponse.json({ error: "Gagal memperbarui profil SPPG." }, { status: 400 });
  }

  existing.nama = parsed.data.nama;
  existing.alamat_kecamatan = parsed.data.alamat_kecamatan ?? null;
  existing.kota = parsed.data.kota ?? null;
  existing.kontak_email = parsed.data.kontak_email ?? null;
  if (parsed.data.logo_url !== undefined) {
    existing.logo_url = parsed.data.logo_url;
  }
  if (ctx.profile.role === "platform_admin" && typeof body?.status_aktif === "boolean") {
    existing.status_aktif = body.status_aktif;
  }
  existing.updated_at = new Date().toISOString();

  addAuditLog({
    sppg_id: existing.id,
    pengguna_id: ctx.userId,
    aksi: "UBAH_PROFIL_SPPG",
    entitas: "sppg",
    entitas_id: existing.id,
    detail: { nama: existing.nama },
  });
  persistDb();

  return NextResponse.json({ sppg: existing });
}
