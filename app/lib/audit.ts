import "server-only";
import { createSupabaseServerClient } from "./supabase-server";
import { hashRateLimitKey } from "./admin-session";

export type AuditInput = {
  action: string; // login | login_failed | create | update | delete | import | upload | remove
  entity: string; // auth | articles | program | pemateri | univ | lembaga | pembagian | tryout | media
  entityId?: string | number | null;
  summary?: string | null;
  request?: Request;
};

function clientIp(request?: Request): string {
  if (!request) return "";
  const real = request.headers.get("x-real-ip");
  if (real) return real;
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded ? forwarded.split(",")[0]?.trim() ?? "" : "";
}

// Pencatatan best-effort: TIDAK pernah melempar, supaya aksi utama tetap sukses
// walau tabel audit belum ada / belum di-grant.
export async function writeAudit(input: AuditInput): Promise<void> {
  try {
    const supabase = createSupabaseServerClient();
    if (!supabase) return;
    const ip = clientIp(input.request);
    await supabase.schema("expoweb").from("admin_audit_log").insert({
      actor: process.env.ADMIN_USERNAME ?? "admin",
      action: input.action,
      entity: input.entity,
      entity_id: input.entityId != null ? String(input.entityId) : null,
      summary: input.summary ?? null,
      ip_hash: ip ? hashRateLimitKey(ip) : null,
    });
  } catch {
    // sengaja diabaikan
  }
}
