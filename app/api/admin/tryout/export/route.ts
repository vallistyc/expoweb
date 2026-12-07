import { isAdminAuthenticated } from "@/app/lib/require-admin";
import { createSupabaseServerClient } from "@/app/lib/supabase-server";
import { createXlsx } from "@/app/lib/xlsx-export";

// Export daftar peserta Try Out ke .xlsx. Berfungsi juga sebagai template round-trip
// untuk import: admin mengisi kolom `nilai` dan `sertif` (link PDF dari vendor).
const HEADERS = ["nis", "nama", "kelas", "wa", "nilai", "sertif"];
const PAGE_SIZE = 1000;

type Peserta = { nis: number; nama: string; kelas: string; wa: string; nilai: number | null; sertif: string | null };

export async function GET() {
  if (!(await isAdminAuthenticated())) return Response.json({ error: "Sesi admin tidak valid." }, { status: 401 });
  const supabase = createSupabaseServerClient();
  if (!supabase) return Response.json({ error: "Database belum dikonfigurasi." }, { status: 503 });

  const rows: (string | number)[][] = [];
  let from = 0;
  for (;;) {
    const { data, error } = await supabase
      .schema("expoweb").from("peserta_to")
      .select("nis, nama, kelas, wa, nilai, sertif")
      .order("nis", { ascending: true })
      .range(from, from + PAGE_SIZE - 1);
    if (error) return Response.json({ error: "Gagal membaca data peserta." }, { status: 502 });
    const batch = (data as Peserta[]) ?? [];
    if (batch.length === 0) break;
    for (const p of batch) {
      rows.push([p.nis, p.nama, p.kelas, p.wa, p.nilai ?? "", p.sertif ?? ""]);
    }
    if (batch.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }

  const file = createXlsx(HEADERS, rows, "Tryout Peserta");
  const date = new Date().toISOString().slice(0, 10);

  return new Response(new Uint8Array(file), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="data-tryout-${date}.xlsx"`,
      "Content-Length": String(file.length),
      "Cache-Control": "private, no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
