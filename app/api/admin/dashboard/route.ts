import { isAdminAuthenticated } from "@/app/lib/require-admin";
import { createSupabaseServerClient } from "@/app/lib/supabase-server";
import { getFeatureLocks, FEATURE_KEYS } from "@/app/lib/feature-locks";

type Count = number | null;

async function countTable(
  supabase: NonNullable<ReturnType<typeof createSupabaseServerClient>>,
  schema: "public" | "expoweb",
  table: string,
  filters: { col: string; val: string | boolean }[] = [],
): Promise<Count> {
  let query = supabase.schema(schema).from(table).select("*", { count: "exact", head: true });
  for (const f of filters) query = query.eq(f.col, f.val);
  const { count, error } = await query;
  return error ? null : count ?? 0;
}

export async function GET() {
  if (!(await isAdminAuthenticated())) return Response.json({ error: "Sesi admin tidak valid." }, { status: 401 });
  const supabase = createSupabaseServerClient();
  if (!supabase) return Response.json({ error: "Database belum dikonfigurasi." }, { status: 503 });

  const [
    pemetaan, tryout,
    artTotal, artPub, artDraft,
    program, pemateri,
    univTotal, univPtn, univPts,
    lembTotal, lembAktif, lembNonaktif,
  ] = await Promise.all([
    countTable(supabase, "public", "pemetaan_rumpun_ilmu"),
    countTable(supabase, "expoweb", "peserta_to"),
    countTable(supabase, "expoweb", "articles"),
    countTable(supabase, "expoweb", "articles", [{ col: "status", val: "published" }]),
    countTable(supabase, "expoweb", "articles", [{ col: "status", val: "draft" }]),
    countTable(supabase, "expoweb", "program"),
    countTable(supabase, "expoweb", "pemateri"),
    countTable(supabase, "expoweb", "univ"),
    countTable(supabase, "expoweb", "univ", [{ col: "jenis", val: "ptn" }]),
    countTable(supabase, "expoweb", "univ", [{ col: "jenis", val: "pts" }]),
    countTable(supabase, "expoweb", "lembaga"),
    countTable(supabase, "expoweb", "lembaga", [{ col: "aktif", val: true }]),
    countTable(supabase, "expoweb", "lembaga", [{ col: "aktif", val: false }]),
  ]);

  // Status fitur (best-effort).
  const locks = await getFeatureLocks();
  const lockedKeys = FEATURE_KEYS.filter((k) => locks[k]);

  // Aktivitas terakhir (best-effort; tabel audit bisa belum ada).
  let aktivitas: { action: string; entity: string; entity_id: string | null; summary: string | null; created_at: string }[] = [];
  try {
    const { data } = await supabase
      .schema("expoweb").from("admin_audit_log")
      .select("action, entity, entity_id, summary, created_at")
      .order("created_at", { ascending: false })
      .limit(8);
    aktivitas = data ?? [];
  } catch {
    aktivitas = [];
  }

  return Response.json(
    {
      counts: {
        pemetaan, tryout,
        articles: { total: artTotal, published: artPub, draft: artDraft },
        program, pemateri,
        univ: { total: univTotal, ptn: univPtn, pts: univPts },
        lembaga: { total: lembTotal, aktif: lembAktif, nonaktif: lembNonaktif },
      },
      fitur: { locked: lockedKeys, lockedCount: lockedKeys.length },
      aktivitas,
      generatedAt: new Date().toISOString(),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
