import { createSupabaseServerClient } from "@/app/lib/supabase-server";
import { isLocked, LOCK_MESSAGE } from "@/app/lib/feature-locks";

// Bucket private untuk pas foto peserta tryout (sudah ada di Supabase).
const PHOTO_BUCKET = "tryout-photos";

function jsonError(error: string, status: number) {
  return Response.json({ error }, { status });
}

export async function POST(request: Request) {
  if (await isLocked("daftar_tryout")) return jsonError(LOCK_MESSAGE, 423);
  const supabase = createSupabaseServerClient();
  if (!supabase) return jsonError("Koneksi Supabase belum dikonfigurasi.", 500);

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return jsonError("Data formulir tidak dapat dibaca.", 400);
  }

  const field = (name: string) => String(formData.get(name) || "").trim();
  const nis = field("nis");
  const nama = field("nama");
  const kelas = field("kelas");
  const wa = field("wa");
  const photoValue = formData.get("pas_foto");
  const photo = photoValue instanceof File && photoValue.size > 0 ? photoValue : null;

  if (!nis || !nama || !kelas || !wa) {
    return jsonError("Lengkapi semua data wajib sebelum mengirim.", 400);
  }
  if (!/^\d{1,30}$/.test(nis)) {
    return jsonError("NIS harus berupa angka dengan maksimal 30 digit.", 400);
  }
  if (nama.length > 120 || kelas.length > 40 || wa.length > 25) {
    return jsonError("Ada data yang melebihi batas panjang yang diizinkan.", 400);
  }
  if (!/[0-9]{6,}/.test(wa.replace(/[^0-9]/g, ""))) {
    return jsonError("Nomor WhatsApp tidak valid.", 400);
  }
  if (photo && (!/^image\/(jpeg|png|webp)$/.test(photo.type) || photo.size > 5 * 1024 * 1024)) {
    return jsonError("Pas foto harus berupa JPG, PNG, atau WebP dengan ukuran maksimal 5 MB.", 400);
  }

  let uploadedPath: string | null = null;
  if (photo) {
    const extension = photo.type === "image/jpeg" ? "jpg" : photo.type === "image/png" ? "png" : "webp";
    uploadedPath = `${nis}/${crypto.randomUUID()}.${extension}`;
    const { error: uploadError } = await supabase.storage
      .from(PHOTO_BUCKET)
      .upload(uploadedPath, photo, { upsert: false, contentType: photo.type });
    if (uploadError) {
      return jsonError("Pas foto gagal diunggah. Silakan coba lagi.", 502);
    }
  }

  const { error } = await supabase
    .schema("expoweb")
    .from("peserta_to")
    .insert({
      nis: Number(nis),
      nama,
      kelas,
      wa,
      pas_foto: uploadedPath,
    });

  if (error) {
    if (uploadedPath) {
      await supabase.storage.from(PHOTO_BUCKET).remove([uploadedPath]);
    }
    if (error.code === "23505") {
      return jsonError("NIS ini sudah terdaftar sebagai peserta try out.", 409);
    }
    if (error.code === "23503") {
      return jsonError("Kelas tidak valid.", 400);
    }
    if (error.code === "42501") {
      return jsonError("Belum ada izin akses ke data peserta. Hubungi panitia.", 503);
    }
    return jsonError("Terjadi kendala saat menyimpan data.", 500);
  }

  return Response.json({ ok: true });
}
