'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../contexts/AuthContext';
import { getPengumumanBySlug, getPengumuman, getStrapiMediaUrl } from '../../lib/api';
import { Calendar, ArrowLeft, FileText, ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { showToast } from '../../components/Toast';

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

export default function PengumumanDetailPage({ params }: Props) {
  const router = useRouter();
  const { token, isDosen } = useAuth();
  const [slug, setSlug] = useState<string>('');
  const [item, setItem] = useState<any>(null);
  const [allAnnouncements, setAllAnnouncements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadSlug() {
      const resolved = await params;
      setSlug(resolved.slug);
    }
    loadSlug();
  }, [params]);

  useEffect(() => {
    async function loadData() {
      if (!token || !slug) return;

      try {
        const role = isDosen ? 'dosen' : 'mahasiswa';
        const [detail, list] = await Promise.all([
          getPengumumanBySlug(token, slug, role),
          getPengumuman(token, 50, role),
        ]);

        if (!detail) {
          showToast('Pengumuman tidak ditemukan', 'error');
          router.push(isDosen ? '/siakad/dosen/pengumuman' : '/siakad/pengumuman');
          return;
        }

        setItem(detail);
        setAllAnnouncements(list.data || []);
      } catch (error: any) {
        showToast(error?.message || 'Gagal memuat pengumuman', 'error');
        router.push(isDosen ? '/siakad/dosen/pengumuman' : '/siakad/pengumuman');
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [token, slug, isDosen, router]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-teal-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-600">Memuat pengumuman...</p>
        </div>
      </div>
    );
  }

  if (!item) {
    return null;
  }

  const latest = allAnnouncements
    .filter((a) => (a.slug ?? a.id) !== slug)
    .slice(0, 5);
  const navIndex = allAnnouncements.findIndex((a) => (a.slug ?? a.id) === slug);
  const prevItem = navIndex > 0 ? allAnnouncements[navIndex - 1] : null;
  const nextItem =
    navIndex >= 0 && navIndex < allAnnouncements.length - 1
      ? allAnnouncements[navIndex + 1]
      : null;

  const { html, text } = bodyToHtmlOrText(item.body || item.content);
  const displayDate = item.publishedAt ?? undefined;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <nav aria-label="Breadcrumb" className="mb-6">
        <ol className="flex flex-wrap items-center gap-1.5 text-sm text-slate-600">
          <li>
            <Link
              href={isDosen ? '/siakad/dosen/dashboard' : '/siakad/dashboard'}
              className="rounded transition-colors hover:text-teal-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-500 focus-visible:outline-offset-2"
            >
              Dashboard
            </Link>
          </li>
          <li className="flex items-center gap-1.5">
            <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
            <Link
              href={isDosen ? '/siakad/dosen/pengumuman' : '/siakad/pengumuman'}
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
            href={isDosen ? '/siakad/dosen/pengumuman' : '/siakad/pengumuman'}
            className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-teal-600 hover:text-teal-700 focus-visible:rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-500 focus-visible:outline-offset-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Daftar Pengumuman
          </Link>

          <header>
            {item.cover && (
              <div className="mb-8 overflow-hidden rounded-2xl border border-slate-200 shadow-sm">
                <img
                  src={getStrapiMediaUrl(item.cover)}
                  alt={item.title || "Cover"}
                  className="aspect-video w-full object-cover"
                />
              </div>
            )}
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
          </header>

          <div
            className="prose prose-slate mt-8 max-w-none prose-headings:font-serif prose-headings:text-slate-900 prose-p:text-slate-700 prose-p:leading-relaxed prose-p:mb-6 prose-p:first:mt-0 prose-ul:my-4 prose-ol:my-4 prose-a:text-teal-600 prose-a:no-underline hover:prose-a:underline prose-strong:text-slate-900 prose-ul:text-slate-700 prose-ol:text-slate-700"
            dangerouslySetInnerHTML={html ? { __html: html } : undefined}
          >
            {text != null ? (
              <div className="whitespace-pre-wrap text-slate-700 leading-relaxed">{text}</div>
            ) : null}
          </div>

          {item.file && (
            <div className="mt-10 rounded-2xl bg-teal-50 p-8 border border-teal-100 flex flex-col sm:flex-row items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 rounded-xl bg-white border border-teal-200 flex items-center justify-center text-teal-600 shadow-sm">
                  <FileText className="h-6 w-6" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900">Lampiran Berkas</h4>
                  <p className="text-sm text-slate-500">Dokumen resmi terkait pengumuman ini</p>
                </div>
              </div>
              <a
                href={getStrapiMediaUrl(item.file)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-12 items-center justify-center px-8 rounded-xl bg-slate-900 text-sm font-bold text-white shadow-xl shadow-slate-900/10 hover:bg-teal-600 hover:shadow-teal-600/20 transition-all uppercase tracking-widest"
              >
                Unduh Berkas
              </a>
            </div>
          )}

          {(prevItem || nextItem) && (
            <nav
              className="mt-10 flex flex-col gap-4 border-t border-slate-200 pt-8 sm:flex-row sm:justify-between"
              aria-label="Navigasi pengumuman"
            >
              {prevItem ? (
                <Link
                  href={`/siakad/${isDosen ? 'dosen/' : ''}pengumuman/${prevItem.slug ?? prevItem.id}`}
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
                  href={`/siakad/${isDosen ? 'dosen/' : ''}pengumuman/${nextItem.slug ?? nextItem.id}`}
                  className="group flex min-w-0 flex-1 items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-3 text-right transition-colors hover:border-teal-200 hover:bg-teal-50/30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-500 focus-visible:outline-offset-2 sm:flex-row-reverse"
                >
                  <ChevronRight className="h-5 w-5 shrink-0 text-teal-600" />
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
                  const s = a.slug ?? a.id;
                  return (
                    <li key={a.id || a.documentId}>
                      <Link
                        href={`/siakad/${isDosen ? 'dosen/' : ''}pengumuman/${s}`}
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
              href={isDosen ? '/siakad/dosen/pengumuman' : '/siakad/pengumuman'}
              className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-teal-600 hover:text-teal-700 focus-visible:rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-500 focus-visible:outline-offset-2"
            >
              Semua pengumuman
              <ArrowLeft className="h-4 w-4 rotate-180" />
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
