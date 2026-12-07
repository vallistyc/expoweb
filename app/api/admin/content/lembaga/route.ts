import { isAdminAuthenticated, isSameOriginRequest } from "@/app/lib/require-admin";
import { createSupabaseServerClient } from "@/app/lib/supabase-server";
import { writeAudit } from "@/app/lib/audit";

type Lembaga = {
  id_lembaga: string;
  nama_lembaga: string;
  jenis: string | null;
  logo: string | null;
  uraian: string | null;
  aktif: boolean;
  urutan: number;
};

export async function GET() {
  if (!(await isAdminAuthenticated())) return Response.json({ error: "Sesi admin tidak valid." }, { status: 401 });
  const supabase = createSupabaseServerClient();
  if (!supabase) return Response.json({ error: "Database belum dikonfigurasi." }, { status: 503 });

  const { data, error } = await supabase
    .schema("expoweb").from("lembaga")
    .select("id_lembaga, nama_lembaga, jenis, logo, uraian, aktif, urutan")
    .order("urutan", { ascending: true });
  if (error) return Response.json({ error: "Gagal membaca lembaga." }, { status: 502 });

  return Response.json({ lembaga: (data as Lembaga[]) ?? [] }, { headers: { "Cache-Control": "no-store" } });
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

  const nama_lembaga = String(body.nama_lembaga ?? "").trim();
  if (!nama_lembaga || nama_lembaga.length > 160) return Response.json({ error: "Nama lembaga wajib diisi (maks 160 karakter)." }, { status: 400 });

  const jenis = String(body.jenis ?? "").trim();
  const logo = String(body.logo ?? "").trim();
  if (!logo) return Response.json({ error: "Logo wajib diisi (unggah gambar)." }, { status: 400 });
  const uraian = String(body.uraian ?? "");
  const aktif = body.aktif === undefined ? true : Boolean(body.aktif);
  const urutan = Number.isFinite(Number(body.urutan)) ? Number(body.urutan) : 0;

  const { data, error } = await supabase
    .schema("expoweb").from("lembaga")
    .insert({ id_lembaga: crypto.randomUUID(), nama_lembaga, jenis, logo, uraian, aktif, urutan })
    .select("id_lembaga, nama_lembaga, jenis, logo, uraian, aktif, urutan")
    .single();
  if (error) return Response.json({ error: "Gagal menyimpan lembaga: " + error.message }, { status: 500 });

  await writeAudit({ action: "create", entity: "lembaga", entityId: data.id_lembaga, summary: data.nama_lembaga, request });
  return Response.json({ ok: true, lembaga: data }, { status: 201 });
}
