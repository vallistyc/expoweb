import { isAdminAuthenticated, isSameOriginRequest } from "@/app/lib/require-admin";
import { createSupabaseServerClient } from "@/app/lib/supabase-server";
import { writeAudit } from "@/app/lib/audit";

// Hanya bucket PUBLIK untuk konten (tanpa bucket private berisi PII siswa).
const IMAGE_MIME = ["image/jpeg", "image/png", "image/webp"];
const ALLOWED: Record<string, { folder?: string; mime: string[] }> = {
  news: { mime: IMAGE_MIME },
  pemateri: { mime: IMAGE_MIME },
  "univ-logo": { mime: [...IMAGE_MIME, "image/svg+xml"] },
  lembaga: { mime: IMAGE_MIME },
  Program: { folder: "Thumbnail", mime: IMAGE_MIME },
};
const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/svg+xml": "svg" };
const MAX_BYTES = 5 * 1024 * 1024;

function defaultPrefix(bucket: string): string {
  return ALLOWED[bucket]?.folder ? `${ALLOWED[bucket]!.folder}/` : "";
}

function safePath(bucket: string, path: string): boolean {
  return !!ALLOWED[bucket] && !!path && !path.includes("..") && !path.startsWith("/");
}

// POST: upload gambar ke bucket publik yang diizinkan → kembalikan URL.
export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) return Response.json({ error: "Sesi admin tidak valid." }, { status: 401 });
  if (!isSameOriginRequest(request)) return Response.json({ error: "Permintaan tidak berasal dari situs ini." }, { status: 403 });
  const supabase = createSupabaseServerClient();
  if (!supabase) return Response.json({ error: "Database belum dikonfigurasi." }, { status: 503 });

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return Response.json({ error: "Data tidak dapat dibaca." }, { status: 400 });
  }

  const bucket = String(formData.get("bucket") || "").trim();
  const conf = ALLOWED[bucket];
  if (!conf) return Response.json({ error: "Bucket tidak diizinkan." }, { status: 400 });

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return Response.json({ error: "File belum dipilih." }, { status: 400 });
  if (file.size > MAX_BYTES) return Response.json({ error: "File terlalu besar (maks 5 MB)." }, { status: 413 });
  if (!conf.mime.includes(file.type)) return Response.json({ error: `Tipe file tidak diizinkan (${file.type}).` }, { status: 400 });

  const ext = EXT[file.type] ?? "jpg";
  const path = `${conf.folder ? `${conf.folder}/` : ""}${crypto.randomUUID()}.${ext}`;

  const { error } = await supabase.storage.from(bucket).upload(path, file, { upsert: false, contentType: file.type });
  if (error) return Response.json({ error: "Gagal mengunggah: " + error.message }, { status: 502 });

  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  await writeAudit({ action: "upload", entity: "media", entityId: `${bucket}/${path}`, summary: `Upload ke ${bucket}`, request });
  return Response.json({ ok: true, url: data.publicUrl, path });
}

// GET: daftar file di bucket (?bucket=&prefix=&search=).
export async function GET(request: Request) {
  if (!(await isAdminAuthenticated())) return Response.json({ error: "Sesi admin tidak valid." }, { status: 401 });
  const supabase = createSupabaseServerClient();
  if (!supabase) return Response.json({ error: "Database belum dikonfigurasi." }, { status: 503 });

  const url = new URL(request.url);
  const bucket = url.searchParams.get("bucket") || "";
  if (!ALLOWED[bucket]) return Response.json({ error: "Bucket tidak diizinkan." }, { status: 400 });

  const prefix = url.searchParams.get("prefix") ?? defaultPrefix(bucket);
  const search = (url.searchParams.get("search") || "").trim().toLowerCase();

  const { data, error } = await supabase.storage
    .from(bucket)
    .list(prefix, { limit: 500, sortBy: { column: "name", order: "asc" } });
  if (error) return Response.json({ error: "Gagal membaca daftar file: " + error.message }, { status: 502 });

  const files = (data ?? [])
    .filter((f) => f.id != null) // hanya file, lewati folder
    .map((f) => {
      const path = `${prefix}${f.name}`;
      const { data: pub } = supabase.storage.from(bucket).getPublicUrl(path);
      return {
        path,
        name: f.name,
        url: pub.publicUrl,
        size: (f.metadata as { size?: number } | null)?.size ?? null,
        mime: (f.metadata as { mimetype?: string } | null)?.mimetype ?? null,
        updated: f.updated_at ?? null,
      };
    })
    .filter((f) => !search || f.name.toLowerCase().includes(search));

  return Response.json({ bucket, prefix, files }, { headers: { "Cache-Control": "no-store" } });
}

// DELETE: hapus satu file ({bucket, path}) dari bucket publik yang diizinkan.
export async function DELETE(request: Request) {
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

  const bucket = String(body.bucket ?? "").trim();
  const path = String(body.path ?? "");
  if (!safePath(bucket, path)) return Response.json({ error: "Lokasi file tidak valid." }, { status: 400 });

  const { error } = await supabase.storage.from(bucket).remove([path]);
  if (error) return Response.json({ error: "Gagal menghapus: " + error.message }, { status: 502 });

  await writeAudit({ action: "remove", entity: "media", entityId: `${bucket}/${path}`, summary: `Hapus dari ${bucket}`, request });
  return Response.json({ ok: true });
}
