"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useFeatureLock } from "../../lib/use-feature-lock";
import FeatureLocked from "../../component/feature-locked";

// Link grup peserta. Sementara memakai nomor panitia; GANTI saat link grup resmi menyusul.
const GRUP_WA = "https://wa.me/62895379832080";

export default function DaftarTryout() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [classes, setClasses] = useState<string[]>([]);
  const [optionsLoaded, setOptionsLoaded] = useState(false);
  const lock = useFeatureLock("daftar_tryout");

  // Daftar kelas diambil dari expoweb.kelas (strip, "XII-F1") via API route server-only.
  useEffect(() => {
    let active = true;
    fetch("/api/konsentrasi/kelas", { cache: "no-store" })
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || "Daftar kelas gagal dimuat.");
        if (active) setClasses((payload.kelas ?? []) as string[]);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : "Daftar kelas gagal dimuat.");
      })
      .finally(() => {
        if (active) setOptionsLoaded(true);
      });
    return () => { active = false; };
  }, []);

  // Setelah berhasil tersimpan, arahkan otomatis ke grup peserta.
  useEffect(() => {
    if (!done) return;
    const timer = setTimeout(() => window.location.replace(GRUP_WA), 1200);
    return () => clearTimeout(timer);
  }, [done]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const formData = new FormData(event.currentTarget);
    setIsSubmitting(true);
    try {
      const response = await fetch("/api/tryout", { method: "POST", body: formData });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error || "Formulir belum dapat dikirim. Silakan coba lagi.");
        setIsSubmitting(false);
        return;
      }
      setDone(true);
    } catch {
      setError("Koneksi bermasalah. Periksa internet lalu coba lagi.");
      setIsSubmitting(false);
    }
  }

  if (lock === "locked") {
    return <FeatureLocked tone="dark" />;
  }
  if (lock === "loading") {
    return <main className="grid min-h-svh place-items-center bg-black px-4 text-white/60">Memuat…</main>;
  }

  if (isSubmitting) {
    return (
      <main className="grid min-h-svh place-items-center bg-black px-4 py-24 text-center text-white" aria-live="polite" aria-busy={!done}>
        <div className="w-full max-w-xl border border-[#EEC57A]/25 bg-[#100302]/80 p-8 shadow-2xl shadow-black/50 backdrop-blur-sm sm:p-12">
          {!done && <span className="mx-auto mb-6 block size-12 animate-spin rounded-full border-4 border-white/15 border-t-[#EEC57A] motion-reduce:animate-none" aria-hidden="true" />}
          <h1 className="font-kastemo text-3xl leading-tight text-[#EFC67B] sm:text-4xl">{done ? "Pendaftaran berhasil" : "Mengirim formulir…"}</h1>
          <p className="mt-4 leading-relaxed text-white/70">
            {done ? "Data kamu sudah tersimpan. Mengalihkan ke grup peserta…" : "Mohon tunggu, data sedang disimpan."}
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="grid min-h-svh place-items-center bg-black px-4 py-24 text-white">
      <div className="w-full max-w-xl border border-[#EEC57A]/25 bg-[#100302]/80 p-6 shadow-2xl shadow-black/50 backdrop-blur-sm sm:p-10">
        <p className="mb-2 font-mileast text-[0.95rem] tracking-[0.3em] text-[#EEC57A] uppercase">Try Out SNBT</p>
        <h1 className="font-kastemo text-4xl leading-tight text-[#EFC67B] sm:text-5xl">Formulir Pendaftaran Peserta</h1>
        <p className="mt-4 mb-8 leading-relaxed text-white/60">
          Lengkapi data dirimu untuk mendaftar Try Out SNBT. Setelah terkirim, kamu akan
          diarahkan ke grup peserta. Setiap NIS hanya dapat mendaftar satu kali.
        </p>

        <form onSubmit={handleSubmit} className="grid gap-5">
          <label className="grid gap-2 text-[0.94rem] font-semibold text-white/85">
            <span>NIS <b className="text-[#EEC57A]">*</b></span>
            <input
              className="min-h-12 w-full border border-[#EEC57A]/25 bg-white/5 px-3 py-2 font-normal text-white placeholder-white/40 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EEC57A]"
              name="nis" inputMode="numeric" autoComplete="off" required maxLength={30} placeholder="Masukkan NIS"
            />
          </label>

          <label className="grid gap-2 text-[0.94rem] font-semibold text-white/85">
            <span>Nama lengkap <b className="text-[#EEC57A]">*</b></span>
            <input
              className="min-h-12 w-full border border-[#EEC57A]/25 bg-white/5 px-3 py-2 font-normal text-white placeholder-white/40 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EEC57A]"
              name="nama" autoComplete="name" required maxLength={120} placeholder="Nama lengkap"
            />
          </label>

          <label className="grid gap-2 text-[0.94rem] font-semibold text-white/85">
            <span>Kelas <b className="text-[#EEC57A]">*</b></span>
            <select
              className="min-h-12 w-full border border-[#EEC57A]/25 bg-white/5 px-3 py-2 font-normal text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EEC57A]"
              name="kelas" required defaultValue=""
            >
              <option value="" disabled className="bg-[#100302] text-white/60">{optionsLoaded ? "Pilih kelas" : "Memuat kelas…"}</option>
              {classes.map((kelas) => (
                <option key={kelas} value={kelas} className="bg-[#100302] text-white">{kelas}</option>
              ))}
            </select>
          </label>

          <label className="grid gap-2 text-[0.94rem] font-semibold text-white/85">
            <span>Nomor WhatsApp <b className="text-[#EEC57A]">*</b></span>
            <input
              className="min-h-12 w-full border border-[#EEC57A]/25 bg-white/5 px-3 py-2 font-normal text-white placeholder-white/40 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EEC57A]"
              name="wa" type="tel" autoComplete="tel" required maxLength={25} placeholder="08xxxxxxxxxx"
            />
          </label>

          <label className="grid gap-2 text-[0.94rem] font-semibold text-white/85">
            <span>Pas foto <small className="text-[0.8rem] font-normal text-white/50">(opsional, JPG/PNG/WebP, maks. 5 MB)</small></span>
            <input
              className="min-h-12 w-full border border-[#EEC57A]/25 bg-white/5 p-2 text-sm font-normal text-white file:mr-3 file:border-0 file:bg-[#EEC57A] file:px-3 file:py-2 file:font-semibold file:text-[#100302]"
              name="pas_foto" type="file" accept="image/jpeg,image/png,image/webp"
            />
          </label>

          {error && <p className="m-0 font-semibold text-[#ff9a9a]" role="alert">{error}</p>}

          <button
            type="submit"
            disabled={!optionsLoaded || classes.length === 0}
            className="mt-2 flex min-h-14 items-center justify-between border-0 bg-[#EEC57A] px-5 py-3 font-bold text-[#100302] transition-colors hover:bg-[#F0C77C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EEC57A] motion-reduce:transition-none disabled:cursor-not-allowed disabled:opacity-50"
          >
            Daftar &amp; gabung grup <span aria-hidden="true">↗</span>
          </button>
          <p className="-mt-2 m-0 text-center text-xs text-white/45">Pastikan datamu benar sebelum mengirim.</p>
        </form>
      </div>
    </main>
  );
}
