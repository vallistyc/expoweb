import { isAdminAuthenticated, isSameOriginRequest } from "@/app/lib/require-admin";
import { createSupabaseServerClient } from "@/app/lib/supabase-server";
import { writeAudit } from "@/app/lib/audit";

const STATUSES = new Set(["draft", "published"]);

type ArticleRow = {
  id: string;
  title: string;
  slug: string;
  status: string;
  published_at: string | null;
  thumbnail: string | null;
  content: string;
};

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

// Pastikan slug unik di tabel articles (kecuali id yang sedang diedit).
async function ensureUniqueSlug(supabase: NonNullable<ReturnType<typeof createSupabaseServerClient>>, base: string, excludeId?: string): Promise<string> {
  let candidate = base || "artikel";
  let suffix = 1;
  for (;;) {
    let query = supabase.schema("expoweb").from("articles").select("id").eq("slug", candidate).limit(1);
    if (excludeId) query = query.neq("id", excludeId);
    const { data } = await query;
    if (!data || data.length === 0) return candidate;
    suffix += 1;
    candidate = `${base}-${suffix}`;
  }
}

// GET: daftar artikel untuk tabel admin.
export async function GET() {
  if (!(await isAdminAuthenticated())) return Response.json({ error: "Sesi admin tidak valid." }, { status: 401 });
  const supabase = createSupabaseServerClient();
  if (!supabase) return Response.json({ error: "Database belum dikonfigurasi." }, { status: 503 });

  const { data, error } = await supabase
    .schema("expoweb").from("articles")
    .select("id, title, slug, status, published_at, thumbnail, content")
    .order("created_at", { ascending: false });
  if (error) return Response.json({ error: "Gagal membaca artikel." }, { status: 502 });

  return Response.json({ articles: (data as ArticleRow[]) ?? [] }, { headers: { "Cache-Control": "no-store" } });
}

// POST: buat artikel baru.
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

  const title = String(body.title ?? "").trim();
  if (!title || title.length > 200) return Response.json({ error: "Judul wajib diisi (maks 200 karakter)." }, { status: 400 });

  const status = String(body.status ?? "draft");
  if (!STATUSES.has(status)) return Response.json({ error: "Status tidak valid." }, { status: 400 });

  const rawSlug = String(body.slug ?? "").trim();
  const baseSlug = slugify(rawSlug || title);
  const slug = await ensureUniqueSlug(supabase, baseSlug);

  const content = String(body.content ?? "");
  const thumbnail = String(body.thumbnail ?? "").trim() || null;
  if (!thumbnail) return Response.json({ error: "Thumbnail wajib diisi (unggah gambar)." }, { status: 400 });
  const publishedAt = String(body.published_at ?? "").trim() || null;

  const now = new Date().toISOString();
  const { data, error } = await supabase
    .schema("expoweb").from("articles")
    .insert({
      id: crypto.randomUUID(),
      title,
      slug,
      content,
      thumbnail,
      status,
      published_at: publishedAt,
      created_at: now,
      updated_at: now,
    })
    .select("id, title, slug, status, published_at, thumbnail")
    .single();
  if (error) return Response.json({ error: "Gagal menyimpan artikel: " + error.message }, { status: 500 });

  await writeAudit({ action: "create", entity: "articles", entityId: data.id, summary: data.title, request });
  return Response.json({ ok: true, article: data }, { status: 201 });
}
