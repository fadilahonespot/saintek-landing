'use client';

import { usePathname } from "next/navigation";
import { CampusHeader } from "./CampusHeader";
import { CampusFooter } from "./CampusFooter";
import { FooterPortalSpacer } from "./FooterPortalSpacer";
import { BackToTop } from "@/app/components/BackToTop";
import type { CampusLandingData, StrapiPage } from "@/lib/strapi";

type Props = {
  campus: CampusLandingData;
  pages?: StrapiPage[];
  children: React.ReactNode;
};

export function CampusLayout({ campus, pages = [], children }: Props) {
  const pathname = usePathname();
  const isSiakad = pathname?.startsWith('/siakad');

  if (isSiakad) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <CampusHeader campus={campus} pages={pages} />
      <main id="main" className="flex-1" tabIndex={-1}>
        {children}
      </main>
      <FooterPortalSpacer>
        <CampusFooter campus={campus} pages={pages} />
      </FooterPortalSpacer>
      <BackToTop />
    </div>
  );
}
