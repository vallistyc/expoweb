"use client";

import Link from "next/link";

type Props = {
  title?: string;
  message?: string;
  tone?: "dark" | "cream";
};

// Layar "fitur ditutup" untuk halaman publik. Tone menyesuaikan tema halaman.
export default function FeatureLocked({
  title = "Fitur Ditutup",
  message = "Fitur ini sedang ditutup. Silakan coba lagi nanti.",
  tone = "dark",
}: Props) {
  const dark = tone === "dark";
  return (
    <main
      className={
        dark
          ? "grid min-h-svh place-items-center bg-black px-4 py-24 text-white"
          : "grid min-h-svh place-items-center bg-[radial-gradient(ellipse_at_90%_0%,rgba(240,199,124,0.22),transparent_35rem),#f4ecdc] px-4 py-24 text-[#1e1608]"
      }
    >
      <div
        className={
          dark
            ? "w-full max-w-xl border border-[#EEC57A]/25 bg-[#100302]/80 p-8 text-center shadow-2xl shadow-black/50 backdrop-blur-sm sm:p-10"
            : "w-full max-w-xl border border-[#281311]/15 bg-[#fffcf6]/95 p-8 text-center shadow-2xl shadow-[#281311]/10 sm:p-10"
        }
      >
        <div className={dark ? "mx-auto mb-5 grid size-14 place-items-center rounded-full bg-[#EEC57A]/15 text-[#EEC57A]" : "mx-auto mb-5 grid size-14 place-items-center rounded-full bg-[#9b5c31]/15 text-[#9b5c31]"}>
          <svg aria-hidden="true" className="size-7" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <rect x="5" y="11" width="14" height="9" rx="2" />
            <path strokeLinecap="round" d="M8 11V8a4 4 0 0 1 8 0v3" />
          </svg>
        </div>
        <h1 className={dark ? "font-kastemo text-3xl text-[#EFC67B] sm:text-4xl" : "font-kastemo text-3xl text-[#9b5c31] sm:text-4xl"}>{title}</h1>
        <p className={dark ? "mt-3 leading-relaxed text-white/60" : "mt-3 leading-relaxed text-[#655b51]"}>{message}</p>
        <Link
          href="/"
          className={
            dark
              ? "mt-6 inline-flex min-h-12 items-center justify-center gap-2 bg-[#EEC57A] px-6 py-3 font-montserrat font-bold text-[#100302] transition-colors hover:bg-[#F0C77C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EEC57A]"
              : "mt-6 inline-flex min-h-12 items-center justify-center gap-2 bg-[#281311] px-6 py-3 font-montserrat font-bold text-[#f0c77c] transition-colors hover:bg-[#f0c77c] hover:text-[#281311] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9b5c31]"
          }
        >
          <span aria-hidden="true">←</span> Kembali ke Beranda
        </Link>
      </div>
    </main>
  );
}
