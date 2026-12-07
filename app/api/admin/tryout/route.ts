import { isAdminAuthenticated } from "@/app/lib/require-admin";
import { createSupabaseServerClient } from "@/app/lib/supabase-server";

// Daftar peserta Try Out untuk tabel admin.
const PAGE_SIZE = 1000;

type Peserta = { nis: number; nama: string; kelas: string; wa: string; nilai: number | null; sertif: string | null };

export async function GET() {
  if (!(await isAdminAuthenticated())) return Response.json({ error: "Sesi admin tidak valid." }, { status: 401 });
  const supabase = createSupabaseServerClient();
  if (!supabase) return Response.json({ error: "Database belum dikonfigurasi." }, { status: 503 });

  const peserta: Peserta[] = [];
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
    peserta.push(...batch);
    if (batch.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }

  return Response.json({ peserta }, { headers: { "Cache-Control": "no-store" } });
}
