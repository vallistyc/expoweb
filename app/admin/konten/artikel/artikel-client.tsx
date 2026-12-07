"use client";

import { useEffect, useState } from "react";
import type { ChangeEvent } from "react";
import RichTextEditor from "./rich-text-editor";

type Article = {
  id: string;
  title: string;
  slug: string;
  status: string;
  published_at: string | null;
  thumbnail: string | null;
  content: string;
};

type Form = {
  id?: string;
  title: string;
  slug: string;
  status: "draft" | "published";
  published_at: string; // datetime-local
  thumbnail: string;
  content: string;
};

function isoToLocalInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function localInputToIso(value: string): string | null {
  if (!value.trim()) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

const emptyForm: Form = { title: "", slug: "", status: "draft", published_at: "", thumbnail: "", content: "" };

function excerptHtml(html: string): string {
  return (html || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 180);
}

export default function ArtikelClient() {
  const [list, setList] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [form, setForm] = useState<Form | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  async function load() {
    try {
      const response = await fetch("/api/admin/content/articles", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) { setError(data.error || "Gagal memuat artikel."); return; }
      setError("");
      setList((data.articles ?? []) as Article[]);
    } catch {
      setError("Koneksi bermasalah saat memuat artikel.");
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
      formData.append("bucket", "news");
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
    if (!form.thumbnail.trim()) { setError("Thumbnail wajib diisi (unggah gambar)."); return; }
    setSaving(true);
    setError("");
    try {
      const payload = {
        title: form.title,
        slug: form.slug,
        status: form.status,
        content: form.content,
        thumbnail: form.thumbnail,
        published_at: localInputToIso(form.published_at),
      };
      const response = await fetch(form.id ? `/api/admin/content/articles/${form.id}` : "/api/admin/content/articles", {
        method: form.id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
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

  async function remove(article: Article) {
    if (!window.confirm(`Hapus artikel "${article.title}"?`)) return;
    setError("");
    try {
      const response = await fetch(`/api/admin/content/articles/${article.id}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) { setError(data.error || "Gagal menghapus."); return; }
      await load();
    } catch {
      setError("Koneksi bermasalah saat menghapus.");
    }
  }

  const inputClass = "min-h-12 w-full border border-[#d7cbbb] bg-white px-3 py-2 text-sm";

  return (
    <section className="mx-auto mt-6 w-full max-w-5xl px-4 sm:px-6 lg:px-8">
      <div className="border border-[#281311]/15 bg-[#fffcf6] p-6 shadow-xl shadow-[#281311]/5 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="mb-1 font-kastemo text-[0.95rem] tracking-[0.12em] text-[#9b5c31] uppercase">Konten Publik</p>
            <h1 className="font-montserrat text-2xl font-bold sm:text-3xl">Artikel</h1>
          </div>
          {!form && (
            <button type="button" onClick={() => setForm({ ...emptyForm })} className="border border-[#281311] bg-[#281311] px-4 py-2 font-montserrat text-sm font-bold text-[#f0c77c] hover:bg-[#f0c77c] hover:text-[#281311]">
              + Tambah artikel
            </button>
          )}
        </div>

        {error && <p role="alert" className="mt-4 text-sm font-semibold text-[#a33126]">{error}</p>}

        {form && (
          <div className="mt-6 grid gap-4 border border-[#281311]/15 bg-[#f4ecdc]/50 p-5">
            <label className="grid gap-1 text-sm font-semibold text-[#281311]">
              <span>Judul *</span>
              <input className={inputClass} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} maxLength={200} />
            </label>
            <label className="grid gap-1 text-sm font-semibold text-[#281311]">
              <span>Slug <small className="font-normal text-[#776a5e]">(kosong = otomatis dari judul)</small></span>
              <input className={inputClass} value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="artikel-uji-coba-1" />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1 text-sm font-semibold text-[#281311]">
                <span>Status</span>
                <select className={inputClass} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as Form["status"] })}>
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                </select>
              </label>
              <label className="grid gap-1 text-sm font-semibold text-[#281311]">
                <span>Tanggal publikasi</span>
                <input type="datetime-local" className={inputClass} value={form.published_at} onChange={(e) => setForm({ ...form, published_at: e.target.value })} />
              </label>
            </div>
            <div className="grid gap-2">
              <span className="text-sm font-semibold text-[#281311]">Thumbnail *</span>
              <div className="flex flex-wrap items-center gap-3">
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleUpload} className="text-sm" disabled={uploading} />
                {uploading && <span className="text-xs text-[#655b51]">Mengunggah…</span>}
              </div>
              <input className={inputClass} value={form.thumbnail} onChange={(e) => setForm({ ...form, thumbnail: e.target.value })} placeholder="https://…/news/…png" />
              {form.thumbnail && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={form.thumbnail} alt="preview thumbnail" className="max-h-40 w-auto border border-[#281311]/15 object-contain" />
              )}
            </div>
            <div className="grid gap-1">
              <span className="text-sm font-semibold text-[#281311]">Isi (content)</span>
              <RichTextEditor key={form.id ?? "new"} value={form.content} onChange={(html) => setForm((prev) => (prev ? { ...prev, content: html } : prev))} />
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

        <div className="mt-6 grid gap-4">
          {!loading && list.length === 0 && (
            <p className="py-8 text-center text-[#655b51]">Belum ada artikel.</p>
          )}
          {list.map((a) => (
            <article key={a.id} className="overflow-hidden border border-[#281311]/15 bg-white shadow-sm">
              {a.thumbnail ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={a.thumbnail} alt="" className="aspect-[16/8] w-full object-cover" />
              ) : (
                <div className="flex aspect-[16/8] w-full items-center justify-center bg-[#f4ecdc] text-sm text-[#776a5e]">Tanpa gambar</div>
              )}
              <div className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-montserrat text-lg font-bold text-[#281311]">{a.title}</h3>
                  <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${a.status === "published" ? "bg-[#3f7d3a]/15 text-[#3f7d3a]" : "bg-[#9b5c31]/15 text-[#9b5c31]"}`}>{a.status}</span>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#776a5e]">
                  {a.published_at && <span>{new Date(a.published_at).toLocaleDateString("id-ID")}</span>}
                  <span>/{a.slug}</span>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-[#655b51]">{excerptHtml(a.content) || "—"}</p>
                <div className="mt-4 flex gap-4 text-sm font-semibold">
                  <button type="button" onClick={() => setForm({ id: a.id, title: a.title, slug: a.slug, status: a.status === "published" ? "published" : "draft", published_at: isoToLocalInput(a.published_at), thumbnail: a.thumbnail ?? "", content: a.content ?? "" })} className="text-[#9b5c31] underline-offset-4 hover:underline">Edit</button>
                  <button type="button" onClick={() => remove(a)} className="text-[#a33126] underline-offset-4 hover:underline">Hapus</button>
                </div>
              </div>
            </article>
          ))}
        </div>
        <p className="mt-2 text-xs text-[#776a5e]">{list.length} artikel.</p>
      </div>
    </section>
  );
}
