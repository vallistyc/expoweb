"use client";

import { useEffect, useState } from "react";
import type { ChangeEvent } from "react";

type Program = {
  id: string;
  nama: string;
  slug: string;
  pilar: string;
  tanggal: string | null;
  waktu: string | null;
  lokasi: string;
  peserta: string;
  thumbnail: string | null;
  urutan: number;
  deskripsi: string;
  tujuan: string;
  manfaat: string;
};

type Form = {
  id?: string;
  nama: string;
  slug: string;
  pilar: string;
  tanggal: string;
  waktu: string;
  lokasi: string;
  peserta: string;
  thumbnail: string;
  urutan: number;
  deskripsi: string;
  tujuan: string;
  manfaat: string;
};

function toForm(p: Program): Form {
  return {
    id: p.id, nama: p.nama, slug: p.slug, pilar: p.pilar,
    tanggal: p.tanggal ?? "", waktu: p.waktu ?? "", lokasi: p.lokasi ?? "", peserta: p.peserta ?? "",
    thumbnail: p.thumbnail ?? "", urutan: p.urutan ?? 0, deskripsi: p.deskripsi ?? "", tujuan: p.tujuan ?? "", manfaat: p.manfaat ?? "",
  };
}

const PILAR_OPTIONS = ["Pilar Kuliah", "Pilar Bisnis", "Pilar Kerja"];

const emptyForm: Form = {
  nama: "", slug: "", pilar: PILAR_OPTIONS[0], tanggal: "", waktu: "", lokasi: "", peserta: "semua",
  thumbnail: "", urutan: 0, deskripsi: "", tujuan: "", manfaat: "",
};

function excerptText(text: string): string {
  return (text || "").replace(/\s+/g, " ").trim().slice(0, 180);
}

export default function ProgramClient() {
  const [list, setList] = useState<Program[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [form, setForm] = useState<Form | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  async function load() {
    try {
      const response = await fetch("/api/admin/content/program", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) { setError(data.error || "Gagal memuat program."); return; }
      setError("");
      setList((data.programs ?? []) as Program[]);
    } catch {
      setError("Koneksi bermasalah saat memuat program.");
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
      formData.append("bucket", "Program");
      const response = await fetch("/api/admin/media", { method: "POST", body: formData });
      const data = await response.json();
      if (!response.ok) { setError(data.error || "Upload gambar gagal."); return; }
      setForm((prev) => (prev ? { ...prev, thumbnail: data.url } : prev));
    } catch {
      setError("Koneksi bermasalah saat upload.");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  async function save() {
    if (!form) return;
    if (!form.nama.trim()) { setError("Nama program wajib diisi."); return; }
    if (!form.thumbnail.trim()) { setError("Thumbnail wajib diisi (unggah gambar)."); return; }
    setSaving(true);
    setError("");
    try {
      const response = await fetch(form.id ? `/api/admin/content/program/${form.id}` : "/api/admin/content/program", {
        method: form.id ? "PATCH" : "POST",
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

  async function remove(p: Program) {
    if (!window.confirm(`Hapus program "${p.nama}"?`)) return;
    setError("");
    try {
      const response = await fetch(`/api/admin/content/program/${p.id}`, { method: "DELETE" });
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
    <section className="mx-auto mt-6 w-full max-w-5xl px-4 sm:px-6 lg:px-8">
      <div className="border border-[#281311]/15 bg-[#fffcf6] p-6 shadow-xl shadow-[#281311]/5 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="mb-1 font-kastemo text-[0.95rem] tracking-[0.12em] text-[#9b5c31] uppercase">Konten Publik</p>
            <h1 className="font-montserrat text-2xl font-bold sm:text-3xl">Program</h1>
          </div>
          {!form && (
            <button type="button" onClick={() => setForm({ ...emptyForm })} className="border border-[#281311] bg-[#281311] px-4 py-2 font-montserrat text-sm font-bold text-[#f0c77c] hover:bg-[#f0c77c] hover:text-[#281311]">
              + Tambah program
            </button>
          )}
        </div>

        {error && <p role="alert" className="mt-4 text-sm font-semibold text-[#a33126]">{error}</p>}

        {form && (
          <div className="mt-6 grid gap-4 border border-[#281311]/15 bg-[#f4ecdc]/50 p-5">
            <label className={labelClass}>
              <span>Nama program *</span>
              <input className={inputClass} value={form.nama} onChange={(e) => setForm({ ...form, nama: e.target.value })} maxLength={120} />
            </label>
            <label className={labelClass}>
              <span>Slug <small className="font-normal text-[#776a5e]">(kosong = otomatis)</small></span>
              <input className={inputClass} value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} />
            </label>
            <div className="grid gap-4 sm:grid-cols-3">
              <label className={labelClass}>
                <span>Pilar</span>
                <select className={inputClass} value={form.pilar} onChange={(e) => setForm({ ...form, pilar: e.target.value })}>
                  {PILAR_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
                </select>
              </label>
              <label className={labelClass}>
                <span>Tanggal</span>
                <input type="date" className={inputClass} value={form.tanggal ?? ""} onChange={(e) => setForm({ ...form, tanggal: e.target.value })} />
              </label>
              <label className={labelClass}>
                <span>Waktu</span>
                <input type="time" className={inputClass} value={form.waktu ?? ""} onChange={(e) => setForm({ ...form, waktu: e.target.value })} />
              </label>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <label className={labelClass}>
                <span>Lokasi</span>
                <input className={inputClass} value={form.lokasi} onChange={(e) => setForm({ ...form, lokasi: e.target.value })} />
              </label>
              <label className={labelClass}>
                <span>Peserta</span>
                <input className={inputClass} value={form.peserta} onChange={(e) => setForm({ ...form, peserta: e.target.value })} />
              </label>
              <label className={labelClass}>
                <span>Urutan</span>
                <input type="number" className={inputClass} value={form.urutan} onChange={(e) => setForm({ ...form, urutan: Number(e.target.value) })} />
              </label>
            </div>
            <div className="grid gap-2">
              <span className="text-sm font-semibold text-[#281311]">Thumbnail *</span>
              <div className="flex flex-wrap items-center gap-3">
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleUpload} className="text-sm" disabled={uploading} />
                {uploading && <span className="text-xs text-[#655b51]">Mengunggah…</span>}
              </div>
              <input className={inputClass} value={form.thumbnail} onChange={(e) => setForm({ ...form, thumbnail: e.target.value })} placeholder="https://…/Program/Thumbnail/…jpg" />
              {form.thumbnail && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={form.thumbnail} alt="preview thumbnail" className="max-h-40 w-auto border border-[#281311]/15 object-contain" />
              )}
            </div>
            <label className={labelClass}>
              <span>Deskripsi</span>
              <textarea className="min-h-24 w-full border border-[#d7cbbb] bg-white px-3 py-2 text-sm" value={form.deskripsi} onChange={(e) => setForm({ ...form, deskripsi: e.target.value })} rows={3} />
            </label>
            <label className={labelClass}>
              <span>Tujuan</span>
              <textarea className="min-h-24 w-full border border-[#d7cbbb] bg-white px-3 py-2 text-sm" value={form.tujuan} onChange={(e) => setForm({ ...form, tujuan: e.target.value })} rows={2} />
            </label>
            <label className={labelClass}>
              <span>Manfaat (satu per baris)</span>
              <textarea className="min-h-32 w-full border border-[#d7cbbb] bg-white px-3 py-2 text-sm" value={form.manfaat} onChange={(e) => setForm({ ...form, manfaat: e.target.value })} rows={4} />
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

        <div className="mt-6 grid gap-4">
          {!loading && list.length === 0 && (
            <p className="py-8 text-center text-[#655b51]">Belum ada program.</p>
          )}
          {list.map((p) => (
            <article key={p.id} className="overflow-hidden border border-[#281311]/15 bg-white shadow-sm">
              {p.thumbnail ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.thumbnail} alt="" className="aspect-[16/8] w-full object-cover" />
              ) : (
                <div className="flex aspect-[16/8] w-full items-center justify-center bg-[#f4ecdc] text-sm text-[#776a5e]">Tanpa gambar</div>
              )}
              <div className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-montserrat text-lg font-bold text-[#281311]">{p.nama}</h3>
                  <span className="shrink-0 rounded-full bg-[#083661]/10 px-3 py-1 text-xs font-semibold text-[#083661]">{p.pilar}</span>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#776a5e]">
                  {p.tanggal && <span>{p.tanggal}</span>}
                  {p.lokasi && <span>· {p.lokasi}</span>}
                  <span>· urutan {p.urutan}</span>
                  <span>· /{p.slug}</span>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-[#655b51]">{excerptText(p.deskripsi) || "—"}</p>
                <div className="mt-4 flex gap-4 text-sm font-semibold">
                  <button type="button" onClick={() => setForm(toForm(p))} className="text-[#9b5c31] underline-offset-4 hover:underline">Edit</button>
                  <button type="button" onClick={() => remove(p)} className="text-[#a33126] underline-offset-4 hover:underline">Hapus</button>
                </div>
              </div>
            </article>
          ))}
        </div>
        <p className="mt-2 text-xs text-[#776a5e]">{list.length} program.</p>
      </div>
    </section>
  );
}
