// Verifier token sesi admin yang EDGE-SAFE (dipakai middleware.ts).
// Sengaja TIDAK mengimpor node:crypto / server-only (tidak tersedia di Edge runtime).
// Format token identik dengan app/lib/admin-session.ts:
//   `${base64url("admin:"+expiresAtMs)}.${base64url(HMAC_SHA256(secret, payload))}`
// NOTE: ADMIN_SESSION_COOKIE diduplikasi dari admin-session.ts agar modul ini tetap
// edge-safe. Kalau nama cookie berubah, ubah di KEDUA tempat.

export const ADMIN_SESSION_COOKIE = "excamp_admin_session";

const encoder = new TextEncoder();

function base64urlToBytes(input: string): Uint8Array {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  const pad = normalized.length % 4 === 0 ? "" : "=".repeat(4 - (normalized.length % 4));
  const binary = atob(normalized + pad);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function bytesToBase64url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function verifyAdminTokenEdge(token: string | undefined | null): Promise<boolean> {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || !token) return false;

  const [payload, signature, ...extra] = token.split(".");
  if (!payload || !signature || extra.length > 0) return false;

  try {
    const key = await crypto.subtle.importKey(
      "raw",
      encoder.encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"],
    );
    const sigBytes = new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(payload)));
    const expected = bytesToBase64url(sigBytes);

    // Perbandingan konstan-waktu sederhana.
    if (expected.length !== signature.length) return false;
    let diff = 0;
    for (let i = 0; i < expected.length; i += 1) diff |= expected.charCodeAt(i) ^ signature.charCodeAt(i);
    if (diff !== 0) return false;

    const decoded = new TextDecoder().decode(base64urlToBytes(payload));
    const separator = decoded.indexOf(":");
    if (separator === -1) return false;
    const user = decoded.slice(0, separator);
    const expiresAt = Number(decoded.slice(separator + 1));
    return user === "admin" && Number.isFinite(expiresAt) && expiresAt > Date.now();
  } catch {
    return false;
  }
}
