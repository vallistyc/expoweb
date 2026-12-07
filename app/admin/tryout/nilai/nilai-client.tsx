"use client";

import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";

type HasilImport = {
  ok?: boolean;
  updated?: number;
  skipped?: number;
  duplicates?: number;
  errors?: { row: number; nis: string; pesan: string }[];
  duplicateDetails?: { row: number; nis: string; pesan: string }[];
  error?: string;
};

export default function NilaiClient() {
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [message, setMessage] = useState("");
  const [result, setResult] = useState<HasilImport | null>(null);

  async function handleExport() {
    setExporting(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/tryout/export", { cache: "no-store" });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        setMessage(data.error || "Gagal membuat file export.");
        return;
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = response.headers.get("content-disposition")?.match(/filename="([^"]+)"/)?.[1] || "data-tryout.xlsx";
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
      const response = await fetch("/api/admin/tryout/import", { method: "POST", body: formData });
      const data = (await response.json()) as HasilImport;
      if (!response.ok) { setMessage(data.error || "Import gagal."); setResult(data.errors ? data : null); return; }
      setResult(data);
    } catch {
      setMessage("Koneksi bermasalah saat import.");
    } finally {
      setImporting(false);
    }
  }

  return (
    <section className="mx-auto mt-6 w-full max-w-5xl px-4 sm:px-6 lg:px-8">
      <div className="border border-[#281311]/15 bg-[#fffcf6] p-6 shadow-xl shadow-[#281311]/5 sm:p-8">
        <p className="mb-2 font-kastemo text-[0.95rem] tracking-[0.12em] text-[#9b5c31] uppercase">Try Out SNBT</p>
        <h1 className="font-montserrat text-2xl font-bold sm:text-3xl">Impor Nilai &amp; Sertifikat</h1>
        <p className="mt-3 max-w-2xl leading-relaxed text-[#655b51]">
          Unduh daftar peserta, isi kolom <b>nilai</b> dan <b>sertif</b> (tautan PDF dari vendor) per NIS, lalu
          unggah kembali. Hanya peserta yang <b>sudah terdaftar</b> yang akan diperbarui; sel kosong tidak mengubah nilai.
        </p>

        <div className="mt-6">
          <button
            type="button"
            onClick={handleExport}
            disabled={exporting}
            className="min-h-12 border border-[#281311] bg-[#281311] px-5 py-2 font-montserrat text-sm font-bold text-[#f0c77c] transition-colors hover:bg-[#f0c77c] hover:text-[#281311] disabled:cursor-wait disabled:opacity-60"
          >
            {exporting ? "Membuat file…" : "1. Export daftar peserta"}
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
              Hasil: {result.updated ?? 0} diperbarui · {result.skipped ?? 0} error · {result.duplicates ?? 0} data ganda.
            </p>
            {result.errors && result.errors.length > 0 && (
              <ul className="mt-3 max-h-60 list-disc overflow-y-auto pl-5 text-[#a33126]">
                {result.errors.map((e, i) => (<li key={i}>Baris {e.row} (NIS {e.nis}): {e.pesan}</li>))}
              </ul>
            )}
            {result.duplicateDetails && result.duplicateDetails.length > 0 && (
              <div className="mt-3">
                <p className="font-semibold text-[#9b5c31]">Data ganda (hanya baris pertama dipakai):</p>
                <ul className="mt-1 max-h-60 list-disc overflow-y-auto pl-5 text-[#9b5c31]">
                  {result.duplicateDetails.map((d, i) => (<li key={i}>Baris {d.row} (NIS {d.nis}): {d.pesan}</li>))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
