import { isAdminAuthenticated, isSameOriginRequest } from "@/app/lib/require-admin";
import { createSupabaseServerClient } from "@/app/lib/supabase-server";
import { writeAudit } from "@/app/lib/audit";

type Faq = {
  id: string;
  question: string;
  answer: string;
  urutan: number;
  aktif: boolean;
};

const SELECT = "id, question, answer, urutan, aktif";

export async function GET() {
  if (!(await isAdminAuthenticated())) return Response.json({ error: "Sesi admin tidak valid." }, { status: 401 });
  const supabase = createSupabaseServerClient();
  if (!supabase) return Response.json({ error: "Database belum dikonfigurasi." }, { status: 503 });

  const { data, error } = await supabase
    .schema("expoweb").from("faq")
    .select(SELECT)
    .order("urutan", { ascending: true });
  if (error) return Response.json({ error: "Gagal membaca FAQ." }, { status: 502 });

  return Response.json({ faq: (data as Faq[]) ?? [] }, { headers: { "Cache-Control": "no-store" } });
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

  const question = String(body.question ?? "").trim();
  const answer = String(body.answer ?? "").trim();
  if (!question || question.length > 240) return Response.json({ error: "Pertanyaan wajib diisi (maks 240 karakter)." }, { status: 400 });
  if (!answer || answer.length > 4000) return Response.json({ error: "Jawaban wajib diisi (maks 4000 karakter)." }, { status: 400 });
  const aktif = body.aktif === undefined ? true : Boolean(body.aktif);
  const urutan = Number.isFinite(Number(body.urutan)) ? Number(body.urutan) : 0;

  const { data, error } = await supabase
    .schema("expoweb").from("faq")
    .insert({ id: crypto.randomUUID(), question, answer, aktif, urutan })
    .select(SELECT)
    .single();
  if (error) return Response.json({ error: "Gagal menyimpan FAQ: " + error.message }, { status: 500 });

  await writeAudit({ action: "create", entity: "faq", entityId: data.id, summary: question, request });
  return Response.json({ ok: true, faq: data }, { status: 201 });
}
