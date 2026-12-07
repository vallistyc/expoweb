import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createSupabaseServerClient } from "../../lib/supabase-server";
import sanitizeHtml from "sanitize-html";

type Article = {
    id: string;
    title: string;
    slug: string;
    thumbnail: string;
    content: string | null;
    status: string;
    published_at: string;
};

type ArticlePageProps = {
    params: Promise<{ slug: string }>;
};

export const instant = false;

async function getArticle(slug: string) {
    const supabase = createSupabaseServerClient();

    if (!supabase) {
        return { article: null, error: "Database belum dikonfigurasi." };
    }

    const { data, error } = await supabase
        .schema("expoweb")
        .from("articles")
        .select("id, title, slug, thumbnail, content, status, published_at")
        .eq("slug", slug)
        .eq("status", "published")
        .maybeSingle();

    if (error) {
        return { article: null, error: error.message };
    }

    return { article: data as Article | null, error: null };
}

export async function generateMetadata({ params }: ArticlePageProps): Promise<Metadata> {
    const { slug } = await params;
    const { article } = await getArticle(slug);

    return {
        title: article ? `${article.title} | EXCAMP 27` : "Artikel | EXCAMP 27",
        description: article?.title || "Artikel terbaru dari Expo Campus.",
    };
}

export default async function ArticleDetailPage({ params }: ArticlePageProps) {
    const { slug } = await params;
    const { article, error } = await getArticle(slug);

    if (error) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-[#080808] px-6 text-center text-red-300">
                Gagal memuat artikel: {error}
            </main>
        );
    }

    if (!article) notFound();

    const formattedDate = new Intl.DateTimeFormat("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
    }).format(new Date(article.published_at));
    const rawContent = article.content ?? "";
    const isHtml = rawContent.includes("<");
    const cleanHtml = isHtml
      ? sanitizeHtml(rawContent, {
          allowedTags: ["p", "h2", "h3", "h4", "ul", "ol", "li", "strong", "em", "b", "i", "u", "a", "blockquote", "img", "br", "hr"],
          allowedAttributes: { a: ["href", "target", "rel"], img: ["src", "alt", "title"] },
          allowedSchemes: ["http", "https"],
          transformTags: { a: sanitizeHtml.simpleTransform("a", { rel: "noopener noreferrer", target: "_blank" }) },
        })
      : null;
    const legacyParas = !isHtml && rawContent
      ? rawContent.replace(/\\n|\/n/g, "\n").split(/\n+/).map((s) => s.trim()).filter(Boolean)
      : [];

    return (
        <main className="min-h-screen bg-[#080808] px-5 pb-20 pt-32 text-white sm:px-8 lg:px-12">
            <article className="mx-auto max-w-5xl">
                <Link
                    href="/articles"
                    className="mb-10 inline-flex items-center gap-2 text-sm text-white/60 transition hover:text-[#EEC57A]"
                >
                    <span aria-hidden="true">←</span> Kembali ke artikel
                </Link>

                <h1 className="mx-auto max-w-3xl text-center font-poppins text-3xl font-bold leading-tight text-[#EEC57A] sm:text-5xl">
                    {article.title}
                </h1>
                <p className="mt-4 text-center text-xs font-medium uppercase tracking-[0.2em] text-white/50">
                    {formattedDate}
                </p>

                <div className="relative mt-10 aspect-[16/8] overflow-hidden rounded-3xl border border-white/10 bg-white/10">
                    <Image
                        src={article.thumbnail}
                        alt={article.title}
                        fill
                        priority
                        sizes="(max-width: 1024px) 100vw, 1024px"
                        className="object-cover"
                    />
                </div>

                <div className="article-body mx-auto mt-10 max-w-3xl border-l-2 border-[#EEC57A] pl-6 text-lg leading-8 text-white/70">
                    {cleanHtml ? (
                        <div dangerouslySetInnerHTML={{ __html: cleanHtml }} />
                    ) : legacyParas.length > 0 ? (
                        legacyParas.map((para, i) => <p key={i}>{para}</p>)
                    ) : (
                        <p>Informasi lengkap mengenai artikel ini akan segera tersedia.</p>
                    )}
                </div>

                <style>{`
                    .article-body h2{font-size:1.6rem;font-weight:700;color:#fff;margin:1.25rem 0 .6rem}
                    .article-body h3{font-size:1.3rem;font-weight:700;color:#fff;margin:1rem 0 .5rem}
                    .article-body h4{font-size:1.1rem;font-weight:700;color:#fff;margin:.9rem 0 .4rem}
                    .article-body p{margin:.75rem 0}
                    .article-body ul{list-style:disc;padding-left:1.5rem;margin:.75rem 0}
                    .article-body ol{list-style:decimal;padding-left:1.5rem;margin:.75rem 0}
                    .article-body li{margin:.25rem 0}
                    .article-body a{color:#EEC57A;text-decoration:underline}
                    .article-body blockquote{border-left:3px solid #EEC57A;padding-left:1rem;margin:1rem 0;color:rgba(255,255,255,.6)}
                    .article-body img{max-width:100%;height:auto;border-radius:.75rem;margin:1rem 0}
                    .article-body hr{border:0;border-top:1px solid rgba(255,255,255,.15);margin:1.5rem 0}
                `}</style>
            </article>
        </main>
    );
}