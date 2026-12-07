import { getSetting } from "@/app/lib/site-settings";

// Publik: URL guidebook (null jika belum diset).
export async function GET() {
  const url = await getSetting("guidebook_url");
  return Response.json({ url: url && url.trim() ? url.trim() : null }, { headers: { "Cache-Control": "no-store" } });
}
