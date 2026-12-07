"use client";

import { useEffect, useMemo, useState } from "react";
import type { ChangeEvent } from "react";

type Univ = { id: string; nama_kampus: string; logo: string | null; jenis: string };
type Form = { id?: string; nama_kampus: string; jenis: string; logo: string };

const TABS = ["ptn", "pts"];
const LABEL: Record<string, string> = { ptn: "PTN", pts: "PTS" };

export default function UniversitasClient() {
  const [list, setList] = useState<Univ[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState(TABS[0]);
  const [form, setForm] = useState<Form | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  async function load() {
    try {
      const response = await fetch("/api/admin/content/univ", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) { setError(data.error || "Gagal memuat universitas."); return; }
      setError("");
      setList((data.univ ?? []) as Univ[]);
    } catch {
      setError("Koneksi bermasalah saat memuat.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { queueMicrotask(load); }, []);

  const rows = useMemo(() => list.filter((u) => u.jenis === tab), [list, tab]);

  async function handleUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("bucket", "univ-logo");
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
    if (!form.nama_kampus.trim()) { setError("Nama kampus wajib diisi."); return; }
    setSaving(true);
    setError("");
    try {
      const response = await fetch(form.id ? `/api/admin/content/univ/${form.id}` : "/api/admin/content/univ", {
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

  async function remove(u: Univ) {
    if (!window.confirm(`Hapus "${u.nama_kampus}"?`)) return;
    setError("");
    try {
      const response = await fetch(`/api/admin/content/univ/${u.id}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) { setError(data.error || "Gagal menghapus."); return; }
      await load();
    } catch {
      setError("Koneksi bermasalah saat menghapus.");
    }
  }

  const inputClass = "min-h-12 w-full border border-[#d7cbbb] bg-white px-3 py-2 text-sm";

  return (
    <section className="mx-auto mt-6 w-full max-w-3xl px-4 sm:px-6 lg:px-8">
      <div className="border border-[#281311]/15 bg-[#fffcf6] p-6 shadow-xl shadow-[#281311]/5 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="mb-1 font-kastemo text-[0.95rem] tracking-[0.12em] text-[#9b5c31] uppercase">Konten Publik</p>
            <h1 className="font-montserrat text-2xl font-bold sm:text-3xl">Universitas</h1>
          </div>
          {!form && (
            <button type="button" onClick={() => setForm({ nama_kampus: "", jenis: tab, logo: "" })} className="border border-[#281311] bg-[#281311] px-4 py-2 font-montserrat text-sm font-bold text-[#f0c77c] hover:bg-[#f0c77c] hover:text-[#281311]">
              + Tambah kampus
            </button>
          )}
        </div>

        {!form && (
          <div className="mt-5 flex flex-wrap gap-2 border-b border-[#281311]/10 pb-4">
            {TABS.map((j) => (
              <button key={j} type="button" onClick={() => setTab(j)} className={`rounded-full px-4 py-2 font-montserrat text-sm font-semibold transition-colors ${tab === j ? "bg-[#281311] text-[#f0c77c]" : "bg-[#281311]/5 text-[#281311] hover:bg-[#281311]/10"}`}>
                {LABEL[j]}
              </button>
            ))}
          </div>
        )}

        {error && <p role="alert" className="mt-4 text-sm font-semibold text-[#a33126]">{error}</p>}

        {form && (
          <div className="mt-6 grid gap-4 border border-[#281311]/15 bg-[#f4ecdc]/50 p-5">
            <label className="grid gap-1 text-sm font-semibold text-[#281311]">
              <span>Nama kampus *</span>
              <input className={inputClass} value={form.nama_kampus} onChange={(e) => setForm({ ...form, nama_kampus: e.target.value })} maxLength={160} />
            </label>
            <label className="grid gap-1 text-sm font-semibold text-[#281311]">
              <span>Jenis</span>
              <select className={inputClass} value={form.jenis} onChange={(e) => setForm({ ...form, jenis: e.target.value })}>
                {TABS.map((j) => <option key={j} value={j}>{LABEL[j]}</option>)}
              </select>
            </label>
            <div className="grid gap-2">
              <span className="text-sm font-semibold text-[#281311]">Logo</span>
              <div className="flex flex-wrap items-center gap-3">
                <input type="file" accept="image/jpeg,image/png,image/webp,image/svg+xml" onChange={handleUpload} className="text-sm" disabled={uploading} />
                {uploading && <span className="text-xs text-[#655b51]">Mengunggah…</span>}
              </div>
              <input className={inputClass} value={form.logo} onChange={(e) => setForm({ ...form, logo: e.target.value })} placeholder="https://…/univ-logo/…png" />
              {form.logo && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={form.logo} alt="preview logo" className="h-16 w-auto border border-[#281311]/15 bg-white object-contain p-1" />
              )}
            </div>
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
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {!loading && rows.length === 0 && <p className="col-span-2 py-8 text-center text-[#655b51]">Belum ada kampus di kategori ini.</p>}
            {rows.map((u) => (
              <article key={u.id} className="flex items-center gap-3 border border-[#281311]/15 bg-white p-4 shadow-sm">
                {u.logo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={u.logo} alt="" className="h-12 w-12 shrink-0 rounded-full bg-white object-contain" />
                ) : (
                  <div className="h-12 w-12 shrink-0 rounded-full bg-[#f4ecdc]" />
                )}
                <div className="min-w-0 flex-1">
                  <h3 className="truncate font-montserrat text-sm font-bold text-[#281311]">{u.nama_kampus}</h3>
                  <p className="truncate text-xs text-[#776a5e]">/{u.id}</p>
                  <div className="mt-1 flex gap-3 text-xs font-semibold">
                    <button type="button" onClick={() => setForm({ id: u.id, nama_kampus: u.nama_kampus, jenis: u.jenis, logo: u.logo ?? "" })} className="text-[#9b5c31] underline-offset-4 hover:underline">Edit</button>
                    <button type="button" onClick={() => remove(u)} className="text-[#a33126] underline-offset-4 hover:underline">Hapus</button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
        {!form && <p className="mt-2 text-xs text-[#776a5e]">{rows.length} kampus di {LABEL[tab]}.</p>}
      </div>
    </section>
  );
}
