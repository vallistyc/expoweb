"use client";

import { useEffect, useState } from "react";

const FEATURES = [
  { key: "cek_konsentrasi", label: "Cek Hasil Kelas Konsentrasi", desc: "Rute /konsentrasi" },
  { key: "daftar_konsentrasi", label: "Form Pendaftaran Kelas Konsentrasi", desc: "Rute /konsentrasi/daftar" },
  { key: "daftar_tryout", label: "Form Pendaftaran Try Out", desc: "Rute /tryout/daftar" },
  { key: "cek_tryout", label: "Cek Hasil Try Out", desc: "Rute /tryout/hasil" },
] as const;

export default function FiturClient() {
  const [locks, setLocks] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function load() {
    try {
      const response = await fetch("/api/admin/fitur", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) { setError(data.error || "Gagal memuat status fitur."); return; }
      setError("");
      setLocks(data.locks ?? {});
    } catch {
      setError("Koneksi bermasalah saat memuat.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { queueMicrotask(load); }, []);

  async function toggle(key: string, nextLocked: boolean) {
    setSavingKey(key);
    setError("");
    try {
      const response = await fetch("/api/admin/fitur", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key, locked: nextLocked }),
      });
      const data = await response.json();
      if (!response.ok) { setError(data.error || "Gagal mengubah status."); return; }
      setLocks((prev) => ({ ...prev, [key]: nextLocked }));
    } catch {
      setError("Koneksi bermasalah saat menyimpan.");
    } finally {
      setSavingKey(null);
    }
  }

  return (
    <section className="mx-auto mt-6 w-full max-w-3xl px-4 sm:px-6 lg:px-8">
      <div className="border border-[#281311]/15 bg-[#fffcf6] p-6 shadow-xl shadow-[#281311]/5 sm:p-8">
        <p className="mb-1 font-kastemo text-[0.95rem] tracking-[0.12em] text-[#9b5c31] uppercase">Sistem</p>
        <h1 className="font-montserrat text-2xl font-bold sm:text-3xl">Penguncian Fitur</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#655b51]">
          Buka/tutup fitur publik. Saat <b>dikunci</b>, halaman publik menampilkan pesan &quot;ditutup&quot; dan
          server ikut menolak permintaan.
        </p>

        {loading && <p className="mt-6 text-sm text-[#655b51]">Memuat…</p>}
        {error && <p role="alert" className="mt-4 text-sm font-semibold text-[#a33126]">{error}</p>}

        {!loading && (
          <ul className="mt-6 divide-y divide-[#281311]/10 border-y border-[#281311]/10">
            {FEATURES.map((f) => {
              const locked = Boolean(locks[f.key]);
              const saving = savingKey === f.key;
              return (
                <li key={f.key} className="flex items-center justify-between gap-4 py-4">
                  <div className="min-w-0">
                    <p className="font-montserrat text-sm font-semibold text-[#281311]">{f.label}</p>
                    <p className="mt-0.5 truncate text-xs text-[#776a5e]">{f.desc}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className={`text-xs font-semibold ${locked ? "text-[#a33126]" : "text-[#3f7d3a]"}`}>
                      {locked ? "Terkunci" : "Terbuka"}
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={locked}
                      aria-label={`${f.label}: ${locked ? "buka" : "kunci"}`}
                      disabled={saving}
                      onClick={() => toggle(f.key, !locked)}
                      className={`relative h-7 w-12 rounded-full transition-colors disabled:opacity-60 ${locked ? "bg-[#a33126]" : "bg-[#3f7d3a]"}`}
                    >
                      <span className={`absolute top-1 size-5 rounded-full bg-white transition-all ${locked ? "left-6" : "left-1"}`} />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
