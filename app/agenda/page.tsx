import Link from "next/link";
import Image from "next/image";
import { Calendar, MapPin, ArrowRight, ChevronLeft, ChevronRight, Clock } from "lucide-react";
import { getAgendaItemsPaginated, resolveStrapiMediaUrl } from "@/lib/strapi";

const PAGE_SIZE = 9;

function buildAgendaUrl(params: { page?: number }) {
  const q = new URLSearchParams();
  if (params.page && params.page > 1) q.set("page", String(params.page));
  const s = q.toString();
  return s ? `/agenda?${s}` : "/agenda";
}

/** Format tanggal range */
function formatDateRange(dateFrom?: string, dateTo?: string): string {
  if (!dateFrom) return "";
  
  const from = new Date(dateFrom);
  const to = dateTo ? new Date(dateTo) : null;
  
  const formatOptions: Intl.DateTimeFormatOptions = {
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
  if (from.getMonth() === to.getMonth() && from.getFullYear() === to.getFullYear()) {
    // Same month: "5 - 7 Januari 2026"
    return `${from.getDate()} - ${to.toLocaleDateString("id-ID", formatOptions)}`;
  }
  
  // Different month: "28 Januari - 2 Februari 2026"
  return `${fromStr} - ${to.toLocaleDateString("id-ID", formatOptions)}`;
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

type Props = { searchParams: Promise<{ page?: string }> };

export const metadata = {
  title: "Agenda Kegiatan | Kampus Saintek Muhammadiyah",
  description: "Daftar agenda dan kegiatan kampus Universitas Saintek Muhammadiyah Jakarta",
};

export default async function AgendaList({ searchParams }: Props) {
  const { page: pageParam } = await searchParams;
  const page = Math.max(1, parseInt(pageParam ?? "1", 10) || 1);
  const { agendaItems, pagination } = await getAgendaItemsPaginated(page, PAGE_SIZE);
  const { page: currentPage, pageCount, total } = pagination;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-6">
        <ol className="flex flex-wrap items-center gap-1.5 text-sm text-slate-600">
          <li>
            <Link 
              href="/" 
              className="transition-colors hover:text-teal-600 focus-visible:rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-500 focus-visible:outline-offset-2"
            >
              Beranda
            </Link>
          </li>
          <li className="flex items-center gap-1.5">
            <ChevronRight className="h-4 w-4 text-slate-400" aria-hidden />
            <span className="font-medium text-slate-900" aria-current="page">
              Agenda Kegiatan
            </span>
          </li>
        </ol>
      </nav>

      {/* Header */}
      <header className="mb-8 text-center">
        <h1 className="font-serif text-3xl font-bold text-slate-900 sm:text-4xl">
          Agenda Kegiatan
        </h1>
        <p className="mt-3 text-lg text-slate-600">
          Jadwal kegiatan dan acara kampus yang akan datang
        </p>
      </header>

      {/* Content */}
      {agendaItems.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-12 text-center">
          <Calendar className="mx-auto h-12 w-12 text-slate-400" />
          <p className="mt-4 text-slate-500">
            Belum ada agenda kegiatan. Tambahkan agenda di Strapi Content Manager.
          </p>
        </div>
      ) : (
        <>
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {agendaItems.map((item) => {
              // Handle berbagai kemungkinan struktur poster dari Strapi
              let posterUrl: string | null = null;
              if (item.poster) {
                const p = item.poster as any;
                // Strapi 5 dengan populate: poster.data.attributes.url
                if (p.data?.attributes?.url) {
                  posterUrl = resolveStrapiMediaUrl(p.data.attributes.url);
                }
                // Strapi 5 langsung: poster.url
                else if (p.url) {
                  posterUrl = resolveStrapiMediaUrl(p.url);
                }
                // Strapi 5 variant: poster.data.url
                else if (p.data?.url) {
                  posterUrl = resolveStrapiMediaUrl(p.data.url);
                }
              }
              
              // Format tanggal range
              const dateRangeFormatted = formatDateRange(item.dateFrom, item.dateTo);
              const timeFormatted = formatTime(item.dateFrom, item.dateTo);
              
              // Check if multi-day event
              const isMultiDay = item.dateFrom && item.dateTo && 
                new Date(item.dateFrom).toDateString() !== new Date(item.dateTo).toDateString();

              return (
                <li 
                  key={item.documentId} 
                  className="group rounded-xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md hover:border-teal-200"
                >
                  <Link href={`/agenda/${item.slug ?? item.documentId}`}>
                    {/* Poster/Image */}
                    <div className="relative h-48 w-full overflow-hidden rounded-t-xl bg-gradient-to-br from-teal-500 to-cyan-600">
                      {posterUrl ? (
                        <Image
                          src={posterUrl}
                          alt={item.title ?? "Poster agenda"}
                          fill
                          className="object-cover transition-transform duration-300 group-hover:scale-105"
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center">
                          <Calendar className="h-16 w-16 text-white/50" />
                        </div>
                      )}
                      
                      {/* Date Badge */}
                      {item.dateFrom && (() => {
                        const from = new Date(item.dateFrom);
                        const to = item.dateTo ? new Date(item.dateTo) : null;
                        const isSameMonth = to && from.getMonth() === to.getMonth();
                        const fromMonth = from.toLocaleDateString("id-ID", { month: "short" });
                        const toMonth = to?.toLocaleDateString("id-ID", { month: "short" });
                        
                        return (
                          <div className="absolute left-3 top-3 rounded-lg bg-white/95 px-3 py-2 text-center shadow-md backdrop-blur-sm">
                            {isMultiDay ? (
                              isSameMonth ? (
                                // Same month: "5 - 7 Mar"
                                <>
                                  <div className="text-lg font-bold text-teal-600">
                                    {from.getDate()} - {to!.getDate()}
                                  </div>
                                  <div className="text-xs font-medium uppercase text-slate-600">
                                    {fromMonth}
                                  </div>
                                </>
                              ) : (
                                // Different month: "28 Feb - 11 Mar"
                                <>
                                  <div className="text-sm font-bold text-teal-600 leading-tight">
                                    {from.getDate()} {fromMonth}
                                  </div>
                                  <div className="text-xs text-slate-400">s/d</div>
                                  <div className="text-sm font-bold text-teal-600 leading-tight">
                                    {to!.getDate()} {toMonth}
                                  </div>
                                </>
                              )
                            ) : (
                              // Single day
                              <>
                                <div className="text-2xl font-bold text-teal-600">
                                  {from.getDate()}
                                </div>
                                <div className="text-xs font-medium uppercase text-slate-600">
                                  {fromMonth}
                                </div>
                              </>
                            )}
                          </div>
                        );
                      })()}
                    </div>
                    
                    {/* Content */}
                    <div className="p-5">
                      <h2 className="font-serif text-lg font-semibold text-slate-900 line-clamp-2 group-hover:text-teal-700 transition-colors">
                        {item.title ?? "Tanpa judul"}
                      </h2>
                      
                      <div className="mt-3 space-y-2">
                        {/* Tanggal */}
                        {dateRangeFormatted && (
                          <div className="flex items-start gap-2 text-sm text-slate-600">
                            <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                            <span>{dateRangeFormatted}</span>
                          </div>
                        )}
                        
                        {/* Waktu */}
                        {timeFormatted && (
                          <div className="flex items-start gap-2 text-sm text-slate-600">
                            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                            <span>{timeFormatted}</span>
                          </div>
                        )}
                        
                        {/* Lokasi */}
                        {item.location && (
                          <div className="flex items-start gap-2 text-sm text-slate-600">
                            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                            <span className="line-clamp-1">{item.location}</span>
                          </div>
                        )}
                      </div>
                      
                      {/* CTA */}
                      <div className="mt-4 flex items-center gap-1 text-sm font-medium text-teal-600 group-hover:text-teal-700">
                        Lihat Detail
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                      </div>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>

          {/* Pagination */}
          {pageCount > 1 && (
            <nav 
              className="mt-10 flex flex-wrap items-center justify-center gap-2" 
              aria-label="Navigasi halaman agenda"
            >
              {currentPage > 1 ? (
                <Link
                  href={buildAgendaUrl({ page: currentPage - 1 })}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-teal-700"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Sebelumnya
                </Link>
              ) : (
                <span 
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-100 bg-slate-50 px-4 py-2 text-sm text-slate-400" 
                  aria-hidden
                >
                  <ChevronLeft className="h-4 w-4" />
                  Sebelumnya
                </span>
              )}
              
              <span className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-sm text-slate-600">
                Halaman {currentPage} dari {pageCount}
                {total > 0 && (
                  <span className="ml-1 text-slate-500">({total} agenda)</span>
                )}
              </span>
              
              {currentPage < pageCount ? (
                <Link
                  href={buildAgendaUrl({ page: currentPage + 1 })}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-teal-700"
                >
                  Berikutnya
                  <ChevronRight className="h-4 w-4" />
                </Link>
              ) : (
                <span 
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-100 bg-slate-50 px-4 py-2 text-sm text-slate-400" 
                  aria-hidden
                >
                  Berikutnya
                  <ChevronRight className="h-4 w-4" />
                </span>
              )}
            </nav>
          )}
        </>
      )}

      {/* Back to Home */}
      <div className="mt-10 text-center">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-full border border-slate-300 px-5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
        >
          <ArrowRight className="h-4 w-4 rotate-180" />
          Kembali ke Beranda
        </Link>
      </div>
    </div>
  );
}
