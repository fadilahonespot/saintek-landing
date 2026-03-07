import {
  getAnnouncements,
  getPages,
  getLandingData,
  type StrapiAnnouncement,
  type StrapiPage,
} from "@/lib/strapi";
import { FloatingCTA } from "@/app/components/FloatingCTA";
import RenderSections from "@/app/components/sections/RenderSections";

// Re-generate halaman setiap 60 detik (1 menit) agar loading instan bagi pengunjung
export const revalidate = 60;

export default async function Home() {
  let announcements: StrapiAnnouncement[] = [];
  let pages: StrapiPage[] = [];

  const [campus, announcementsPages] = await Promise.all([
    getLandingData(),
    (async () => {
      try {
        const [a, p] = await Promise.all([
          getAnnouncements(),
          getPages(),
        ]);
        return { announcements: a, pages: p };
      } catch (e) {
        console.error("Strapi fetch error:", e);
        return { announcements: [], pages: [] };
      }
    })(),
  ]);

  announcements = announcementsPages.announcements;
  pages = announcementsPages.pages;

  /**
   * Daftar urutan seksi default jika di Strapi (Page Builder) masih kosong.
   * Urutan ini mengikuti desain standar landing USM.
   */
  const defaultSections = [
    { __component: 'sections.hero' },
    { __component: 'sections.welcome' },
    { __component: 'sections.about' },
    { __component: 'sections.stats' },
    { __component: 'sections.features' },
    { __component: 'sections.programs-list' },
    { __component: 'sections.video' },
    { __component: 'sections.gallery' },
    { __component: 'sections.agenda' },
    { __component: 'sections.news' },
    { __component: 'sections.achievements' },
    { __component: 'sections.testimonials' },
    { __component: 'sections.partners' },
    { __component: 'sections.blog' },
    { __component: 'sections.pmb' },
    { __component: 'sections.faq' },
    { __component: 'sections.contact' },
  ];

  // Gunakan susunan dari Strapi jika ada, jika tidak gunakan default.
  /** 
   * CRITICAL: Jika campus.sections ADA isinya, maka KITA HANYA me-render apa yang ada di situ.
   * Ini memastikan urutan sesuai 100% dengan admin Strapi.
   */
  const sectionsToRender = campus.sections && campus.sections.length > 0
    ? campus.sections
    : defaultSections;

  return (
    <>
      {/* 
        Seluruh konten landing page sekarang diatur melalui RenderSections.
        Ini menjamin urutan tampilan 100% SAMA dengan yang disusun di Admin Strapi.
      */}
      <RenderSections
        sections={sectionsToRender}
        globalData={{ ...campus, announcements }}
      />

      {/* Tombol melayang WhatsApp (Akan selalu muncul di atas semua seksi) */}
      <FloatingCTA whatsappNumber={campus.contact?.whatsappNumber} />
    </>
  );
}
