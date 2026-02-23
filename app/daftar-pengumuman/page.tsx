import Link from "next/image";
import LinkNext from "next/link";
import Image from "next/image";
import { getAnnouncements, excerpt, resolveStrapiMediaUrl } from "@/lib/strapi";
import { Megaphone, ArrowRight, FileText, Calendar, ChevronRight } from "lucide-react";

export const metadata = {
  title: "Daftar Pengumuman | Fakultas Sains dan Teknologi",
  description: "Informasi dan pengumuman resmi dari Fakultas Sains dan Teknologi",
};

export default async function DaftarPengumuman() {
  let announcements: Awaited<ReturnType<typeof getAnnouncements>> = [];
  try {
    announcements = await getAnnouncements(100);
  } catch (e) {
    console.error("Strapi fetch error:", e);
  }

  return (
    <main className="min-h-screen bg-slate-50/50 pb-20">
      {/* Header Section */}
      <div className="bg-white border-b border-slate-200 pt-10 pb-16 sm:pt-16 sm:pb-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <nav aria-label="Breadcrumb" className="mb-6">
            <ol className="flex items-center gap-1.5 text-sm text-slate-500">
              <li>
                <LinkNext href="/" className="hover:text-teal-600 transition-colors">Beranda</LinkNext>
              </li>
              <li className="flex items-center gap-1.5">
                <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                <span className="font-medium text-slate-900">Pengumuman</span>
              </li>
            </ol>
          </nav>

          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div>
              <h1 className="text-3xl font-black text-slate-900 sm:text-4xl lg:text-5xl tracking-tight">
                Daftar <span className="text-teal-600">Pengumuman</span>
              </h1>
              <p className="mt-4 text-lg text-slate-600 max-w-2xl leading-relaxed">
                Pusat informasi dan berita resmi terbaru dari seluruh lingkungan Fakultas Sains dan Teknologi.
              </p>
            </div>
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-50 text-teal-600 ring-1 ring-teal-100">
              <Megaphone className="h-8 w-8" />
            </div>
          </div>
        </div>
      </div>

      {/* Content Section */}
      <div className="mx-auto max-w-6xl px-4 sm:px-6 -mt-10 sm:-mt-12">
        {announcements.length === 0 ? (
          <div className="rounded-3xl border-2 border-dashed border-slate-200 bg-white p-12 text-center shadow-sm">
            <Megaphone className="mx-auto h-12 w-12 text-slate-300" />
            <p className="mt-4 text-slate-500 font-medium italic">Belum ada pengumuman untuk ditampilkan.</p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {announcements.map((a) => (
              <LinkNext
                key={a.documentId}
                href={`/pengumuman/${a.slug ?? a.documentId}`}
                className="group flex flex-col rounded-3xl border border-slate-200 bg-white overflow-hidden transition-all duration-300 hover:border-teal-400/50 hover:shadow-xl hover:shadow-teal-500/5 hover:-translate-y-1.5"
              >
                {/* Cover Image */}
                <div className="relative h-48 w-full overflow-hidden bg-slate-100">
                  {a.cover?.url ? (
                    <Image
                      src={resolveStrapiMediaUrl(a.cover.url) ?? ""}
                      alt={a.title ?? ""}
                      fill
                      className="object-cover transition-transform duration-500 group-hover:scale-110"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100">
                      <Megaphone className="h-12 w-12 text-slate-200 transition-transform duration-500 group-hover:scale-110 group-hover:rotate-12" />
                    </div>
                  )}

                  {/* Date Badge */}
                  {a.publishedAt && (
                    <div className="absolute top-4 left-4 px-3 py-1.5 rounded-lg bg-white/90 backdrop-blur-md shadow-sm border border-white/20">
                      <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-600 uppercase tracking-wider">
                        <Calendar className="h-3 w-3 text-teal-600" />
                        {new Date(a.publishedAt).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </div>
                    </div>
                  )}
                </div>

                <div className="p-6 flex-1 flex flex-col">
                  <h3 className="text-lg font-bold text-slate-900 line-clamp-2 group-hover:text-teal-700 transition-colors leading-tight mb-3">
                    {a.title ?? "Tanpa judul"}
                  </h3>
                  <p className="text-sm text-slate-500 leading-relaxed line-clamp-3 mb-6">
                    {excerpt(a.body)}
                  </p>

                  <div className="mt-auto pt-5 flex items-center justify-between border-t border-slate-50">
                    <div className="flex items-center gap-1.5 text-sm font-bold text-teal-600 group-hover:text-teal-700">
                      Selengkapnya
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </div>

                    {a.file?.url && (
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-50 text-slate-400 group-hover:bg-teal-50 group-hover:text-teal-600 transition-colors" title="Tersedia Lampiran Berkas">
                        <FileText className="h-4 w-4" />
                      </div>
                    )}
                  </div>
                </div>
              </LinkNext>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
