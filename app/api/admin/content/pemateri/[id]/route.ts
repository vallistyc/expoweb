import { isAdminAuthenticated, isSameOriginRequest } from "@/app/lib/require-admin";
import { createSupabaseServerClient } from "@/app/lib/supabase-server";
import { writeAudit } from "@/app/lib/audit";

const JENIS = new Set(["kelas konsentrasi", "kelas motivasi", "seminar bisnis"]);

function notFound() {
  return Response.json({ error: "Pemateri tidak ditemukan." }, { status: 404 });
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdminAuthenticated())) return Response.json({ error: "Sesi admin tidak valid." }, { status: 401 });
  if (!isSameOriginRequest(request)) return Response.json({ error: "Permintaan tidak berasal dari situs ini." }, { status: 403 });
  const supabase = createSupabaseServerClient();
  if (!supabase) return Response.json({ error: "Database belum dikonfigurasi." }, { status: 503 });

  const { id } = await params;
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: "Data tidak dapat dibaca." }, { status: 400 });
  }

  const update: Record<string, string> = {};
  if (body.nama_pemateri !== undefined) {
    const nama = String(body.nama_pemateri).trim();
    if (!nama || nama.length > 120) return Response.json({ error: "Nama pemateri wajib diisi (maks 120 karakter)." }, { status: 400 });
    update.nama_pemateri = nama;
  }
  if (body.jenis !== undefined) {
    const jenis = String(body.jenis).trim();
    if (!JENIS.has(jenis)) return Response.json({ error: "Jenis tidak valid." }, { status: 400 });
    update.jenis = jenis;
  }
  if (body.foto !== undefined) update.foto = String(body.foto).trim();
  if (body.uraian !== undefined) update.uraian = String(body.uraian);

  if (Object.keys(update).length === 0) return Response.json({ error: "Tidak ada perubahan." }, { status: 400 });

  const { data, error } = await supabase
    .schema("expoweb").from("pemateri")
    .update(update)
    .eq("id_pemateri", id)
    .select("id_pemateri, nama_pemateri, jenis, foto, uraian")
    .maybeSingle();
  if (error) return Response.json({ error: "Gagal menyimpan: " + error.message }, { status: 500 });
  if (!data) return notFound();

  await writeAudit({ action: "update", entity: "pemateri", entityId: id, summary: data.nama_pemateri, request });
  return Response.json({ ok: true, pemateri: data });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdminAuthenticated())) return Response.json({ error: "Sesi admin tidak valid." }, { status: 401 });
  if (!isSameOriginRequest(_request)) return Response.json({ error: "Permintaan tidak berasal dari situs ini." }, { status: 403 });
  const supabase = createSupabaseServerClient();
  if (!supabase) return Response.json({ error: "Database belum dikonfigurasi." }, { status: 503 });

  const { id } = await params;
  const { error, count } = await supabase.schema("expoweb").from("pemateri").delete({ count: "exact" }).eq("id_pemateri", id);
  if (error) return Response.json({ error: "Gagal menghapus: " + error.message }, { status: 500 });
  if (!count) return notFound();

  await writeAudit({ action: "delete", entity: "pemateri", entityId: id, summary: "Hapus pemateri", request: _request });
  return Response.json({ ok: true });
}
