"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowRight, Lock, Mail, Presentation } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";

export default function MasukPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [presentationLoading, setPresentationLoading] = useState(false);

  async function handlePresentation() {
    setError(null);
    setPresentationLoading(true);
    try {
      const res = await fetch("/api/auth/presentation/enter", { method: "POST" });
      if (!res.ok) {
        setError("Gagal memasuki presentasi.");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Gagal terhubung ke server.");
    } finally {
      setPresentationLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal masuk ke akun.");
        return;
      }
      router.push(json.role === "platform_admin" ? "/platform" : "/dashboard");
      router.refresh();
    } catch {
      setError("Gagal terhubung ke server autentikasi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-sky-50/70 flex flex-col justify-center py-12 px-4">
      <main id="main-content" className="w-full max-w-md mx-auto space-y-6">
        <div className="text-center space-y-2">
          <Link href="/" className="inline-flex justify-center">
            <BrandMark size={38} />
          </Link>
          <h1 className="text-2xl font-extrabold text-slate-900 pt-2">
            Masuk ke VOTE MBG
          </h1>
          <p className="text-sm text-slate-600">
            Akses dasbor Admin SPPG atau Platform Admin menggunakan akun resmi.
          </p>
        </div>

        <div className="rounded-2xl border border-sky-200 bg-white p-6 sm:p-8 shadow-sm space-y-5">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-sm font-semibold text-slate-800 mb-1.5">
                Email Pengguna
              </label>
              <div className="relative">
                <Mail
                  className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@sppg.example"
                  className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-sky-500 focus:ring-2 focus:ring-sky-200 outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-semibold text-slate-800 mb-1.5">
                Kata Sandi
              </label>
              <div className="relative">
                <Lock
                  className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-sky-500 focus:ring-2 focus:ring-sky-200 outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-interactive w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 disabled:opacity-60"
            >
              <span>{loading ? "Memverifikasi..." : "Masuk ke Dasbor"}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>

          <button
            type="button"
            disabled={presentationLoading}
            onClick={handlePresentation}
            className="btn-interactive w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-sky-200 bg-white text-sky-700 text-sm font-semibold hover:bg-sky-50 disabled:opacity-60"
          >
            <Presentation className="w-4 h-4" aria-hidden="true" />
            <span>
              {presentationLoading ? "Memproses..." : "Lewati Login"}
            </span>
          </button>

        </div>
      </main>
    </div>
  );
}
