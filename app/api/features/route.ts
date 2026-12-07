import { getFeatureLocks } from "@/app/lib/feature-locks";

// Endpoint publik (tanpa auth): hanya memetakan status kunci, tanpa data sensitif.
export async function GET() {
  const locks = await getFeatureLocks();
  return Response.json({ locks }, { headers: { "Cache-Control": "no-store" } });
}
