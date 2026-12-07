import { isAdminAuthenticated } from "@/app/lib/require-admin";
import { createSupabaseServerClient } from "@/app/lib/supabase-server";

type Log = { id: string; actor: string | null; action: string; entity: string; entity_id: string | null; summary: string | null; created_at: string };

const ENTITIES = ["auth", "articles", "program", "pemateri", "univ", "lembaga", "pembagian", "tryout", "media"];

export async function GET(request: Request) {
  if (!(await isAdminAuthenticated())) return Response.json({ error: "Sesi admin tidak valid." }, { status: 401 });
  const supabase = createSupabaseServerClient();
  if (!supabase) return Response.json({ error: "Database belum dikonfigurasi." }, { status: 503 });

  const url = new URL(request.url);
  const entity = url.searchParams.get("entity") || "";
  const action = url.searchParams.get("action") || "";
  const q = (url.searchParams.get("q") || "").trim();
  const rawLimit = Number(url.searchParams.get("limit"));
  const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(rawLimit, 1), 500) : 200;

  let query = supabase
    .schema("expoweb").from("admin_audit_log")
    .select("id, actor, action, entity, entity_id, summary, created_at")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (ENTITIES.includes(entity)) query = query.eq("entity", entity);
  if (action) query = query.eq("action", action);
  if (q) query = query.or(`summary.ilike.%${q}%,entity_id.ilike.%${q}%`);

  const { data, error } = await query;
  if (error) return Response.json({ error: "Gagal membaca log: " + error.message }, { status: 502 });

  return Response.json({ logs: (data as Log[]) ?? [] }, { headers: { "Cache-Control": "no-store" } });
}
