'use client'

import { useEffect, useState, useActionState } from 'react'
import { cariHasilTryout, type State } from './action'
import { useFeatureLock } from '../../lib/use-feature-lock'
import FeatureLocked from '../../component/feature-locked'

export default function HasilTryoutPage() {
  const [state, action, isPending] = useActionState<State, FormData>(cariHasilTryout, {})
  const [classes, setClasses] = useState<string[]>([])
  const [optionsLoaded, setOptionsLoaded] = useState(false)
  const [loadError, setLoadError] = useState('')
  const lock = useFeatureLock('cek_tryout')

  const result = state.result

  // Daftar kelas: expoweb.kelas (strip) via API route server-only.
  useEffect(() => {
    let active = true
    fetch('/api/konsentrasi/kelas', { cache: 'no-store' })
      .then(async (response) => {
        const payload = await response.json()
        if (!response.ok) throw new Error(payload.error || 'Daftar kelas gagal dimuat.')
        if (active) setClasses((payload.kelas ?? []) as string[])
      })
      .catch((err: unknown) => {
        if (active) setLoadError(err instanceof Error ? err.message : 'Daftar kelas gagal dimuat.')
      })
      .finally(() => {
        if (active) setOptionsLoaded(true)
      })
    return () => {
      active = false
    }
  }, [])

  if (lock === 'locked') {
    return <FeatureLocked tone="dark" />
  }
  if (lock === 'loading') {
    return <main className="grid min-h-svh place-items-center bg-black px-4 text-white/60">Memuat…</main>
  }

  if (result) {
    return <HasilView data={result} cariAction={action} />
  }

  return (
    <main className="grid min-h-svh place-items-center bg-black px-4 py-24 text-white">
      <div className="w-full max-w-xl border border-[#EEC57A]/25 bg-[#100302]/80 p-6 shadow-2xl shadow-black/50 backdrop-blur-sm sm:p-10">
        <p className="mb-2 font-mileast text-[0.95rem] tracking-[0.3em] text-[#EEC57A] uppercase">Try Out SNBT</p>
        <h1 className="font-kastemo text-4xl leading-tight text-[#EFC67B] sm:text-5xl">Cek Hasil &amp; Sertifikat</h1>
        <p className="mt-4 mb-8 leading-relaxed text-white/60">
          Masukkan NIS dan kelas kamu untuk melihat nilai serta mengunduh sertifikat Try Out SNBT.
        </p>

        <form action={action} className="grid gap-5">
          <label className="grid gap-2 text-[0.94rem] font-semibold text-white/85">
            <span>NIS <b className="text-[#EEC57A]">*</b></span>
            <input
              className="min-h-12 w-full border border-[#EEC57A]/25 bg-white/5 px-3 py-2 font-normal text-white placeholder-white/40 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EEC57A]"
              name="nis" inputMode="numeric" autoComplete="off" required maxLength={30} placeholder="Masukkan NIS"
            />
          </label>

          <label className="grid gap-2 text-[0.94rem] font-semibold text-white/85">
            <span>Kelas <b className="text-[#EEC57A]">*</b></span>
            <select
              className="min-h-12 w-full border border-[#EEC57A]/25 bg-white/5 px-3 py-2 font-normal text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EEC57A]"
              name="kelas" required defaultValue=""
            >
              <option value="" disabled className="bg-[#100302] text-white/60">{optionsLoaded ? 'Pilih kelas' : 'Memuat kelas…'}</option>
              {classes.map((kelas) => (
                <option key={kelas} value={kelas} className="bg-[#100302] text-white">{kelas}</option>
              ))}
            </select>
          </label>

          {loadError && <p className="m-0 font-semibold text-[#ff9a9a]" role="alert">{loadError}</p>}
          {state.error && <p className="m-0 font-semibold text-[#ff9a9a]" role="alert">{state.error}</p>}

          <button
            type="submit"
            disabled={isPending || !optionsLoaded || classes.length === 0}
            className="mt-2 flex min-h-14 items-center justify-between border-0 bg-[#EEC57A] px-5 py-3 font-bold text-[#100302] transition-colors hover:bg-[#F0C77C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EEC57A] motion-reduce:transition-none disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isPending ? 'Memuat…' : 'Lihat hasil'} <span aria-hidden="true">↗</span>
          </button>
        </form>
      </div>
    </main>
  )
}

function HasilView({ data, cariAction }: { data: import('./action').HasilTryout; cariAction: (formData: FormData) => void }) {
  const rows: { label: string; value: string }[] = [
    { label: 'NIS', value: String(data.nis) },
    { label: 'Kelas', value: data.kelas },
    { label: 'Nilai', value: data.nilai === null ? 'Belum tersedia' : String(data.nilai) },
  ]

  return (
    <main className="grid min-h-svh place-items-center bg-black px-4 py-24 text-white">
      <div className="w-full max-w-2xl border border-[#EEC57A]/25 bg-[#100302]/80 p-6 shadow-2xl shadow-black/50 backdrop-blur-sm sm:p-10">
        <p className="mb-2 font-mileast text-[0.95rem] tracking-[0.3em] text-[#EEC57A] uppercase">Hasil Try Out SNBT</p>
        <h1 className="font-kastemo text-4xl leading-tight text-[#EFC67B] sm:text-5xl">{data.nama}</h1>

        <div className="mt-6 flex items-center gap-4">
          {data.pasFotoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={data.pasFotoUrl} alt={`Pas foto ${data.nama}`} className="size-20 rounded-full border border-[#EEC57A]/40 object-cover" />
          ) : null}
          <dl className="grid grid-cols-3 gap-4 text-sm">
            {rows.map((row) => (
              <div key={row.label} className="flex flex-col gap-0.5">
                <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-[#EEC57A]">{row.label}</dt>
                <dd className="text-white">{row.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="mt-8 border-t border-[#EEC57A]/15 pt-6">
          <p className="mb-3 font-kastemo text-lg text-[#EFC67B]">Sertifikat</p>
          {data.sertifUrl ? (
            <div className="grid gap-4">
              <iframe
                src={data.sertifUrl}
                title="Preview sertifikat"
                className="h-[28rem] w-full border border-[#EEC57A]/25 bg-white"
              />
              <a
                href={data.sertifUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-12 items-center justify-center bg-[#EEC57A] px-5 py-3 font-bold text-[#100302] transition-colors hover:bg-[#F0C77C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EEC57A]"
              >
                Unduh sertifikat (PDF) ↗
              </a>
            </div>
          ) : (
            <p className="text-white/60">Sertifikat belum tersedia. Silakan cek kembali nanti.</p>
          )}
        </div>

        <form action={cariAction} className="mt-8">
          <input type="hidden" name="_reset" value="1" />
          <button
            type="submit"
            className="w-full border border-[#EEC57A]/40 px-5 py-3 font-montserrat font-semibold text-[#EEC57A] transition-colors hover:bg-[#EEC57A]/10"
          >
            ← Cek NIS lain
          </button>
        </form>
      </div>
    </main>
  )
}
