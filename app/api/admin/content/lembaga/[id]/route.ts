import { isAdminAuthenticated, isSameOriginRequest } from "@/app/lib/require-admin";
import { createSupabaseServerClient } from "@/app/lib/supabase-server";
import { writeAudit } from "@/app/lib/audit";

function notFound() {
  return Response.json({ error: "Lembaga tidak ditemukan." }, { status: 404 });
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

  const update: Record<string, string | number | boolean> = {};
  if (body.nama_lembaga !== undefined) {
    const nama = String(body.nama_lembaga).trim();
    if (!nama || nama.length > 160) return Response.json({ error: "Nama lembaga wajib diisi (maks 160 karakter)." }, { status: 400 });
    update.nama_lembaga = nama;
  }
  if (body.jenis !== undefined) update.jenis = String(body.jenis).trim();
  if (body.logo !== undefined) {
    const logo = String(body.logo).trim();
    if (!logo) return Response.json({ error: "Logo wajib diisi (unggah gambar)." }, { status: 400 });
    update.logo = logo;
  }
  if (body.uraian !== undefined) update.uraian = String(body.uraian);
  if (body.aktif !== undefined) update.aktif = Boolean(body.aktif);
  if (body.urutan !== undefined) update.urutan = Number.isFinite(Number(body.urutan)) ? Number(body.urutan) : 0;

  if (Object.keys(update).length === 0) return Response.json({ error: "Tidak ada perubahan." }, { status: 400 });

  const { data, error } = await supabase
    .schema("expoweb").from("lembaga")
    .update(update)
    .eq("id_lembaga", id)
    .select("id_lembaga, nama_lembaga, jenis, logo, uraian, aktif, urutan")
    .maybeSingle();
  if (error) return Response.json({ error: "Gagal menyimpan: " + error.message }, { status: 500 });
  if (!data) return notFound();

  await writeAudit({ action: "update", entity: "lembaga", entityId: id, summary: data.nama_lembaga, request });
  return Response.json({ ok: true, lembaga: data });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdminAuthenticated())) return Response.json({ error: "Sesi admin tidak valid." }, { status: 401 });
  if (!isSameOriginRequest(_request)) return Response.json({ error: "Permintaan tidak berasal dari situs ini." }, { status: 403 });
  const supabase = createSupabaseServerClient();
  if (!supabase) return Response.json({ error: "Database belum dikonfigurasi." }, { status: 503 });

  const { id } = await params;
  const { error, count } = await supabase.schema("expoweb").from("lembaga").delete({ count: "exact" }).eq("id_lembaga", id);
  if (error) return Response.json({ error: "Gagal menghapus: " + error.message }, { status: 500 });
  if (!count) return notFound();

  await writeAudit({ action: "delete", entity: "lembaga", entityId: id, summary: "Hapus lembaga", request: _request });
  return Response.json({ ok: true });
}
