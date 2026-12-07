"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

type Counts = {
  pemetaan: number | null;
  tryout: number | null;
  articles: { total: number | null; published: number | null; draft: number | null };
  program: number | null;
  pemateri: number | null;
  univ: { total: number | null; ptn: number | null; pts: number | null };
  lembaga: { total: number | null; aktif: number | null; nonaktif: number | null };
};
type Aktivitas = { action: string; entity: string; entity_id: string | null; summary: string | null; created_at: string };
type Dash = {
  counts: Counts;
  fitur: { locked: string[]; lockedCount: number };
  aktivitas: Aktivitas[];
  generatedAt: string;
};

const FEATURE_LABEL: Record<string, string> = {
  cek_konsentrasi: "Cek Hasil Kelas Konsentrasi",
  daftar_konsentrasi: "Form Pendaftaran Kelas Konsentrasi",
  daftar_tryout: "Form Pendaftaran Try Out",
  cek_tryout: "Cek Hasil Try Out",
};

const num = (v: number | null) => (v == null ? "—" : new Intl.NumberFormat("id-ID").format(v));

function KpiCard({ label, value, sub, href }: { label: string; value: string; sub?: string; href: string }) {
  return (
    <Link
      href={href}
      className="group flex flex-col justify-between rounded-lg border border-[#281311]/15 bg-white p-4 shadow-sm transition hover:border-[#9b5c31] hover:shadow-md"
    >
      <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[#776a5e]">{label}</span>
      <span className="mt-2 font-montserrat text-3xl font-bold text-[#281311]">{value}</span>
      {sub && <span className="mt-1 text-xs text-[#655b51]">{sub}</span>}
    </Link>
  );
}

export default function OverviewClient() {
  const [data, setData] = useState<Dash | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/dashboard", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) { setError(result.error || "Gagal memuat dashboard."); return; }
      setError("");
      setData(result as Dash);
      setUpdatedAt(new Date());
    } catch {
      setError("Koneksi bermasalah saat memuat dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { queueMicrotask(load); }, [load]);

  const quickActions = [
    { href: "/admin/konsentrasi/pemetaan", label: "Form Pemetaan" },
    { href: "/admin/konsentrasi/pembagian", label: "Pembagian Kelas" },
    { href: "/admin/tryout/nilai", label: "Import Nilai & Sertifikat" },
    { href: "/admin/konten/artikel", label: "Kelola Artikel" },
    { href: "/admin/media", label: "Media" },
    { href: "/admin/fitur", label: "Penguncian Fitur" },
  ];

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="mb-1 font-kastemo tracking-[0.12em] text-[#9b5c31] uppercase">Ringkasan</p>
          <h1 className="font-montserrat text-3xl font-bold sm:text-4xl">Dashboard</h1>
          <p className="mt-1 text-sm text-[#655b51]">
            {loading ? "Memuat…" : updatedAt ? `Diperbarui ${updatedAt.toLocaleTimeString("id-ID")}` : ""}
          </p>
        </div>
        <button type="button" onClick={() => { setLoading(true); load(); }} disabled={loading} className="border border-[#281311]/25 px-4 py-2 text-sm font-semibold hover:bg-[#f4ecdc] disabled:opacity-60">
          {loading ? "Memuat…" : "Segarkan"}
        </button>
      </div>

      {error && <div role="alert" className="mb-6 border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">{error}</div>}

      {data && (
        <>
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard label="Peserta Pemetaan" value={num(data.counts.pemetaan)} sub="Form pemetaan rumpun" href="/admin/konsentrasi/pemetaan" />
            <KpiCard label="Pendaftar Try Out" value={num(data.counts.tryout)} sub="Peserta tryout" href="/admin/tryout/peserta" />
            <KpiCard label="Artikel" value={num(data.counts.articles.total)} sub={`Terbit ${num(data.counts.articles.published)} · Draft ${num(data.counts.articles.draft)}`} href="/admin/konten/artikel" />
            <KpiCard label="Program" value={num(data.counts.program)} href="/admin/konten/program" />
            <KpiCard label="Pemateri" value={num(data.counts.pemateri)} href="/admin/konten/pemateri" />
            <KpiCard label="Universitas" value={num(data.counts.univ.total)} sub={`PTN ${num(data.counts.univ.ptn)} · PTS ${num(data.counts.univ.pts)}`} href="/admin/konten/universitas" />
            <KpiCard label="Lembaga" value={num(data.counts.lembaga.total)} sub={`Aktif ${num(data.counts.lembaga.aktif)} · Nonaktif ${num(data.counts.lembaga.nonaktif)}`} href="/admin/konten/lembaga" />
            <Link href="/admin/fitur" className="flex flex-col justify-between rounded-lg border border-[#281311]/15 bg-white p-4 shadow-sm transition hover:border-[#9b5c31] hover:shadow-md">
              <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[#776a5e]">Fitur Terkunci</span>
              <span className={`mt-2 font-montserrat text-3xl font-bold ${data.fitur.lockedCount > 0 ? "text-[#a33126]" : "text-[#3f7d3a]"}`}>{data.fitur.lockedCount}</span>
              <span className="mt-1 text-xs text-[#655b51]">dari {Object.keys(FEATURE_LABEL).length} fitur</span>
            </Link>
          </section>

          <section className="mt-8 grid gap-6 lg:grid-cols-2">
            <div className="border border-[#281311]/10 bg-[#fffcf6] p-5 shadow-sm sm:p-6">
              <h2 className="font-montserrat text-lg font-bold">Status Penguncian Fitur</h2>
              <ul className="mt-4 divide-y divide-[#281311]/10">
                {Object.entries(FEATURE_LABEL).map(([key, label]) => {
                  const locked = data.fitur.locked.includes(key);
                  return (
                    <li key={key} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                      <span className="min-w-0 flex-1 truncate text-[#281311]">{label}</span>
                      <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${locked ? "bg-[#a33126]/15 text-[#a33126]" : "bg-[#3f7d3a]/15 text-[#3f7d3a]"}`}>
                        {locked ? "Terkunci" : "Terbuka"}
                      </span>
                    </li>
                  );
                })}
              </ul>
              <Link href="/admin/fitur" className="mt-4 inline-block text-sm font-semibold text-[#9b5c31] underline-offset-4 hover:underline">Kelola penguncian →</Link>
            </div>

            <div className="border border-[#281311]/10 bg-[#fffcf6] p-5 shadow-sm sm:p-6">
              <h2 className="font-montserrat text-lg font-bold">Aktivitas Terakhir</h2>
              {data.aktivitas.length === 0 ? (
                <p className="mt-4 text-sm text-[#655b51]">Belum ada aktivitas tercatat. Jalankan migrasi tabel audit agar aktivitas admin terekam di sini.</p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {data.aktivitas.map((a, i) => (
                    <li key={i} className="flex items-start gap-3 text-sm">
                      <span className="mt-0.5 shrink-0 rounded bg-[#281311]/5 px-2 py-0.5 text-xs font-semibold text-[#281311]">{a.action}</span>
                      <span className="min-w-0 flex-1">
                        <span className="text-[#281311]">{a.summary || a.entity}</span>
                        <span className="block text-xs text-[#776a5e]">{new Date(a.created_at).toLocaleString("id-ID")}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          <section className="mt-8 border border-[#281311]/10 bg-[#fffcf6] p-5 shadow-sm sm:p-6">
            <h2 className="font-montserrat text-lg font-bold">Aksi Cepat</h2>
            <div className="mt-4 flex flex-wrap gap-3">
              {quickActions.map((q) => (
                <Link key={q.href} href={q.href} className="rounded-lg border border-[#281311]/20 px-4 py-2 text-sm font-semibold text-[#281311] transition hover:bg-[#f4ecdc]">
                  {q.label}
                </Link>
              ))}
            </div>
          </section>
        </>
      )}

      {loading && !data && <div className="grid min-h-64 place-items-center text-[#655b51]">Memuat dashboard…</div>}
    </div>
  );
}
