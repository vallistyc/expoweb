import Link from "next/link";
import Image from "next/image";
import { createSupabaseServerClient } from "../lib/supabase-server";

export const instant = false;

type Kampus = {
  id: string;
  nama_kampus: string;
  logo: string;
  jenis: string;
};

const JENIS_LABEL: Record<string, string> = { ptn: "PTN", pts: "PTS" };

function Header({ total }: { total: number }) {
  return (
    <div className="text-center">
      <Link
        href="/"
        className="inline-flex items-center gap-2 font-mileast text-sm uppercase tracking-[0.25em] text-[#EEC57A]/70 transition-colors hover:text-[#EEC57A]"
      >
        ← Kembali
      </Link>
      <h1 className="mt-6 flex flex-col bg-linear-to-r from-[#5A3A00] via-[#EF9A00] to-[#5A3A00] bg-clip-text font-arexa text-6xl leading-none text-transparent md:text-8xl">
        PERGURUAN TINGGI
      </h1>
      <p className="mt-4 font-kastemo text-xl text-[#EEC57A]">
        {total} kampus berpartisipasi di EXCAMP 27
      </p>
    </div>
  );
}

export default async function UniversitiesPage() {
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
    .from("univ")
    .select("id, nama_kampus, logo, jenis")
    .order("jenis", { ascending: true })
    .order("nama_kampus", { ascending: true });

  if (error) {
    return (
      <main className="min-h-screen bg-black px-5 py-20 text-center text-[#EEC57A]">
        Gagal mengambil data dari database: {error.message}
      </main>
    );
  }

  const list = (data ?? []) as Kampus[];

  const groups = new Map<string, Kampus[]>();
  for (const kampus of list) {
    const key = (kampus.jenis || "lainnya").toLowerCase();
    const bucket = groups.get(key);
    if (bucket) bucket.push(kampus);
    else groups.set(key, [kampus]);
  }

  return (
    <main className="min-h-screen bg-black px-5 py-16 text-[#EEC57A] md:px-10 lg:px-20">
      <div className="mx-auto max-w-6xl">
        <Header total={list.length} />

        {list.length === 0 && (
          <p className="mt-16 text-center font-montserrat text-white/70">
            Belum ada data perguruan tinggi.
          </p>
        )}

        {[...groups.entries()].map(([jenis, items]) => (
          <section key={jenis} className="mt-14">
            <h2 className="border-b border-[#EEC57A]/25 pb-2 font-kastemo text-3xl text-[#EEC57A]">
              {JENIS_LABEL[jenis] ?? jenis}
            </h2>
            <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {items.map((kampus) => (
                <div
                  key={kampus.id}
                  className="flex flex-col items-center gap-3 border border-[#EEC57A]/25 bg-[#160602] p-5 transition-colors hover:border-[#EEC57A]"
                >
                  {kampus.logo ? (
                    <Image
                      src={kampus.logo}
                      alt={kampus.nama_kampus}
                      width={160}
                      height={160}
                      className="h-20 w-auto object-contain"
                    />
                  ) : (
                    <div className="flex h-20 w-20 items-center justify-center bg-[#EEC57A]/10 text-xs text-[#EEC57A]/50">
                      logo
                    </div>
                  )}
                  <p className="text-center font-montserrat text-sm leading-snug text-white">
                    {kampus.nama_kampus}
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
