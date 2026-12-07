import { isAdminAuthenticated, isSameOriginRequest } from "@/app/lib/require-admin";
import { createSupabaseServerClient } from "@/app/lib/supabase-server";
import { writeAudit } from "@/app/lib/audit";
import * as XLSX from "xlsx";

const MAX_BYTES = 5 * 1024 * 1024;
const MAX_ROWS = 5000;

type BarisError = { row: number; nis: string; pesan: string };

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
    nama: header.indexOf("nama"),
    kelas: header.indexOf("kelas"),
    kons: header.indexOf("kelas_konsentrasi"),
  };
  if (col.nis === -1 || col.kelas === -1) {
    return Response.json({ error: "Header wajib 'nis' dan 'kelas' tidak ditemukan." }, { status: 400 });
  }

  const body = aoa.slice(1);
  if (body.length > MAX_ROWS) return Response.json({ error: `Terlalu banyak baris (maks ${MAX_ROWS}).` }, { status: 413 });

  // Data acuan untuk validasi.
  const [{ data: kelasRows, error: kelasErr }, { data: konsRows, error: konsErr }, { data: existingRows }] = await Promise.all([
    supabase.schema("expoweb").from("kelas").select("kelas"),
    supabase.schema("expoweb").from("kelas_konsentrasi").select("id_konsentrasi, nama_kelas"),
    supabase.schema("expoweb").from("siswa").select("nis"),
  ]);
  if (kelasErr || konsErr) return Response.json({ error: "Gagal membaca data acuan (kelas/konsentrasi)." }, { status: 502 });

  const validKelas = new Set((kelasRows as { kelas: string }[] ?? []).map((r) => String(r.kelas)));
  const nameToId = new Map<string, string>((konsRows as { id_konsentrasi: string; nama_kelas: string }[] ?? []).map((r) => [String(r.nama_kelas).trim().toLowerCase(), r.id_konsentrasi]));
  const existingNis = new Set<number>((existingRows as { nis: number }[] ?? []).map((r) => Number(r.nis)));

  const errors: BarisError[] = [];
  const duplicates: BarisError[] = [];
  const seenNis = new Map<number, number>();
  const upserts: { nis: number; nama: string; kelas: string; id_konsentrasi: string | null }[] = [];
  let inserted = 0;
  let updated = 0;

  body.forEach((cells, i) => {
    const rowNum = i + 2;
    const get = (index: number) => (index >= 0 ? String(cells[index] ?? "").trim() : "");
    const nisRaw = get(col.nis);
    if (!nisRaw) return; // baris tanpa NIS → dilewati diam-diam
    if (!/^\d{1,30}$/.test(nisRaw)) {
      errors.push({ row: rowNum, nis: nisRaw, pesan: "NIS harus angka (maks 30 digit)." });
      return;
    }
    const nis = Number(nisRaw);
    const nama = get(col.nama);
    const kelas = get(col.kelas);
    const konsRaw = get(col.kons);

    if (!nama) { errors.push({ row: rowNum, nis: nisRaw, pesan: "Kolom 'nama' kosong." }); return; }
    if (!validKelas.has(kelas)) { errors.push({ row: rowNum, nis: nisRaw, pesan: `Kelas '${kelas}' tidak dikenal (pakai format 'XII-F1').` }); return; }

    let idKonsentrasi: string | null = null;
    if (konsRaw) {
      const mapped = nameToId.get(konsRaw.toLowerCase());
      if (!mapped) { errors.push({ row: rowNum, nis: nisRaw, pesan: `Kelas konsentrasi '${konsRaw}' tidak dikenal.` }); return; }
      idKonsentrasi = mapped;
    }

    if (seenNis.has(nis)) {
      duplicates.push({ row: rowNum, nis: nisRaw, pesan: `NIS ganda (sudah dipakai di baris ${seenNis.get(nis)}), baris ini dilewati.` });
      return;
    }
    seenNis.set(nis, rowNum);

    if (existingNis.has(nis)) updated += 1; else inserted += 1;
    upserts.push({ nis, nama, kelas, id_konsentrasi: idKonsentrasi });
  });

  if (upserts.length > 0) {
    const { error } = await supabase.schema("expoweb").from("siswa").upsert(upserts, { onConflict: "nis" });
    if (error) {
      return Response.json({ error: "Gagal menyimpan ke database: " + error.message, errors: errors.slice(0, 50) }, { status: 500 });
    }
  }

  await writeAudit({ action: "import", entity: "pembagian", summary: `insert ${inserted}, update ${updated}, skip ${errors.length}, dup ${duplicates.length}`, request });

  return Response.json({
    ok: true,
    inserted,
    updated,
    skipped: errors.length,
    duplicates: duplicates.length,
    errors: errors.slice(0, 100),
    duplicateDetails: duplicates.slice(0, 100),
  });
}
