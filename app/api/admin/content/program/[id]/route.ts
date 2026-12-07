import { isAdminAuthenticated, isSameOriginRequest } from "@/app/lib/require-admin";
import { createSupabaseServerClient } from "@/app/lib/supabase-server";
import { writeAudit } from "@/app/lib/audit";

const PILAR = new Set(["Pilar Kuliah", "Pilar Bisnis", "Pilar Kerja"]);

function slugify(input: string): string {
  return input.toLowerCase().normalize("NFKD").replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-").replace(/-+/g, "-").slice(0, 80);
}

async function ensureUniqueSlug(supabase: NonNullable<ReturnType<typeof createSupabaseServerClient>>, base: string, excludeId: string): Promise<string> {
  let candidate = base || "program";
  let suffix = 1;
  for (;;) {
    const { data } = await supabase.schema("expoweb").from("program").select("id").eq("slug", candidate).neq("id", excludeId).limit(1);
    if (!data || data.length === 0) return candidate;
    suffix += 1;
    candidate = `${base}-${suffix}`;
  }
}

function notFound() {
  return Response.json({ error: "Program tidak ditemukan." }, { status: 404 });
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

  const update: Record<string, string | number | null> = {};

  if (body.nama !== undefined) {
    const nama = String(body.nama).trim();
    if (!nama || nama.length > 120) return Response.json({ error: "Nama program wajib diisi (maks 120 karakter)." }, { status: 400 });
    update.nama = nama;
  }
  if (body.pilar !== undefined) {
    const pilar = String(body.pilar).trim();
    if (!PILAR.has(pilar)) return Response.json({ error: "Pilar tidak valid." }, { status: 400 });
    update.pilar = pilar;
  }
  if (body.thumbnail !== undefined) {
    const thumbnail = String(body.thumbnail).trim();
    if (!thumbnail) return Response.json({ error: "Thumbnail wajib diisi (unggah gambar)." }, { status: 400 });
    update.thumbnail = thumbnail;
  }
  if (body.tanggal !== undefined) update.tanggal = String(body.tanggal).trim() || null;
  if (body.waktu !== undefined) update.waktu = String(body.waktu).trim() || null;
  if (body.lokasi !== undefined) update.lokasi = String(body.lokasi).trim();
  if (body.peserta !== undefined) update.peserta = String(body.peserta).trim() || "semua";
  if (body.deskripsi !== undefined) update.deskripsi = String(body.deskripsi);
  if (body.tujuan !== undefined) update.tujuan = String(body.tujuan);
  if (body.manfaat !== undefined) update.manfaat = String(body.manfaat);
  if (body.urutan !== undefined) update.urutan = Number.isFinite(Number(body.urutan)) ? Number(body.urutan) : 0;

  if (body.slug !== undefined) {
    const baseSlug = slugify(String(body.slug).trim() || String(update.nama ?? ""));
    update.slug = await ensureUniqueSlug(supabase, baseSlug, id);
  }

  if (Object.keys(update).length === 0) return Response.json({ error: "Tidak ada perubahan." }, { status: 400 });

  const { data, error } = await supabase
    .schema("expoweb").from("program")
    .update(update)
    .eq("id", id)
    .select("id, nama, slug, pilar, tanggal, waktu, lokasi, peserta, thumbnail, urutan, deskripsi, tujuan, manfaat")
    .maybeSingle();
  if (error) return Response.json({ error: "Gagal menyimpan: " + error.message }, { status: 500 });
  if (!data) return notFound();

  await writeAudit({ action: "update", entity: "program", entityId: id, summary: data.nama, request });
  return Response.json({ ok: true, program: data });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdminAuthenticated())) return Response.json({ error: "Sesi admin tidak valid." }, { status: 401 });
  if (!isSameOriginRequest(_request)) return Response.json({ error: "Permintaan tidak berasal dari situs ini." }, { status: 403 });
  const supabase = createSupabaseServerClient();
  if (!supabase) return Response.json({ error: "Database belum dikonfigurasi." }, { status: 503 });

  const { id } = await params;
  const { error, count } = await supabase.schema("expoweb").from("program").delete({ count: "exact" }).eq("id", id);
  if (error) return Response.json({ error: "Gagal menghapus: " + error.message }, { status: 500 });
  if (!count) return notFound();

  await writeAudit({ action: "delete", entity: "program", entityId: id, summary: "Hapus program", request: _request });
  return Response.json({ ok: true });
}
