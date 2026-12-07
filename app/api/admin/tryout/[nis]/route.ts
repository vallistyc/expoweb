import { isAdminAuthenticated, isSameOriginRequest } from "@/app/lib/require-admin";
import { createSupabaseServerClient } from "@/app/lib/supabase-server";
import { writeAudit } from "@/app/lib/audit";

// Edit inline nilai dan/atau tautan sertifikat satu peserta (by NIS).
export async function PATCH(request: Request, { params }: { params: Promise<{ nis: string }> }) {
  if (!(await isAdminAuthenticated())) return Response.json({ error: "Sesi admin tidak valid." }, { status: 401 });
  if (!isSameOriginRequest(request)) return Response.json({ error: "Permintaan tidak berasal dari situs ini." }, { status: 403 });
  const supabase = createSupabaseServerClient();
  if (!supabase) return Response.json({ error: "Database belum dikonfigurasi." }, { status: 503 });

  const { nis } = await params;
  if (!/^\d{1,30}$/.test(nis)) return Response.json({ error: "NIS tidak valid." }, { status: 400 });

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: "Data tidak dapat dibaca." }, { status: 400 });
  }

  const update: Record<string, number | string | null> = {};

  if (body.nilai !== undefined) {
    if (body.nilai === null || String(body.nilai).trim() === "") {
      update.nilai = null;
    } else {
      const n = Number(body.nilai);
      if (!Number.isInteger(n) || n < 0) return Response.json({ error: "Nilai harus bilangan bulat ≥ 0." }, { status: 400 });
      update.nilai = n;
    }
  }

  if (body.sertif !== undefined) {
    const s = body.sertif === null ? "" : String(body.sertif).trim();
    update.sertif = s === "" ? null : s;
  }

  if (Object.keys(update).length === 0) return Response.json({ error: "Tidak ada perubahan." }, { status: 400 });

  const { data, error } = await supabase
    .schema("expoweb").from("peserta_to")
    .update(update)
    .eq("nis", Number(nis))
    .select("nis");

  if (error) return Response.json({ error: "Gagal menyimpan: " + error.message }, { status: 500 });
  if (!data || data.length === 0) return Response.json({ error: "Peserta dengan NIS itu tidak ditemukan." }, { status: 404 });

  await writeAudit({ action: "update", entity: "tryout", entityId: nis, summary: `Edit inline nilai/sertifikat NIS ${nis}`, request });
  return Response.json({ ok: true });
}
