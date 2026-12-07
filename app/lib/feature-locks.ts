import "server-only";
import { createSupabaseServerClient } from "./supabase-server";

export const FEATURE_KEYS = ["cek_konsentrasi", "daftar_konsentrasi", "daftar_tryout", "cek_tryout"] as const;
export type FeatureKey = (typeof FEATURE_KEYS)[number];

// Peta status kunci tiap fitur publik. Gagal-baca (DB/tabel belum ada) => terbuka
// (fail-open) supaya situs tidak rusak sebelum migrasi dijalankan.
export async function getFeatureLocks(): Promise<Record<string, boolean>> {
  const base: Record<string, boolean> = {};
  for (const key of FEATURE_KEYS) base[key] = false;

  const supabase = createSupabaseServerClient();
  if (!supabase) return base;

  const { data } = await supabase.schema("expoweb").from("feature_locks").select("key, locked");
  for (const row of (data as { key: string; locked: boolean }[] | null) ?? []) {
    if (row.key in base) base[row.key] = Boolean(row.locked);
  }
  return base;
}

export async function isLocked(key: FeatureKey): Promise<boolean> {
  const locks = await getFeatureLocks();
  return Boolean(locks[key]);
}

export const LOCK_MESSAGE = "Fitur ini sedang ditutup. Silakan coba lagi nanti.";
