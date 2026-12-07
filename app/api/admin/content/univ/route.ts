import { isAdminAuthenticated, isSameOriginRequest } from "@/app/lib/require-admin";
import { createSupabaseServerClient } from "@/app/lib/supabase-server";
import { writeAudit } from "@/app/lib/audit";

const JENIS = new Set(["ptn", "pts"]);

type Univ = { id: string; nama_kampus: string; logo: string | null; jenis: string };

function slugify(input: string): string {
  return input.toLowerCase().normalize("NFKD").replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-").replace(/-+/g, "-").slice(0, 60);
}

async function ensureUniqueSlug(supabase: NonNullable<ReturnType<typeof createSupabaseServerClient>>, base: string, excludeId?: string): Promise<string> {
  let candidate = base || "kampus";
  let suffix = 1;
  for (;;) {
    let query = supabase.schema("expoweb").from("univ").select("id").eq("id", candidate).limit(1);
    if (excludeId) query = query.neq("id", excludeId);
    const { data } = await query;
    if (!data || data.length === 0) return candidate;
    suffix += 1;
    candidate = `${base}-${suffix}`;
  }
}

export async function GET() {
  if (!(await isAdminAuthenticated())) return Response.json({ error: "Sesi admin tidak valid." }, { status: 401 });
  const supabase = createSupabaseServerClient();
  if (!supabase) return Response.json({ error: "Database belum dikonfigurasi." }, { status: 503 });

  const { data, error } = await supabase
    .schema("expoweb").from("univ")
    .select("id, nama_kampus, logo, jenis")
    .order("nama_kampus", { ascending: true });
  if (error) return Response.json({ error: "Gagal membaca universitas." }, { status: 502 });

  return Response.json({ univ: (data as Univ[]) ?? [] }, { headers: { "Cache-Control": "no-store" } });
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

  const nama_kampus = String(body.nama_kampus ?? "").trim();
  if (!nama_kampus || nama_kampus.length > 160) return Response.json({ error: "Nama kampus wajib diisi (maks 160 karakter)." }, { status: 400 });
  const jenis = String(body.jenis ?? "").trim().toLowerCase();
  if (!JENIS.has(jenis)) return Response.json({ error: "Jenis harus PTN atau PTS." }, { status: 400 });
  const logo = String(body.logo ?? "").trim();

  const baseSlug = slugify(String(body.id ?? "").trim() || nama_kampus);
  const id = await ensureUniqueSlug(supabase, baseSlug);

  const { data, error } = await supabase
    .schema("expoweb").from("univ")
    .insert({ id, nama_kampus, logo, jenis })
    .select("id, nama_kampus, logo, jenis")
    .single();
  if (error) return Response.json({ error: "Gagal menyimpan universitas: " + error.message }, { status: 500 });

  await writeAudit({ action: "create", entity: "univ", entityId: data.id, summary: data.nama_kampus, request });
  return Response.json({ ok: true, univ: data }, { status: 201 });
}
