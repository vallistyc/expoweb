import { isAdminAuthenticated, isSameOriginRequest } from "@/app/lib/require-admin";
import { createSupabaseServerClient } from "@/app/lib/supabase-server";
import { writeAudit } from "@/app/lib/audit";

const STATUSES = new Set(["draft", "published"]);

function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80);
}

async function ensureUniqueSlug(supabase: NonNullable<ReturnType<typeof createSupabaseServerClient>>, base: string, excludeId: string): Promise<string> {
  let candidate = base || "artikel";
  let suffix = 1;
  for (;;) {
    const { data } = await supabase
      .schema("expoweb").from("articles").select("id").eq("slug", candidate).neq("id", excludeId).limit(1);
    if (!data || data.length === 0) return candidate;
    suffix += 1;
    candidate = `${base}-${suffix}`;
  }
}

function notFound() {
  return Response.json({ error: "Artikel tidak ditemukan." }, { status: 404 });
}

// PATCH: perbarui artikel by id.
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

  const update: Record<string, string | null> = {};

  if (body.title !== undefined) {
    const title = String(body.title).trim();
    if (!title || title.length > 200) return Response.json({ error: "Judul wajib diisi (maks 200 karakter)." }, { status: 400 });
    update.title = title;
  }
  if (body.status !== undefined) {
    const status = String(body.status);
    if (!STATUSES.has(status)) return Response.json({ error: "Status tidak valid." }, { status: 400 });
    update.status = status;
  }
  if (body.content !== undefined) update.content = String(body.content);
  if (body.thumbnail !== undefined) {
    const thumbnail = String(body.thumbnail).trim();
    if (!thumbnail) return Response.json({ error: "Thumbnail wajib diisi (unggah gambar)." }, { status: 400 });
    update.thumbnail = thumbnail;
  }
  if (body.published_at !== undefined) update.published_at = String(body.published_at).trim() || null;

  if (body.slug !== undefined) {
    const rawSlug = String(body.slug).trim();
    const baseSlug = slugify(rawSlug || String(update.title ?? ""));
    update.slug = await ensureUniqueSlug(supabase, baseSlug, id);
  }

  if (Object.keys(update).length === 0) return Response.json({ error: "Tidak ada perubahan." }, { status: 400 });
  update.updated_at = new Date().toISOString();

  const { data, error } = await supabase
    .schema("expoweb").from("articles")
    .update(update)
    .eq("id", id)
    .select("id, title, slug, status, published_at, thumbnail")
    .maybeSingle();
  if (error) return Response.json({ error: "Gagal menyimpan: " + error.message }, { status: 500 });
  if (!data) return notFound();

  await writeAudit({ action: "update", entity: "articles", entityId: id, summary: data.title, request });
  return Response.json({ ok: true, article: data });
}

// DELETE: hapus artikel by id.
export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdminAuthenticated())) return Response.json({ error: "Sesi admin tidak valid." }, { status: 401 });
  if (!isSameOriginRequest(_request)) return Response.json({ error: "Permintaan tidak berasal dari situs ini." }, { status: 403 });
  const supabase = createSupabaseServerClient();
  if (!supabase) return Response.json({ error: "Database belum dikonfigurasi." }, { status: 503 });

  const { id } = await params;
  const { error, count } = await supabase.schema("expoweb").from("articles").delete({ count: "exact" }).eq("id", id);
  if (error) return Response.json({ error: "Gagal menghapus: " + error.message }, { status: 500 });
  if (!count) return notFound();

  await writeAudit({ action: "delete", entity: "articles", entityId: id, summary: "Hapus artikel", request: _request });
  return Response.json({ ok: true });
}
