'use client'

import { useEffect, useState, useActionState } from 'react'
import { cariKelas, type State } from './action'
import { useHideChrome } from '../component/site-chrome'
import HasilKonsentrasi from './hasil-konsentrasi'
import { useFeatureLock } from '../lib/use-feature-lock'
import FeatureLocked from '../component/feature-locked'

export default function CariForm() {
  const [state, action, isPending] = useActionState<State, FormData>(cariKelas, {})
  const [classes, setClasses] = useState<string[]>([])
  const [optionsLoaded, setOptionsLoaded] = useState(false)
  const [loadError, setLoadError] = useState('')
  const { hideChrome } = useHideChrome()
  const lock = useFeatureLock('cek_konsentrasi')

  const result = state.result

  // Saat hasil tampil, sembunyikan Navbar & Footer (layar penuh). Pulihkan saat
  // kembali ke form / unmount.
  useEffect(() => {
    if (!result) return
    hideChrome(true)
    return () => hideChrome(false)
  }, [result, hideChrome])

  // Opsi kelas diambil dari database lewat API route (server-only), bukan
  // memanggil Supabase langsung dari Client Component.
  useEffect(() => {
    let active = true
    fetch('/api/konsentrasi/kelas', { cache: 'no-store' })
      .then(async (response) => {
        const payload = await response.json()
        if (!response.ok) throw new Error(payload.error || 'Daftar kelas gagal dimuat.')
        if (active) {
          setClasses((payload.kelas ?? []) as string[])
        }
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
    return <HasilKonsentrasi data={result} cariAction={action} />
  }

  return (
    <main className="grid min-h-svh place-items-center bg-black px-4 py-24 text-white">
      <div className="w-full max-w-xl border border-[#EEC57A]/25 bg-[#100302]/80 p-6 shadow-2xl shadow-black/50 backdrop-blur-sm sm:p-10">
        <p className="mb-2 font-mileast text-[0.95rem] tracking-[0.3em] text-[#EEC57A] uppercase">Kelas Konsentrasi</p>
        <h1 className="font-kastemo text-4xl leading-tight text-[#EFC67B] sm:text-5xl">Cari Data Pemetaan</h1>
        <p className="mt-4 mb-8 leading-relaxed text-white/60">
          Masukkan NIS kamu untuk melihat kelas konsentrasi mu.
        </p>

        <form action={action} className="grid gap-5">
          <label className="grid gap-2 text-[0.94rem] font-semibold text-white/85">
            <span>NIS <b className="text-[#EEC57A]">*</b></span>
            <input
              className="min-h-12 w-full border border-[#EEC57A]/25 bg-white/5 px-3 py-2 font-normal text-white placeholder-white/40 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EEC57A]"
              name="nis"
              inputMode="numeric"
              autoComplete="off"
              required
              maxLength={30}
              placeholder="Masukkan NIS"
            />
          </label>

          <label className="grid gap-2 text-[0.94rem] font-semibold text-white/85">
            <span>Kelas <b className="text-[#EEC57A]">*</b></span>
            <select
              className="min-h-12 w-full border border-[#EEC57A]/25 bg-white/5 px-3 py-2 font-normal text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EEC57A]"
              name="kelas"
              defaultValue=""
              required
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
            disabled={isPending}
            className="mt-2 flex min-h-14 items-center justify-between border-0 bg-[#EEC57A] px-5 py-3 font-bold text-[#100302] transition-colors hover:bg-[#F0C77C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EEC57A] motion-reduce:transition-none disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isPending ? 'Mencari…' : 'Cari'} <span aria-hidden="true">↗</span>
          </button>
        </form>
      </div>
    </main>
  )
}
