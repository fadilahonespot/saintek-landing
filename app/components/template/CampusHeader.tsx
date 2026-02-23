import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { Menu, X, ArrowRight } from "lucide-react";
import type { CampusLandingData, StrapiPage } from "@/lib/strapi";

type Props = { campus: CampusLandingData; pages?: StrapiPage[] };

export function CampusHeader({ campus, pages = [] }: Props) {
  const [isOpen, setIsOpen] = useState(false);

  // Prevent scroll when mobile menu is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  const navLinks = [
    { name: "Beranda", href: "/" },
    { name: "Tentang", href: "/#tentang" },
    { name: "Prodi", href: "/#prodi" },
    { name: "Pengumuman", href: "/#pengumuman" },
    { name: "Daftar", href: "/daftar-pengumuman" },
    { name: "PMB", href: "/#pmb" },
    { name: "Kontak", href: "/#kontak" },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 shadow-sm shadow-slate-200/50 backdrop-blur-md print:hidden">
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

        {/* Desktop Navigation */}
        <nav className="hidden lg:flex items-center gap-6 text-[0.9375rem] font-medium tracking-wide text-slate-600" aria-label="Navigasi utama">
          {navLinks.map((link) => (
            <Link
              key={link.name}
              href={link.href}
              className="whitespace-nowrap transition-colors hover:text-teal-600 focus-visible:rounded focus-visible:outline-offset-2"
            >
              {link.name}
            </Link>
          ))}
          {pages.slice(0, 3).map((p) => (
            <Link
              key={p.documentId}
              href={`/page/${p.slug ?? p.documentId}`}
              className="whitespace-nowrap transition-colors hover:text-teal-600 focus-visible:rounded focus-visible:outline-offset-2"
            >
              {p.title ?? "Halaman"}
            </Link>
          ))}
          <Link
            href="/siakad"
            className="ml-2 inline-flex items-center gap-2 rounded-full bg-slate-900 px-5 py-2 text-sm font-semibold text-white transition-all hover:bg-teal-600 active:scale-95"
          >
            Portal Siakad
            <ArrowRight className="h-4 w-4" />
          </Link>
        </nav>

        {/* Mobile Toggle */}
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="flex lg:hidden h-10 w-10 items-center justify-center rounded-lg bg-slate-50 text-slate-600 transition-colors hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
          aria-label={isOpen ? "Tutup menu" : "Buka menu"}
          aria-expanded={isOpen}
        >
          {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Mobile Sidebar Overlay */}
      <div
        className={`fixed inset-0 z-40 lg:hidden bg-slate-900/40 backdrop-blur-sm transition-opacity duration-300 ${isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
        onClick={() => setIsOpen(false)}
      />

      {/* Mobile Sidebar */}
      <aside
        className={`fixed top-0 right-0 z-50 h-screen w-[280px] bg-white shadow-2xl transition-transform duration-300 ease-in-out lg:hidden ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}
      >
        <div className="flex h-16 items-center flex-row-reverse justify-between px-6 border-b border-slate-100">
          <button onClick={() => setIsOpen(false)} className="p-2 text-slate-500 hover:text-slate-800">
            <X className="h-6 w-6" />
          </button>
          <span className="font-bold text-slate-900">Menu</span>
        </div>

        <nav className="flex flex-col gap-1 p-4 overflow-y-auto max-h-[calc(100vh-64px)]">
          {navLinks.map((link) => (
            <Link
              key={link.name}
              href={link.href}
              onClick={() => setIsOpen(false)}
              className="flex items-center rounded-xl px-4 py-3 text-base font-medium text-slate-600 transition-colors hover:bg-teal-50 hover:text-teal-700 active:bg-teal-100"
            >
              {link.name}
            </Link>
          ))}
          <div className="my-2 h-px bg-slate-100" />
          {pages.map((p) => (
            <Link
              key={p.documentId}
              href={`/page/${p.slug ?? p.documentId}`}
              onClick={() => setIsOpen(false)}
              className="flex items-center rounded-xl px-4 py-3 text-base font-medium text-slate-600 transition-colors hover:bg-teal-50 hover:text-teal-700"
            >
              {p.title ?? "Halaman"}
            </Link>
          ))}

          <div className="mt-4 border-t border-slate-100 pt-6">
            <Link
              href="/siakad"
              onClick={() => setIsOpen(false)}
              className="flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-6 py-4 text-base font-bold text-white shadow-xl shadow-slate-900/10 active:scale-[0.98]"
            >
              Portal Siakad
              <ArrowRight className="h-5 w-5" />
            </Link>
          </div>
        </nav>
      </aside>
    </header>
  );
}
