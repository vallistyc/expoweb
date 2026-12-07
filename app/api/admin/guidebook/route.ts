import { isAdminAuthenticated, isSameOriginRequest } from "@/app/lib/require-admin";
import { getSetting, setSetting } from "@/app/lib/site-settings";
import { writeAudit } from "@/app/lib/audit";

export async function GET() {
  if (!(await isAdminAuthenticated())) return Response.json({ error: "Sesi admin tidak valid." }, { status: 401 });
  const url = await getSetting("guidebook_url");
  return Response.json({ url: url ?? "" }, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(request: Request) {
  if (!(await isAdminAuthenticated())) return Response.json({ error: "Sesi admin tidak valid." }, { status: 401 });
  if (!isSameOriginRequest(request)) return Response.json({ error: "Permintaan tidak berasal dari situs ini." }, { status: 403 });

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: "Data tidak dapat dibaca." }, { status: 400 });
  }

  const url = String(body.url ?? "").trim();
  if (url && !/^https?:\/\//i.test(url)) {
    return Response.json({ error: "URL harus diawali http:// atau https://." }, { status: 400 });
  }

  const result = await setSetting("guidebook_url", url);
  if (!result.ok) return Response.json({ error: "Gagal menyimpan: " + result.error }, { status: 500 });

  await writeAudit({ action: "update", entity: "guidebook", entityId: "guidebook_url", summary: url ? "Guidebook diperbarui" : "Guidebook dikosongkan", request });
  return Response.json({ ok: true, url });
}
