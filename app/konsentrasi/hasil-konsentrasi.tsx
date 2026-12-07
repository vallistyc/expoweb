'use client'

import Image from 'next/image'
import GroupWalkthrough from './group-walkthrough'
import type { Hasil } from './action'

type Props = {
  data: Hasil
  // Action terikat useActionState dari halaman; dipakai form "Cari lagi" (+ _reset).
  cariAction: (formData: FormData) => void
}

// link_grub di DB bisa tersimpan tanpa scheme (mis. "wa.me/62...") → normalisasi.
function toWaHref(value: string): string {
  if (/^https?:\/\//i.test(value)) return value
  return `https://${value.replace(/^\/+/, '')}`
}

export default function HasilKonsentrasi({ data, cariAction }: Props) {
  const joinHref = data.linkGrub ? toWaHref(data.linkGrub) : null

  return (
    <main
      className="flex min-h-screen flex-col justify-start items-center bg-cover bg-center bg-no-repeat"
      style={{
        backgroundImage:
          'linear-gradient(rgba(0, 0, 0, 0.35), rgba(0, 0, 0, 0.35)), url("https://anugrahbodi.github.io/img/background.jpg")',
      }}
    >
      <GroupWalkthrough />

      {/* Cari lagi: mengirim ulang action dengan _reset → kembali ke form */}
      <form action={cariAction} className="w-full">
        <input type="hidden" name="_reset" value="1" />
        <button
          type="submit"
          className="bg-[#281311] font-montserrat w-full pl-5 py-5 inline-flex items-center gap-2 text-md text-[#f0c77c] transition hover:text-[#9b5c31]"
        >
          <span aria-hidden="true">←</span> CARI LAGI
        </button>
      </form>

      {/* card */}
      <div className="flex flex-col w-full">
        <div className="flex w-full flex-col gap-5 h-fit py-10 justify-center items-left px-5 bg-linear-to-r from-[#083661]/80 to-[#006CBF]/80">
          <Image
            src="/logo-excamp.webp"
            alt="Logo EXCAMP 27"
            width={500}
            height={200}
            className="h-fit w-1/4"
          />

          <h1 className="font-montserrat font-bold text-2xl text-white">
            SELAMAT! ANDA DINYATAKAN LULUS DI KELAS {data.namaKelas || 'BELUM DITETAPKAN'}!
          </h1>
        </div>

        {/* Card */}
        <div className="flex flex-col gap-2 w-full h-full py-10 justify-center items-left px-5 bg-black/50">
          <p className="font-montserrat font-bold text-lg text-[#88ccf0]">
            QR GRUB WA KELAS {data.namaKelas}
          </p>
          {data.qr ? (
            <img id="qr-spot" className="pb-5" src={data.qr} alt="qr-grub" height={200} width={200} />
          ) : (
            <p className="pb-5 font-montserrat text-sm text-white/60">QR grup belum tersedia.</p>
          )}

          <p className="font-montserrat font-bold text-lg text-[#88ccf0]">
            NIS-{data.nis}
          </p>

          <h1 className="font-montserrat text-white text-4xl leading-tight font-bold sm:text-4xl">
            {data.nama}
          </h1>

          <h2 className="text-white font-montserrat font-light text-3xl pb-5">
            KELAS {data.namaKelas || 'BELUM DITETAPKAN'}
          </h2>

          <p className="font-montserrat font-bold text-lg text-[#88ccf0] leading-1">
            Asal Kelas
          </p>

          <h1 className="pb-5 font-montserrat text-white text-3xl leading-tight font-bold sm:text-4xl">
            {data.kelas}
          </h1>
        </div>
      </div>

      {joinHref && (
        <a
          id="join-spot"
          href={joinHref}
          target="_blank"
          rel="noopener noreferrer"
          className="py-7 text-2xl w-full flex min-h-12 items-center justify-center border-0 bg-[#281311] px-5 font-bold text-[#f0c77c] transition-colors hover:bg-[#f0c77c] hover:text-[#281311] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9b5c31]"
        >
          GABUNG GRUB WA KELAS {data.namaKelas} ↗
        </a>
      )}
    </main>
  )
}
