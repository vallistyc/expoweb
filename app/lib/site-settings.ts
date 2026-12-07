import "server-only";
import { createSupabaseServerClient } from "./supabase-server";

// Pembaca/penulis pengaturan situs sederhana (key/value) di schema expoweb.
// Butuh tabel expoweb.site_settings (lihat migrasi). Gagal-baca → null.
export async function getSetting(key: string): Promise<string | null> {
  const supabase = createSupabaseServerClient();
  if (!supabase) return null;
  const { data } = await supabase
    .schema("expoweb")
    .from("site_settings")
    .select("value")
    .eq("key", key)
    .maybeSingle<{ value: string | null }>();
  return data?.value ?? null;
}

export async function setSetting(key: string, value: string): Promise<{ ok: boolean; error?: string }> {
  const supabase = createSupabaseServerClient();
  if (!supabase) return { ok: false, error: "Database belum dikonfigurasi." };
  const { error } = await supabase
    .schema("expoweb")
    .from("site_settings")
    .upsert({ key, value, updated_at: new Date().toISOString() }, { onConflict: "key" });
  return error ? { ok: false, error: error.message } : { ok: true };
}
