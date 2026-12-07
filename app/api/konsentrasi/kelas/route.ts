import { createSupabaseServerClient } from '@/app/lib/supabase-server'

// Daftar kelas untuk form /konsentrasi. Sumber: expoweb.kelas (format "XII-F1",
// sama dengan siswa.kelas) — BUKAN public.opsi_kelas (format "XII F1") agar
// pencocokan NIS + kelas di server action cocok.
function naturalOrder(a: string, b: string): number {
  const na = parseInt(a.replace(/\D+/g, ''), 10)
  const nb = parseInt(b.replace(/\D+/g, ''), 10)
  if (Number.isNaN(na) || Number.isNaN(nb)) return a.localeCompare(b)
  return na - nb
}

export async function GET() {
  const supabase = createSupabaseServerClient()
  if (!supabase) return Response.json({ error: 'Database belum dikonfigurasi.' }, { status: 503 })

  const { data, error } = await supabase.schema('expoweb').from('kelas').select('kelas')
  if (error) return Response.json({ error: 'Gagal memuat daftar kelas.' }, { status: 502 })

  const kelas = (data as { kelas: string }[]).map((row) => row.kelas).sort(naturalOrder)
  return Response.json({ kelas }, { headers: { 'Cache-Control': 'no-store' } })
}
