import { isAdminAuthenticated, isSameOriginRequest } from "@/app/lib/require-admin";
import { createSupabaseServerClient } from "@/app/lib/supabase-server";
import { writeAudit } from "@/app/lib/audit";

const SELECT = "id, question, answer, urutan, aktif";

function notFound() {
  return Response.json({ error: "FAQ tidak ditemukan." }, { status: 404 });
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
  if (body.question !== undefined) {
    const q = String(body.question).trim();
    if (!q || q.length > 240) return Response.json({ error: "Pertanyaan wajib diisi (maks 240 karakter)." }, { status: 400 });
    update.question = q;
  }
  if (body.answer !== undefined) {
    const a = String(body.answer).trim();
    if (!a || a.length > 4000) return Response.json({ error: "Jawaban wajib diisi (maks 4000 karakter)." }, { status: 400 });
    update.answer = a;
  }
  if (body.aktif !== undefined) update.aktif = Boolean(body.aktif);
  if (body.urutan !== undefined) update.urutan = Number.isFinite(Number(body.urutan)) ? Number(body.urutan) : 0;

  if (Object.keys(update).length === 0) return Response.json({ error: "Tidak ada perubahan." }, { status: 400 });
  update.updated_at = new Date().toISOString();

  const { data, error } = await supabase
    .schema("expoweb").from("faq")
    .update(update)
    .eq("id", id)
    .select(SELECT)
    .maybeSingle();
  if (error) return Response.json({ error: "Gagal menyimpan: " + error.message }, { status: 500 });
  if (!data) return notFound();

  await writeAudit({ action: "update", entity: "faq", entityId: id, summary: data.question, request });
  return Response.json({ ok: true, faq: data });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdminAuthenticated())) return Response.json({ error: "Sesi admin tidak valid." }, { status: 401 });
  if (!isSameOriginRequest(_request)) return Response.json({ error: "Permintaan tidak berasal dari situs ini." }, { status: 403 });
  const supabase = createSupabaseServerClient();
  if (!supabase) return Response.json({ error: "Database belum dikonfigurasi." }, { status: 503 });

  const { id } = await params;
  const { error, count } = await supabase.schema("expoweb").from("faq").delete({ count: "exact" }).eq("id", id);
  if (error) return Response.json({ error: "Gagal menghapus: " + error.message }, { status: 500 });
  if (!count) return notFound();

  await writeAudit({ action: "delete", entity: "faq", entityId: id, summary: "Hapus FAQ", request: _request });
  return Response.json({ ok: true });
}
