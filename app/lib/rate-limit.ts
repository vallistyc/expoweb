import "server-only";

// Pembatas laju best-effort berbasis memori per-instance (token window sederhana).
// Catatan: di lingkungan serverless (mis. Vercel) tiap instance punya memorinya
// sendiri, jadi ini menaikkan biaya brute-force/enumerasi, BUKAN pengganti
// pembatasan terpusat (Upstash/Redis/RPC DB). Sengaja FAIL-OPEN: bila IP tidak
// dapat diketahui, permintaan TIDAK dibatasi supaya tak mengunci pengguna sah.

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();
const MAX_KEYS = 10_000;

/** true = permintaan harus ditolak (melebihi limit). */
export function rateLimited(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();

  // Pembersihan ringan agar memori tak tak-terbatas bila banyak kunci.
  if (buckets.size > MAX_KEYS) {
    for (const [k, v] of buckets) {
      if (now >= v.resetAt) buckets.delete(k);
    }
  }

  const b = buckets.get(key);
  if (!b || now >= b.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return false;
  }
  b.count += 1;
  return b.count > limit;
}

/** Ambil IP klien dari header proxy; null bila tidak ada (fail-open). */
export function clientIpFromHeaders(headers: Headers): string | null {
  const fwd = headers.get("x-forwarded-for");
  const ip = (fwd?.split(",")[0] ?? headers.get("x-real-ip") ?? "").trim();
  return ip || null;
}
