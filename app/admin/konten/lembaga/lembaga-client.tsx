"use client";

import { useEffect, useState } from "react";
import type { ChangeEvent } from "react";

type Lembaga = { id_lembaga: string; nama_lembaga: string; jenis: string | null; logo: string | null; uraian: string | null; aktif: boolean; urutan: number };
type Form = { id_lembaga?: string; nama_lembaga: string; jenis: string; logo: string; uraian: string; aktif: boolean; urutan: number };

const JENIS_OPTIONS = ["Kesehatan", "Kepemudaan", "Keagamaan", "Ekonomi", "Lingkungan", "Sosial", "Teknologi", "Kebudayaan", "Pendidikan"];

function excerpt(text: string | null): string {
  return (text || "").replace(/\s+/g, " ").trim().slice(0, 180);
}

export default function LembagaClient() {
  const [list, setList] = useState<Lembaga[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [form, setForm] = useState<Form | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  async function load() {
    try {
      const response = await fetch("/api/admin/content/lembaga", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) { setError(data.error || "Gagal memuat lembaga."); return; }
      setError("");
      setList((data.lembaga ?? []) as Lembaga[]);
    } catch {
      setError("Koneksi bermasalah saat memuat.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { queueMicrotask(load); }, []);

  async function handleUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("bucket", "lembaga");
      const response = await fetch("/api/admin/media", { method: "POST", body: formData });
      const data = await response.json();
      if (!response.ok) { setError(data.error || "Upload logo gagal."); return; }
      setForm((prev) => (prev ? { ...prev, logo: data.url } : prev));
    } catch {
      setError("Koneksi bermasalah saat upload.");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  async function save() {
    if (!form) return;
    if (!form.nama_lembaga.trim()) { setError("Nama lembaga wajib diisi."); return; }
    if (!form.logo.trim()) { setError("Logo wajib diisi (unggah gambar)."); return; }
    setSaving(true);
    setError("");
    try {
      const response = await fetch(form.id_lembaga ? `/api/admin/content/lembaga/${form.id_lembaga}` : "/api/admin/content/lembaga", {
        method: form.id_lembaga ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await response.json();
      if (!response.ok) { setError(data.error || "Gagal menyimpan."); setSaving(false); return; }
      setForm(null);
      await load();
    } catch {
      setError("Koneksi bermasalah saat menyimpan.");
    } finally {
      setSaving(false);
    }
  }

  async function remove(l: Lembaga) {
    if (!window.confirm(`Hapus lembaga "${l.nama_lembaga}"?`)) return;
    setError("");
    try {
      const response = await fetch(`/api/admin/content/lembaga/${l.id_lembaga}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) { setError(data.error || "Gagal menghapus."); return; }
      await load();
    } catch {
      setError("Koneksi bermasalah saat menghapus.");
    }
  }

  const inputClass = "min-h-12 w-full border border-[#d7cbbb] bg-white px-3 py-2 text-sm";
  const labelClass = "grid gap-1 text-sm font-semibold text-[#281311]";

  return (
    <section className="mx-auto mt-6 w-full max-w-3xl px-4 sm:px-6 lg:px-8">
      <div className="border border-[#281311]/15 bg-[#fffcf6] p-6 shadow-xl shadow-[#281311]/5 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="mb-1 font-kastemo text-[0.95rem] tracking-[0.12em] text-[#9b5c31] uppercase">Konten Publik</p>
            <h1 className="font-montserrat text-2xl font-bold sm:text-3xl">Lembaga</h1>
          </div>
          {!form && (
            <button type="button" onClick={() => setForm({ nama_lembaga: "", jenis: "", logo: "", uraian: "", aktif: true, urutan: 0 })} className="border border-[#281311] bg-[#281311] px-4 py-2 font-montserrat text-sm font-bold text-[#f0c77c] hover:bg-[#f0c77c] hover:text-[#281311]">
              + Tambah lembaga
            </button>
          )}
        </div>

        {error && <p role="alert" className="mt-4 text-sm font-semibold text-[#a33126]">{error}</p>}

        {form && (
          <div className="mt-6 grid gap-4 border border-[#281311]/15 bg-[#f4ecdc]/50 p-5">
            <label className={labelClass}>
              <span>Nama lembaga *</span>
              <input className={inputClass} value={form.nama_lembaga} onChange={(e) => setForm({ ...form, nama_lembaga: e.target.value })} maxLength={160} />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className={labelClass}>
                <span>Jenis</span>
                <input className={inputClass} list="jenis-lembaga" value={form.jenis} onChange={(e) => setForm({ ...form, jenis: e.target.value })} />
                <datalist id="jenis-lembaga">{JENIS_OPTIONS.map((o) => <option key={o} value={o} />)}</datalist>
              </label>
              <label className={labelClass}>
                <span>Urutan</span>
                <input type="number" className={inputClass} value={form.urutan} onChange={(e) => setForm({ ...form, urutan: Number(e.target.value) })} />
              </label>
            </div>
            <div className="grid gap-2">
              <span className="text-sm font-semibold text-[#281311]">Logo *</span>
              <div className="flex flex-wrap items-center gap-3">
                <input type="file" accept="image/jpeg,image/png,image/webp,image/svg+xml" onChange={handleUpload} className="text-sm" disabled={uploading} />
                {uploading && <span className="text-xs text-[#655b51]">Mengunggah…</span>}
              </div>
              <input className={inputClass} value={form.logo} onChange={(e) => setForm({ ...form, logo: e.target.value })} placeholder="https://…/lembaga/…jpg" />
              {form.logo && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={form.logo} alt="preview logo" className="h-16 w-auto border border-[#281311]/15 bg-white object-contain p-1" />
              )}
            </div>
            <label className={labelClass}>
              <span>Uraian</span>
              <textarea className="min-h-28 w-full border border-[#d7cbbb] bg-white px-3 py-2 text-sm" value={form.uraian} onChange={(e) => setForm({ ...form, uraian: e.target.value })} rows={4} />
            </label>
            <label className="flex items-center gap-2 text-sm font-semibold text-[#281311]">
              <input type="checkbox" checked={form.aktif} onChange={(e) => setForm({ ...form, aktif: e.target.checked })} className="size-4" />
              Tampilkan (aktif)
            </label>
            <div className="flex gap-3">
              <button type="button" onClick={save} disabled={saving} className="border-0 bg-[#9b5c31] px-5 py-2 font-montserrat text-sm font-bold text-white hover:bg-[#281311] disabled:opacity-50">
                {saving ? "Menyimpan…" : "Simpan"}
              </button>
              <button type="button" onClick={() => setForm(null)} disabled={saving} className="border border-[#281311]/30 px-5 py-2 font-montserrat text-sm font-semibold text-[#281311] hover:bg-[#281311]/5">
                Batal
              </button>
            </div>
          </div>
        )}

        {!form && (
          <div className="mt-6 grid gap-4">
            {!loading && list.length === 0 && <p className="py-8 text-center text-[#655b51]">Belum ada lembaga.</p>}
            {list.map((l) => (
              <article key={l.id_lembaga} className="flex gap-4 overflow-hidden border border-[#281311]/15 bg-white p-4 shadow-sm">
                {l.logo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={l.logo} alt="" className="size-20 shrink-0 rounded-lg bg-white object-contain p-1" />
                ) : (
                  <div className="size-20 shrink-0 rounded-lg bg-[#f4ecdc]" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-montserrat text-base font-bold text-[#281311]">{l.nama_lembaga}</h3>
                    <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${l.aktif ? "bg-[#3f7d3a]/15 text-[#3f7d3a]" : "bg-[#a33126]/15 text-[#a33126]"}`}>{l.aktif ? "aktif" : "nonaktif"}</span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 text-xs text-[#776a5e]">
                    {l.jenis && <span>{l.jenis}</span>}
                    <span>· urutan {l.urutan}</span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-[#655b51]">{excerpt(l.uraian) || "—"}</p>
                  <div className="mt-3 flex gap-4 text-sm font-semibold">
                    <button type="button" onClick={() => setForm({ id_lembaga: l.id_lembaga, nama_lembaga: l.nama_lembaga, jenis: l.jenis ?? "", logo: l.logo ?? "", uraian: l.uraian ?? "", aktif: l.aktif, urutan: l.urutan })} className="text-[#9b5c31] underline-offset-4 hover:underline">Edit</button>
                    <button type="button" onClick={() => remove(l)} className="text-[#a33126] underline-offset-4 hover:underline">Hapus</button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
        {!form && <p className="mt-2 text-xs text-[#776a5e]">{list.length} lembaga.</p>}
      </div>
    </section>
  );
}
