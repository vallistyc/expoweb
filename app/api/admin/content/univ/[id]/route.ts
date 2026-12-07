import { isAdminAuthenticated, isSameOriginRequest } from "@/app/lib/require-admin";
import { createSupabaseServerClient } from "@/app/lib/supabase-server";
import { writeAudit } from "@/app/lib/audit";

const JENIS = new Set(["ptn", "pts"]);

function notFound() {
  return Response.json({ error: "Universitas tidak ditemukan." }, { status: 404 });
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
  if (body.nama_kampus !== undefined) {
    const nama = String(body.nama_kampus).trim();
    if (!nama || nama.length > 160) return Response.json({ error: "Nama kampus wajib diisi (maks 160 karakter)." }, { status: 400 });
    update.nama_kampus = nama;
  }
  if (body.jenis !== undefined) {
    const jenis = String(body.jenis).trim().toLowerCase();
    if (!JENIS.has(jenis)) return Response.json({ error: "Jenis harus PTN atau PTS." }, { status: 400 });
    update.jenis = jenis;
  }
  if (body.logo !== undefined) update.logo = String(body.logo).trim();

  if (Object.keys(update).length === 0) return Response.json({ error: "Tidak ada perubahan." }, { status: 400 });

  const { data, error } = await supabase
    .schema("expoweb").from("univ")
    .update(update)
    .eq("id", id)
    .select("id, nama_kampus, logo, jenis")
    .maybeSingle();
  if (error) return Response.json({ error: "Gagal menyimpan: " + error.message }, { status: 500 });
  if (!data) return notFound();

  await writeAudit({ action: "update", entity: "univ", entityId: id, summary: data.nama_kampus, request });
  return Response.json({ ok: true, univ: data });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdminAuthenticated())) return Response.json({ error: "Sesi admin tidak valid." }, { status: 401 });
  if (!isSameOriginRequest(_request)) return Response.json({ error: "Permintaan tidak berasal dari situs ini." }, { status: 403 });
  const supabase = createSupabaseServerClient();
  if (!supabase) return Response.json({ error: "Database belum dikonfigurasi." }, { status: 503 });

  const { id } = await params;
  const { error, count } = await supabase.schema("expoweb").from("univ").delete({ count: "exact" }).eq("id", id);
  if (error) return Response.json({ error: "Gagal menghapus: " + error.message }, { status: 500 });
  if (!count) return notFound();

  await writeAudit({ action: "delete", entity: "univ", entityId: id, summary: "Hapus universitas", request: _request });
  return Response.json({ ok: true });
}
