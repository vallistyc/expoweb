import { isAdminAuthenticated, isSameOriginRequest } from "@/app/lib/require-admin";
import { createSupabaseServerClient } from "@/app/lib/supabase-server";
import { writeAudit } from "@/app/lib/audit";

const JENIS = new Set(["kelas konsentrasi", "kelas motivasi", "seminar bisnis"]);

type Pemateri = { id_pemateri: string; nama_pemateri: string; jenis: string; foto: string | null; uraian: string | null };

// id_pemateri berikutnya: "PM" + nomor (mis. PM07), dari yang sudah ada.
async function nextId(supabase: NonNullable<ReturnType<typeof createSupabaseServerClient>>): Promise<string> {
  const { data } = await supabase.schema("expoweb").from("pemateri").select("id_pemateri");
  const nums = ((data as { id_pemateri: string }[]) ?? [])
    .map((r) => Number(String(r.id_pemateri).replace(/\D+/g, "")))
    .filter((n) => Number.isFinite(n));
  const max = nums.length ? Math.max(...nums) : 0;
  return `PM${String(max + 1).padStart(2, "0")}`;
}

export async function GET() {
  if (!(await isAdminAuthenticated())) return Response.json({ error: "Sesi admin tidak valid." }, { status: 401 });
  const supabase = createSupabaseServerClient();
  if (!supabase) return Response.json({ error: "Database belum dikonfigurasi." }, { status: 503 });

  const { data, error } = await supabase
    .schema("expoweb").from("pemateri")
    .select("id_pemateri, nama_pemateri, jenis, foto, uraian")
    .order("id_pemateri", { ascending: true });
  if (error) return Response.json({ error: "Gagal membaca pemateri." }, { status: 502 });

  return Response.json({ pemateri: (data as Pemateri[]) ?? [] }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) return Response.json({ error: "Sesi admin tidak valid." }, { status: 401 });
  if (!isSameOriginRequest(request)) return Response.json({ error: "Permintaan tidak berasal dari situs ini." }, { status: 403 });
  const supabase = createSupabaseServerClient();
  if (!supabase) return Response.json({ error: "Database belum dikonfigurasi." }, { status: 503 });

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: "Data tidak dapat dibaca." }, { status: 400 });
  }

  const nama_pemateri = String(body.nama_pemateri ?? "").trim();
  if (!nama_pemateri || nama_pemateri.length > 120) return Response.json({ error: "Nama pemateri wajib diisi (maks 120 karakter)." }, { status: 400 });
  const jenis = String(body.jenis ?? "").trim();
  if (!JENIS.has(jenis)) return Response.json({ error: "Jenis tidak valid." }, { status: 400 });

  const foto = String(body.foto ?? "").trim();
  const uraian = String(body.uraian ?? "");
  const id_pemateri = await nextId(supabase);

  const { data, error } = await supabase
    .schema("expoweb").from("pemateri")
    .insert({ id_pemateri, nama_pemateri, jenis, foto, uraian })
    .select("id_pemateri, nama_pemateri, jenis, foto, uraian")
    .single();
  if (error) return Response.json({ error: "Gagal menyimpan pemateri: " + error.message }, { status: 500 });

  await writeAudit({ action: "create", entity: "pemateri", entityId: data.id_pemateri, summary: data.nama_pemateri, request });
  return Response.json({ ok: true, pemateri: data }, { status: 201 });
}
