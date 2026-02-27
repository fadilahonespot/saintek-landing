/**
 * Fetch helper untuk Strapi 5 REST API (flattened response)
 * Base URL dari env NEXT_PUBLIC_STRAPI_URL
 */

import { cache } from "react";
import { campus as campusFallback } from "@/app/config/campus";

const STRAPI_URL = process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337";

/** Pastikan dapat URL embed Google Maps (iframe). Dari mapEmbedUrl, mapUrl, atau alamat. */
function toGoogleMapsEmbedUrl(
  embedUrl: string | undefined,
  mapUrl: string | undefined,
  address: string | undefined
): string {
  const embed = (embedUrl ?? "").trim();
  const map = (mapUrl ?? "").trim();
  const addr = (address ?? "").trim();
  if (embed && (embed.includes("/embed") || embed.includes("output=embed"))) return embed;
  if (embed && (embed.includes("google.com/maps") || embed.includes("maps.google.com")))
    return embed + (embed.includes("?") ? "&" : "?") + "output=embed";
  if (map) return map + (map.includes("?") ? "&" : "?") + "output=embed";
  if (addr) return "https://www.google.com/maps?q=" + encodeURIComponent(addr) + "&output=embed";
  return "";
}

/** Helper untuk convert URL Google Maps ke embed format (untuk agenda item). */
export function toGoogleMapsEmbedUrlSimple(url: string | undefined | null): string {
  if (!url) return "";
  const u = url.trim();

  // Invalid: hanya google.com tanpa path maps
  if (u === "https://www.google.com/" || u === "https://google.com/" || u === "https://www.google.com" || u === "https://google.com") {
    console.warn('[Maps] Invalid Google Maps URL:', u);
    return "";
  }

  // Sudah format embed lengkap (dari Google Maps Share → Embed a map)
  // Format: https://www.google.com/maps/embed?pb=... (ini yang paling akurat!)
  if (u.includes("/maps/embed") && u.includes("pb=")) {
    return u;
  }

  // Format embed sederhana dengan output=embed (kurang akurat, tapi bisa digunakan)
  if (u.includes("output=embed")) {
    return u;
  }

  // Short URL Google Maps (maps.app.goo.gl atau goo.gl/maps)
  // Short URL perlu di-resolve ke URL lengkap terlebih dahulu
  // Untuk sementara, kita bisa coba menggunakan format embed dengan short code
  // Tapi lebih baik user menggunakan URL embed langsung dari Google Maps
  if (u.includes("maps.app.goo.gl") || u.includes("goo.gl/maps")) {
    // Short URL tidak bisa langsung di-embed karena redirect
    // Solusi: user perlu copy URL embed dari Google Maps (Share → Embed a map)
    console.warn('[Maps] Short URL tidak bisa langsung di-embed:', u);
    console.warn('[Maps] Instruksi: Buka Google Maps → Share → Embed a map → Copy URL embed');
    return "";
  }

  // URL Google Maps biasa, convert ke embed
  // CATATAN: Konversi otomatis mungkin kurang akurat. 
  // Lebih baik gunakan URL embed lengkap dari Google Maps (Share → Embed a map)
  if (u.includes("google.com/maps") || u.includes("maps.google.com")) {
    try {
      const urlObj = new URL(u);

      // Coba extract place ID dari URL (format: /place/Name/@lat,lng,zoom/data=!3m1!1e3!4m6!3m5!1sPLACE_ID)
      // Place ID lebih akurat daripada koordinat atau nama tempat
      const placeIdMatch = u.match(/!1s([^!]+)/);
      if (placeIdMatch && placeIdMatch[1] && placeIdMatch[1].length > 10) {
        // Jika ada place ID, gunakan format dengan place ID (lebih akurat)
        const placeId = placeIdMatch[1];
        console.warn('[Maps] Menggunakan place ID untuk konversi (mungkin kurang akurat):', placeId);
        console.warn('[Maps] Untuk hasil yang lebih akurat, gunakan URL embed lengkap dari Google Maps');
        return `https://www.google.com/maps?q=place_id:${encodeURIComponent(placeId)}&output=embed`;
      }

      // Extract koordinat dari URL (format: /place/Name/@lat,lng,zoom)
      const coordMatch = u.match(/@(-?\d+\.?\d*),(-?\d+\.?\d*)/);
      if (coordMatch) {
        const lat = coordMatch[1];
        const lng = coordMatch[2];
        console.warn('[Maps] Menggunakan koordinat untuk konversi (mungkin kurang akurat):', lat, lng);
        console.warn('[Maps] Untuk hasil yang lebih akurat, gunakan URL embed lengkap dari Google Maps');
        // Gunakan format embed dengan koordinat
        return `https://www.google.com/maps?q=${lat},${lng}&output=embed`;
      }

      // Extract place name dari path (sebelum @ jika ada)
      const placeMatch = urlObj.pathname.match(/\/place\/([^\/@]+)/);
      if (placeMatch) {
        const placeName = decodeURIComponent(placeMatch[1].replace(/\+/g, ' '));
        console.warn('[Maps] Menggunakan nama tempat untuk konversi (mungkin kurang akurat):', placeName);
        console.warn('[Maps] Untuk hasil yang lebih akurat, gunakan URL embed lengkap dari Google Maps');
        // Gunakan format embed dengan query place name
        return `https://www.google.com/maps?q=${encodeURIComponent(placeName)}&output=embed`;
      }

      // Extract query parameter q=
      const query = urlObj.searchParams.get("q");
      if (query) {
        console.warn('[Maps] Menggunakan query parameter untuk konversi (mungkin kurang akurat):', query);
        console.warn('[Maps] Untuk hasil yang lebih akurat, gunakan URL embed lengkap dari Google Maps');
        return `https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed`;
      }

      // Fallback: tambahkan output=embed ke URL yang ada
      console.warn('[Maps] Menggunakan fallback konversi (mungkin kurang akurat)');
      console.warn('[Maps] Untuk hasil yang lebih akurat, gunakan URL embed lengkap dari Google Maps');
      return u + (u.includes("?") ? "&" : "?") + "output=embed";
    } catch (e) {
      console.warn('[Maps] Error parsing URL:', u, e);
      return "";
    }
  }

  // Bukan URL Google Maps yang valid, return kosong
  console.warn('[Maps] Not a valid Google Maps URL:', u);
  return "";
}

/** Ubah link YouTube (watch / youtu.be) jadi URL embed. Pakai youtube-nocookie.com agar lebih jarang kena "Sign in to confirm you're not a bot". */
function toYoutubeEmbedUrl(url: string | null | undefined): string {
  if (!url || typeof url !== "string") return "";
  const u = url.trim();
  const watchMatch = u.match(/(?:youtube\.com\/watch\?v=)([a-zA-Z0-9_-]+)/);
  if (watchMatch) return `https://www.youtube-nocookie.com/embed/${watchMatch[1]}`;
  const shortMatch = u.match(/(?:youtu\.be\/)([a-zA-Z0-9_-]+)/);
  if (shortMatch) return `https://www.youtube-nocookie.com/embed/${shortMatch[1]}`;
  if (u.includes("youtube.com/embed/")) return u.replace("youtube.com/embed/", "youtube-nocookie.com/embed/");
  if (u.includes("youtube-nocookie.com/embed/")) return u;
  return u;
}

/**
 * Ubah semua path lokal jadi URL Strapi penuh.
 * Semua path yang dimulai dengan "/" diubah jadi URL Strapi (mis. /gedung-depan.jpg → http://localhost:1337/gedung-depan.jpg).
 * URL yang sudah penuh (http/https) dikembalikan as-is.
 */
export function resolveStrapiMediaUrl(url: string | null | undefined): string | null {
  if (!url || typeof url !== "string") return null;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  const path = url.startsWith("/") ? url : `/${url}`;
  const base = STRAPI_URL.replace(/\/$/, "");
  return `${base}${path}`;
}

/** Bentuk data landing yang dipakai page.tsx (gabungan Strapi + fallback). Pakai tipe lebar agar return dari getLandingData assignable. */
export type CampusLandingData = {
  name: string;
  tagline: string;
  shortDesc: string;
  websiteUrl: string;
  headerLinks: Array<{ label: string; href: string; children?: Array<{ label: string; href: string }> }>;
  headerCtas: Array<{ label: string; href: string; icon?: string; variant?: "primary" | "outline" }>;
  welcome: { title: string; name: string; position: string; image: string; quote: string };
  about: { title: string; description: string; vision: string; mission: string[] };
  stats: Array<{ label: string; value: string }>;
  pmb: { title: string; subtitle: string; description: string; ctaText: string; ctaUrl: string; period: string };
  contact: {
    title: string;
    address: string;
    phone: string;
    email: string;
    hours: string;
    mapUrl: string;
    whatsappNumber: string;
    social: Array<{ name: string; url: string; icon: string }>;
  };
  agenda: { title: string; subtitle: string; items: Array<{ title: string; dateFrom: string; dateTo?: string; location: string; slug: string; poster?: string }> };
  quickLinks: { title: string; items: Array<{ label: string; href: string; icon: string }> };
  faq: { title: string; subtitle: string; items: Array<{ question: string; answer: string }> };
  testimonials: {
    title: string;
    subtitle: string;
    items: Array<{ quote: string; name: string; program: string; photo?: string }>;
  };
  facilities: { title: string; subtitle: string; items: Array<{ title: string; description: string; image?: string }> };
  programs: Array<{
    name: string; slug: string; faculty?: string; namaKaprodi?: string; nidnKaprodi?: string; description?: string;
    akreditasiLevel?: string; akreditasiYear?: string; akreditasiInstitution?: string;
    akreditasiNoSK?: string; akreditasiBadge?: string; akreditasiCertificateUrl?: string;
    logoUrl?: string; visi?: string; misi?: string;
    gelar?: string; masaStudi?: string; fotoKaprodiUrl?: string;
    scholarships?: Array<{ name: string; deadline: string; link: string }>;
    partners?: Array<{ name: string; url: string; logo: string | null }>;
    facilities?: Array<{ title: string; description: string; image?: string }>;
    coverUrl?: string;
  }>;
  achievements: { title: string; subtitle: string; items: Array<{ title: string; year: string; description: string }> };
  video: { title: string; embedUrl: string; placeholder: boolean };
  scholarships: { title: string; subtitle: string; items: Array<{ name: string; deadline: string; link: string }> };
  partners: { title: string; subtitle: string; items: Array<{ name: string; url: string; logo: string | null }> };
  accreditations?: {
    title: string;
    subtitle: string;
    items: Array<{ program: string; level: string; year: string; badge?: string; certificateUrl?: string }>;
  };
  blog?: {
    title: string;
    subtitle: string;
    items: Array<{ title: string; slug: string; excerpt: string; coverImage?: string; publishedAt?: string; authorName?: string }>;
  };
  features: { title: string; subtitle: string; items: Array<{ title: string; desc: string; icon: string; gradient?: string }> };
  sections?: any[];
  mapEmbedUrl: string;
  assets: { logo: string; logoIcon: string; heroImage: string; backgroundPattern: string; gallery: string[] };
  footer: {
    copyright: string;
    links: Array<{ label: string; href: string }>;
    externalLinks: Array<{ label: string; href: string }>;
  };
};

export type StrapiAnnouncement = {
  documentId: string;
  title?: string;
  slug?: string;
  body?: unknown;
  publishedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
  targetAudience?: 'public' | 'dosen' | 'mahasiswa' | 'dosen_dan_mahasiswa';
  cover?: { url?: string };
  file?: { url?: string; name?: string };
};

export type StrapiCategory = {
  documentId: string;
  name?: string;
  slug?: string;
  publishedAt?: string | null;
};

export type StrapiPage = {
  documentId: string;
  title?: string;
  slug?: string;
  content?: unknown;
  sections?: any[];
  publishedAt?: string | null;
};

/** Single type Site — field names match schema (camelCase) */
export type StrapiSite = {
  documentId?: string;
  headerLinks?: Array<{ label: string; href: string; children?: Array<{ label: string; href: string }> }> | unknown;
  headerCtas?: Array<{ label: string; href: string; icon?: string; variant?: string }> | unknown;
  siteName?: string;
  tagline?: string;
  shortDesc?: string;
  websiteUrl?: string;
  welcomeTitle?: string;
  welcomeName?: string;
  welcomePosition?: string;
  welcomeQuote?: string;
  welcomeImage?: string;
  aboutTitle?: string;
  aboutDescription?: string;
  aboutVision?: string;
  aboutMission?: string[] | unknown;
  stats?: Array<{ label: string; value: string }> | unknown;
  pmbTitle?: string;
  pmbSubtitle?: string;
  pmbDescription?: string;
  pmbCtaText?: string;
  pmbCtaUrl?: string;
  pmbPeriod?: string;
  contactTitle?: string;
  contactAddress?: string;
  contactPhone?: string;
  contactEmail?: string;
  contactHours?: string;
  contactMapUrl?: string;
  contactSocial?: Array<{ name: string; url: string; icon: string }> | unknown;
  footerCopyright?: string;
  footerLinks?: Array<{ label: string; href: string }> | unknown;
  footerExternalLinks?: Array<{ label: string; href: string }> | unknown;
  assetLogo?: string;
  assetHeroImage?: string;
  assetBackgroundPattern?: string;
  assetGallery?: string[] | unknown;
  mapEmbedUrl?: string;
  videoTitle?: string;
  videoEmbedUrl?: string;
  featuresTitle?: string;
  featuresSubtitle?: string;
  features?: Array<{ title: string; desc: string; icon: string; gradient?: string }> | unknown;
  sections?: any[];
  whatsappNumber?: string;
};

export type StrapiFacility = {
  documentId: string;
  title?: string;
  description?: string;
  image?: { url?: string };
};

export interface StrapiFacultyRel {
  id: number;
  namaFakultas: string;
}

export type StrapiProgram = {
  documentId: string;
  name?: string;
  slug?: string;
  faculty?: string;
  namaKaprodi?: string;
  nidnKaprodi?: string;
  description?: string;
  visi?: string;
  misi?: string;
  akreditasi?: {
    documentId?: string;
    level?: string;
    year?: string;
    institution?: string;
    noSK?: string;
    badge?: { url?: string };
    certificateUrl?: string;
  };
  logo?: { url?: string; formats?: { thumbnail?: { url?: string } } };
  fotoKaprodi?: { url?: string };
  gelar?: string;
  masaStudi?: string;
  scholarships?: StrapiScholarship[];
  partners?: StrapiPartner[];
  facilities?: StrapiFacility[];
  cover?: { url?: string };
  faculty_rel?: StrapiFacultyRel;
};

export type StrapiAchievement = {
  documentId: string;
  title?: string;
  year?: string;
  description?: string;
};

export type StrapiScholarship = {
  documentId: string;
  name?: string;
  deadline?: string;
  link?: string;
};

export type StrapiQuickLink = {
  documentId: string;
  label?: string;
  href?: string;
  icon?: string;
};

export type StrapiPartner = {
  documentId: string;
  name?: string;
  url?: string;
  logo?: string | { url?: string } | null;
};

export type StrapiTestimonial = {
  documentId: string;
  quote?: string;
  name?: string;
  program?: string;
  photo?: string | { url?: string } | null;
};

export type StrapiFaq = {
  documentId: string;
  question?: string;
  answer?: string;
  order?: number;
};

export type StrapiAgendaItem = {
  documentId: string;
  title?: string;
  slug?: string;
  location?: string;
  dateFrom?: string;
  dateTo?: string;
  description?: unknown;
  poster?: { data?: { id: number; attributes?: { url?: string; alternativeText?: string } } | null } | null;
  file?: { data?: { id: number; attributes?: { url?: string; name?: string; mime?: string; size?: number } } | null } | null;
  mapEmbedUrl?: string;
};

export type StrapiAccreditation = {
  documentId: string;
  program?: string;
  level?: string;
  year?: string;
  certificateUrl?: string;
  badge?: { url?: string };
  institution?: string;
};

export type StrapiArticle = {
  documentId: string;
  title?: string;
  slug?: string;
  excerpt?: string;
  content?: unknown;
  coverImage?: string;
  author?: string;
  publishedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
  categories?: Array<{ documentId: string; name?: string; slug?: string }>;
  views?: number;
};

export type StrapiComment = {
  documentId: string;
  authorName?: string;
  authorEmail?: string;
  content?: string;
  publishedAt?: string | null;
  createdAt?: string;
};

async function fetchApi<T>(endpoint: string): Promise<T> {
  const url = `${STRAPI_URL}${endpoint}`;
  const res = await fetch(url, {
    next: { revalidate: 60 },
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) {
    throw new Error(`Strapi API error: ${res.status} ${res.statusText}`);
  }
  return res.json() as Promise<T>;
}

/** List pengumuman (published only). limit default 6 untuk landing, bisa lebih untuk halaman daftar */
/** Hanya menampilkan pengumuman dengan targetAudience = 'public' untuk landing page */
export async function getAnnouncements(limit = 6): Promise<StrapiAnnouncement[]> {
  const data = await fetchApi<{ data: StrapiAnnouncement[] }>(
    `/api/announcements?publicationState=live&sort=publishedAt:desc&pagination[limit]=${limit}&filters[targetAudience][$eq]=public&populate[cover][populate]=*&populate[file][populate]=*`
  );

  // Fallback: filter di frontend jika API belum support atau field belum ada
  const filtered = (data.data ?? []).filter((item) => {
    const target = item.targetAudience || 'public';
    return target === 'public';
  });

  return filtered;
}

/** List kategori (published) */
export async function getCategories(): Promise<StrapiCategory[]> {
  const data = await fetchApi<{ data: StrapiCategory[] }>(
    "/api/categories?publicationState=live"
  );
  return data.data ?? [];
}

/** List halaman (published) untuk footer/nav */
export async function getPages(): Promise<StrapiPage[]> {
  const data = await fetchApi<{ data: StrapiPage[] }>(
    "/api/pages?publicationState=live"
  );
  return data.data ?? [];
}

/** Satu pengumuman by slug */
/** Hanya mengembalikan pengumuman dengan targetAudience = 'public' untuk landing page */
export async function getAnnouncementBySlug(
  slug: string
): Promise<StrapiAnnouncement | null> {
  const data = await fetchApi<{ data: StrapiAnnouncement[] }>(
    `/api/announcements?filters[slug][$eq]=${encodeURIComponent(slug)}&publicationState=live&filters[targetAudience][$eq]=public&populate[cover][populate]=*&populate[file][populate]=*`
  );
  const item = data.data?.[0] ?? null;

  // Fallback: filter di frontend jika API belum support atau field belum ada
  if (item) {
    const target = item.targetAudience || 'public';
    if (target !== 'public') {
      return null; // Jangan tampilkan jika bukan public
    }
  }

  return item;
}

/** Satu halaman by slug dengan dukungan Dynamic Zones (Page Builder) */
export async function getPageBySlug(slug: string): Promise<StrapiPage | null> {
  const data = await fetchApi<{ data: StrapiPage[] }>(
    `/api/pages?filters[slug][$eq]=${encodeURIComponent(slug)}&publicationState=live&populate[sections][populate]=*`
  );
  const item = data.data?.[0] ?? null;
  return item;
}

const live = "status=published";

/** Single type Site (landing settings) */
export async function getSite(): Promise<StrapiSite | null> {
  try {
    const data = await fetchApi<{ data: StrapiSite | null }>("/api/site?populate[sections][populate]=*");
    return data.data ?? null;
  } catch {
    return null;
  }
}

/** Facilities (published) */
export async function getFacilities(): Promise<StrapiFacility[]> {
  try {
    const data = await fetchApi<{ data: StrapiFacility[] }>(
      `/api/facilities?${live}&sort=createdAt:asc&populate[image][populate]=*`
    );
    return data.data ?? [];
  } catch {
    return [];
  }
}

/** Programs (published) */
export async function getPrograms(): Promise<StrapiProgram[]> {
  try {
    // Strapi 5 secara default mengambil data published, jd kita sederhanakan querynya
    const url = `/api/programs?sort=name:asc&populate[faculty_rel][populate]=*&populate[logo][populate]=*&populate[cover][populate]=*&populate[akreditasi][populate]=*&populate[fotoKaprodi][populate]=*&populate[scholarships][populate]=*&populate[partners][populate]=*&populate[facilities][populate]=*`;
    const data = await fetchApi<{ data: StrapiProgram[] }>(url);

    if (data.data) {
      console.log(`[Strapi] Berhasil mengambil ${data.data.length} Program Studi`);
    }
    return data.data ?? [];
  } catch (error) {
    console.error("[Strapi] Error fetching programs:", error);
    return [];
  }
}

/** Achievements (published) */
export async function getAchievements(): Promise<StrapiAchievement[]> {
  try {
    const data = await fetchApi<{ data: StrapiAchievement[] }>(
      `/api/achievements?${live}&sort=year:desc`
    );
    return data.data ?? [];
  } catch {
    return [];
  }
}

/** Scholarships (published) */
export async function getScholarships(): Promise<StrapiScholarship[]> {
  try {
    const data = await fetchApi<{ data: StrapiScholarship[] }>(
      `/api/scholarships?${live}&sort=createdAt:asc`
    );
    return data.data ?? [];
  } catch {
    return [];
  }
}

/** Quick links (published) */
export async function getQuickLinks(): Promise<StrapiQuickLink[]> {
  try {
    const data = await fetchApi<{ data: StrapiQuickLink[] }>(
      `/api/quick-links?${live}&sort=createdAt:asc`
    );
    return data.data ?? [];
  } catch {
    return [];
  }
}

/** Partners (published) */
export async function getPartners(): Promise<StrapiPartner[]> {
  try {
    const data = await fetchApi<{ data: StrapiPartner[] }>(
      `/api/partners?${live}&populate=logo&sort=createdAt:asc`
    );
    const partners = data.data ?? [];
    return partners.map(p => {
      let logoUrl: string | null = null;
      if (typeof p.logo === 'string') {
        logoUrl = p.logo;
      } else if (p.logo && typeof p.logo === 'object') {
        logoUrl = (p.logo as any).url || null;
      }
      return {
        ...p,
        logo: resolveStrapiMediaUrl(logoUrl)
      };
    });
  } catch {
    return [];
  }
}

/** Testimonials (published) */
export async function getTestimonials(): Promise<StrapiTestimonial[]> {
  try {
    const data = await fetchApi<{ data: StrapiTestimonial[] }>(
      `/api/testimonials?${live}&populate=photo&sort=createdAt:asc`
    );
    const testimonials = data.data ?? [];
    return testimonials.map(t => {
      let photoUrl: string | null = null;
      if (typeof t.photo === 'string') {
        photoUrl = t.photo;
      } else if (t.photo && typeof t.photo === 'object') {
        photoUrl = (t.photo as any).url || null;
      }
      return {
        ...t,
        photo: resolveStrapiMediaUrl(photoUrl)
      };
    });
  } catch {
    return [];
  }
}

/** FAQs (published) */
export async function getFaqs(): Promise<StrapiFaq[]> {
  try {
    const data = await fetchApi<{ data: StrapiFaq[] }>(
      `/api/faqs?${live}&sort=order:asc`
    );
    return data.data ?? [];
  } catch {
    return [];
  }
}

/** Agenda items (published) - sorted by createdAt desc (newest first) */
export async function getAgendaItems(limit?: number): Promise<StrapiAgendaItem[]> {
  try {
    const limitParam = limit ? `&pagination[limit]=${limit}` : "";
    const data = await fetchApi<{ data: StrapiAgendaItem[] }>(
      `/api/agenda-items?${live}&sort=createdAt:desc${limitParam}&populate[poster][fields][0]=url&populate[poster][fields][1]=alternativeText`
    );
    return data.data ?? [];
  } catch {
    return [];
  }
}

/** Agenda items paginated - sorted by createdAt desc (newest first) */
export async function getAgendaItemsPaginated(
  page: number,
  pageSize: number
): Promise<{
  agendaItems: StrapiAgendaItem[];
  pagination: { page: number; pageSize: number; pageCount: number; total: number };
}> {
  try {
    const data = await fetchApi<{
      data: StrapiAgendaItem[];
      meta: { pagination: { page: number; pageSize: number; pageCount: number; total: number } };
    }>(
      `/api/agenda-items?${live}&sort=createdAt:desc&pagination[page]=${page}&pagination[pageSize]=${pageSize}&populate[poster][fields][0]=url&populate[poster][fields][1]=alternativeText`
    );
    return {
      agendaItems: data.data ?? [],
      pagination: data.meta?.pagination ?? { page: 1, pageSize, pageCount: 1, total: 0 },
    };
  } catch {
    return {
      agendaItems: [],
      pagination: { page: 1, pageSize, pageCount: 1, total: 0 },
    };
  }
}

/** Satu agenda item by slug */
export async function getAgendaItemBySlug(
  slug: string
): Promise<StrapiAgendaItem | null> {
  try {
    // Populate media dengan format Strapi 5: populate[fieldName][populate]=*
    const url = `/api/agenda-items?filters[slug][$eq]=${encodeURIComponent(slug)}&${live}&populate[poster][populate]=*&populate[file][populate]=*`;
    const data = await fetchApi<{ data: StrapiAgendaItem[] }>(url);
    const item = data.data?.[0] ?? null;
    if (item) {
      console.log(`[Strapi] Found agenda item:`, {
        slug: item.slug,
        title: item.title,
        hasDescription: !!item.description,
        hasPoster: !!item.poster,
        hasFile: !!item.file,
        hasMapUrl: !!item.mapEmbedUrl,
      });
    } else {
      console.warn(`[Strapi] Agenda item not found for slug: ${slug}`);
    }
    return item;
  } catch (error) {
    // Jika populate error, coba dengan format lebih sederhana
    try {
      console.warn(`[Strapi] Retrying with simple populate for slug: ${slug}`);
      const url = `/api/agenda-items?filters[slug][$eq]=${encodeURIComponent(slug)}&${live}&populate=poster&populate=file`;
      const data = await fetchApi<{ data: StrapiAgendaItem[] }>(url);
      const item = data.data?.[0] ?? null;
      if (item) {
        console.log(`[Strapi] Found agenda item (simple populate):`, {
          slug: item.slug,
          hasPoster: !!item.poster,
          hasFile: !!item.file,
        });
      }
      return item;
    } catch (retryError) {
      // Terakhir, coba tanpa populate
      try {
        console.warn(`[Strapi] Retrying without populate for slug: ${slug}`);
        const url = `/api/agenda-items?filters[slug][$eq]=${encodeURIComponent(slug)}&${live}`;
        const data = await fetchApi<{ data: StrapiAgendaItem[] }>(url);
        return data.data?.[0] ?? null;
      } catch (finalError) {
        console.error(`[Strapi] Error fetching agenda item by slug "${slug}":`, finalError);
        return null;
      }
    }
  }
}

/** Accreditations (published) */
export async function getAccreditations(): Promise<StrapiAccreditation[]> {
  try {
    const data = await fetchApi<{ data: StrapiAccreditation[] }>(
      `/api/accreditations?${live}&sort=year:desc`
    );
    return data.data ?? [];
  } catch (e) {
    console.error("[Strapi] Error fetching accreditations:", e);
    return [];
  }
}

/** Articles/Blog posts (published) */
export async function getArticles(limit = 6): Promise<StrapiArticle[]> {
  try {
    const data = await fetchApi<{ data: StrapiArticle[] }>(
      `/api/articles?${live}&sort=publishedAt:desc&pagination[limit]=${limit}`
    );
    return data.data ?? [];
  } catch (e) {
    console.error("[Strapi] Error fetching articles:", e);
    return [];
  }
}

export type ArticlesPagination = {
  page: number;
  pageSize: number;
  pageCount: number;
  total: number;
};

/** Artikel dengan pagination untuk halaman daftar blog. categorySlug opsional untuk filter by kategori. */
export async function getArticlesPaginated(
  page = 1,
  pageSize = 9,
  categorySlug?: string
): Promise<{ articles: StrapiArticle[]; pagination: ArticlesPagination }> {
  try {
    const filterCat = categorySlug
      ? `&filters[categories][slug][$eq]=${encodeURIComponent(categorySlug)}`
      : "";
    const data = await fetchApi<{
      data: StrapiArticle[];
      meta?: { pagination?: { page?: number; pageCount?: number; total?: number } };
    }>(
      `/api/articles?${live}&sort=publishedAt:desc&pagination[page]=${page}&pagination[pageSize]=${pageSize}${filterCat}`
    );
    const articles = data.data ?? [];
    const meta = data.meta?.pagination;
    const pagination: ArticlesPagination = {
      page: meta?.page ?? page,
      pageSize,
      pageCount: meta?.pageCount ?? 1,
      total: meta?.total ?? articles.length,
    };
    return { articles, pagination };
  } catch (e) {
    console.error("[Strapi] Error fetching articles (paginated):", e);
    return {
      articles: [],
      pagination: { page: 1, pageSize, pageCount: 1, total: 0 },
    };
  }
}

/** Satu artikel by slug atau documentId. */
export async function getArticleBySlug(slug: string): Promise<StrapiArticle | null> {
  const bySlugUrl = `/api/articles?filters[slug][$eq]=${encodeURIComponent(slug)}&${live}&populate=categories`;
  const byIdUrl = `/api/articles/${slug}?${live}&populate=categories`;

  try {
    // 1. Coba cari berdasarkan slug dulu (SEO friendly)
    const data = await fetchApi<{ data: StrapiArticle[] }>(bySlugUrl);
    if (data.data?.length > 0) return data.data[0];

    // 2. Jika tidak ada, coba cari berdasarkan documentId (fallback)
    // Di Strapi 5, /api/articles/:documentId mengembalikan satu objek dalam properti data
    const item = await fetchApi<{ data: StrapiArticle }>(byIdUrl);
    return item.data ?? null;
  } catch (e) {
    // Fallback tanpa populate jika terjadi error pada populate
    try {
      const fallbackUrl = `/api/articles?filters[slug][$eq]=${encodeURIComponent(slug)}&${live}`;
      const data = await fetchApi<{ data: StrapiArticle[] }>(fallbackUrl);
      if (data.data?.length > 0) return data.data[0];

      const item = await fetchApi<{ data: StrapiArticle }>(`/api/articles/${slug}?${live}`);
      return item.data ?? null;
    } catch {
      return null;
    }
  }
}

/** Komentar yang sudah dipublikasikan untuk satu artikel (filter by article documentId) */
export async function getCommentsByArticle(articleDocumentId: string): Promise<StrapiComment[]> {
  try {
    const data = await fetchApi<{ data: StrapiComment[] }>(
      `/api/comments?filters[article][documentId][$eq]=${encodeURIComponent(articleDocumentId)}&sort=createdAt:asc`
    );
    return data.data ?? [];
  } catch {
    return [];
  }
}

/** 
 * Ambil data dosen secara publik berdasarkan NIDN (digunakan untuk hidrasi penulis blog)
 */
export const getDosenByNidnPublic = cache(async (nidn: string) => {
  try {
    const data = await fetchApi<{ data: any }>(`/api/siakad/dosen/by-nidn/${nidn}`);
    return data.data;
  } catch (error) {
    console.warn(`[Strapi] Gagal mengambil data dosen NIDN ${nidn}:`, error);
    return null;
  }
});

/**
 * Hydrate data penulis untuk artikel. 
 * Jika author berformat 'dosen:NIDN', ambil data dari SIAKAD.
 */
export async function hydrateArticleAuthor(article: StrapiArticle): Promise<StrapiArticle & { authorData?: any }> {
  if (article.author?.startsWith('dosen:')) {
    const nidn = article.author.split(':')[1];
    const dosen = await getDosenByNidnPublic(nidn);
    if (dosen) {
      return {
        ...article,
        authorData: {
          name: `${dosen.gelarDepan || ''} ${dosen.nama} ${dosen.gelarBelakang ? ', ' + dosen.gelarBelakang : ''}`.trim(),
          nidn: dosen.nidn,
          photo: dosen.foto?.url || null,
          bidangKeahlian: dosen.bidangKeahlian
        }
      };
    }
  }
  return article;
}

/**
 * Increment jumlah artikel dibaca (views)
 */
export async function incrementArticleViews(documentId: string, currentViews: number) {
  try {
    // Gunakan fetch langsung untuk menghindari cache
    const res = await fetch(`${STRAPI_URL}/api/articles/${documentId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        // Catatan: Jika API dilindungi, butuh API Token di sini.
        // Namun biasanya untuk statistik publik dibuat publik di Strapi Roles.
      },
      body: JSON.stringify({
        data: {
          views: (currentViews || 0) + 1,
        },
      }),
      cache: 'no-store'
    });
    return res.ok;
  } catch (error) {
    console.error(`[Strapi] Gagal increment views untuk ${documentId}:`, error);
    return false;
  }
}

/** Excerpt dari rich text / string */
export function excerpt(text: unknown, maxLen = 120): string {
  if (typeof text === "string") {
    return text.replace(/<[^>]+>/g, "").slice(0, maxLen).trim() + (text.length > maxLen ? "…" : "");
  }
  if (Array.isArray(text)) {
    const first = text[0];
    if (first?.type === "paragraph" && Array.isArray(first.children)) {
      const str = first.children.map((c: { text?: string }) => c.text ?? "").join("");
      return str.slice(0, maxLen).trim() + (str.length > maxLen ? "…" : "");
    }
  }
  return "";
}

/** Gabungan data Strapi + fallback campus untuk landing page */
async function getLandingDataUncached(): Promise<CampusLandingData> {
  const [
    site,
    facilities,
    programs,
    achievements,
    scholarships,
    quickLinks,
    partners,
    testimonials,
    faqs,
    agendaItems,
    accreditations,
    articles,
  ] = await Promise.all([
    getSite(),
    getFacilities(),
    getPrograms(),
    getAchievements(),
    getScholarships(),
    getQuickLinks(),
    getPartners(),
    getTestimonials(),
    getFaqs(),
    getAgendaItems(6), // Limit 5 items untuk landing page
    getAccreditations(),
    getArticles(3),
  ]);

  const c = campusFallback;
  const stats: Array<{ label: string; value: string }> = (site?.stats != null && Array.isArray(site.stats))
    ? [...(site.stats as Array<{ label: string; value: string }>)]
    : [...c.stats];
  const aboutMission: string[] = (site?.aboutMission != null && Array.isArray(site.aboutMission))
    ? [...(site.aboutMission as string[])]
    : [...c.about.mission];
  const contactSocial: Array<{ name: string; url: string; icon: string }> = (site?.contactSocial != null && Array.isArray(site.contactSocial))
    ? [...(site.contactSocial as Array<{ name: string; url: string; icon: string }>)]
    : [...c.contact.social];
  const footerLinksArr: Array<{ label: string; href: string }> = (site?.footerLinks != null && Array.isArray(site.footerLinks))
    ? [...(site.footerLinks as Array<{ label: string; href: string }>)]
    : [...c.footer.links];
  const footerExtArr: Array<{ label: string; href: string }> = (site?.footerExternalLinks != null && Array.isArray(site.footerExternalLinks))
    ? [...(site.footerExternalLinks as Array<{ label: string; href: string }>)]
    : [...c.footer.externalLinks];
  const galleryArr: string[] = (site?.assetGallery != null && Array.isArray(site.assetGallery))
    ? (site.assetGallery as string[]).map((u) => resolveStrapiMediaUrl(u) ?? u).filter(Boolean) as string[]
    : [...c.assets.gallery];

  const headerLinks: CampusLandingData["headerLinks"] = (site?.headerLinks != null && Array.isArray(site.headerLinks))
    ? [...(site.headerLinks as any[])]
    : [
      { label: "Beranda", href: "/" },
      { label: "Tentang", href: "/#tentang" },
      { label: "Prodi", href: "/#prodi" },
      { label: "Pengumuman", href: "/#pengumuman" },
      { label: "Daftar", href: "/daftar-pengumuman" },
      { label: "PMB", href: "/#pmb" },
      { label: "Kontak", href: "/#kontak" },
    ];

  return {
    name: site?.siteName ?? c.name,
    tagline: site?.tagline ?? c.tagline,
    shortDesc: site?.shortDesc ?? c.shortDesc,
    websiteUrl: site?.websiteUrl ?? c.websiteUrl,
    headerLinks,
    headerCtas: (site?.headerCtas != null && Array.isArray(site.headerCtas))
      ? [...(site.headerCtas as any[])]
      : [
        { label: "Portal Siakad", href: "/siakad", icon: "ArrowRight", variant: "primary" },
      ],
    welcome: {
      title: site?.welcomeTitle ?? c.welcome.title,
      name: site?.welcomeName ?? c.welcome.name,
      position: site?.welcomePosition ?? c.welcome.position,
      image: resolveStrapiMediaUrl(site?.welcomeImage ?? c.welcome.image) ?? c.welcome.image,
      quote: site?.welcomeQuote ?? c.welcome.quote,
    },
    about: {
      title: site?.aboutTitle ?? c.about.title,
      description: site?.aboutDescription ?? c.about.description,
      vision: site?.aboutVision ?? c.about.vision,
      mission: aboutMission,
    },
    stats,
    pmb: {
      title: site?.pmbTitle ?? c.pmb.title,
      subtitle: site?.pmbSubtitle ?? c.pmb.subtitle,
      description: site?.pmbDescription ?? c.pmb.description,
      ctaText: site?.pmbCtaText ?? c.pmb.ctaText,
      ctaUrl: site?.pmbCtaUrl ?? c.pmb.ctaUrl,
      period: site?.pmbPeriod ?? c.pmb.period,
    },
    contact: {
      title: site?.contactTitle ?? c.contact.title,
      address: site?.contactAddress ?? c.contact.address,
      phone: site?.contactPhone ?? c.contact.phone,
      email: site?.contactEmail ?? c.contact.email,
      hours: site?.contactHours ?? c.contact.hours,
      mapUrl: site?.contactMapUrl ?? c.contact.mapUrl,
      whatsappNumber: site?.whatsappNumber ?? c.contact.whatsappNumber,
      social: contactSocial,
    },
    agenda: {
      title: c.agenda.title,
      subtitle: c.agenda.subtitle,
      items: agendaItems.length > 0
        ? agendaItems.map((a) => {
          // Handle berbagai kemungkinan struktur poster
          let posterUrl: string | undefined;
          if (a.poster) {
            const p = a.poster as any;
            if (p.data?.attributes?.url) {
              posterUrl = resolveStrapiMediaUrl(p.data.attributes.url) ?? undefined;
            } else if (p.url) {
              posterUrl = resolveStrapiMediaUrl(p.url) ?? undefined;
            } else if (p.data?.url) {
              posterUrl = resolveStrapiMediaUrl(p.data.url) ?? undefined;
            }
          }
          return {
            title: a.title ?? "",
            dateFrom: a.dateFrom ?? "",
            dateTo: a.dateTo,
            location: a.location ?? "",
            slug: a.slug ?? a.documentId,
            poster: posterUrl,
          };
        })
        : c.agenda.items.map((x) => ({ ...x })),
    },
    quickLinks: {
      title: c.quickLinks.title,
      items: quickLinks.length > 0
        ? quickLinks.map((q) => ({
          label: q.label ?? "",
          href: q.href ?? "#",
          icon: q.icon ?? "link",
        }))
        : c.quickLinks.items.map((x) => ({ ...x })),
    },
    faq: {
      title: c.faq.title,
      subtitle: c.faq.subtitle,
      items: faqs.length > 0
        ? faqs.map((f) => ({ question: f.question ?? "", answer: f.answer ?? "" }))
        : c.faq.items.map((x) => ({ ...x })),
    },
    testimonials: {
      title: c.testimonials.title,
      subtitle: c.testimonials.subtitle,
      items: testimonials.length > 0
        ? testimonials.map((t) => ({
          quote: t.quote ?? "",
          name: t.name ?? "",
          program: t.program ?? "",
          photo: (typeof t.photo === 'string' ? t.photo : undefined),
        }))
        : c.testimonials.items.map((x) => ({ ...x, photo: x.photo })),
    },
    facilities: {
      title: c.facilities.title,
      subtitle: c.facilities.subtitle,
      items: facilities.length > 0
        ? facilities.map((f) => ({
          title: f.title ?? "",
          description: f.description ?? "",
          image: resolveStrapiMediaUrl(f.image?.url) ?? undefined,
        }))
        : c.facilities.items.map((x) => ({ ...x })),
    },
    features: {
      title: site?.featuresTitle ?? c.features.title,
      subtitle: site?.featuresSubtitle ?? c.features.subtitle,
      items: Array.isArray(site?.features) && site.features.length > 0
        ? (site.features as any[]).map(f => ({
          title: f.title ?? "",
          desc: f.desc ?? "",
          icon: f.icon ?? "Star",
          gradient: f.gradient
        }))
        : c.features.items.map((x) => ({ ...x })),
    },
    sections: site?.sections || [],
    programs: programs.length > 0
      ? programs.map((p) => {
        // Logika ekstraksi logo yang lebih kuat untuk Strapi 5
        const logo = p.logo;
        const logoUrl = logo?.url
          ? (logo.url.startsWith('http') ? logo.url : `${STRAPI_URL}${logo.url}`)
          : undefined;

        const fallbackProdi = c.programs.find(x => x.slug === p.slug || x.name === p.name);

        return {
          name: p.name ?? "",
          slug: p.slug ?? p.documentId,
          faculty: p.faculty || p.faculty_rel?.namaFakultas || fallbackProdi?.faculty || undefined,
          namaKaprodi: p.namaKaprodi || undefined,
          nidnKaprodi: p.nidnKaprodi || undefined,
          description: p.description || undefined,
          visi: p.visi || undefined,
          misi: p.misi || undefined,
          akreditasiLevel: p.akreditasi?.level || undefined,
          akreditasiYear: p.akreditasi?.year || undefined,
          akreditasiInstitution: p.akreditasi?.institution || undefined,
          akreditasiNoSK: p.akreditasi?.noSK || undefined,
          akreditasiBadge: resolveStrapiMediaUrl(p.akreditasi?.badge?.url) || undefined,
          akreditasiCertificateUrl: p.akreditasi?.certificateUrl || undefined,
          logoUrl: logoUrl,
          gelar: p.gelar || undefined,
          masaStudi: p.masaStudi || undefined,
          fotoKaprodiUrl: p.fotoKaprodi?.url ? (p.fotoKaprodi.url.startsWith('http') ? p.fotoKaprodi.url : `${STRAPI_URL}${p.fotoKaprodi.url}`) : undefined,
          scholarships: p.scholarships?.map(s => ({
            name: s.name ?? "",
            deadline: s.deadline ?? "",
            link: s.link ?? ""
          })),
          partners: p.partners?.map(m => {
            let logoUrl: string | null = null;
            if (typeof m.logo === 'string') {
              logoUrl = m.logo;
            } else if (m.logo && typeof m.logo === 'object') {
              logoUrl = (m.logo as any).url || null;
            }
            return {
              name: m.name ?? "",
              url: m.url ?? "",
              logo: resolveStrapiMediaUrl(logoUrl)
            };
          }),
          facilities: p.facilities?.map(f => ({
            title: f.title ?? "",
            description: f.description ?? "",
            image: resolveStrapiMediaUrl(f.image?.url) ?? undefined,
          })),
          coverUrl: resolveStrapiMediaUrl(p.cover?.url) || undefined,
        };
      })
      : c.programs.map((x) => ({ ...x })),
    achievements: {
      title: c.achievements.title,
      subtitle: c.achievements.subtitle,
      items: achievements.length > 0
        ? achievements.map((a) => ({
          title: a.title ?? "",
          year: a.year ?? "",
          description: a.description ?? "",
        }))
        : c.achievements.items.map((x) => ({ ...x })),
    },
    video: (() => {
      const raw = site?.videoEmbedUrl ?? c.video.embedUrl ?? "";
      const embedUrl = toYoutubeEmbedUrl(raw) || "";
      return {
        title: site?.videoTitle ?? c.video.title,
        embedUrl,
        placeholder: !embedUrl,
      };
    })(),
    scholarships: {
      title: c.scholarships.title,
      subtitle: c.scholarships.subtitle,
      items: scholarships.length > 0
        ? scholarships.map((s) => ({
          name: s.name ?? "",
          deadline: s.deadline ?? "",
          link: s.link ?? "#",
        }))
        : c.scholarships.items.map((x) => ({ ...x })),
    },
    partners: {
      title: c.partners.title,
      subtitle: c.partners.subtitle,
      items: partners.length > 0
        ? partners.map((p) => ({
          name: p.name ?? "",
          url: p.url ?? "#",
          logo: (typeof p.logo === 'string' ? p.logo : null),
        }))
        : c.partners.items.map((x) => ({ ...x })),
    },
    accreditations:
      accreditations.length > 0
        ? {
          title: "Akreditasi",
          subtitle: "Akreditasi program studi dan institusi",
          items: accreditations.map((a) => ({
            program: a.program ?? "",
            level: a.level ?? "",
            year: a.year ?? "",
            badge: resolveStrapiMediaUrl(a.badge?.url) ?? undefined,
            certificateUrl: a.certificateUrl ?? undefined,
          })),
        }
        : undefined,
    blog:
      articles.length > 0
        ? {
          title: "Berita & Artikel",
          subtitle: "Informasi terbaru dari kampus",
          items: await Promise.all(articles.map(async (a) => {
            const hydrated = await hydrateArticleAuthor(a);
            return {
              title: a.title ?? "",
              slug: a.slug ?? a.documentId,
              excerpt: a.excerpt ?? excerpt(a.content, 150),
              coverImage: resolveStrapiMediaUrl(a.coverImage) ?? undefined,
              publishedAt: a.publishedAt ?? undefined,
              authorName: hydrated.authorData?.name || a.author,
            };
          })),
        }
        : undefined,
    mapEmbedUrl: (() => {
      // Prioritaskan mapEmbedUrl dari Strapi, lalu fallback ke mapUrl atau address
      const embedUrl = site?.mapEmbedUrl ?? c.mapEmbedUrl ?? "";
      const mapUrl = site?.contactMapUrl ?? c.contact.mapUrl;
      const address = site?.contactAddress ?? c.contact.address;

      // Gunakan fungsi yang sama dengan agenda page untuk konsistensi
      if (embedUrl) {
        return toGoogleMapsEmbedUrlSimple(embedUrl);
      }
      if (mapUrl) {
        return toGoogleMapsEmbedUrlSimple(mapUrl);
      }
      if (address) {
        return toGoogleMapsEmbedUrlSimple(`https://www.google.com/maps?q=${encodeURIComponent(address)}`);
      }
      return "";
    })(),
    assets: {
      logo: resolveStrapiMediaUrl(site?.assetLogo ?? c.assets.logo) ?? c.assets.logo,
      logoIcon: resolveStrapiMediaUrl(c.assets.logoIcon) ?? c.assets.logoIcon,
      heroImage: resolveStrapiMediaUrl(site?.assetHeroImage ?? c.assets.heroImage) ?? c.assets.heroImage,
      backgroundPattern: resolveStrapiMediaUrl(site?.assetBackgroundPattern ?? c.assets.backgroundPattern) ?? c.assets.backgroundPattern,
      gallery: galleryArr,
    },
    footer: {
      copyright: site?.footerCopyright ?? c.footer.copyright,
      links: footerLinksArr,
      externalLinks: footerExtArr,
    },
  };
}

/** Versi cached: satu request hanya fetch sekali (untuk layout + page) */
export const getLandingData = cache(getLandingDataUncached);
