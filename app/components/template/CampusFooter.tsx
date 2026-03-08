import Image from "next/image";
import Link from "next/link";
import { SocialIcon } from "./SocialIcon";
import type { CampusLandingData, StrapiPage } from "@/lib/strapi";

type Props = { campus: CampusLandingData; pages?: StrapiPage[] };

export function CampusFooter({ campus, pages = [] }: Props) {
  return (
    <footer className="relative border-t border-slate-200 bg-slate-900 py-16 sm:py-20 text-slate-300 overflow-hidden print:hidden">
      <div
        aria-hidden
        className="absolute inset-0 bg-cover bg-center opacity-[0.05]"
        style={{ backgroundImage: `url(${campus.assets.backgroundPattern})` }}
      />
      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-12">
          {/* Logo & Info */}
          <div className="col-span-1 md:col-span-2 lg:col-span-1">
            <Link href="/" className="inline-block mb-6 transition-opacity hover:opacity-90">
              <Image
                src={campus.assets.logo}
                alt={campus.name}
                width={180}
                height={48}
                className="h-10 w-auto object-contain brightness-0 invert"
              />
            </Link>
            <p className="text-sm leading-relaxed text-slate-400 max-w-sm">
              {campus.description || "Website resmi Universitas Saintek Muhammadiyah. Unggul, Sinergi, Madani."}
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-bold text-white mb-6 uppercase tracking-widest text-xs">Akses Cepat</h4>
            <nav className="flex flex-col gap-4 text-sm font-medium">
              {campus.footer.links.map((l) => (
                <Link key={l.label} href={l.href} className="hover:text-teal-400 transition-colors">
                  {l.label}
                </Link>
              ))}
            </nav>
          </div>

          {/* Special Pages */}
          <div>
            <h4 className="font-bold text-white mb-6 uppercase tracking-widest text-xs">Informasi</h4>
            <nav className="flex flex-col gap-4 text-sm font-medium">
              {pages.map((p) => (
                <Link
                  key={p.documentId}
                  href={`/page/${p.slug ?? p.documentId}`}
                  className="hover:text-teal-400 transition-colors"
                >
                  {p.title ?? "Halaman"}
                </Link>
              ))}
              {campus.footer.externalLinks?.map((l) => (
                <a
                  key={l.label}
                  href={l.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-teal-400 transition-colors"
                >
                  {l.label}
                </a>
              ))}
            </nav>
          </div>

          {/* Contact */}
          <div>
            <h4 className="font-bold text-white mb-6 uppercase tracking-widest text-xs">Hubungi Kami</h4>
            <div className="flex flex-col gap-4 text-sm">
              <p className="text-slate-400">
                {campus.contact.address}
              </p>
              <div className="flex gap-3">
                {campus.contact.social?.map((s: any) => (
                  <a key={s.name} href={s.url} target="_blank" rel="noopener noreferrer" className="hover:text-teal-400 transition-colors">
                    <SocialIcon name={s.icon} className="h-5 w-5" />
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="pt-8 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-[11px] font-bold uppercase tracking-widest text-slate-500">
            {campus.footer.copyright}
          </p>
          <p className="text-[11px] font-bold uppercase tracking-widest text-slate-500">
            Sumber informasi resmi:{" "}
            <a
              href={campus.websiteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-teal-500 hover:text-teal-400"
            >
              saintekmu.ac.id
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
