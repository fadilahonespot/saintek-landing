import Link from "next/link";
import { getAnnouncements, excerpt } from "@/lib/strapi";

export default async function DaftarPengumuman() {
  let announcements: Awaited<ReturnType<typeof getAnnouncements>> = [];
  try {
    announcements = await getAnnouncements(50);
  } catch (e) {
    console.error("Strapi fetch error:", e);
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
          Daftar Pengumuman
        </h1>
        <p className="mt-1 text-slate-600">
          Semua pengumuman resmi dari kampus
        </p>
        {announcements.length === 0 ? (
          <p className="mt-8 text-slate-500">
            Belum ada pengumuman. Pastikan Strapi berjalan dan ada data published.
          </p>
        ) : (
          <ul className="mt-8 space-y-4">
            {announcements.map((a) => (
              <li
                key={a.documentId}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <Link href={`/pengumuman/${a.slug ?? a.documentId}`}>
                  <h2 className="font-semibold text-slate-900">
                    {a.title ?? "Tanpa judul"}
                  </h2>
                  <p className="mt-2 text-sm text-slate-600 line-clamp-2">
                    {excerpt(a.body)}
                  </p>
                  {a.publishedAt && (
                    <time
                      dateTime={a.publishedAt}
                      className="mt-2 block text-xs text-slate-400"
                    >
                      {new Date(a.publishedAt).toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })}
                    </time>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        )}
    </div>
  );
}
