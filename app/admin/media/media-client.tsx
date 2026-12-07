"use client";

import { useCallback, useEffect, useState } from "react";
import type { ChangeEvent } from "react";
import GuidebookPanel from "./guidebook-panel";

type MediaFile = { path: string; name: string; url: string; size: number | null; mime: string | null; updated: string | null };

const BUCKETS = ["news", "pemateri", "univ-logo", "lembaga", "Program"];

function formatSize(bytes: number | null): string {
  if (bytes == null) return "-";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function MediaClient() {
  const [bucket, setBucket] = useState(BUCKETS[0]);
  const [search, setSearch] = useState("");
  const [files, setFiles] = useState<MediaFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState<string | null>(null);

  const load = useCallback(async (b: string, q: string) => {
    try {
      const params = new URLSearchParams({ bucket: b });
      if (q.trim()) params.set("search", q.trim());
      const response = await fetch(`/api/admin/media?${params.toString()}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) { setError(data.error || "Gagal memuat file."); setFiles([]); return; }
      setError("");
      setFiles((data.files ?? []) as MediaFile[]);
    } catch {
      setError("Koneksi bermasalah saat memuat file.");
      setFiles([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { queueMicrotask(() => load(bucket, search)); }, [bucket, search, load]);

  async function handleUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("bucket", bucket);
      const response = await fetch("/api/admin/media", { method: "POST", body: formData });
      const data = await response.json();
      if (!response.ok) { setError(data.error || "Upload gagal."); return; }
      await load(bucket, search);
    } catch {
      setError("Koneksi bermasalah saat upload.");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  async function copyUrl(f: MediaFile) {
    try {
      await navigator.clipboard.writeText(f.url);
      setCopied(f.path);
      setTimeout(() => setCopied((c) => (c === f.path ? null : c)), 1500);
    } catch {
      setError("Tidak bisa menyalin URL (izinkan clipboard di browser).");
    }
  }

  async function remove(f: MediaFile) {
    if (!window.confirm(`Hapus file "${f.name}"?`)) return;
    setError("");
    try {
      const response = await fetch("/api/admin/media", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bucket, path: f.path }),
      });
      const data = await response.json();
      if (!response.ok) { setError(data.error || "Gagal menghapus."); return; }
      await load(bucket, search);
    } catch {
      setError("Koneksi bermasalah saat menghapus.");
    }
  }

  return (
    <section className="mx-auto mt-6 w-full max-w-5xl px-4 sm:px-6 lg:px-8">
      <GuidebookPanel />
      <div className="border border-[#281311]/15 bg-[#fffcf6] p-6 shadow-xl shadow-[#281311]/5 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="mb-1 font-kastemo text-[0.95rem] tracking-[0.12em] text-[#9b5c31] uppercase">Sistem</p>
            <h1 className="font-montserrat text-2xl font-bold sm:text-3xl">Media</h1>
          </div>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/svg+xml"
            onChange={handleUpload}
            disabled={uploading}
            className="text-sm file:mr-3 file:border-0 file:bg-[#281311] file:px-4 file:py-2 file:font-montserrat file:font-bold file:text-[#f0c77c]"
          />
        </div>
        {uploading && <p className="mt-2 text-xs text-[#655b51]">Mengunggah…</p>}

        <div className="mt-5 flex flex-wrap items-center gap-3 border-b border-[#281311]/10 pb-4">
          <select
            value={bucket}
            onChange={(e) => setBucket(e.target.value)}
            className="min-h-10 border border-[#d7cbbb] bg-white px-3 py-1 text-sm font-semibold text-[#281311]"
          >
            {BUCKETS.map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama file…"
            className="min-h-10 w-full border border-[#d7cbbb] bg-white px-3 py-1 text-sm sm:w-56"
          />
          <span className="text-xs text-[#776a5e]">{loading ? "Memuat…" : `${files.length} file`}</span>
        </div>

        {error && <p role="alert" className="mt-4 text-sm font-semibold text-[#a33126]">{error}</p>}

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {!loading && files.length === 0 && (
            <p className="col-span-full py-8 text-center text-[#655b51]">Tidak ada file di bucket ini.</p>
          )}
          {files.map((f) => (
            <figure key={f.path} className="flex flex-col overflow-hidden border border-[#281311]/15 bg-white shadow-sm">
              <div className="flex aspect-[4/3] items-center justify-center bg-[#f4ecdc]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={f.url} alt={f.name} className="max-h-full max-w-full object-contain" />
              </div>
              <figcaption className="flex flex-1 flex-col gap-1 p-3">
                <p className="truncate text-sm font-semibold text-[#281311]" title={f.name}>{f.name}</p>
                <p className="text-xs text-[#776a5e]">{formatSize(f.size)}{f.updated ? ` · ${new Date(f.updated).toLocaleDateString("id-ID")}` : ""}</p>
                <div className="mt-1 flex gap-3 text-xs font-semibold">
                  <button type="button" onClick={() => copyUrl(f)} className="text-[#9b5c31] underline-offset-4 hover:underline">
                    {copied === f.path ? "Tersalin ✓" : "Salin URL"}
                  </button>
                  <button type="button" onClick={() => remove(f)} className="text-[#a33126] underline-offset-4 hover:underline">Hapus</button>
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
