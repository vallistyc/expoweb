import Link from "next/link";
import Image from "next/image";
import { createSupabaseServerClient } from "../lib/supabase-server";

export const instant = false;

type Lembaga = {
  id_lembaga: string;
  nama_lembaga: string;
  logo: string;
  jenis: string;
};

export default async function LembagaPage() {
  const supabase = createSupabaseServerClient();

  if (!supabase) {
    return (
      <main className="min-h-screen bg-black px-5 py-20 text-center text-[#EEC57A]">
        Gagal menghubungkan ke database, periksa Environment Variables.
      </main>
    );
  }

  const { data, error } = await supabase
    .schema("expoweb")
    .from("lembaga")
    .select("id_lembaga, nama_lembaga, logo, jenis")
    .eq("aktif", true)
    .order("urutan", { ascending: true })
    .order("nama_lembaga", { ascending: true });

  if (error) {
    return (
      <main className="min-h-screen bg-black px-5 py-20 text-center text-[#EEC57A]">
        Gagal mengambil data dari database: {error.message}
      </main>
    );
  }

  const list = (data ?? []) as Lembaga[];

  const groups = new Map<string, Lembaga[]>();
  for (const lembaga of list) {
    const key = lembaga.jenis?.trim() || "Lainnya";
    const bucket = groups.get(key);
    if (bucket) bucket.push(lembaga);
    else groups.set(key, [lembaga]);
  }

  return (
    <main className="min-h-screen bg-black px-5 py-16 text-[#EEC57A] md:px-10 lg:px-20">
      <div className="mx-auto max-w-6xl">
        <div className="text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-2 font-mileast text-sm uppercase tracking-[0.25em] text-[#EEC57A]/70 transition-colors hover:text-[#EEC57A]"
          >
            ← Kembali
          </Link>
          <h1 className="mt-6 flex flex-col bg-linear-to-r from-[#5A3A00] via-[#EF9A00] to-[#5A3A00] bg-clip-text font-arexa text-6xl leading-none text-transparent md:text-8xl">
            LEMBAGA
          </h1>
          <p className="mt-4 font-kastemo text-xl text-[#EEC57A]">
            {list.length} lembaga berpartisipasi di EXCAMP 27
          </p>
        </div>

        {list.length === 0 && (
          <p className="mt-16 text-center font-montserrat text-white/70">
            Belum ada data lembaga.
          </p>
        )}

        {[...groups.entries()].map(([jenis, items]) => (
          <section key={jenis} className="mt-14">
            <h2 className="border-b border-[#EEC57A]/25 pb-2 font-kastemo text-3xl text-[#EEC57A]">
              {jenis}
            </h2>
            <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {items.map((lembaga) => (
                <div
                  key={lembaga.id_lembaga}
                  className="flex flex-col items-center gap-3 border border-[#EEC57A]/25 bg-[#160602] p-5 transition-colors hover:border-[#EEC57A]"
                >
                  {lembaga.logo ? (
                    <Image
                      src={lembaga.logo}
                      alt={lembaga.nama_lembaga}
                      width={160}
                      height={160}
                      className="h-20 w-20 rounded-full bg-white object-contain p-1"
                    />
                  ) : (
                    <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#EEC57A]/10 text-xs text-[#EEC57A]/50">
                      logo
                    </div>
                  )}
                  <p className="text-center font-montserrat text-sm leading-snug text-white">
                    {lembaga.nama_lembaga}
                  </p>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
