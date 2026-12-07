"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Card = { title: string; desc: string; href: string; key: string; icon: React.ReactNode };

const ICON = "size-7";
const CARDS: Card[] = [
  {
    title: "Daftar Kelas Konsentrasi",
    desc: "Isi pemetaan rumpun ilmumu",
    href: "/konsentrasi/daftar",
    key: "daftar_konsentrasi",
    icon: (
      <svg className={ICON} fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM19 8v6M22 11h-6" />
      </svg>
    ),
  },
  {
    title: "Cek Hasil Kelas Konsentrasi",
    desc: "Lihat penempatan kelasmu",
    href: "/konsentrasi",
    key: "cek_konsentrasi",
    icon: (
      <svg className={ICON} fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 11l3 3 8-8M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9" />
      </svg>
    ),
  },
  {
    title: "Daftar Try Out",
    desc: "Daftar Try Out SNBT",
    href: "/tryout/daftar",
    key: "daftar_tryout",
    icon: (
      <svg className={ICON} fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M12 18v-6M9 15h6" />
      </svg>
    ),
  },
  {
    title: "Cek Hasil Try Out",
    desc: "Nilai & sertifikatmu",
    href: "/tryout/hasil",
    key: "cek_tryout",
    icon: (
      <svg className={ICON} fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 15a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM8.5 13.5L7 22l5-3 5 3-1.5-8.5" />
      </svg>
    ),
  },
];

export default function QuickAccess() {
  const [locks, setLocks] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let active = true;
    fetch("/api/features", { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json();
        if (active) setLocks(data?.locks ?? {});
      })
      .catch(() => {
        /* gagal → anggap terbuka (fail-open) */
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <section id="fitur" className="bg-black px-5 py-20 text-white sm:px-8 lg:px-12">
      <div className="mx-auto max-w-6xl">
        <p className="text-center font-mileast text-lg uppercase tracking-[0.3em] text-[#EEC57A]">Akses cepat</p>
        <h2 className="mt-2 text-center font-kastemo text-4xl leading-none text-[#EFC67B] sm:text-5xl">Fitur Utama</h2>
        <p className="mx-auto mt-4 max-w-2xl text-center leading-relaxed text-white/60">
          Pintasan cepat untuk menelusuri dan mendaftar program EXCAMP.
        </p>

        <div className="mt-12 flex gap-5 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {CARDS.map((card) => {
            const locked = Boolean(locks[card.key]);
            const base = "group flex w-64 shrink-0 flex-col gap-4 rounded-2xl border p-6 transition-colors";
            if (locked) {
              return (
                <div key={card.key} aria-disabled="true" className={`${base} cursor-not-allowed border-white/10 bg-white/[0.02] opacity-60`}>
                  <div className="flex items-center justify-between">
                    <span className="grid size-12 place-items-center rounded-xl bg-white/5 text-[#EEC57A]">{card.icon}</span>
                    <span className="rounded-full bg-[#aa3d2f]/20 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[#ff9a9a]">Ditutup</span>
                  </div>
                  <h3 className="font-montserrat text-lg font-bold text-white/70">{card.title}</h3>
                  <p className="text-sm leading-relaxed text-white/40">{card.desc}</p>
                </div>
              );
            }
            return (
              <Link
                key={card.key}
                href={card.href}
                className={`${base} border-[#EEC57A]/25 bg-white/[0.03] hover:border-[#EEC57A] hover:bg-[#EEC57A]/[0.06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EEC57A]`}
              >
                <span className="grid size-12 place-items-center rounded-xl bg-[#EEC57A]/10 text-[#EEC57A]">{card.icon}</span>
                <div>
                  <h3 className="font-montserrat text-lg font-bold text-white">{card.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-white/60">{card.desc}</p>
                </div>
                <span className="mt-auto inline-flex items-center gap-1 text-sm font-semibold text-[#EEC57A]">
                  Buka <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">→</span>
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
