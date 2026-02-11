import Link from "next/link";
import Image from "next/image";
import type { CampusLandingData, StrapiPage } from "@/lib/strapi";

type Props = { campus: CampusLandingData; pages?: StrapiPage[] };

export function CampusHeader({ campus, pages = [] }: Props) {
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 shadow-sm shadow-slate-200/50 backdrop-blur-md">
      <a href="#main" className="skip-link">
        Loncat ke konten utama
      </a>
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2 transition-opacity hover:opacity-90 focus-visible:rounded">
          <Image
            src={campus.assets.logo}
            alt={campus.name}
            width={180}
            height={48}
            className="h-10 w-auto object-contain"
            priority
          />
        </Link>
        <nav className="flex items-center gap-4 overflow-x-auto text-[0.9375rem] font-medium tracking-wide text-slate-600 sm:gap-6" aria-label="Navigasi utama">
          <Link href="/" className="whitespace-nowrap transition-colors hover:text-teal-600 focus-visible:rounded focus-visible:outline-offset-2">
            Beranda
          </Link>
          <Link href="/#tentang" className="whitespace-nowrap transition-colors hover:text-teal-600 focus-visible:rounded focus-visible:outline-offset-2">
            Tentang
          </Link>
          <Link href="/#prodi" className="whitespace-nowrap transition-colors hover:text-teal-600 focus-visible:rounded focus-visible:outline-offset-2">
            Prodi
          </Link>
          <Link href="/#pengumuman" className="whitespace-nowrap transition-colors hover:text-teal-600 focus-visible:rounded focus-visible:outline-offset-2">
            Pengumuman
          </Link>
          <Link href="/daftar-pengumuman" className="whitespace-nowrap transition-colors hover:text-teal-600 focus-visible:rounded focus-visible:outline-offset-2">
            Daftar Pengumuman
          </Link>
          <Link href="/#pmb" className="whitespace-nowrap transition-colors hover:text-teal-600 focus-visible:rounded focus-visible:outline-offset-2">
            PMB
          </Link>
          <Link href="/#kontak" className="whitespace-nowrap transition-colors hover:text-teal-600 focus-visible:rounded focus-visible:outline-offset-2">
            Kontak
          </Link>
          {pages.slice(0, 5).map((p) => (
            <Link
              key={p.documentId}
              href={`/page/${p.slug ?? p.documentId}`}
              className="whitespace-nowrap transition-colors hover:text-teal-600 focus-visible:rounded focus-visible:outline-offset-2"
            >
              {p.title ?? "Halaman"}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
