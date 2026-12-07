"use client";

import { useCallback, useEffect, useState } from "react";

type Log = { id: string; actor: string | null; action: string; entity: string; entity_id: string | null; summary: string | null; created_at: string };

const ENTITIES = ["auth", "articles", "program", "pemateri", "univ", "lembaga", "pembagian", "tryout", "media"];
const ACTIONS = ["login", "login_failed", "create", "update", "delete", "import", "upload", "remove"];

export default function AuditClient() {
  const [logs, setLogs] = useState<Log[]>([]);
  const [entity, setEntity] = useState("");
  const [action, setAction] = useState("");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (entity) params.set("entity", entity);
      if (action) params.set("action", action);
      if (q.trim()) params.set("q", q.trim());
      const response = await fetch(`/api/admin/audit?${params.toString()}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) { setError(data.error || "Gagal memuat log."); setLogs([]); return; }
      setError("");
      setLogs((data.logs ?? []) as Log[]);
    } catch {
      setError("Koneksi bermasalah saat memuat log.");
      setLogs([]);
    } finally {
      setLoading(false);
    }
  }, [entity, action, q]);

  useEffect(() => { queueMicrotask(load); }, [load]);

  const selectClass = "min-h-10 border border-[#d7cbbb] bg-white px-3 py-1 text-sm";

  return (
    <section className="mx-auto mt-6 w-full max-w-6xl px-4 sm:px-6 lg:px-8">
      <div className="border border-[#281311]/15 bg-[#fffcf6] p-6 shadow-xl shadow-[#281311]/5 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="mb-1 font-kastemo text-[0.95rem] tracking-[0.12em] text-[#9b5c31] uppercase">Sistem</p>
            <h1 className="font-montserrat text-2xl font-bold sm:text-3xl">Audit Log</h1>
          </div>
          <button type="button" onClick={() => { setLoading(true); load(); }} disabled={loading} className="border border-[#281311]/30 px-4 py-2 font-montserrat text-sm font-semibold text-[#281311] hover:bg-[#281311]/5 disabled:opacity-60">
            {loading ? "Memuat…" : "Muat ulang"}
          </button>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3 border-b border-[#281311]/10 pb-4">
          <select value={entity} onChange={(e) => setEntity(e.target.value)} className={selectClass}>
            <option value="">Semua entitas</option>
            {ENTITIES.map((en) => <option key={en} value={en}>{en}</option>)}
          </select>
          <select value={action} onChange={(e) => setAction(e.target.value)} className={selectClass}>
            <option value="">Semua aksi</option>
            {ACTIONS.map((ac) => <option key={ac} value={ac}>{ac}</option>)}
          </select>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari ringkasan / id…" className="min-h-10 w-full border border-[#d7cbbb] bg-white px-3 py-1 text-sm sm:w-56" />
        </div>

        {error && <p role="alert" className="mt-4 text-sm font-semibold text-[#a33126]">{error}</p>}

        <div className="mt-5 max-h-[34rem] overflow-auto border border-[#281311]/15">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="sticky top-0 bg-[#281311] text-[#f0c77c]">
              <tr>
                <th className="px-3 py-2 font-semibold">Waktu</th>
                <th className="px-3 py-2 font-semibold">Aktor</th>
                <th className="px-3 py-2 font-semibold">Aksi</th>
                <th className="px-3 py-2 font-semibold">Entitas</th>
                <th className="px-3 py-2 font-semibold">ID</th>
                <th className="px-3 py-2 font-semibold">Ringkasan</th>
              </tr>
            </thead>
            <tbody>
              {!loading && logs.length === 0 && (
                <tr><td colSpan={6} className="px-3 py-6 text-center text-[#655b51]">Belum ada log (jalankan migrasi tabel audit &amp; lakukan aksi admin).</td></tr>
              )}
              {logs.map((l) => (
                <tr key={l.id} className="border-t border-[#281311]/10 odd:bg-white even:bg-[#f4ecdc]/40">
                  <td className="whitespace-nowrap px-3 py-2 text-[#655b51]">{new Date(l.created_at).toLocaleString("id-ID")}</td>
                  <td className="px-3 py-2">{l.actor ?? "-"}</td>
                  <td className="px-3 py-2"><span className="rounded bg-[#281311]/5 px-2 py-0.5 text-xs font-semibold text-[#281311]">{l.action}</span></td>
                  <td className="px-3 py-2 text-[#655b51]">{l.entity}</td>
                  <td className="max-w-[12rem] truncate px-3 py-2 text-[#655b51]" title={l.entity_id ?? ""}>{l.entity_id ?? "-"}</td>
                  <td className="px-3 py-2 text-[#281311]">{l.summary ?? "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-[#776a5e]">{logs.length} log ditampilkan.</p>
      </div>
    </section>
  );
}
