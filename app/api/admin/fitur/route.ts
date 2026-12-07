import { isAdminAuthenticated, isSameOriginRequest } from "@/app/lib/require-admin";
import { createSupabaseServerClient } from "@/app/lib/supabase-server";
import { getFeatureLocks, FEATURE_KEYS } from "@/app/lib/feature-locks";
import { writeAudit } from "@/app/lib/audit";

export async function GET() {
  if (!(await isAdminAuthenticated())) return Response.json({ error: "Sesi admin tidak valid." }, { status: 401 });
  const locks = await getFeatureLocks();
  return Response.json({ locks }, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(request: Request) {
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

  const key = String(body.key ?? "");
  if (!(FEATURE_KEYS as readonly string[]).includes(key)) return Response.json({ error: "Kunci fitur tidak dikenal." }, { status: 400 });
  const locked = Boolean(body.locked);

  const { error } = await supabase
    .schema("expoweb")
    .from("feature_locks")
    .upsert({ key, locked, updated_at: new Date().toISOString() }, { onConflict: "key" });
  if (error) return Response.json({ error: "Gagal menyimpan: " + error.message }, { status: 500 });

  await writeAudit({ action: "update", entity: "fitur", entityId: key, summary: `${key} = ${locked ? "TERKUNCI" : "terbuka"}`, request });
  return Response.json({ ok: true, key, locked });
}
