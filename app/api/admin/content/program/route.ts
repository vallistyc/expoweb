import { isAdminAuthenticated, isSameOriginRequest } from "@/app/lib/require-admin";
import { createSupabaseServerClient } from "@/app/lib/supabase-server";
import { writeAudit } from "@/app/lib/audit";

const PILAR = new Set(["Pilar Kuliah", "Pilar Bisnis", "Pilar Kerja"]);

type ProgramRow = {
  id: string;
  nama: string;
  slug: string;
  pilar: string;
  tanggal: string | null;
  waktu: string | null;
  lokasi: string;
  peserta: string;
  thumbnail: string | null;
  urutan: number;
  deskripsi: string;
  tujuan: string;
  manfaat: string;
};

function slugify(input: string): string {
  return input.toLowerCase().normalize("NFKD").replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-").replace(/-+/g, "-").slice(0, 80);
}

async function ensureUniqueSlug(supabase: NonNullable<ReturnType<typeof createSupabaseServerClient>>, base: string, excludeId?: string): Promise<string> {
  let candidate = base || "program";
  let suffix = 1;
  for (;;) {
    let query = supabase.schema("expoweb").from("program").select("id").eq("slug", candidate).limit(1);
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
    .schema("expoweb").from("program")
    .select("id, nama, slug, pilar, tanggal, waktu, lokasi, peserta, thumbnail, urutan, deskripsi, tujuan, manfaat")
    .order("urutan", { ascending: true });
  if (error) return Response.json({ error: "Gagal membaca program." }, { status: 502 });

  return Response.json({ programs: (data as ProgramRow[]) ?? [] }, { headers: { "Cache-Control": "no-store" } });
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

  const nama = String(body.nama ?? "").trim();
  if (!nama || nama.length > 120) return Response.json({ error: "Nama program wajib diisi (maks 120 karakter)." }, { status: 400 });

  const pilar = String(body.pilar ?? "").trim();
  if (!PILAR.has(pilar)) return Response.json({ error: "Pilar tidak valid." }, { status: 400 });

  const thumbnail = String(body.thumbnail ?? "").trim();
  if (!thumbnail) return Response.json({ error: "Thumbnail wajib diisi (unggah gambar)." }, { status: 400 });

  const tanggal = String(body.tanggal ?? "").trim() || null;
  const waktu = String(body.waktu ?? "").trim() || null;
  const lokasi = String(body.lokasi ?? "").trim();
  const peserta = String(body.peserta ?? "").trim() || "semua";
  const deskripsi = String(body.deskripsi ?? "");
  const tujuan = String(body.tujuan ?? "");
  const manfaat = String(body.manfaat ?? "");
  const urutan = Number.isFinite(Number(body.urutan)) ? Number(body.urutan) : 0;

  const baseSlug = slugify(String(body.slug ?? "").trim() || nama);
  const slug = await ensureUniqueSlug(supabase, baseSlug);

  const { data, error } = await supabase
    .schema("expoweb").from("program")
    .insert({ id: crypto.randomUUID(), nama, slug, pilar, thumbnail, tanggal, waktu, lokasi, peserta, deskripsi, tujuan, manfaat, urutan })
    .select("id, nama, slug, pilar, tanggal, waktu, lokasi, peserta, thumbnail, urutan, deskripsi, tujuan, manfaat")
    .single();
  if (error) return Response.json({ error: "Gagal menyimpan program: " + error.message }, { status: 500 });

  await writeAudit({ action: "create", entity: "program", entityId: data.id, summary: data.nama, request });
  return Response.json({ ok: true, program: data }, { status: 201 });
}
