import React from "react";
import { notFound } from "next/navigation";
import { z } from "zod";
import { getDemoPublicPeriod } from "@/lib/demo/demo-store";
import { publicPeriodBySlug } from "@/lib/local/store";
import {
  BeneficiaryVoteClient,
  type PublicMenuOption,
} from "@/components/BeneficiaryVoteClient";

export const dynamic = "force-dynamic";

export default async function PublicVotePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const { slug } = await params;
  const { token } = await searchParams;
  const normalizedSlug = slug.trim().toLowerCase();
  if (!z.string().regex(/^[a-z0-9-]{4,96}$/).safeParse(normalizedSlug).success) {
    notFound();
  }

  // Jika slug demo, tampilkan dari Demo Store terpisah
  if (normalizedSlug.startsWith("demo-")) {
    const demo = getDemoPublicPeriod(normalizedSlug);
    if (!demo) {
      notFound();
    }

    return (
      <BeneficiaryVoteClient
        periode={demo.periode}
        sppg={demo.sppg}
        menus={demo.menus.map((m) => ({
          id: m.id,
          nama: m.nama,
          deskripsi: m.deskripsi,
          kategori: m.kategori,
          foto_url: m.foto_url,
          gizi: m.menu_gizi ?? null,
        }))}
        initialToken={token ?? ""}
      />
    );
  }

  const local = publicPeriodBySlug(normalizedSlug);
  if (!local) {
    notFound();
  }

  return (
    <BeneficiaryVoteClient
      periode={{
        ...local.periode,
        is_demo: local.periode.is_demo,
      }}
      sppg={local.sppg}
      menus={local.menus.map((m) => ({
        id: m.id,
        nama: m.nama,
        deskripsi: m.deskripsi,
        kategori: m.kategori,
        foto_url: m.foto_url,
        gizi: m.menu_gizi ?? null,
      })) as PublicMenuOption[]}
      initialToken={token ?? ""}
    />
  );
}
