"use client";

import { useEffect, useMemo, useState } from "react";

type Peserta = { nis: number; nama: string; kelas: string; wa: string; nilai: number | null; sertif: string | null };
type Edit = { nilai: string; sertif: string };

export default function PesertaClient() {
  const [rows, setRows] = useState<Peserta[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [edits, setEdits] = useState<Record<number, Edit>>({});
  const [savingNis, setSavingNis] = useState<number | null>(null);
  const [rowMsg, setRowMsg] = useState<Record<number, string>>({});

  const [fKelas, setFKelas] = useState("all");
  const [fNilai, setFNilai] = useState("all");
  const [fSertih, setFSertih] = useState("all");
  const [q, setQ] = useState("");

  async function load() {
    try {
      const response = await fetch("/api/admin/tryout", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) { setError(data.error || "Gagal memuat data peserta."); return; }
      setError("");
      const list = (data.peserta ?? []) as Peserta[];
      setRows(list);
      setEdits(Object.fromEntries(list.map((p) => [p.nis, { nilai: p.nilai === null ? "" : String(p.nilai), sertif: p.sertif ?? "" }])));
    } catch {
      setError("Koneksi bermasalah saat memuat data.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { queueMicrotask(load); }, []);

  const kelasOptions = useMemo(
    () => Array.from(new Set(rows.map((r) => r.kelas))).sort((a, b) => a.localeCompare(b)),
    [rows],
  );

  const filtered = useMemo(
    () =>
      rows.filter((r) => {
        if (fKelas !== "all" && r.kelas !== fKelas) return false;
        if (fNilai === "ada" && r.nilai === null) return false;
        if (fNilai === "belum" && r.nilai !== null) return false;
        if (fSertih === "ada" && !r.sertif) return false;
        if (fSertih === "belum" && r.sertif) return false;
        if (q && !String(r.nis).includes(q.trim()) && !r.nama.toLowerCase().includes(q.trim().toLowerCase())) return false;
        return true;
      }),
    [rows, fKelas, fNilai, fSertih, q],
  );

  async function handleExport() {
    try {
      const response = await fetch("/api/admin/tryout/export", { cache: "no-store" });
      if (!response.ok) { setError("Gagal membuat file export."); return; }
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
      setError("Koneksi bermasalah saat export.");
    }
  }

  function setEdit(nis: number, field: keyof Edit, value: string) {
    setEdits((prev) => ({ ...prev, [nis]: { ...prev[nis], [field]: value } }));
  }

  async function saveRow(nis: number) {
    const ed = edits[nis];
    if (!ed) return;
    setSavingNis(nis);
    setRowMsg((prev) => ({ ...prev, [nis]: "" }));
    try {
      const response = await fetch(`/api/admin/tryout/${nis}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nilai: ed.nilai, sertif: ed.sertif }),
      });
      const data = await response.json();
      if (!response.ok) { setRowMsg((prev) => ({ ...prev, [nis]: data.error || "Gagal menyimpan." })); return; }
      setRows((prev) => prev.map((r) => (r.nis === nis ? { ...r, nilai: ed.nilai === "" ? null : Number(ed.nilai), sertif: ed.sertif === "" ? null : ed.sertif } : r)));
      setRowMsg((prev) => ({ ...prev, [nis]: "Tersimpan" }));
    } catch {
      setRowMsg((prev) => ({ ...prev, [nis]: "Koneksi bermasalah." }));
    } finally {
      setSavingNis(null);
    }
  }

  const inputClass = "min-h-10 w-full border border-[#d7cbbb] bg-white px-2 py-1 text-sm";

  return (
    <section className="mx-auto mt-6 w-full max-w-6xl px-4 sm:px-6 lg:px-8">
      <div className="border border-[#281311]/15 bg-[#fffcf6] p-6 shadow-xl shadow-[#281311]/5 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="mb-1 font-kastemo text-[0.95rem] tracking-[0.12em] text-[#9b5c31] uppercase">Try Out SNBT</p>
            <h1 className="font-montserrat text-2xl font-bold sm:text-3xl">Data Peserta</h1>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => { setLoading(true); load(); }} disabled={loading} className="border border-[#281311]/30 px-4 py-2 font-montserrat text-sm font-semibold text-[#281311] hover:bg-[#281311]/5 disabled:opacity-60">
              {loading ? "Memuat…" : "Muat ulang"}
            </button>
            <button type="button" onClick={handleExport} className="border border-[#281311] bg-[#281311] px-4 py-2 font-montserrat text-sm font-bold text-[#f0c77c] hover:bg-[#f0c77c] hover:text-[#281311]">
              Export xlsx
            </button>
          </div>
        </div>

        <div className="mt-5 grid gap-3 border-t border-[#281311]/10 pt-5 sm:grid-cols-2 lg:grid-cols-4">
          <label className="grid gap-1 text-xs font-semibold text-[#281311]">
            <span>Cari NIS / nama</span>
            <input value={q} onChange={(e) => setQ(e.target.value)} className={inputClass} placeholder="mis. 8464 / budi" />
          </label>
          <label className="grid gap-1 text-xs font-semibold text-[#281311]">
            <span>Kelas</span>
            <select value={fKelas} onChange={(e) => setFKelas(e.target.value)} className={inputClass}>
              <option value="all">Semua kelas</option>
              {kelasOptions.map((k) => <option key={k} value={k}>{k}</option>)}
            </select>
          </label>
          <label className="grid gap-1 text-xs font-semibold text-[#281311]">
            <span>Status nilai</span>
            <select value={fNilai} onChange={(e) => setFNilai(e.target.value)} className={inputClass}>
              <option value="all">Semua</option>
              <option value="ada">Sudah dinilai</option>
              <option value="belum">Belum dinilai</option>
            </select>
          </label>
          <label className="grid gap-1 text-xs font-semibold text-[#281311]">
            <span>Status sertifikat</span>
            <select value={fSertih} onChange={(e) => setFSertih(e.target.value)} className={inputClass}>
              <option value="all">Semua</option>
              <option value="ada">Sudah ada</option>
              <option value="belum">Belum ada</option>
            </select>
          </label>
        </div>

        {error && <p role="alert" className="mt-4 text-sm font-semibold text-[#a33126]">{error}</p>}

        <div className="mt-5 max-h-[32rem] overflow-auto border border-[#281311]/15">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="sticky top-0 bg-[#281311] text-[#f0c77c]">
              <tr>
                <th className="px-3 py-2 font-semibold">NIS</th>
                <th className="px-3 py-2 font-semibold">Nama</th>
                <th className="px-3 py-2 font-semibold">Kelas</th>
                <th className="px-3 py-2 font-semibold">WhatsApp</th>
                <th className="px-3 py-2 font-semibold">Nilai</th>
                <th className="px-3 py-2 font-semibold">Tautan Sertifikat</th>
                <th className="px-3 py-2 font-semibold"></th>
              </tr>
            </thead>
            <tbody>
              {!loading && filtered.length === 0 && (
                <tr><td colSpan={7} className="px-3 py-6 text-center text-[#655b51]">{rows.length === 0 ? "Belum ada peserta terdaftar." : "Tidak ada peserta untuk filter ini."}</td></tr>
              )}
              {filtered.map((r) => {
                const ed = edits[r.nis] ?? { nilai: "", sertif: "" };
                return (
                  <tr key={r.nis} className="border-t border-[#281311]/10 odd:bg-white even:bg-[#f4ecdc]/40 align-top">
                    <td className="px-3 py-2 tabular-nums">{r.nis}</td>
                    <td className="px-3 py-2">{r.nama}</td>
                    <td className="px-3 py-2">{r.kelas}</td>
                    <td className="px-3 py-2 break-all">{r.wa}</td>
                    <td className="px-3 py-2">
                      <input type="number" min={0} value={ed.nilai} onChange={(e) => setEdit(r.nis, "nilai", e.target.value)} className="min-h-10 w-24 border border-[#d7cbbb] bg-white px-2 py-1 text-sm" />
                    </td>
                    <td className="px-3 py-2">
                      <input type="url" value={ed.sertif} onChange={(e) => setEdit(r.nis, "sertif", e.target.value)} placeholder="https://…" className="min-h-10 w-full min-w-48 border border-[#d7cbbb] bg-white px-2 py-1 text-sm" />
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      <button type="button" onClick={() => saveRow(r.nis)} disabled={savingNis === r.nis} className="border-0 bg-[#9b5c31] px-3 py-2 font-montserrat text-xs font-bold text-white hover:bg-[#281311] disabled:opacity-50">
                        {savingNis === r.nis ? "Menyimpan…" : "Simpan"}
                      </button>
                      {rowMsg[r.nis] && <span className={`ml-2 text-xs ${rowMsg[r.nis] === "Tersimpan" ? "text-[#3f7d3a]" : "text-[#a33126]"}`}>{rowMsg[r.nis]}</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-[#776a5e]">{filtered.length} dari {rows.length} peserta.</p>
      </div>
    </section>
  );
}
