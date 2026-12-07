"use client";

import { useEffect, useState } from "react";

type Faq = { id: string; question: string; answer: string; urutan: number; aktif: boolean };
type Form = { id?: string; question: string; answer: string; urutan: number; aktif: boolean };

export default function FaqClient() {
  const [list, setList] = useState<Faq[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [form, setForm] = useState<Form | null>(null);
  const [saving, setSaving] = useState(false);

  async function load() {
    try {
      const response = await fetch("/api/admin/content/faq", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) { setError(data.error || "Gagal memuat FAQ."); return; }
      setError("");
      setList((data.faq ?? []) as Faq[]);
    } catch {
      setError("Koneksi bermasalah saat memuat.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { queueMicrotask(load); }, []);

  async function save() {
    if (!form) return;
    if (!form.question.trim()) { setError("Pertanyaan wajib diisi."); return; }
    if (!form.answer.trim()) { setError("Jawaban wajib diisi."); return; }
    setSaving(true);
    setError("");
    try {
      const response = await fetch(form.id ? `/api/admin/content/faq/${form.id}` : "/api/admin/content/faq", {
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

  async function remove(f: Faq) {
    if (!window.confirm(`Hapus FAQ "${f.question}"?`)) return;
    setError("");
    try {
      const response = await fetch(`/api/admin/content/faq/${f.id}`, { method: "DELETE" });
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
            <h1 className="font-montserrat text-2xl font-bold sm:text-3xl">FAQ</h1>
          </div>
          {!form && (
            <button type="button" onClick={() => { setError(""); setForm({ question: "", answer: "", urutan: list.length, aktif: true }); }} className="border border-[#281311] bg-[#281311] px-4 py-2 font-montserrat text-sm font-bold text-[#f0c77c] hover:bg-[#f0c77c] hover:text-[#281311]">
              + Tambah FAQ
            </button>
          )}
        </div>

        {error && <p role="alert" className="mt-4 text-sm font-semibold text-[#a33126]">{error}</p>}

        {form && (
          <div className="mt-6 grid gap-4 border border-[#281311]/15 bg-[#f4ecdc]/50 p-5">
            <label className={labelClass}>
              <span>Pertanyaan *</span>
              <input className={inputClass} value={form.question} onChange={(e) => setForm({ ...form, question: e.target.value })} maxLength={240} />
            </label>
            <label className={labelClass}>
              <span>Jawaban *</span>
              <textarea className="min-h-28 w-full border border-[#d7cbbb] bg-white px-3 py-2 text-sm" value={form.answer} onChange={(e) => setForm({ ...form, answer: e.target.value })} rows={4} maxLength={4000} />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className={labelClass}>
                <span>Urutan</span>
                <input type="number" className={inputClass} value={form.urutan} onChange={(e) => setForm({ ...form, urutan: Number(e.target.value) })} />
              </label>
              <label className="flex items-center gap-2 self-end text-sm font-semibold text-[#281311]">
                <input type="checkbox" checked={form.aktif} onChange={(e) => setForm({ ...form, aktif: e.target.checked })} className="size-4" />
                Tampilkan (aktif)
              </label>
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
          <div className="mt-6 grid gap-4">
            {loading && <p className="py-8 text-center text-[#655b51]">Memuat…</p>}
            {!loading && list.length === 0 && <p className="py-8 text-center text-[#655b51]">Belum ada FAQ.</p>}
            {list.map((f) => (
              <article key={f.id} className="border border-[#281311]/15 bg-white p-4 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-montserrat text-base font-bold text-[#281311]">{f.question}</h3>
                  <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${f.aktif ? "bg-[#3f7d3a]/15 text-[#3f7d3a]" : "bg-[#a33126]/15 text-[#a33126]"}`}>{f.aktif ? "aktif" : "nonaktif"}</span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-[#655b51]">{f.answer}</p>
                <div className="mt-1 text-xs text-[#776a5e]">urutan {f.urutan}</div>
                <div className="mt-3 flex gap-4 text-sm font-semibold">
                  <button type="button" onClick={() => { setError(""); setForm({ id: f.id, question: f.question, answer: f.answer, urutan: f.urutan, aktif: f.aktif }); }} className="text-[#9b5c31] underline-offset-4 hover:underline">Edit</button>
                  <button type="button" onClick={() => remove(f)} className="text-[#a33126] underline-offset-4 hover:underline">Hapus</button>
                </div>
              </article>
            ))}
          </div>
        )}
        {!form && <p className="mt-2 text-xs text-[#776a5e]">{list.length} FAQ.</p>}
      </div>
    </section>
  );
}
