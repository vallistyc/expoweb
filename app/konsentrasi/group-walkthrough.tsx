'use client'

import { useCallback, useEffect, useState } from 'react'

type Step = { target: string; title: string; body: string }

const STEPS: Step[] = [
  {
    target: 'qr-spot',
    title: 'Pindai QR ini',
    body: 'Ini QR grup WhatsApp kelas konsentrasi kamu. Arahkan kamera HP ke QR untuk langsung masuk ke grup.',
  },
  {
    target: 'join-spot',
    title: 'Atau tekan tombol ini',
    body: 'Kalau QR sulit dipindai, tekan tombol "GABUNG GRUB WA" untuk membuka grup lewat tautan.',
  },
]

const CALLOUT_W = 340

// Coach-mark / spotlight ala tutorial: menyorot elemen QR lalu tombol gabung grup.
// Muncul setiap kali hasil ditampilkan (komponen ini ter-mount).
export default function GroupWalkthrough() {
  const [steps, setSteps] = useState<Step[]>([])
  const [index, setIndex] = useState(0)
  const [rect, setRect] = useState<DOMRect | null>(null)
  const [active, setActive] = useState(false)

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      const existing = STEPS.filter((s) => document.getElementById(s.target))
      if (existing.length === 0) return
      setSteps(existing)
      setActive(true)
    })
    return () => cancelAnimationFrame(raf)
  }, [])

  const measure = useCallback(() => {
    const s = steps[index]
    if (!s) return
    const el = document.getElementById(s.target)
    if (el) setRect(el.getBoundingClientRect())
  }, [steps, index])

  useEffect(() => {
    if (!active || !steps.length) return
    const s = steps[index]
    const el = s ? document.getElementById(s.target) : null
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' })

    let raf = 0
    const loop = () => {
      measure()
      raf = requestAnimationFrame(loop)
    }
    loop()
    return () => cancelAnimationFrame(raf)
  }, [active, index, steps, measure])

  if (!active || !rect || !steps.length) return null

  const pad = 10
  const box = {
    top: rect.top - pad,
    left: rect.left - pad,
    width: rect.width + pad * 2,
    height: rect.height + pad * 2,
  }

  const vh = window.innerHeight
  const vw = window.innerWidth
  const placeBelow = vh - rect.bottom > 220 || rect.top < 240
  const calloutTop = placeBelow
    ? Math.min(box.top + box.height + 14, Math.max(16, vh - 240))
    : Math.max(16, box.top - 220)
  const calloutLeft = Math.min(Math.max(16, box.left), Math.max(16, vw - CALLOUT_W - 16))

  const step = steps[index]
  const isLast = index === steps.length - 1
  const next = () => (isLast ? setActive(false) : setIndex((i) => i + 1))
  const prev = () => setIndex((i) => Math.max(0, i - 1))
  const skip = () => setActive(false)

  return (
    <>
      <div className="fixed inset-0 z-40" onClick={skip} aria-hidden="true" />

      <div
        className="fixed z-40 rounded-lg border-2 border-[#f0c77c] transition-all duration-300 ease-out"
        style={{
          top: box.top,
          left: box.left,
          width: box.width,
          height: box.height,
          boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.72)',
        }}
      />

      <div
        role="dialog"
        aria-label={step.title}
        className="fixed z-50 flex flex-col gap-3 rounded-xl border border-[#f0c77c]/40 bg-[#281311] p-5 text-left shadow-2xl"
        style={{ top: calloutTop, left: calloutLeft, width: CALLOUT_W }}
      >
        <p className="font-kastemo text-xs tracking-[0.16em] text-[#f0c77c] uppercase">
          Langkah {index + 1} dari {steps.length}
        </p>
        <h3 className="font-montserrat text-lg font-bold text-white">{step.title}</h3>
        <p className="font-montserrat text-sm leading-relaxed text-white/75">{step.body}</p>
        <div className="mt-1 flex items-center justify-between gap-2">
          <button onClick={skip} className="font-montserrat text-sm text-white/55 underline-offset-4 hover:text-white hover:underline">
            Lewati
          </button>
          <div className="flex items-center gap-2">
            {index > 0 && (
              <button onClick={prev} className="rounded-md border border-white/25 px-3 py-1.5 font-montserrat text-sm text-white/80 hover:bg-white/10">
                Sebelumnya
              </button>
            )}
            <button onClick={next} className="rounded-md bg-[#f0c77c] px-4 py-1.5 font-montserrat text-sm font-bold text-[#281311] hover:bg-[#e7b95f]">
              {isLast ? 'Selesai' : 'Lanjut'}
            </button>
          </div>
        </div>
      </div>
    </>
  )
}
