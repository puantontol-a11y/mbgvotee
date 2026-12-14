import crypto from "crypto";
import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { getCurrentAuthContext } from "@/lib/auth/session";

const ALLOWED_MIME: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const MAX_BYTES = 3 * 1024 * 1024;

export async function POST(request: Request) {
  const ctx = await getCurrentAuthContext();
  if (!ctx) {
    return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 });
  }

  const formData = await request.formData().catch(() => null);
  const file = formData?.get("file");
  const bucketRaw = formData?.get("bucket");
  const bucket = bucketRaw === "sppg-logos" ? "sppg-logos" : "menu-photos";

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "File gambar tidak ditemukan." }, { status: 400 });
  }

  const ext = ALLOWED_MIME[file.type];
  if (!ext) {
    return NextResponse.json(
      { error: "Format gambar harus JPG, PNG, atau WebP." },
      { status: 400 }
    );
  }

  if (file.size > MAX_BYTES) {
    return NextResponse.json(
      { error: "Ukuran gambar maksimal 3 MB." },
      { status: 400 }
    );
  }

  const sppgFolder = ctx.profile.sppg_id || "platform";
  const fileName = `${crypto.randomUUID()}.${ext}`;
  const objectPath = `${bucket}/${sppgFolder}/${fileName}`;

  try {
    const dir = path.join(process.cwd(), "public", "uploads", bucket, sppgFolder);
    fs.mkdirSync(dir, { recursive: true });
    const bytes = Buffer.from(await file.arrayBuffer());
    fs.writeFileSync(path.join(dir, fileName), bytes);
  } catch {
    return NextResponse.json(
      { error: "Gagal mengunggah gambar ke server lokal." },
      { status: 500 }
    );
  }

  return NextResponse.json({ url: `/api/uploads/${objectPath}`, path: objectPath });
}
