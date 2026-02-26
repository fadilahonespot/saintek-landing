import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { Calendar, ArrowLeft, ArrowRight, FileText, ChevronRight, Clock, ChevronLeft, Tags, MessageCircle, ShieldCheck, User } from "lucide-react";
import { getArticleBySlug, getArticles, getCommentsByArticle, hydrateArticleAuthor, incrementArticleViews } from "@/lib/strapi";
import { resolveStrapiMediaUrl } from "@/lib/strapi";
import { ArticleShare } from "@/app/components/ArticleShare";
import { PrintButton } from "@/app/components/PrintButton";
import { CommentForm } from "@/app/components/CommentForm";

type Props = { params: Promise<{ slug: string }> };

export default async function BlogDetail({ params }: Props) {
  const { slug } = await params;
  const [rawArticle, recentArticles, allForNav] = await Promise.all([
    getArticleBySlug(slug),
    getArticles(6),
    getArticles(30),
  ]);
  if (!rawArticle) notFound();

  // Increment views
  await incrementArticleViews(rawArticle.documentId, rawArticle.views || 0);

  const article = await hydrateArticleAuthor(rawArticle);
  const comments = await getCommentsByArticle(article.documentId);

  const rawLatestPosts = recentArticles.filter((a) => (a.slug ?? a.documentId) !== slug).slice(0, 5);
  const latestPosts = await Promise.all(rawLatestPosts.map(a => hydrateArticleAuthor(a)));

  const navIndex = allForNav.findIndex((a) => (a.slug ?? a.documentId) === slug);
  const prevArticle = navIndex > 0 ? allForNav[navIndex - 1] : null;
  const nextArticle = navIndex >= 0 && navIndex < allForNav.length - 1 ? allForNav[navIndex + 1] : null;

  const coverImage = article.coverImage ? resolveStrapiMediaUrl(article.coverImage) : null;
  const plainText = typeof article.content === "string"
    ? article.content.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()
    : (Array.isArray(article.content)
      ? article.content
        .map((b: { children?: { text?: string }[] }) =>
          b.children?.map((c) => c.text ?? "").join("")
        )
        .join(" ")
      : "");
  const wordCount = plainText ? plainText.split(/\s+/).filter(Boolean).length : 0;
  const readMinutes = Math.max(1, Math.ceil(wordCount / 200));
  const content =
    typeof article.content === "string"
      ? article.content
      : Array.isArray(article.content)
        ? article.content
          .map((b: { children?: { text?: string }[] }) =>
            b.children?.map((c) => c.text ?? "").join("")
          )
          .join("\n\n")
        : "";

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <nav aria-label="Breadcrumb" className="mb-6">
        <ol className="flex flex-wrap items-center gap-1.5 text-sm text-slate-600">
          <li>
            <Link href="/" className="transition-colors hover:text-teal-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-500 focus-visible:outline-offset-2 rounded">
              Beranda
            </Link>
          </li>
          <li className="flex items-center gap-1.5">
            <ChevronRight className="h-4 w-4 text-slate-400" aria-hidden />
            <Link href="/blog" className="transition-colors hover:text-teal-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-500 focus-visible:outline-offset-2 rounded">
              Blog
            </Link>
          </li>
          <li className="flex items-center gap-1.5 min-w-0">
            <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
            <span className="truncate font-medium text-slate-900" aria-current="page">
              {article.title ?? "Artikel"}
            </span>
          </li>
        </ol>
      </nav>
      <div className="grid gap-10 lg:grid-cols-[1fr_minmax(300px,400px)]">
        <article>
          <Link
            href="/blog"
            className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-teal-600 hover:text-teal-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Blog
          </Link>

          {coverImage && (
            <div className="relative mb-8 h-64 w-full overflow-hidden rounded-xl sm:h-80">
              <Image
                src={coverImage}
                alt={article.title ?? "Cover artikel"}
                fill
                className="object-cover"
                sizes="100vw"
                priority
              />
            </div>
          )}

          <header>
            <h1 className="font-serif text-3xl font-bold text-slate-900 sm:text-4xl">
              {article.title ?? "Tanpa judul"}
            </h1>
            {article.excerpt && (
              <p className="mt-4 text-lg leading-relaxed text-slate-600">{article.excerpt}</p>
            )}
            <div className="mt-6 flex flex-wrap items-center gap-6 text-sm text-slate-500">
              {article.authorData ? (
                <div className="flex items-center gap-3">
                  <div className="relative h-10 w-10 overflow-hidden rounded-full border border-slate-200 bg-slate-100">
                    {article.authorData.photo ? (
                      <Image
                        src={article.authorData.photo.startsWith('http') ? article.authorData.photo : `${process.env.NEXT_PUBLIC_STRAPI_URL}${article.authorData.photo}`}
                        alt={article.authorData.name}
                        fill
                        className="object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-teal-500 text-white font-bold">
                        {article.authorData.name.charAt(0)}
                      </div>
                    )}
                  </div>
                  <div>
                    <p className="font-bold text-slate-900 leading-none">{article.authorData.name}</p>
                    <p className="text-[11px] text-slate-400 mt-1 uppercase tracking-wider">{article.authorData.bidangKeahlian || 'Penulis'}</p>
                  </div>
                </div>
              ) : article.author ? (
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-slate-400" />
                  <span>
                    <span className="font-medium text-slate-900">Penulis:</span> {article.author}
                  </span>
                </div>
              ) : null}

              <div className="flex flex-wrap items-center gap-4">
                {article.publishedAt && (
                  <time dateTime={article.publishedAt} className="flex items-center gap-1">
                    <Calendar className="h-4 w-4" />
                    {new Date(article.publishedAt).toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}
                  </time>
                )}
                <span className="flex items-center gap-1">
                  <Clock className="h-4 w-4" />
                  Baca ±{readMinutes} menit
                </span>
              </div>
            </div>
            {article.categories && article.categories.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="flex items-center gap-1.5 text-sm font-medium text-slate-500">
                  <Tags className="h-4 w-4 text-teal-600" />
                  Kategori:
                </span>
                {article.categories.map((cat) => (
                  <Link
                    key={cat.documentId}
                    href={`/kategori/${cat.slug ?? cat.documentId}`}
                    className="inline-flex rounded-full bg-teal-100 px-3 py-1 text-sm font-medium text-teal-800 transition-colors hover:bg-teal-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-500 focus-visible:outline-offset-2"
                  >
                    {cat.name ?? cat.slug ?? "Kategori"}
                  </Link>
                ))}
              </div>
            )}
          </header>

          <div
            className="mt-8 max-w-none prose-headings:font-serif prose-headings:text-slate-900 prose-p:text-slate-700 prose-p:leading-relaxed prose-a:text-teal-600 prose-a:no-underline hover:prose-a:underline prose-strong:text-slate-900 [&_img]:rounded-2xl [&_img]:shadow-xl [&_img]:mx-auto [&_img]:block [&_img]:my-10 [&_blockquote]:border-l-4 [&_blockquote]:border-teal-500 [&_blockquote]:bg-slate-50 [&_blockquote]:py-6 [&_blockquote]:pl-8 [&_blockquote]:pr-6 [&_blockquote]:my-10 [&_blockquote]:rounded-r-2xl [&_blockquote]:italic [&_blockquote]:text-slate-600 [&_blockquote_p]:m-0 [&_pre]:bg-slate-900 [&_pre]:p-6 [&_pre]:rounded-2xl [&_pre]:shadow-2xl [&_pre]:my-8 [&_pre]:text-slate-100 [&_pre]:overflow-x-auto [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:mt-12 [&_h2]:mb-6 [&_h2]:text-slate-900 [&_h2]:font-serif [&_h3]:text-xl [&_h3]:font-bold [&_h3]:mt-10 [&_h3]:mb-4 [&_h3]:text-slate-900 [&_h3]:font-serif [&_ul]:list-disc [&_ul]:ml-6 [&_ul]:my-4 [&_ul]:space-y-1 [&_ol]:list-decimal [&_ol]:ml-6 [&_ol]:my-4 [&_ol]:space-y-1 [&_li]:pl-1 [&_li]:text-slate-700"
            dangerouslySetInnerHTML={
              typeof article.content === "string" && (article.content.includes("<") || article.content.includes("&nbsp;"))
                ? { __html: article.content }
                : undefined
            }
          >
            {typeof content === "string" && !(content.includes("<") || content.includes("&nbsp;")) ? (
              <div className="whitespace-pre-wrap text-slate-700 leading-relaxed">{content}</div>
            ) : null}
          </div>

          {(prevArticle || nextArticle) && (
            <nav className="mt-10 flex flex-col gap-4 border-t border-slate-200 pt-8 sm:flex-row sm:justify-between print:hidden" aria-label="Navigasi artikel">
              {prevArticle ? (
                <Link
                  href={`/blog/${prevArticle.slug ?? prevArticle.documentId}`}
                  className="group flex min-w-0 flex-1 items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-3 transition-colors hover:border-teal-200 hover:bg-teal-50/30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-500 focus-visible:outline-offset-2"
                >
                  <ChevronLeft className="h-5 w-5 shrink-0 text-teal-600" />
                  <div className="min-w-0">
                    <span className="block text-xs font-medium text-slate-500">Artikel sebelumnya</span>
                    <span className="mt-0.5 block truncate text-sm font-medium text-slate-900 group-hover:text-teal-700">
                      {prevArticle.title ?? "Tanpa judul"}
                    </span>
                  </div>
                </Link>
              ) : (
                <div className="flex-1" />
              )}
              {nextArticle ? (
                <Link
                  href={`/blog/${nextArticle.slug ?? nextArticle.documentId}`}
                  className="group flex min-w-0 flex-1 items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-3 text-right transition-colors hover:border-teal-200 hover:bg-teal-50/30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-500 focus-visible:outline-offset-2 sm:flex-row-reverse"
                >
                  <ArrowRight className="h-5 w-5 shrink-0 text-teal-600" />
                  <div className="min-w-0 flex-1 text-left sm:text-right">
                    <span className="block text-xs font-medium text-slate-500">Artikel berikutnya</span>
                    <span className="mt-0.5 block truncate text-sm font-medium text-slate-900 group-hover:text-teal-700">
                      {nextArticle.title ?? "Tanpa judul"}
                    </span>
                  </div>
                </Link>
              ) : (
                <div className="flex-1" />
              )}
            </nav>
          )}

          <section className="mt-12 border-t border-slate-200 pt-8 print:hidden" aria-label="Komentar">
            <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-slate-900">
              <MessageCircle className="h-5 w-5 text-teal-600" />
              Komentar
            </h2>
            {comments.length > 0 ? (
              <ul className="mt-6 space-y-5">
                {comments.map((c) => (
                  <li key={c.documentId} className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium text-slate-900">{c.authorName ?? "Anonim"}</p>
                      {c.authorName && (article.authorData?.name?.includes(c.authorName) || article.author?.includes(c.authorName)) && (
                        <span className="inline-flex items-center rounded-md bg-indigo-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-indigo-700">
                          Penulis
                        </span>
                      )}
                    </div>
                    {c.createdAt && (
                      <time
                        dateTime={c.createdAt}
                        className="text-xs text-slate-500"
                      >
                        {new Date(c.createdAt).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })}
                      </time>
                    )}
                    <p className="mt-2 text-sm leading-relaxed text-slate-700">{c.content}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-sm text-slate-500">Belum ada komentar. Jadilah yang pertama berkomentar.</p>
            )}
            <CommentForm articleDocumentId={article.documentId} />
          </section>
        </article>

        <aside className="lg:pt-24 print:hidden">
          <div className="sticky top-24 rounded-xl border border-slate-200 bg-slate-50/50 p-5">
            <h2 className="flex items-center gap-2 font-serif text-lg font-semibold text-slate-900">
              <FileText className="h-5 w-5 text-teal-600" />
              Artikel terbaru
            </h2>
            {latestPosts.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">Belum ada artikel lain.</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {latestPosts.map((a) => {
                  const s = a.slug ?? a.documentId;
                  return (
                    <li key={a.documentId}>
                      <Link
                        href={`/blog/${s}`}
                        className="block rounded-lg py-2 text-sm font-medium text-slate-700 transition-colors hover:text-teal-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-500 focus-visible:outline-offset-2"
                      >
                        <span className="line-clamp-2">{a.title ?? "Tanpa judul"}</span>
                        <div className="mt-1 flex flex-col gap-0.5">
                          {(a.authorData?.name || a.author) && (
                            <span className="text-[10px] text-teal-600 font-bold uppercase tracking-tight">
                              By {a.authorData?.name || a.author}
                            </span>
                          )}
                          {a.publishedAt && (
                            <time
                              dateTime={a.publishedAt}
                              className="block text-[11px] font-normal text-slate-400"
                            >
                              {new Date(a.publishedAt).toLocaleDateString("id-ID", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              })}
                            </time>
                          )}
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
            <Link
              href="/blog"
              className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-teal-600 hover:text-teal-700"
            >
              Semua artikel
              <ArrowRight className="h-4 w-4" />
            </Link>
            <div className="mt-6 border-t border-slate-200 pt-5">
              <ArticleShare
                title={article.title ?? "Artikel"}
                url={typeof process.env.NEXT_PUBLIC_SITE_URL === "string" ? `${process.env.NEXT_PUBLIC_SITE_URL}/blog/${slug}` : undefined}
              />
            </div>
            <div className="mt-4 no-print">
              <PrintButton />
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
