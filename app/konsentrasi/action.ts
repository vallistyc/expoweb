'use server'

import { headers } from 'next/headers'
import { createSupabaseServerClient } from '../lib/supabase-server'
import { isLocked, LOCK_MESSAGE } from '../lib/feature-locks'
import { rateLimited, clientIpFromHeaders } from '../lib/rate-limit'

export type Hasil = {
  nis: number
  nama: string
  kelas: string
  namaKelas: string | null
  linkGrub: string | null
  qr: string | null
}

export type State = {
  error?: string
  result?: Hasil
}

type KonsentrasiRow = { nama_kelas: string; link_grub: string | null; qr: string | null } | null
type SiswaRow = { nis: number; nama: string; kelas: string; kelas_konsentrasi: KonsentrasiRow }

// Server action untuk form /konsentrasi (Opsi B): cari hasil kelas konsentrasi
// berdasarkan NIS + kelas dan KEMBALIKAN datanya untuk dirender inline di halaman yang
// sama. Tidak ada redirect ke URL hasil, jadi hasil tidak bisa dibuka/lewat link.
// Field `_reset` dipakai tombol "Cari lagi" untuk kembali menampilkan form.
export async function cariKelas(_prev: State, formData: FormData): Promise<State> {
  if (formData.get('_reset')) return {}
  const ip = clientIpFromHeaders(await headers())
  if (ip && rateLimited(`cek_konsentrasi:${ip}`, 30, 60_000)) {
    return { error: 'Terlalu banyak percobaan. Coba lagi sebentar.' }
  }
  if (await isLocked('cek_konsentrasi')) return { error: LOCK_MESSAGE }

  const nis = String(formData.get('nis') ?? '').trim()
  const kelas = String(formData.get('kelas') ?? '').trim()
  if (!nis) return { error: 'NIS wajib diisi' }
  if (!/^\d{1,30}$/.test(nis)) return { error: 'NIS harus berupa angka, maksimal 30 digit.' }
  if (!kelas) return { error: 'Pilih kelas kamu.' }

  const supabase = createSupabaseServerClient()
  if (!supabase) return { error: 'Database belum dikonfigurasi.' }

  const { data, error } = await supabase
    .schema('expoweb')
    .from('siswa')
    .select('nis, nama, kelas, kelas_konsentrasi(nama_kelas, link_grub, qr)')
    .eq('nis', nis)
    .eq('kelas', kelas)
    .maybeSingle<SiswaRow>()

  if (error) return { error: 'Gagal mencari data. Silakan coba lagi.' }
  if (!data) return { error: 'NIS dan kelas tidak cocok / belum terdaftar.' }

  const k = data.kelas_konsentrasi
  const result: Hasil = {
    nis: data.nis,
    nama: data.nama,
    kelas: data.kelas,
    namaKelas: k?.nama_kelas ?? null,
    linkGrub: k?.link_grub ?? null,
    qr: k?.qr ?? null,
  }

  return { result }
}
