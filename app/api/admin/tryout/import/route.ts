import { isAdminAuthenticated, isSameOriginRequest } from "@/app/lib/require-admin";
import { createSupabaseServerClient } from "@/app/lib/supabase-server";
import { writeAudit } from "@/app/lib/audit";
import * as XLSX from "xlsx";

const MAX_BYTES = 5 * 1024 * 1024;
const MAX_ROWS = 5000;

type BarisError = { row: number; nis: string; pesan: string };

// Import .xlsx untuk mengisi `nilai` dan `sertif` (link PDF dari vendor) per peserta.
// Hanya baris dengan NIS yang SUDAH terdaftar sebagai peserta yang di-update.
// Sel kosong = tidak mengubah kolom tersebut. Kolom lain (nama/kelas/wa) diabaikan.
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
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return Response.json({ error: "File Excel belum dipilih." }, { status: 400 });
  if (file.size > MAX_BYTES) return Response.json({ error: "File terlalu besar (maks 5 MB)." }, { status: 413 });

  let workbook: XLSX.WorkBook;
  try {
    workbook = XLSX.read(await file.arrayBuffer(), { type: "array" });
  } catch {
    return Response.json({ error: "File bukan Excel (.xlsx) yang valid." }, { status: 400 });
  }
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) return Response.json({ error: "File tidak memiliki sheet." }, { status: 400 });

  const aoa = XLSX.utils.sheet_to_json<unknown[]>(workbook.Sheets[sheetName], { header: 1, defval: "", blankrows: false });
  if (aoa.length < 2) return Response.json({ error: "File kosong (butuh baris header + minimal 1 data)." }, { status: 400 });

  const header = aoa[0].map((h) => String(h).trim().toLowerCase());
  const col = {
    nis: header.indexOf("nis"),
    nilai: header.indexOf("nilai"),
    sertif: header.indexOf("sertif"),
  };
  if (col.nis === -1) return Response.json({ error: "Header wajib 'nis' tidak ditemukan." }, { status: 400 });
  if (col.nilai === -1 && col.sertif === -1) {
    return Response.json({ error: "Tidak ada kolom yang bisa diisi ('nilai' / 'sertif')." }, { status: 400 });
  }

  const body = aoa.slice(1);
  if (body.length > MAX_ROWS) return Response.json({ error: `Terlalu banyak baris (maks ${MAX_ROWS}).` }, { status: 413 });

  // NIS peserta yang sudah terdaftar.
  const existingNis = new Set<number>();
  let from = 0;
  for (;;) {
    const { data, error } = await supabase.schema("expoweb").from("peserta_to").select("nis").range(from, from + 1000 - 1);
    if (error) return Response.json({ error: "Gagal membaca data peserta." }, { status: 502 });
    const batch = (data as { nis: number }[]) ?? [];
    if (batch.length === 0) break;
    for (const r of batch) existingNis.add(Number(r.nis));
    if (batch.length < 1000) break;
    from += 1000;
  }

  const errors: BarisError[] = [];
  const duplicates: BarisError[] = [];
  const seenNis = new Map<number, number>();
  let updated = 0;

  for (let i = 0; i < body.length; i += 1) {
    const cells = body[i];
    const rowNum = i + 2;
    const get = (index: number) => (index >= 0 ? String(cells[index] ?? "").trim() : "");
    const nisRaw = get(col.nis);
    if (!nisRaw) continue;
    if (!/^\d{1,30}$/.test(nisRaw)) {
      errors.push({ row: rowNum, nis: nisRaw, pesan: "NIS harus angka (maks 30 digit)." });
      continue;
    }
    const nis = Number(nisRaw);
    if (seenNis.has(nis)) {
      duplicates.push({ row: rowNum, nis: nisRaw, pesan: `NIS ganda (sudah di baris ${seenNis.get(nis)}), baris ini dilewati.` });
      continue;
    }
    seenNis.set(nis, rowNum);

    if (!existingNis.has(nis)) {
      errors.push({ row: rowNum, nis: nisRaw, pesan: "Peserta dengan NIS ini belum terdaftar." });
      continue;
    }

    const update: Record<string, number | string | null> = {};
    let invalid = false;

    if (col.nilai >= 0) {
      const v = get(col.nilai);
      if (v !== "") {
        const n = Number(v);
        if (!Number.isInteger(n) || n < 0) {
          errors.push({ row: rowNum, nis: nisRaw, pesan: `Nilai '${v}' bukan bilangan bulat ≥ 0.` });
          invalid = true;
        } else {
          update.nilai = n;
        }
      }
    }
    if (!invalid && col.sertif >= 0) {
      const s = get(col.sertif);
      if (s !== "") update.sertif = s;
    }
    if (invalid) continue;

    if (Object.keys(update).length === 0) continue; // tidak ada yang diisi → lewati

    const { error } = await supabase.schema("expoweb").from("peserta_to").update(update).eq("nis", nis);
    if (error) {
      errors.push({ row: rowNum, nis: nisRaw, pesan: "Gagal menyimpan: " + error.message });
      continue;
    }
    updated += 1;
  }

  await writeAudit({ action: "import", entity: "tryout", summary: `update ${updated}, skip ${errors.length}, dup ${duplicates.length}`, request });

  return Response.json({
    ok: true,
    updated,
    skipped: errors.length,
    duplicates: duplicates.length,
    errors: errors.slice(0, 100),
    duplicateDetails: duplicates.slice(0, 100),
  });
}
