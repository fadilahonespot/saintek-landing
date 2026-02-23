import { notFound } from "next/navigation";
import Link from "next/link";
import { Calendar, ArrowLeft, ArrowRight, FileText, ChevronRight, ChevronLeft, Download } from "lucide-react";
import { getAnnouncementBySlug, getAnnouncements, excerpt, resolveStrapiMediaUrl } from "@/lib/strapi";
import Image from "next/image";
import { ArticleShare } from "@/app/components/ArticleShare";
import { PrintButton } from "@/app/components/PrintButton";

type Props = { params: Promise<{ slug: string }> };

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Body = HTML saja (dari CKEditor). Jika belum HTML (plain text legacy), dibungkus <p> dan di-escape. */
function bodyToHtmlOrText(body: unknown): { html?: string; text?: string } {
  const raw =
    typeof body === "string"
      ? body
      : Array.isArray(body)
        ? body
          .map((b: { children?: { text?: string }[] }) =>
            b.children?.map((c) => c.text ?? "").join("")
          )
          .join("\n\n")
        : "";
  if (!raw.trim()) return {};
  if (raw.trimStart().startsWith("<")) {
    return { html: raw };
  }
  const normalized = raw.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const paragraphs = normalized.split(/\n\n+/).map((s) => s.trim()).filter(Boolean);
  const html =
    paragraphs.length === 0
      ? ""
      : paragraphs
        .map((p) => `<p>${escapeHtml(p).replace(/\n/g, "<br>")}</p>`)
        .join("\n");
  return html ? { html } : {};
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const item = await getAnnouncementBySlug(slug);
  if (!item) return { title: "Pengumuman" };
  const title = item.title ?? "Pengumuman";
  const desc = excerpt(item.body, 160);
  return {
    title: `${title} | Pengumuman`,
    description: desc || undefined,
  };
}

export default async function PengumumanDetail({ params }: Props) {
  const { slug } = await params;
  const [item, allAnnouncements] = await Promise.all([
    getAnnouncementBySlug(slug),
    getAnnouncements(50),
  ]);
  if (!item) notFound();

  const latest = allAnnouncements
    .filter((a) => (a.slug ?? a.documentId) !== slug)
    .slice(0, 5);
  const navIndex = allAnnouncements.findIndex((a) => (a.slug ?? a.documentId) === slug);
  const prevItem = navIndex > 0 ? allAnnouncements[navIndex - 1] : null;
  const nextItem =
    navIndex >= 0 && navIndex < allAnnouncements.length - 1
      ? allAnnouncements[navIndex + 1]
      : null;

  const { html, text } = bodyToHtmlOrText(item.body);
  const displayDate = item.publishedAt ?? undefined;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <nav aria-label="Breadcrumb" className="mb-6">
        <ol className="flex flex-wrap items-center gap-1.5 text-sm text-slate-600">
          <li>
            <Link
              href="/"
              className="rounded transition-colors hover:text-teal-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-500 focus-visible:outline-offset-2"
            >
              Beranda
            </Link>
          </li>
          <li className="flex items-center gap-1.5">
            <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
            <Link
              href="/daftar-pengumuman"
              className="rounded transition-colors hover:text-teal-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-500 focus-visible:outline-offset-2"
            >
              Pengumuman
            </Link>
          </li>
          <li className="flex min-w-0 items-center gap-1.5">
            <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
            <span className="truncate font-medium text-slate-900" aria-current="page">
              {item.title ?? "Pengumuman"}
            </span>
          </li>
        </ol>
      </nav>

      <div className="grid gap-10 lg:grid-cols-[1fr_minmax(300px,400px)]">
        <article>
          <Link
            href="/daftar-pengumuman"
            className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-teal-600 hover:text-teal-700 focus-visible:rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-500 focus-visible:outline-offset-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Daftar Pengumuman
          </Link>

          <header>
            <h1 className="font-serif text-3xl font-bold text-slate-900 sm:text-4xl">
              {item.title ?? "Tanpa judul"}
            </h1>
            {displayDate && (
              <div className="mt-6 flex flex-wrap items-center gap-4 text-sm text-slate-500">
                <time
                  dateTime={displayDate}
                  className="flex items-center gap-1"
                >
                  <Calendar className="h-4 w-4 text-teal-600" />
                  {new Date(displayDate).toLocaleDateString("id-ID", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </time>
              </div>
            )}

            {/* Cover Image */}
            {item.cover?.url && (
              <div className="relative mt-8 aspect-video w-full overflow-hidden rounded-2xl border border-slate-200 shadow-lg">
                <Image
                  src={resolveStrapiMediaUrl(item.cover.url) ?? ""}
                  alt={item.title ?? ""}
                  fill
                  className="object-cover"
                  priority
                />
              </div>
            )}
          </header>

          <div
            className="prose prose-slate mt-8 max-w-none prose-headings:font-serif prose-headings:text-slate-900 prose-p:text-slate-700 prose-p:leading-relaxed prose-p:mb-6 prose-p:first:mt-0 prose-ul:my-4 prose-ol:my-4 prose-a:text-teal-600 prose-a:no-underline hover:prose-a:underline prose-strong:text-slate-900 prose-ul:text-slate-700 prose-ol:text-slate-700"
            dangerouslySetInnerHTML={html ? { __html: html } : undefined}
          >
            {text != null ? (
              <div className="whitespace-pre-wrap text-slate-700 leading-relaxed">{text}</div>
            ) : null}
          </div>

          {/* File Attachment Section */}
          {item.file?.url && (
            <div className="mt-12 rounded-2xl border border-teal-100 bg-teal-50/30 p-6 sm:p-8">
              <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white text-teal-600 shadow-sm ring-1 ring-teal-100/50">
                    <FileText className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">Lampiran Berkas Resmi</h3>
                    <p className="mt-0.5 text-xs text-slate-500 line-clamp-1">{item.file.name ?? "Dokumen Pengumuman"}</p>
                  </div>
                </div>
                <a
                  href={resolveStrapiMediaUrl(item.file.url) ?? ""}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-teal-600/20 transition-all hover:bg-teal-700 hover:scale-105 active:scale-100"
                >
                  <Download className="h-4 w-4" />
                  Unduh Dokumen
                </a>
              </div>
            </div>
          )}

          {(prevItem || nextItem) && (
            <nav
              className="mt-10 flex flex-col gap-4 border-t border-slate-200 pt-8 sm:flex-row sm:justify-between"
              aria-label="Navigasi pengumuman"
            >
              {prevItem ? (
                <Link
                  href={`/pengumuman/${prevItem.slug ?? prevItem.documentId}`}
                  className="group flex min-w-0 flex-1 items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-3 transition-colors hover:border-teal-200 hover:bg-teal-50/30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-500 focus-visible:outline-offset-2"
                >
                  <ChevronLeft className="h-5 w-5 shrink-0 text-teal-600" />
                  <div className="min-w-0">
                    <span className="block text-xs font-medium text-slate-500">
                      Pengumuman sebelumnya
                    </span>
                    <span className="mt-0.5 block truncate text-sm font-medium text-slate-900 group-hover:text-teal-700">
                      {prevItem.title ?? "Tanpa judul"}
                    </span>
                  </div>
                </Link>
              ) : (
                <div className="flex-1" />
              )}
              {nextItem ? (
                <Link
                  href={`/pengumuman/${nextItem.slug ?? nextItem.documentId}`}
                  className="group flex min-w-0 flex-1 items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-3 text-right transition-colors hover:border-teal-200 hover:bg-teal-50/30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-500 focus-visible:outline-offset-2 sm:flex-row-reverse"
                >
                  <ArrowRight className="h-5 w-5 shrink-0 text-teal-600" />
                  <div className="min-w-0 flex-1 text-left sm:text-right">
                    <span className="block text-xs font-medium text-slate-500">
                      Pengumuman berikutnya
                    </span>
                    <span className="mt-0.5 block truncate text-sm font-medium text-slate-900 group-hover:text-teal-700">
                      {nextItem.title ?? "Tanpa judul"}
                    </span>
                  </div>
                </Link>
              ) : (
                <div className="flex-1" />
              )}
            </nav>
          )}
        </article>

        <aside className="lg:pt-24">
          <div className="sticky top-24 rounded-xl border border-slate-200 bg-slate-50/50 p-5">
            <h2 className="flex items-center gap-2 font-serif text-lg font-semibold text-slate-900">
              <FileText className="h-5 w-5 text-teal-600" />
              Pengumuman terbaru
            </h2>
            {latest.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">Tidak ada pengumuman lain.</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {latest.map((a) => {
                  const s = a.slug ?? a.documentId;
                  return (
                    <li key={a.documentId}>
                      <Link
                        href={`/pengumuman/${s}`}
                        className="block rounded-lg py-2 text-sm font-medium text-slate-700 transition-colors hover:text-teal-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-500 focus-visible:outline-offset-2"
                      >
                        <span className="line-clamp-2">{a.title ?? "Tanpa judul"}</span>
                        {a.publishedAt && (
                          <time
                            dateTime={a.publishedAt}
                            className="mt-0.5 block text-xs font-normal text-slate-500"
                          >
                            {new Date(a.publishedAt).toLocaleDateString("id-ID", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </time>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
            <Link
              href="/daftar-pengumuman"
              className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-teal-600 hover:text-teal-700 focus-visible:rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-500 focus-visible:outline-offset-2"
            >
              Semua pengumuman
              <ArrowRight className="h-4 w-4" />
            </Link>
            <div className="mt-6 border-t border-slate-200 pt-5">
              <ArticleShare
                title={item.title ?? "Pengumuman"}
                url={
                  typeof process.env.NEXT_PUBLIC_SITE_URL === "string"
                    ? `${process.env.NEXT_PUBLIC_SITE_URL}/pengumuman/${slug}`
                    : undefined
                }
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
