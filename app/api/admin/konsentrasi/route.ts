import { isAdminAuthenticated } from "@/app/lib/require-admin";
import { createSupabaseServerClient } from "@/app/lib/supabase-server";

// Daftar siswa + pembagian kelas konsentrasi (nama), untuk tabel admin.
const PAGE_SIZE = 1000;

type Siswa = { nis: number; nama: string; kelas: string; id_konsentrasi: string | null };
type Konsentrasi = { id_konsentrasi: string; nama_kelas: string };
type Baris = { nis: number; nama: string; kelas: string; kelas_konsentrasi: string | null };

export async function GET() {
  if (!(await isAdminAuthenticated())) return Response.json({ error: "Sesi admin tidak valid." }, { status: 401 });
  const supabase = createSupabaseServerClient();
  if (!supabase) return Response.json({ error: "Database belum dikonfigurasi." }, { status: 503 });

  const { data: konsentrasi, error: konsErr } = await supabase
    .schema("expoweb").from("kelas_konsentrasi").select("id_konsentrasi, nama_kelas");
  if (konsErr) return Response.json({ error: "Gagal membaca kelas konsentrasi." }, { status: 502 });
  const idToName = new Map<string, string>((konsentrasi as Konsentrasi[] ?? []).map((k) => [k.id_konsentrasi, k.nama_kelas]));

  const siswa: Baris[] = [];
  let from = 0;
  for (;;) {
    const { data, error } = await supabase
      .schema("expoweb").from("siswa")
      .select("nis, nama, kelas, id_konsentrasi")
      .order("nis", { ascending: true })
      .range(from, from + PAGE_SIZE - 1);
    if (error) return Response.json({ error: "Gagal membaca data siswa." }, { status: 502 });
    const batch = (data as Siswa[]) ?? [];
    if (batch.length === 0) break;
    for (const s of batch) {
      siswa.push({
        nis: s.nis,
        nama: s.nama,
        kelas: s.kelas,
        kelas_konsentrasi: s.id_konsentrasi ? idToName.get(s.id_konsentrasi) ?? null : null,
      });
    }
    if (batch.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }

  return Response.json({ siswa }, { headers: { "Cache-Control": "no-store" } });
}
