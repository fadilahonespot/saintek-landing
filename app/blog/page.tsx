import Link from "next/link";
import Image from "next/image";
import { Calendar, ArrowRight, ChevronLeft, ChevronRight, Tags, User } from "lucide-react";
import { getArticlesPaginated, getCategories, excerpt, resolveStrapiMediaUrl, hydrateArticleAuthor } from "@/lib/strapi";

const PAGE_SIZE = 9;

function buildBlogUrl(params: { page?: number; category?: string }) {
  const q = new URLSearchParams();
  if (params.category) q.set("category", params.category);
  if (params.page && params.page > 1) q.set("page", String(params.page));
  const s = q.toString();
  return s ? `/blog?${s}` : "/blog";
}

type Props = { searchParams: Promise<{ page?: string; category?: string }> };

export default async function BlogList({ searchParams }: Props) {
  const { page: pageParam, category: categoryParam } = await searchParams;
  const page = Math.max(1, parseInt(pageParam ?? "1", 10) || 1);
  const categorySlug = categoryParam?.trim() || undefined;
  const [categories, { articles: rawArticles, pagination }] = await Promise.all([
    getCategories(),
    getArticlesPaginated(page, PAGE_SIZE, categorySlug),
  ]);

  const articles = await Promise.all(rawArticles.map(a => hydrateArticleAuthor(a)));
  const { page: currentPage, pageCount, total } = pagination;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <nav aria-label="Breadcrumb" className="mb-6">
        <ol className="flex flex-wrap items-center gap-1.5 text-sm text-slate-600">
          <li>
            <Link href="/" className="transition-colors hover:text-teal-600 focus-visible:rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-500 focus-visible:outline-offset-2">
              Beranda
            </Link>
          </li>
          <li className="flex items-center gap-1.5">
            <ChevronRight className="h-4 w-4 text-slate-400" aria-hidden />
            <span className="font-medium text-slate-900" aria-current="page">Berita & Artikel</span>
          </li>
        </ol>
      </nav>
      <header className="mb-8 text-center">
        <h1 className="font-serif text-3xl font-bold text-slate-900 sm:text-4xl">
          Berita & Artikel
        </h1>
        <p className="mt-3 text-lg text-slate-600">
          Informasi terbaru dan artikel dari kampus
        </p>
      </header>

      {categories.length > 0 && (
        <div className="mb-8">
          <p className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-600">
            <Tags className="h-4 w-4 text-teal-600" />
            Filter kategori
          </p>
          <ul className="flex flex-wrap gap-2">
            <li>
              <Link
                href={buildBlogUrl({})}
                className={`inline-flex rounded-full px-4 py-2 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-500 focus-visible:outline-offset-2 ${!categorySlug
                  ? "bg-teal-600 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
              >
                Semua
              </Link>
            </li>
            {categories.map((c) => {
              const slug = c.slug ?? c.documentId;
              const isActive = categorySlug === slug;
              return (
                <li key={c.documentId}>
                  <Link
                    href={buildBlogUrl({ category: slug })}
                    className={`inline-flex rounded-full px-4 py-2 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-500 focus-visible:outline-offset-2 ${isActive ? "bg-teal-600 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                      }`}
                  >
                    {c.name ?? c.slug ?? "Kategori"}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {articles.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-12 text-center">
          <p className="text-slate-500">
            {categorySlug
              ? "Tidak ada artikel dalam kategori ini."
              : "Belum ada artikel. Tambahkan artikel di Strapi Content Manager."}
          </p>
        </div>
      ) : (
        <>
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {articles.map((article) => {
              const coverImage = article.coverImage ? resolveStrapiMediaUrl(article.coverImage) : null;
              return (
                <li key={article.documentId} className="rounded-xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md">
                  <Link href={`/blog/${article.slug ?? article.documentId}`}>
                    {coverImage && (
                      <div className="relative h-48 w-full overflow-hidden rounded-t-xl">
                        <Image
                          src={coverImage}
                          alt={article.title ?? "Cover artikel"}
                          fill
                          className="object-cover"
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        />
                      </div>
                    )}
                    <div className="p-5">
                      <h2 className="font-serif text-lg font-semibold text-slate-900 line-clamp-2">
                        {article.title ?? "Tanpa judul"}
                      </h2>
                      {(article.excerpt || article.content) ? (
                        <p className="mt-2 text-sm leading-relaxed text-slate-600 line-clamp-3">
                          {typeof article.excerpt === "string" ? article.excerpt : excerpt(article.content, 150)}
                        </p>
                      ) : null}
                      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                        {article.publishedAt && (
                          <time
                            dateTime={article.publishedAt}
                            className="flex items-center gap-1 text-xs text-slate-400"
                          >
                            <Calendar className="h-3.5 w-3.5 shrink-0" />
                            {new Date(article.publishedAt).toLocaleDateString("id-ID", {
                              day: "numeric",
                              month: "long",
                              year: "numeric",
                            })}
                          </time>
                        )}
                        {(article.authorData?.name || article.author) && (
                          <span className="flex items-center gap-1 text-xs text-slate-400">
                            <User className="h-3.5 w-3.5 shrink-0" />
                            <span className="truncate max-w-[120px]">
                              {article.authorData?.name || article.author}
                            </span>
                          </span>
                        )}
                      </div>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>

          {pageCount > 1 && (
            <nav className="mt-10 flex flex-wrap items-center justify-center gap-2" aria-label="Navigasi halaman artikel">
              {currentPage > 1 ? (
                <Link
                  href={buildBlogUrl({ page: currentPage - 1, category: categorySlug })}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-teal-700"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Sebelumnya
                </Link>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-lg border border-slate-100 bg-slate-50 px-4 py-2 text-sm text-slate-400" aria-hidden>
                  <ChevronLeft className="h-4 w-4" />
                  Sebelumnya
                </span>
              )}
              <span className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-sm text-slate-600">
                Halaman {currentPage} dari {pageCount}
                {total > 0 && (
                  <span className="ml-1 text-slate-500">({total} artikel)</span>
                )}
              </span>
              {currentPage < pageCount ? (
                <Link
                  href={buildBlogUrl({ page: currentPage + 1, category: categorySlug })}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-teal-700"
                >
                  Berikutnya
                  <ChevronRight className="h-4 w-4" />
                </Link>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-lg border border-slate-100 bg-slate-50 px-4 py-2 text-sm text-slate-400" aria-hidden>
                  Berikutnya
                  <ChevronRight className="h-4 w-4" />
                </span>
              )}
            </nav>
          )}
        </>
      )}

      <div className="mt-10 text-center">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-full border border-slate-300 px-5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <ArrowRight className="h-4 w-4 rotate-180" />
          Kembali ke Beranda
        </Link>
      </div>
    </div>
  );
}
