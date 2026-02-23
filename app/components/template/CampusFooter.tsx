import Link from "next/link";
import { SocialIcon } from "./SocialIcon";
import type { CampusLandingData, StrapiPage } from "@/lib/strapi";

type Props = { campus: CampusLandingData; pages?: StrapiPage[] };

export function CampusFooter({ campus, pages = [] }: Props) {
  return (
    <footer className="relative border-t border-slate-200 bg-slate-800 py-12 text-slate-300 overflow-hidden print:hidden">
      <div
        aria-hidden
        className="absolute inset-0 bg-cover bg-center opacity-20"
        style={{ backgroundImage: `url(${campus.assets.backgroundPattern})` }}
      />
      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col gap-6">
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row sm:flex-wrap">
            <p className="text-[0.8125rem] leading-relaxed text-slate-400">{campus.footer.copyright}</p>
            <nav className="flex flex-wrap justify-center gap-4 text-[0.9375rem] font-medium tracking-wide">
              {campus.footer.links.map((l) => (
                <Link key={l.label} href={l.href} className="hover:text-white">
                  {l.label}
                </Link>
              ))}
              {campus.footer.externalLinks?.map((l) => (
                <a
                  key={l.label}
                  href={l.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white"
                >
                  {l.label}
                </a>
              ))}
              {pages.map((p) => (
                <Link
                  key={p.documentId}
                  href={`/page/${p.slug ?? p.documentId}`}
                  className="hover:text-white"
                >
                  {p.title ?? "Halaman"}
                </Link>
              ))}
            </nav>
          </div>
          <p className="text-center text-[0.8125rem] text-slate-500">
            Sumber informasi resmi:{" "}
            <a
              href={campus.websiteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-teal-400 hover:underline"
            >
              saintekmu.ac.id
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
