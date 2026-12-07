'use server'

import { headers } from 'next/headers'
import { createSupabaseServerClient } from '../../lib/supabase-server'
import { isLocked, LOCK_MESSAGE } from '../../lib/feature-locks'
import { rateLimited, clientIpFromHeaders } from '../../lib/rate-limit'

// Bucket private tempat pas foto peserta disimpan (sama seperti form pendaftaran).
const PHOTO_BUCKET = 'tryout-photos'

export type HasilTryout = {
  nis: number
  nama: string
  kelas: string
  nilai: number | null
  pasFotoUrl: string | null
  sertifUrl: string | null
}

export type State = {
  error?: string
  result?: HasilTryout
}

type PesertaRow = {
  nis: number
  nama: string
  kelas: string
  nilai: number | null
  pas_foto: string | null
  sertif: string | null
}

// Server action halaman hasil /tryout/hasil: cocokkan NIS + kelas, kembalikan
// data peserta untuk dirender inline (tanpa URL hasil). `_reset` → kembali ke form.
export async function cariHasilTryout(_prev: State, formData: FormData): Promise<State> {
  if (formData.get('_reset')) return {}
  const ip = clientIpFromHeaders(await headers())
  if (ip && rateLimited(`cek_tryout:${ip}`, 30, 60_000)) {
    return { error: 'Terlalu banyak percobaan. Coba lagi sebentar.' }
  }
  if (await isLocked('cek_tryout')) return { error: LOCK_MESSAGE }

  const nis = String(formData.get('nis') ?? '').trim()
  const kelas = String(formData.get('kelas') ?? '').trim()
  if (!nis) return { error: 'NIS wajib diisi' }
  if (!/^\d{1,30}$/.test(nis)) return { error: 'NIS harus berupa angka, maksimal 30 digit.' }
  if (!kelas) return { error: 'Pilih kelas kamu.' }

  const supabase = createSupabaseServerClient()
  if (!supabase) return { error: 'Database belum dikonfigurasi.' }

  const { data, error } = await supabase
    .schema('expoweb')
    .from('peserta_to')
    .select('nis, nama, kelas, nilai, pas_foto, sertif')
    .eq('nis', Number(nis))
    .eq('kelas', kelas)
    .maybeSingle<PesertaRow>()

  if (error) return { error: 'Gagal mencari data. Silakan coba lagi.' }
  if (!data) return { error: 'NIS dan kelas tidak cocok / kamu belum terdaftar.' }

  let pasFotoUrl: string | null = null
  if (data.pas_foto) {
    const { data: signed } = await supabase.storage
      .from(PHOTO_BUCKET)
      .createSignedUrl(data.pas_foto, 600)
    pasFotoUrl = signed?.signedUrl ?? null
  }

  const result: HasilTryout = {
    nis: data.nis,
    nama: data.nama,
    kelas: data.kelas,
    nilai: data.nilai,
    pasFotoUrl,
    // Kolom `sertif` sudah berisi URL lengkap PDF sertifikat.
    sertifUrl: data.sertif,
  }

  return { result }
}
