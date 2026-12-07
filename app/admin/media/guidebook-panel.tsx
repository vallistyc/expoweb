"use client";

import { useEffect, useState } from "react";

export default function GuidebookPanel() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/admin/guidebook", { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json();
        if (!active) return;
        if (response.ok) setUrl(data.url ?? "");
        else setMsg(data.error || "Gagal memuat URL guidebook.");
        setLoading(false);
      })
      .catch(() => {
        if (active) { setLoading(false); setMsg("Koneksi bermasalah saat memuat."); }
      });
    return () => { active = false; };
  }, []);

  async function save() {
    setSaving(true);
    setMsg("");
    try {
      const response = await fetch("/api/admin/guidebook", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = await response.json();
      if (!response.ok) { setMsg(data.error || "Gagal menyimpan."); return; }
      setMsg(url.trim() ? "Tersimpan. Tombol 'Download Guidebook' di beranda aktif." : "Guidebook dikosongkan.");
    } catch {
      setMsg("Koneksi bermasalah saat menyimpan.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mb-6 border border-[#281311]/15 bg-[#fffcf6] p-6 shadow-xl shadow-[#281311]/5 sm:p-8">
      <p className="mb-1 font-kastemo text-[0.95rem] tracking-[0.12em] text-[#9b5c31] uppercase">Dokumen</p>
      <h2 className="font-montserrat text-xl font-bold text-[#281311]">URL Guidebook</h2>
      <p className="mt-2 text-sm leading-relaxed text-[#655b51]">
        Tautan file guidebook (PDF) untuk tombol <b>Download Guidebook</b> di beranda. Kosongkan untuk menonaktifkan tombol.
      </p>

      {loading ? (
        <p className="mt-4 text-sm text-[#655b51]">Memuat…</p>
      ) : (
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <label className="grid min-w-0 flex-1 gap-1 text-sm font-semibold text-[#281311]" style={{ flexBasis: "100%" }}>
            <span>URL file</span>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://…/guidebook.pdf"
              className="min-h-12 w-full border border-[#d7cbbb] bg-white px-3 py-2 text-sm font-normal"
            />
          </label>
          <button
            type="button"
            onClick={save}
            disabled={saving}
            className="border-0 bg-[#9b5c31] px-5 py-2 font-montserrat text-sm font-bold text-white transition-colors hover:bg-[#281311] disabled:opacity-50"
          >
            {saving ? "Menyimpan…" : "Simpan"}
          </button>
        </div>
      )}

      {msg && <p className="mt-3 text-sm font-semibold text-[#714526]">{msg}</p>}
    </div>
  );
}
