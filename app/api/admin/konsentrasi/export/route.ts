import { isAdminAuthenticated } from "@/app/lib/require-admin";
import { createSupabaseServerClient } from "@/app/lib/supabase-server";
import { createXlsx } from "@/app/lib/xlsx-export";

// Export daftar siswa untuk penentuan kelas konsentrasi. Header kolom disesuaikan
// dengan pembacaan endpoint import: nis, nama, kelas, kelas_konsentrasi (= nama_kelas).
const HEADERS = ["nis", "nama", "kelas", "kelas_konsentrasi"];
const PAGE_SIZE = 1000;

type Siswa = { nis: number; nama: string; kelas: string; id_konsentrasi: string | null };
type Konsentrasi = { id_konsentrasi: string; nama_kelas: string };

export async function GET() {
  if (!(await isAdminAuthenticated())) return Response.json({ error: "Sesi admin tidak valid." }, { status: 401 });
  const supabase = createSupabaseServerClient();
  if (!supabase) return Response.json({ error: "Database belum dikonfigurasi." }, { status: 503 });

  const { data: konsentrasi, error: konsErr } = await supabase
    .schema("expoweb").from("kelas_konsentrasi").select("id_konsentrasi, nama_kelas");
  if (konsErr) return Response.json({ error: "Gagal membaca kelas konsentrasi." }, { status: 502 });
  const idToName = new Map<string, string>((konsentrasi as Konsentrasi[] ?? []).map((k) => [k.id_konsentrasi, k.nama_kelas]));

  const rows: (string | number)[][] = [];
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
      rows.push([s.nis, s.nama, s.kelas, s.id_konsentrasi ? idToName.get(s.id_konsentrasi) ?? "" : ""]);
    }
    if (batch.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }

  const file = createXlsx(HEADERS, rows, "Konsentrasi Siswa");
  const date = new Date().toISOString().slice(0, 10);

  return new Response(new Uint8Array(file), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="penentuan-kelas-konsentrasi-${date}.xlsx"`,
      "Content-Length": String(file.length),
      "Cache-Control": "private, no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
