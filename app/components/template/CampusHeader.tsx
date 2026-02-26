import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { Menu, X, ArrowRight, ChevronDown } from "lucide-react";
import type { CampusLandingData, StrapiPage } from "@/lib/strapi";

type Props = { campus: CampusLandingData; pages?: StrapiPage[] };

export function CampusHeader({ campus, pages = [] }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);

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

  const headerLinks = campus.headerLinks || [];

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
          {headerLinks.map((link) => (
            <div
              key={link.label}
              className="relative group h-16 flex items-center"
              onMouseEnter={() => link.children && setActiveDropdown(link.label)}
              onMouseLeave={() => setActiveDropdown(null)}
            >
              <Link
                href={link.href}
                className="flex items-center gap-1 whitespace-nowrap transition-colors hover:text-teal-600 focus-visible:rounded focus-visible:outline-offset-2"
              >
                {link.label}
                {link.children && link.children.length > 0 && (
                  <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${activeDropdown === link.label ? 'rotate-180' : ''}`} />
                )}
              </Link>

              {/* Dropdown Menu */}
              {link.children && link.children.length > 0 && (
                <div className={`absolute top-full left-0 w-52 bg-white border border-slate-100 shadow-xl rounded-2xl py-2 transition-all duration-200 ${activeDropdown === link.label ? 'opacity-100 translate-y-0 visible' : 'opacity-0 translate-y-2 invisible'}`}>
                  {link.children.map((child) => (
                    <Link
                      key={child.label}
                      href={child.href}
                      className="block px-5 py-2.5 text-slate-600 hover:bg-teal-50 hover:text-teal-700 transition-colors"
                    >
                      {child.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}



          {/* Dynamic CTAs (Portals) */}
          {campus.headerCtas.map((cta) => {
            const CtaIcon = cta.icon === "ArrowRight" ? ArrowRight : null;
            return (
              <Link
                key={cta.label}
                href={cta.href}
                className={`ml-2 inline-flex items-center gap-2 rounded-full px-5 py-2 text-sm font-semibold transition-all active:scale-95 ${cta.variant === "outline"
                  ? "border-2 border-slate-200 text-slate-600 hover:border-teal-600 hover:text-teal-600"
                  : "bg-slate-900 text-white hover:bg-teal-600"
                  }`}
              >
                {cta.label}
                {CtaIcon && <CtaIcon className="h-4 w-4" />}
              </Link>
            );
          })}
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
          {headerLinks.map((link) => (
            <div key={link.label} className="flex flex-col">
              <div className="flex items-center justify-between group">
                <Link
                  href={link.href}
                  onClick={() => !link.children && setIsOpen(false)}
                  className="flex-1 rounded-xl px-4 py-3 text-base font-medium text-slate-600 transition-colors hover:bg-teal-50 hover:text-teal-700 active:bg-teal-100"
                >
                  {link.label}
                </Link>
                {link.children && link.children.length > 0 && (
                  <button
                    onClick={() => setActiveDropdown(activeDropdown === link.label ? null : link.label)}
                    className="p-3 text-slate-400"
                  >
                    <ChevronDown className={`h-5 w-5 transition-transform ${activeDropdown === link.label ? 'rotate-180' : ''}`} />
                  </button>
                )}
              </div>

              {/* Mobile Submenu */}
              {link.children && link.children.length > 0 && activeDropdown === link.label && (
                <div className="ml-4 border-l-2 border-slate-100 pl-2 flex flex-col gap-1 mb-2 animate-in slide-in-from-top-2 duration-200">
                  {link.children.map((child) => (
                    <Link
                      key={child.label}
                      href={child.href}
                      onClick={() => setIsOpen(false)}
                      className="rounded-lg px-4 py-2 text-sm font-medium text-slate-500 hover:text-teal-600"
                    >
                      {child.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}



          <div className="mt-4 border-t border-slate-100 pt-6 flex flex-col gap-3">
            {campus.headerCtas.map((cta) => {
              const CtaIcon = cta.icon === "ArrowRight" ? ArrowRight : null;
              return (
                <Link
                  key={cta.label}
                  href={cta.href}
                  onClick={() => setIsOpen(false)}
                  className={`flex items-center justify-center gap-2 rounded-2xl px-6 py-4 text-base font-bold shadow-xl active:scale-[0.98] ${cta.variant === "outline"
                    ? "border-2 border-slate-200 text-slate-700 bg-white shadow-slate-200/20"
                    : "bg-slate-900 text-white shadow-slate-900/10"
                    }`}
                >
                  {cta.label}
                  {CtaIcon && <CtaIcon className="h-5 w-5" />}
                </Link>
              );
            })}
          </div>
        </nav>
      </aside>
    </header>
  );
}
