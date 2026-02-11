import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Calendar, ArrowLeft, MapPin, ChevronRight, Download, FileText, Clock } from "lucide-react";
import { getAgendaItemBySlug, getAgendaItems, resolveStrapiMediaUrl, toGoogleMapsEmbedUrlSimple } from "@/lib/strapi";
import { ArticleShare } from "@/app/components/ArticleShare";

type Props = { params: Promise<{ slug: string }> };

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Format tanggal range */
function formatDateRange(dateFrom?: string, dateTo?: string): string {
  if (!dateFrom) return "";
  
  const from = new Date(dateFrom);
  const to = dateTo ? new Date(dateTo) : null;
  
  const formatOptions: Intl.DateTimeFormatOptions = {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  };
  
  const fromStr = from.toLocaleDateString("id-ID", formatOptions);
  
  if (!to || from.toDateString() === to.toDateString()) {
    // Single day event
    return fromStr;
  }
  
  // Multi-day event
  const toStr = to.toLocaleDateString("id-ID", formatOptions);
  return `${fromStr} s/d ${toStr}`;
}

/** Format waktu */
function formatTime(dateFrom?: string, dateTo?: string): string {
  if (!dateFrom) return "";
  
  const from = new Date(dateFrom);
  const to = dateTo ? new Date(dateTo) : null;
  
  const timeFrom = from.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
  
  // Skip if midnight (likely date-only)
  if (timeFrom === "00:00") return "";
  
  // Jika tanggal sama (single day event), tampilkan range waktu
  if (to && from.toDateString() === to.toDateString()) {
    const timeTo = to.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
    if (timeTo !== "00:00" && timeTo !== timeFrom) {
      return `${timeFrom} - ${timeTo} WIB`;
    }
  }
  
  // Jika tanggal berbeda (multi-day event), hanya tampilkan waktu mulai dari dateFrom
  return `${timeFrom} WIB`;
}

/** Format tanggal singkat untuk sidebar */
function formatDateShort(dateFrom?: string, dateTo?: string): string {
  if (!dateFrom) return "";
  
  const from = new Date(dateFrom);
  const to = dateTo ? new Date(dateTo) : null;
  
  const formatOptions: Intl.DateTimeFormatOptions = {
    day: "numeric",
    month: "short",
    year: "numeric",
  };
  
  const fromStr = from.toLocaleDateString("id-ID", formatOptions);
  
  if (!to || from.toDateString() === to.toDateString()) {
    return fromStr;
  }
  
  // Multi-day: show range
  if (from.getMonth() === to.getMonth() && from.getFullYear() === to.getFullYear()) {
    return `${from.getDate()}-${to.getDate()} ${from.toLocaleDateString("id-ID", { month: "short", year: "numeric" })}`;
  }
  
  return `${fromStr} - ${to.toLocaleDateString("id-ID", formatOptions)}`;
}

/** Description = HTML saja (dari CKEditor). Jika belum HTML (plain text legacy), dibungkus <p> dan di-escape. */
function descriptionToHtmlOrText(description: unknown): { html?: string; text?: string } {
  const raw =
    typeof description === "string"
      ? description
      : Array.isArray(description)
        ? description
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
  const item = await getAgendaItemBySlug(slug);
  if (!item) return { title: "Agenda Kegiatan" };
  const title = item.title ?? "Agenda Kegiatan";
  const desc = typeof item.description === "string"
    ? item.description.replace(/<[^>]+>/g, " ").slice(0, 160).trim() + "…"
    : item.location ? `Lokasi: ${item.location}` : undefined;
  return {
    title: `${title} | Agenda Kegiatan`,
    description: desc,
  };
}

export default async function AgendaDetail({ params }: Props) {
  const { slug } = await params;
  const [item, allItems] = await Promise.all([
    getAgendaItemBySlug(slug),
    getAgendaItems(),
  ]);
  
  if (!item) {
    console.error(`[Agenda] Item not found for slug: ${slug}`);
    console.log(`[Agenda] Available items:`, allItems.map(a => ({ slug: a.slug, title: a.title })));
    notFound();
  }

  const otherItems = allItems
    .filter((a) => (a.slug ?? a.documentId) !== slug)
    .slice(0, 5);

  // Handle poster: akses melalui data.attributes sesuai struktur Strapi 5
  // Fallback untuk berbagai kemungkinan struktur
  const posterData = item.poster?.data?.attributes;
  let posterUrl: string | null = null;
  if (posterData?.url) {
    posterUrl = resolveStrapiMediaUrl(posterData.url);
  } else if (item.poster && typeof item.poster === 'object' && 'url' in item.poster) {
    // Fallback: jika poster langsung punya url
    posterUrl = resolveStrapiMediaUrl((item.poster as any).url);
  }
  const posterAlt = posterData?.alternativeText ?? item.title ?? "Poster agenda";
  
  // Handle file: akses melalui data.attributes sesuai struktur Strapi 5
  const fileData = item.file?.data?.attributes;
  let fileUrl: string | null = null;
  let fileName = "Lampiran";
  let fileSize: string | null = null;
  
  // Coba berbagai cara untuk mendapatkan file URL
  if (fileData?.url) {
    fileUrl = resolveStrapiMediaUrl(fileData.url);
    fileName = fileData.name ?? "Lampiran";
    if (fileData.size) {
      fileSize = `${(fileData.size / 1024).toFixed(1)} KB`;
    }
  } else if (item.file) {
    // Fallback: coba berbagai struktur file
    const fileAny = item.file as any;
    
    // Coba file.data.url
    if (fileAny.data?.url) {
      fileUrl = resolveStrapiMediaUrl(fileAny.data.url);
      fileName = fileAny.data.name ?? fileAny.data.alternativeText ?? "Lampiran";
      if (fileAny.data.size) {
        fileSize = `${(fileAny.data.size / 1024).toFixed(1)} KB`;
      }
    }
    // Coba file.url langsung
    else if (fileAny.url) {
      fileUrl = resolveStrapiMediaUrl(fileAny.url);
      fileName = fileAny.name ?? fileAny.alternativeText ?? "Lampiran";
      if (fileAny.size) {
        fileSize = `${(fileAny.size / 1024).toFixed(1)} KB`;
      }
    }
    // Coba file.attributes.url
    else if (fileAny.attributes?.url) {
      fileUrl = resolveStrapiMediaUrl(fileAny.attributes.url);
      fileName = fileAny.attributes.name ?? fileAny.attributes.alternativeText ?? "Lampiran";
      if (fileAny.attributes.size) {
        fileSize = `${(fileAny.attributes.size / 1024).toFixed(1)} KB`;
      }
    }
  }
  
  // Handle map embed URL: pastikan format benar
  const mapEmbedUrl = item.mapEmbedUrl && item.mapEmbedUrl.trim()
    ? toGoogleMapsEmbedUrlSimple(item.mapEmbedUrl.trim())
    : null;
  
  // Format tanggal dan waktu
  const dateRangeFormatted = formatDateRange(item.dateFrom, item.dateTo);
  const timeFormatted = formatTime(item.dateFrom, item.dateTo);
  
  // Debug: log map URL untuk troubleshooting
  if (process.env.NODE_ENV === 'development' && item.mapEmbedUrl) {
    console.log('[Agenda] Map URL:', {
      original: item.mapEmbedUrl,
      converted: mapEmbedUrl,
      isValid: !!mapEmbedUrl,
    });
  }
  
  const { html: descriptionHtml, text: descriptionText } = descriptionToHtmlOrText(item.description);
  
  // Debug: log semua field untuk troubleshooting
  if (process.env.NODE_ENV === 'development') {
    console.log('[Agenda] Item data:', {
      hasPoster: !!item.poster,
      posterUrl,
      hasFile: !!item.file,
      fileUrl,
      fileName,
      dateFrom: item.dateFrom,
      dateTo: item.dateTo,
      mapEmbedUrl: item.mapEmbedUrl,
    });
  }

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
              href="/agenda"
              className="rounded transition-colors hover:text-teal-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-500 focus-visible:outline-offset-2"
            >
              Agenda Kegiatan
            </Link>
          </li>
          <li className="flex min-w-0 items-center gap-1.5">
            <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
            <span className="truncate font-medium text-slate-900" aria-current="page">
              {item.title ?? "Agenda"}
            </span>
          </li>
        </ol>
      </nav>

      <div className="grid gap-10 lg:grid-cols-[1fr_minmax(300px,400px)]">
        <article>
          <Link
            href="/agenda"
            className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-teal-600 hover:text-teal-700 focus-visible:rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-500 focus-visible:outline-offset-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Agenda
          </Link>

          {posterUrl && (
            <div className="mb-8 overflow-hidden rounded-xl bg-slate-100">
              <Image
                src={posterUrl}
                alt={posterAlt}
                width={800}
                height={600}
                className="w-full h-auto max-h-[500px] object-contain"
                sizes="(max-width: 768px) 100vw, 800px"
                priority
              />
            </div>
          )}

          <header>
            <h1 className="font-serif text-3xl font-bold text-slate-900 sm:text-4xl">
              {item.title ?? "Tanpa judul"}
            </h1>
            
            {/* Date & Time Info Card */}
            <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
              <div className="flex flex-wrap gap-6">
                {/* Tanggal */}
                {dateRangeFormatted && (
                  <div className="flex items-start gap-3">
                    <div className="rounded-lg bg-teal-100 p-2">
                      <Calendar className="h-5 w-5 text-teal-600" />
                    </div>
                    <div>
                      <p className="text-xs font-medium uppercase text-slate-500">Tanggal</p>
                      <p className="mt-0.5 font-medium text-slate-900">{dateRangeFormatted}</p>
                    </div>
                  </div>
                )}
                
                {/* Waktu */}
                {timeFormatted && (
                  <div className="flex items-start gap-3">
                    <div className="rounded-lg bg-teal-100 p-2">
                      <Clock className="h-5 w-5 text-teal-600" />
                    </div>
                    <div>
                      <p className="text-xs font-medium uppercase text-slate-500">Waktu</p>
                      <p className="mt-0.5 font-medium text-slate-900">{timeFormatted}</p>
                    </div>
                  </div>
                )}
                
                {/* Lokasi */}
                {item.location && (
                  <div className="flex items-start gap-3">
                    <div className="rounded-lg bg-teal-100 p-2">
                      <MapPin className="h-5 w-5 text-teal-600" />
                    </div>
                    <div>
                      <p className="text-xs font-medium uppercase text-slate-500">Lokasi</p>
                      <p className="mt-0.5 font-medium text-slate-900">{item.location}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </header>

          {descriptionHtml || descriptionText ? (
            <div
              className="prose prose-slate mt-8 max-w-none prose-headings:font-serif prose-headings:text-slate-900 prose-p:text-slate-700 prose-p:leading-relaxed prose-p:mb-6 prose-p:first:mt-0 prose-ul:my-4 prose-ol:my-4 prose-a:text-teal-600 prose-a:no-underline hover:prose-a:underline prose-strong:text-slate-900 prose-ul:text-slate-700 prose-ol:text-slate-700"
              dangerouslySetInnerHTML={descriptionHtml ? { __html: descriptionHtml } : undefined}
            >
              {descriptionText != null && !descriptionHtml ? (
                <div className="whitespace-pre-wrap text-slate-700 leading-relaxed">{descriptionText}</div>
              ) : null}
            </div>
          ) : (
            <div className="mt-8 rounded-xl border border-slate-200 bg-slate-50/50 p-6 text-center">
              <p className="text-sm text-slate-500">
                Deskripsi agenda belum tersedia. Silakan tambahkan deskripsi di Strapi Admin.
              </p>
            </div>
          )}

          {item.file && (
            <div className="mt-8 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
              <h3 className="mb-3 flex items-center gap-2 font-serif text-lg font-semibold text-slate-900">
                <FileText className="h-5 w-5 text-teal-600" />
                Lampiran
              </h3>
              {fileUrl ? (
                <a
                  href={fileUrl}
                  download
                  className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-500 focus-visible:outline-offset-2"
                >
                  <Download className="h-4 w-4" />
                  {fileName}
                  {fileSize && <span className="text-xs opacity-75">({fileSize})</span>}
                </a>
              ) : (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
                  <p className="text-xs font-medium text-amber-800">
                    File lampiran tidak dapat diakses
                  </p>
                  <p className="mt-1 text-xs text-amber-700">
                    File sudah diunggah di Strapi, tetapi URL tidak dapat di-generate. Silakan periksa konfigurasi media di Strapi.
                  </p>
                </div>
              )}
            </div>
          )}

          {item.mapEmbedUrl && (
            <div className="mt-8">
              <h3 className="mb-4 flex items-center gap-2 font-serif text-lg font-semibold text-slate-900">
                <MapPin className="h-5 w-5 text-teal-600" />
                Lokasi di Peta
              </h3>
              {mapEmbedUrl ? (
                <div>
                  <div className="relative h-96 w-full overflow-hidden rounded-xl border border-slate-200">
                    <iframe
                      src={mapEmbedUrl}
                      width="100%"
                      height="100%"
                      style={{ border: 0 }}
                      allowFullScreen
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                      title={`Peta lokasi: ${item.location ?? item.title ?? "Agenda"}`}
                      className="absolute inset-0"
                      sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
                    />
                  </div>
                  {!mapEmbedUrl.includes("pb=") && (
                    <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3">
                      <p className="text-xs font-medium text-amber-800">
                        Lokasi mungkin kurang akurat
                      </p>
                      <p className="mt-1 text-xs text-amber-700">
                        Untuk lokasi yang lebih akurat, gunakan URL embed lengkap dari Google Maps: <strong>Share → Embed a map</strong>
                      </p>
                    </div>
                  )}
                  <p className="mt-2 text-xs text-slate-500">
                    Jika peta tidak muncul, nonaktifkan ad blocker atau gunakan browser lain.
                  </p>
                </div>
              ) : (
                <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-6">
                  <p className="mb-4 text-sm text-slate-600">
                    URL peta yang digunakan tidak bisa langsung di-embed atau formatnya tidak valid.
                  </p>
                  <a
                    href={item.mapEmbedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-500 focus-visible:outline-offset-2"
                  >
                    <MapPin className="h-4 w-4" />
                    Buka di Google Maps
                  </a>
                </div>
              )}
            </div>
          )}
        </article>

        <aside className="lg:pt-24">
          <div className="sticky top-24 space-y-6">
            {/* Agenda Lainnya */}
            {otherItems.length > 0 && (
              <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-5">
                <h2 className="flex items-center gap-2 font-serif text-lg font-semibold text-slate-900">
                  <Calendar className="h-5 w-5 text-teal-600" />
                  Agenda lainnya
                </h2>
                <ul className="mt-4 space-y-3">
                  {otherItems.map((a) => {
                    const s = a.slug ?? a.documentId;
                    const dateShort = formatDateShort(a.dateFrom, a.dateTo);
                    return (
                      <li key={a.documentId}>
                        <Link
                          href={`/agenda/${s}`}
                          className="block rounded-lg py-2 text-sm font-medium text-slate-700 transition-colors hover:text-teal-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-500 focus-visible:outline-offset-2"
                        >
                          <span className="line-clamp-2">{a.title ?? "Tanpa judul"}</span>
                          {dateShort && (
                            <time className="mt-0.5 block text-xs font-normal text-slate-500">
                              {dateShort}
                            </time>
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
                <Link
                  href="/agenda"
                  className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-teal-600 hover:text-teal-700 focus-visible:rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-500 focus-visible:outline-offset-2"
                >
                  Semua agenda
                  <ArrowLeft className="h-4 w-4 rotate-180" />
                </Link>
              </div>
            )}
            
            {/* Share Buttons */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-5">
              <ArticleShare title={item.title ?? "Agenda Kegiatan"} />
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
