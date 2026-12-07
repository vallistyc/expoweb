"use client";

import { useEffect, useMemo, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";

type SiswaRow = { nis: number; nama: string; kelas: string; kelas_konsentrasi: string | null };

type HasilImport = {
  ok?: boolean;
  inserted?: number;
  updated?: number;
  skipped?: number;
  duplicates?: number;
  errors?: { row: number; nis: string; pesan: string }[];
  duplicateDetails?: { row: number; nis: string; pesan: string }[];
  error?: string;
};

export default function KonsentrasiClient() {
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [message, setMessage] = useState("");
  const [result, setResult] = useState<HasilImport | null>(null);
  const [rows, setRows] = useState<SiswaRow[]>([]);
  const [rowsLoading, setRowsLoading] = useState(true);
  const [rowsError, setRowsError] = useState("");
  const [filterKons, setFilterKons] = useState("all");

  const konsOptions = useMemo(
    () =>
      Array.from(new Set(rows.map((r) => r.kelas_konsentrasi).filter((v): v is string => Boolean(v)))).sort((a, b) =>
        a.localeCompare(b),
      ),
    [rows],
  );
  const hasBelum = useMemo(() => rows.some((r) => !r.kelas_konsentrasi), [rows]);
  const filteredRows = useMemo(
    () =>
      filterKons === "all"
        ? rows
        : filterKons === "none"
          ? rows.filter((r) => !r.kelas_konsentrasi)
          : rows.filter((r) => r.kelas_konsentrasi === filterKons),
    [rows, filterKons],
  );

  async function loadRows() {
    try {
      const response = await fetch("/api/admin/konsentrasi", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) { setRowsError(data.error || "Gagal memuat data siswa."); return; }
      setRowsError("");
      setRows((data.siswa ?? []) as SiswaRow[]);
    } catch {
      setRowsError("Koneksi bermasalah saat memuat data.");
    } finally {
      setRowsLoading(false);
    }
  }

  useEffect(() => { queueMicrotask(loadRows); }, []);

  async function handleExport() {
    setExporting(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/konsentrasi/export", { cache: "no-store" });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        setMessage(data.error || "Gagal membuat file export.");
        return;
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = response.headers.get("content-disposition")?.match(/filename="([^"]+)"/)?.[1] || "penentuan-kelas-konsentrasi.xlsx";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch {
      setMessage("Koneksi bermasalah saat export.");
    } finally {
      setExporting(false);
    }
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    setFile(event.target.files?.[0] ?? null);
    setResult(null);
    setMessage("");
  }

  async function handleImport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) { setMessage("Pilih file Excel terlebih dahulu."); return; }
    setImporting(true);
    setResult(null);
    setMessage("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      const response = await fetch("/api/admin/konsentrasi/import", { method: "POST", body: formData });
      const data = (await response.json()) as HasilImport;
      if (!response.ok) {
        setMessage(data.error || "Import gagal.");
        setResult(data.errors ? data : null);
        return;
      }
      setResult(data);
      loadRows();
    } catch {
      setMessage("Koneksi bermasalah saat import.");
    } finally {
      setImporting(false);
    }
  }

  return (
    <section className="mx-auto mt-6 w-full max-w-5xl px-4 sm:px-6 lg:px-8">
      <div className="border border-[#281311]/15 bg-[#fffcf6] p-6 shadow-xl shadow-[#281311]/5 sm:p-8">
        <p className="mb-2 font-kastemo text-[0.95rem] tracking-[0.12em] text-[#9b5c31] uppercase">Penentuan Kelas Konsentrasi</p>
        <h1 className="font-montserrat text-2xl font-bold sm:text-3xl">Impor lewat spreadsheet</h1>
        <p className="mt-3 max-w-2xl leading-relaxed text-[#655b51]">
          Unduh template berisi daftar siswa, isi kolom <b>kelas_konsentrasi</b> (pakai nama kelas konsentrasi,
          mis. <code>TEKNIK</code>), lalu unggah kembali untuk menetapkan penempatan ke <code>expoweb.siswa</code>.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExport}
            disabled={exporting}
            className="min-h-12 border border-[#281311] bg-[#281311] px-5 py-2 font-montserrat text-sm font-bold text-[#f0c77c] transition-colors hover:bg-[#f0c77c] hover:text-[#281311] disabled:cursor-wait disabled:opacity-60"
          >
            {exporting ? "Membuat file…" : "1. Export template"}
          </button>
        </div>

        <form onSubmit={handleImport} className="mt-8 grid gap-4 border-t border-[#281311]/10 pt-6">
          <label className="grid gap-2 text-sm font-semibold text-[#281311]">
            <span>2. Unggah file yang sudah diisi (.xlsx)</span>
            <input
              type="file"
              accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              onChange={handleFileChange}
              className="min-h-12 w-full border border-[#d7cbbb] bg-white p-2 text-sm file:mr-3 file:border-0 file:bg-[#f4ecdc] file:px-3 file:py-2 file:font-semibold"
            />
          </label>
          <button
            type="submit"
            disabled={importing || !file}
            className="min-h-12 w-full max-w-xs border-0 bg-[#9b5c31] px-5 py-3 font-montserrat font-bold text-white transition-colors hover:bg-[#281311] disabled:cursor-wait disabled:opacity-50"
          >
            {importing ? "Mengimpor…" : "Impor ke sistem"}
          </button>
        </form>

        {message && <p role="alert" className="mt-4 font-semibold text-[#a33126]">{message}</p>}

        {result && (
          <div className="mt-6 border border-[#281311]/10 bg-[#f4ecdc]/60 p-4 text-sm">
            <p className="font-semibold text-[#281311]">
              Hasil: {result.inserted ?? 0} tambah baru · {result.updated ?? 0} diperbarui · {result.skipped ?? 0} error · {result.duplicates ?? 0} data ganda.
            </p>
            {result.errors && result.errors.length > 0 && (
              <ul className="mt-3 max-h-60 list-disc overflow-y-auto pl-5 text-[#a33126]">
                {result.errors.map((e, i) => (
                  <li key={i}>Baris {e.row} (NIS {e.nis}): {e.pesan}</li>
                ))}
              </ul>
            )}
            {result.duplicateDetails && result.duplicateDetails.length > 0 && (
              <div className="mt-3">
                <p className="font-semibold text-[#9b5c31]">Data ganda (hanya baris pertama dipakai, sisanya dilewati):</p>
                <ul className="mt-1 max-h-60 list-disc overflow-y-auto pl-5 text-[#9b5c31]">
                  {result.duplicateDetails.map((d, i) => (
                    <li key={i}>Baris {d.row} (NIS {d.nis}): {d.pesan}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* Tabel data siswa & pembagian kelas konsentrasi */}
        <div className="mt-8 border-t border-[#281311]/10 pt-6">
          <div className="mb-3 flex items-baseline justify-between gap-3">
            <h2 className="font-montserrat text-lg font-bold text-[#281311]">Data Siswa &amp; Pembagian Kelas Konsentrasi</h2>
            <button
              type="button"
              onClick={() => { setRowsLoading(true); loadRows(); }}
              disabled={rowsLoading}
              className="font-montserrat text-sm font-semibold text-[#9b5c31] underline-offset-4 hover:underline disabled:opacity-60"
            >
              {rowsLoading ? "Memuat…" : "Muat ulang"}
            </button>
          </div>

          <label className="mb-3 flex flex-wrap items-center gap-2 text-sm font-semibold text-[#281311]">
            <span>Filter kelas konsentrasi:</span>
            <select
              value={filterKons}
              onChange={(event) => setFilterKons(event.target.value)}
              className="min-h-10 border border-[#d7cbbb] bg-white px-2 py-1 text-sm font-normal text-[#281311] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9b5c31]"
            >
              <option value="all">Semua</option>
              {konsOptions.map((k) => (
                <option key={k} value={k}>{k}</option>
              ))}
              {hasBelum && <option value="none">Belum ditetapkan</option>}
            </select>
          </label>

          {rowsError && <p role="alert" className="mb-3 text-sm font-semibold text-[#a33126]">{rowsError}</p>}

          <div className="max-h-[28rem] overflow-auto border border-[#281311]/15">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="sticky top-0 bg-[#281311] text-[#f0c77c]">
                <tr>
                  <th className="px-3 py-2 font-semibold">NIS</th>
                  <th className="px-3 py-2 font-semibold">Nama</th>
                  <th className="px-3 py-2 font-semibold">Kelas</th>
                  <th className="px-3 py-2 font-semibold">Kelas Konsentrasi</th>
                </tr>
              </thead>
              <tbody>
                {!rowsLoading && filteredRows.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-3 py-6 text-center text-[#655b51]">
                      {rows.length === 0 ? "Belum ada data siswa." : "Tidak ada siswa untuk filter ini."}
                    </td>
                  </tr>
                )}
                {filteredRows.map((row) => (
                  <tr key={row.nis} className="border-t border-[#281311]/10 odd:bg-white even:bg-[#f4ecdc]/40">
                    <td className="px-3 py-2 tabular-nums">{row.nis}</td>
                    <td className="px-3 py-2">{row.nama}</td>
                    <td className="px-3 py-2">{row.kelas}</td>
                    <td className="px-3 py-2">
                      {row.kelas_konsentrasi ? (
                        <span className="font-semibold text-[#281311]">{row.kelas_konsentrasi}</span>
                      ) : (
                        <span className="text-[#a33126]">Belum ditetapkan</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs text-[#776a5e]">{filteredRows.length} dari {rows.length} siswa.</p>
        </div>
      </div>
    </section>
  );
}
