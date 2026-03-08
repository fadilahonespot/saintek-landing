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
/**
 * Ubah path media menjadi URL penuh melalui server Strapi.
 */
export function resolveStrapiMediaUrl(url: string | null | undefined): string | null {
  if (!url || typeof url !== "string") return null;

  // Jika sudah URL lengkap (http/https), biarkan
  if (url.startsWith("http://") || url.startsWith("https://")) return url;

  // Semua path relatif dianggap dari folder public Strapi
  const path = url.startsWith("/") ? url : `/${url}`;
  const base = STRAPI_URL.replace(/\/$/, "");
  return `${base}${path}`;
}

/** Bentuk data landing yang dipakai page.tsx (gabungan Strapi + fallback). Pakai tipe lebar agar return dari getLandingData assignable. */
export type CampusLandingData = {
  name: string;
  tagline: string;
  shortDesc: string;
  description?: string;
  websiteUrl: string;
  headerLinks: Array<{ label: string; href: string; children?: Array<{ label: string; href: string }> }>;
  headerCtas: Array<{ label: string; href: string; icon?: string; variant?: "primary" | "outline" }>;
  welcome: { title: string; name: string; position: string; image: string; quote: string };
  about: { title: string; description: string; vision: string; mission: string[] };
  stats: Array<{ label: string; value: string }>;
  pmb: { title: string; subtitle: string; description: string; ctaText: string; ctaUrl: string; ctaSecondaryText?: string; ctaSecondaryUrl?: string; period: string };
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
  announcements?: StrapiAnnouncement[];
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
  assetBackgroundPattern?: string;
  whatsappNumber?: string;
  sections?: any[];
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
    cache: "no-store", // Disable cache to get fresh data always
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
  const sectionsPopulate = "populate[sections][populate]=*&populate[sections][on][sections.features][populate][items][populate]=*&populate[sections][on][sections.faq][populate][items][populate]=*&populate[sections][on][sections.hero][populate][badges][populate]=*&populate[sections][on][sections.hero][populate][bgImage][populate]=*";
  const data = await fetchApi<{ data: StrapiPage[] }>(
    `/api/pages?filters[slug][$eq]=${encodeURIComponent(slug)}&publicationState=live&${sectionsPopulate}`
  );
  const item = data.data?.[0] ?? null;
  return item;
}

const live = "status=published";

/** Single type Site (landing settings) */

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
export async function getTestimonials(limit?: number): Promise<StrapiTestimonial[]> {
  try {
    const limitQuery = limit ? `&pagination[limit]=${limit}` : "";
    const data = await fetchApi<{ data: StrapiTestimonial[] }>(
      `/api/testimonials?${live}&populate=photo&sort=createdAt:asc${limitQuery}`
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
export async function incrementArticleViews(documentId: string) {
  try {
    // Gunakan POST ke endpoint khusus /view yang kita buat di Strapi
    const res = await fetch(`${STRAPI_URL}/api/articles/${documentId}/view`, {
      method: "POST",
      cache: 'no-store'
    });
    return res.ok;
  } catch (error) {
    console.error(`[Strapi] Gagal increment views untuk ${documentId}:`, error);
    return false;
  }
}

/** Single type Site (landing settings) */
export async function getSite(): Promise<StrapiSite | null> {
  try {
    // Gabungan query populate untuk Strapi 5 yang stabil
    // Kita list satu-satu field relational penting di top level + wildcard untuk Dynamic Zone
    // Gabungan query populate untuk Strapi 5 yang stabil dan teruji
    // 1. populate[0]=* : Mengambil semua field primitif dan media level 1
    // 2. populate[sections][populate]=* : Mengambil data di dalam Dynamic Zone (termasuk media komponen)
    // Strategi populate Strapi 5 yang lebih robust untuk Dynamic Zone
    // Kita list populate level 1 (*) untuk top-level fields
    // Dan populate level 2 untuk sections agar field di dalam komponen terbaca
    const query = new URLSearchParams({
      "populate[0]": "*",
      "populate[sections][populate]": "*",
      "populate[assetLogo][populate]": "*",
      "populate[assetBackgroundPattern][populate]": "*",
    }).toString();

    const data = await fetchApi<{ data: StrapiSite | null }>(`/api/site?${query}`);

    if (!data.data) return null;

    // Support Strapi 5 response flattening in fetchApi or here
    const site = (data.data as any).attributes || data.data;
    return site as StrapiSite;
  } catch (error) {
    console.error("[Strapi] Error in getSite:", error);
    return null;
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
  // 1. Ambil data konfigurasi situs (Site) terlebih dahulu
  // Ini krusial karena kita butuh info seksi apa saja yang aktif
  const site = await getSite();

  if (!site) {
    // Jika Strapi mati atau Site belum diset, langsung kembalikan fallback
    return {
      ...campusFallback,
      headerLinks: (campusFallback as any).headerLinks || [],
      headerCtas: (campusFallback as any).headerCtas || [],
      about: {
        ...campusFallback.about,
        mission: [...campusFallback.about.mission] // spread to convert readonly to mutable string[]
      },
      assets: { ...campusFallback.assets }
    } as unknown as CampusLandingData;
  }

  // Helper untuk mengecek apakah sebuah seksi aktif di Dynamic Zone
  const hasSection = (componentName: string) =>
    site.sections?.some((s: any) => s.__component === componentName && !s.isHidden);

  // Ambil limit dari komponen di CMS jika tersedia
  const newsSection = site.sections?.find((s: any) => s.__component === 'sections.news');
  const blogSection = site.sections?.find((s: any) => s.__component === 'sections.blog');
  const agendaSection = site.sections?.find((s: any) => s.__component === 'sections.agenda');
  const testimonialSection = site.sections?.find((s: any) => s.__component === 'sections.testimonials');

  const newsLimit = newsSection?.limit || 3;
  const blogLimit = blogSection?.limit || 3;
  const agendaLimit = agendaSection?.limit || 6;
  const testimonialLimit = testimonialSection?.limit || 10;

  // 2. Fetch data tambahan HANYA jika seksi tersebut aktif
  // Ini menghemat banyak waktu load karena tidak mem-populate data yang tidak tampil
  const [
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
    announcements,
  ] = await Promise.all([
    hasSection('sections.features') ? getFacilities() : Promise.resolve([] as StrapiFacility[]),
    (hasSection('sections.programs-list') || hasSection('sections.about')) ? getPrograms() : Promise.resolve([] as any[]),
    hasSection('sections.achievements') ? getAchievements() : Promise.resolve([] as any[]),
    hasSection('sections.pmb') ? getScholarships() : Promise.resolve([] as any[]),
    Promise.resolve([] as any[]), // quickLinks biasanya diderive dari footer/site
    hasSection('sections.partners') ? getPartners() : Promise.resolve([] as any[]),
    hasSection('sections.testimonials') ? getTestimonials(testimonialLimit) : Promise.resolve([] as any[]),
    hasSection('sections.faq') ? getFaqs() : Promise.resolve([] as StrapiFaq[]),
    hasSection('sections.agenda') ? getAgendaItems(agendaLimit) : Promise.resolve([] as StrapiAgendaItem[]),
    Promise.resolve([] as StrapiAccreditation[]), // accreditations
    hasSection('sections.blog') ? getArticles(blogLimit) : Promise.resolve([] as StrapiArticle[]),
    hasSection('sections.news') ? getAnnouncements(newsLimit) : Promise.resolve([] as StrapiAnnouncement[]),
  ]);

  const c = campusFallback;
  const contactSocial: Array<{ name: string; url: string; icon: string }> = (site?.contactSocial != null && Array.isArray(site.contactSocial))
    ? [...(site.contactSocial as Array<{ name: string; url: string; icon: string }>)]
    : [...c.contact.social];
  const footerLinksArr: Array<{ label: string; href: string }> = (site?.footerLinks != null && Array.isArray(site.footerLinks))
    ? [...(site.footerLinks as Array<{ label: string; href: string }>)]
    : [...c.footer.links];
  const footerExtArr: Array<{ label: string; href: string }> = (site?.footerExternalLinks != null && Array.isArray(site.footerExternalLinks))
    ? [...(site.footerExternalLinks as Array<{ label: string; href: string }>)]
    : [...c.footer.externalLinks];

  // Helper untuk mengekstrak URL dari field Media Strapi yang sangat fleksibel
  const extractMediaUrl = (media: any) => {
    if (!media) return null;
    if (typeof media === 'string') return media;
    // Strapi 5 direct
    if (media.url) return media.url;
    // Strapi 5 nested data.attributes
    if (media.data?.attributes?.url) return media.data.attributes.url;
    // Strapi 5 data simple
    if (media.data?.url) return media.data.url;
    return null;
  };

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
    name: site?.siteName || c.name,
    tagline: site?.tagline || c.tagline,
    shortDesc: site?.shortDesc || c.shortDesc,
    websiteUrl: site?.websiteUrl || c.websiteUrl,
    headerLinks,
    headerCtas: (site?.headerCtas != null && Array.isArray(site.headerCtas))
      ? [...(site.headerCtas as any[])]
      : [
        { label: "Portal Siakad", href: "/siakad", icon: "ArrowRight", variant: "primary" },
      ],
    welcome: (() => {
      const s = site?.sections?.find((x: any) => x.__component === "sections.welcome");
      return {
        title: s?.title || c.welcome.title,
        name: s?.name || c.welcome.name,
        position: s?.position || c.welcome.position,
        image: resolveStrapiMediaUrl(extractMediaUrl(s?.image)) || c.welcome.image,
        quote: s?.quote || c.welcome.quote,
      };
    })(),
    about: (() => {
      const s = site?.sections?.find((x: any) => x.__component === "sections.about");
      return {
        title: s?.title || c.about.title,
        description: s?.description || c.about.description,
        vision: s?.vision || c.about.vision,
        mission: (s?.mission && Array.isArray(s.mission)) ? [...s.mission] : [...c.about.mission],
      };
    })(),
    stats: (() => {
      const s = site?.sections?.find((x: any) => x.__component === "sections.stats");
      return (s?.stats && Array.isArray(s.stats)) ? [...s.stats] : [...c.stats];
    })(),
    pmb: (() => {
      const s = site?.sections?.find((x: any) => x.__component === "sections.pmb");
      return {
        title: s?.title || c.pmb.title,
        subtitle: s?.subtitle || c.pmb.subtitle,
        description: s?.description || c.pmb.description,
        ctaText: s?.ctaText || c.pmb.ctaText,
        ctaUrl: s?.ctaUrl || c.pmb.ctaUrl,
        ctaSecondaryText: s?.ctaSecondaryText || c.pmb.ctaSecondaryText,
        ctaSecondaryUrl: s?.ctaSecondaryUrl || c.pmb.ctaSecondaryUrl,
        period: s?.period || c.pmb.period,
      };
    })(),
    contact: {
      title: site?.contactTitle || c.contact.title,
      address: site?.contactAddress || c.contact.address,
      phone: site?.contactPhone || c.contact.phone,
      email: site?.contactEmail || c.contact.email,
      hours: site?.contactHours || c.contact.hours,
      mapUrl: site?.contactMapUrl || c.contact.mapUrl,
      whatsappNumber: site?.whatsappNumber || c.contact.whatsappNumber,
      social: contactSocial,
    },
    agenda: {
      title: c.agenda.title,
      subtitle: c.agenda.subtitle,
      items: agendaItems.length > 0
        ? agendaItems.map((a) => {
          return {
            title: a.title ?? "",
            dateFrom: a.dateFrom ?? "",
            dateTo: a.dateTo,
            location: a.location ?? "",
            slug: a.slug ?? a.documentId,
            poster: resolveStrapiMediaUrl(extractMediaUrl(a.poster)) || undefined,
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
    faq: (() => {
      const s = site?.sections?.find((x: any) => x.__component === "sections.faq");
      return {
        title: s?.title || c.faq.title,
        subtitle: s?.subtitle || c.faq.subtitle,
        items: faqs.length > 0
          ? faqs.map((f) => ({ question: f.question ?? "", answer: f.answer ?? "" }))
          : c.faq.items.map((x) => ({ ...x })),
      };
    })(),
    testimonials: {
      title: testimonialSection?.title || c.testimonials.title,
      subtitle: testimonialSection?.subtitle || c.testimonials.subtitle,
      items: testimonials.length > 0
        ? testimonials.map((t: any) => ({
          quote: t.quote ?? "",
          name: t.name ?? "",
          program: t.program ?? "",
          photo: (typeof t.photo === 'string' ? t.photo : null),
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
          image: resolveStrapiMediaUrl(extractMediaUrl(f.image)) || undefined,
        }))
        : c.facilities.items.map((x) => ({ ...x })),
    },
    features: {
      title: c.features.title,
      subtitle: c.features.subtitle,
      items: c.features.items.map((x) => ({ ...x })),
    },
    sections: (site?.sections || []).map((section: any) => {
      // Pastikan data bersih
      const s = { ...(section.attributes || section) };

      // 1. Resolve media fields (single & multiple)
      const mediaFields = ['bgImage', 'image', 'photo', 'cover', 'thumbnail', 'logo', 'images'];
      mediaFields.forEach(field => {
        if (!s[field]) return;

        if (Array.isArray(s[field])) {
          s[field] = s[field].map((img: any) => {
            const url = extractMediaUrl(img);
            if (!url) return img;
            const fullUrl = resolveStrapiMediaUrl(url);
            return typeof img === 'object' ? { ...img, url: fullUrl } : { url: fullUrl };
          });
        } else {
          const url = extractMediaUrl(s[field]);
          if (url) {
            const fullUrl = resolveStrapiMediaUrl(url);
            s[field] = typeof s[field] === 'object' ? { ...s[field], url: fullUrl } : { url: fullUrl };
          }
        }
      });

      // 2. Resolve media di dalam array 'items', 'badges', atau 'features' (repeatable components)
      const arrayFields = ['items', 'badges', 'features'];
      arrayFields.forEach(arrField => {
        if (Array.isArray(s[arrField])) {
          s[arrField] = s[arrField].map((item: any) => {
            // Kita keluarkan 'icon' karena biasanya berisi nama Lucide Icon (string)
            const subMediaFields = ['image', 'photo', 'cover', 'thumbnail', 'poster'];
            subMediaFields.forEach(field => {
              const url = extractMediaUrl(item[field]);
              if (url) {
                const fullUrl = resolveStrapiMediaUrl(url);
                item[field] = typeof item[field] === 'object' ? { ...item[field], url: fullUrl } : { url: fullUrl };
              }
            });
            return item;
          });
        }
      });

      // 3. Konversi URL YouTube jika ini adalah komponen video
      if (s.__component === 'sections.video' && s.embedUrl) {
        s.embedUrl = toYoutubeEmbedUrl(s.embedUrl);
      }

      return s;
    }),
    programs: programs.length > 0
      ? programs.map((p) => {
        // Logika ekstraksi logo yang lebih kuat untuk Strapi 5
        const logo = p.logo;
        const logoUrl = logo?.url
          ? (logo.url.startsWith('http') ? logo.url : `${STRAPI_URL}${logo.url}`)
          : undefined;

        const fallbackProdi = c.programs.find((x: any) => x.slug === p.slug || x.name === p.name);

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
          scholarships: p.scholarships?.map((s: any) => ({
            name: s.name ?? "",
            deadline: s.deadline ?? "",
            link: s.link ?? ""
          })),
          partners: p.partners?.map((m: any) => {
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
          facilities: p.facilities?.map((f: any) => ({
            title: f.title ?? "",
            description: f.description ?? "",
            image: resolveStrapiMediaUrl(f.image?.url) ?? undefined,
          })),
          coverUrl: resolveStrapiMediaUrl(p.cover?.url) || undefined,
        };
      })
      : c.programs.map((x) => ({ ...x })),
    achievements: (() => {
      const s = site?.sections?.find((x: any) => x.__component === "sections.achievements");
      return {
        title: s?.title || c.achievements.title,
        subtitle: s?.subtitle || c.achievements.subtitle,
        showSubtitle: s?.showSubtitle ?? true,
        items: achievements.length > 0
          ? achievements.map((a: any) => ({
            title: a.title ?? "",
            year: a.year ?? "",
            description: a.description ?? "",
          }))
          : c.achievements.items.map((x: any) => ({ ...x })),
      };
    })(),
    video: (() => {
      return {
        title: c.video.title,
        embedUrl: toYoutubeEmbedUrl(c.video.embedUrl) || "",
        placeholder: !c.video.embedUrl,
      };
    })(),

    scholarships: {
      title: c.scholarships.title,
      subtitle: c.scholarships.subtitle,
      items: scholarships.length > 0
        ? scholarships.map((s: any) => ({
          name: s.name ?? "",
          deadline: s.deadline ?? "",
          link: s.link ?? "#",
        }))
        : c.scholarships.items.map((x) => ({ ...x })),
    },
    partners: (() => {
      const s = site?.sections?.find((x: any) => x.__component === "sections.partners");
      return {
        title: s?.title || c.partners.title,
        subtitle: s?.subtitle || c.partners.subtitle,
        items: partners.length > 0
          ? partners.map((p) => ({
            name: p.name ?? "",
            url: p.url ?? "#",
            logo: (typeof p.logo === 'string' ? p.logo : null),
          }))
          : c.partners.items.map((x) => ({ ...x })),
      };
    })(),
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
          title: blogSection?.title || "Berita & Artikel",
          subtitle: blogSection?.subtitle || "Informasi terbaru dari kampus",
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
    announcements,
    mapEmbedUrl: (() => {
      // Prioritaskan mapUrl atau address dari kontak global
      const mapUrl = site?.contactMapUrl ?? c.contact.mapUrl;
      const address = site?.contactAddress ?? c.contact.address;

      if (mapUrl) {
        return toGoogleMapsEmbedUrlSimple(mapUrl);
      }
      if (address) {
        return toGoogleMapsEmbedUrlSimple(`https://www.google.com/maps?q=${encodeURIComponent(address)}`);
      }
      return "";
    })(),
    assets: {
      logo: resolveStrapiMediaUrl(extractMediaUrl(site?.assetLogo)) ?? c.assets.logo,
      logoIcon: resolveStrapiMediaUrl(c.assets.logoIcon) ?? c.assets.logoIcon,
      heroImage: c.assets.heroImage,
      backgroundPattern: resolveStrapiMediaUrl(extractMediaUrl(site?.assetBackgroundPattern)) ?? c.assets.backgroundPattern,
      gallery: [...c.assets.gallery],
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
