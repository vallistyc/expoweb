"use client";

import { useEffect, useMemo, useState } from "react";
import type { ChangeEvent } from "react";

type Pemateri = { id_pemateri: string; nama_pemateri: string; jenis: string; foto: string | null; uraian: string | null };
type Form = { id_pemateri?: string; nama_pemateri: string; jenis: string; foto: string; uraian: string };

const JENIS_TABS = ["kelas konsentrasi", "kelas motivasi", "seminar bisnis"];
const LABEL: Record<string, string> = {
  "kelas konsentrasi": "Kelas Konsentrasi",
  "kelas motivasi": "Kelas Motivasi",
  "seminar bisnis": "Seminar Bisnis",
};

function excerpt(text: string | null): string {
  return (text || "").replace(/\s+/g, " ").trim().slice(0, 180);
}

export default function PemateriClient() {
  const [list, setList] = useState<Pemateri[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState(JENIS_TABS[0]);
  const [form, setForm] = useState<Form | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  async function load() {
    try {
      const response = await fetch("/api/admin/content/pemateri", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) { setError(data.error || "Gagal memuat pemateri."); return; }
      setError("");
      setList((data.pemateri ?? []) as Pemateri[]);
    } catch {
      setError("Koneksi bermasalah saat memuat.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { queueMicrotask(load); }, []);

  const rows = useMemo(() => list.filter((p) => p.jenis === tab), [list, tab]);

  async function handleUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("bucket", "pemateri");
      const response = await fetch("/api/admin/media", { method: "POST", body: formData });
      const data = await response.json();
      if (!response.ok) { setError(data.error || "Upload foto gagal."); return; }
      setForm((prev) => (prev ? { ...prev, foto: data.url } : prev));
    } catch {
      setError("Koneksi bermasalah saat upload.");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  async function save() {
    if (!form) return;
    if (!form.nama_pemateri.trim()) { setError("Nama pemateri wajib diisi."); return; }
    setSaving(true);
    setError("");
    try {
      const response = await fetch(form.id_pemateri ? `/api/admin/content/pemateri/${form.id_pemateri}` : "/api/admin/content/pemateri", {
        method: form.id_pemateri ? "PATCH" : "POST",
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

  async function remove(p: Pemateri) {
    if (!window.confirm(`Hapus pemateri "${p.nama_pemateri}"?`)) return;
    setError("");
    try {
      const response = await fetch(`/api/admin/content/pemateri/${p.id_pemateri}`, { method: "DELETE" });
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
            <h1 className="font-montserrat text-2xl font-bold sm:text-3xl">Pemateri</h1>
          </div>
          {!form && (
            <button type="button" onClick={() => setForm({ nama_pemateri: "", jenis: tab, foto: "", uraian: "" })} className="border border-[#281311] bg-[#281311] px-4 py-2 font-montserrat text-sm font-bold text-[#f0c77c] hover:bg-[#f0c77c] hover:text-[#281311]">
              + Tambah pemateri
            </button>
          )}
        </div>

        {!form && (
          <div className="mt-5 flex flex-wrap gap-2 border-b border-[#281311]/10 pb-4">
            {JENIS_TABS.map((j) => (
              <button key={j} type="button" onClick={() => setTab(j)} className={`rounded-full px-4 py-2 font-montserrat text-sm font-semibold transition-colors ${tab === j ? "bg-[#281311] text-[#f0c77c]" : "bg-[#281311]/5 text-[#281311] hover:bg-[#281311]/10"}`}>
                {LABEL[j]}
              </button>
            ))}
          </div>
        )}

        {error && <p role="alert" className="mt-4 text-sm font-semibold text-[#a33126]">{error}</p>}

        {form && (
          <div className="mt-6 grid gap-4 border border-[#281311]/15 bg-[#f4ecdc]/50 p-5">
            <label className={labelClass}>
              <span>Nama pemateri *</span>
              <input className={inputClass} value={form.nama_pemateri} onChange={(e) => setForm({ ...form, nama_pemateri: e.target.value })} maxLength={120} />
            </label>
            <label className={labelClass}>
              <span>Jenis</span>
              <select className={inputClass} value={form.jenis} onChange={(e) => setForm({ ...form, jenis: e.target.value })}>
                {JENIS_TABS.map((j) => <option key={j} value={j}>{LABEL[j]}</option>)}
              </select>
            </label>
            <div className="grid gap-2">
              <span className="text-sm font-semibold text-[#281311]">Foto</span>
              <div className="flex flex-wrap items-center gap-3">
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleUpload} className="text-sm" disabled={uploading} />
                {uploading && <span className="text-xs text-[#655b51]">Mengunggah…</span>}
              </div>
              <input className={inputClass} value={form.foto} onChange={(e) => setForm({ ...form, foto: e.target.value })} placeholder="https://…/pemateri/…png" />
              {form.foto && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={form.foto} alt="preview" className="size-32 rounded-full border border-[#281311]/15 object-cover" />
              )}
            </div>
            <label className={labelClass}>
              <span>Uraian</span>
              <textarea className="min-h-28 w-full border border-[#d7cbbb] bg-white px-3 py-2 text-sm" value={form.uraian} onChange={(e) => setForm({ ...form, uraian: e.target.value })} rows={4} />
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
            {!loading && rows.length === 0 && <p className="py-8 text-center text-[#655b51]">Belum ada pemateri di kategori ini.</p>}
            {rows.map((p) => (
              <article key={p.id_pemateri} className="flex gap-4 overflow-hidden border border-[#281311]/15 bg-white p-4 shadow-sm">
                {p.foto ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.foto} alt="" className="size-20 shrink-0 rounded-full object-cover" />
                ) : (
                  <div className="size-20 shrink-0 rounded-full bg-[#f4ecdc]" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-montserrat text-base font-bold text-[#281311]">{p.nama_pemateri}</h3>
                    <span className="shrink-0 rounded-full bg-[#9b5c31]/15 px-3 py-1 text-xs font-semibold text-[#9b5c31]">{p.id_pemateri}</span>
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-[#655b51]">{excerpt(p.uraian) || "—"}</p>
                  <div className="mt-3 flex gap-4 text-sm font-semibold">
                    <button type="button" onClick={() => setForm({ id_pemateri: p.id_pemateri, nama_pemateri: p.nama_pemateri, jenis: p.jenis, foto: p.foto ?? "", uraian: p.uraian ?? "" })} className="text-[#9b5c31] underline-offset-4 hover:underline">Edit</button>
                    <button type="button" onClick={() => remove(p)} className="text-[#a33126] underline-offset-4 hover:underline">Hapus</button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
        {!form && <p className="mt-2 text-xs text-[#776a5e]">{rows.length} pemateri di {LABEL[tab]}.</p>}
      </div>
    </section>
  );
}
