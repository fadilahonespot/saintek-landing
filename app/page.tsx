import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  Megaphone,
  Users,
  GraduationCap,
  BookOpen,
  Building2,
  MapPin,
  Phone,
  Mail,
  Clock,
  Target,
  ListChecks,
  Images,
  UserPlus,
  Calendar,
  Quote,
  Building,
  CalendarDays,
  Link2,
  HelpCircle,
  MessageCircle,
  Wifi,
  Cpu,
  Award,
  Play,
  Gift,
  Handshake,
  LogIn,
  BookMarked,
  ShieldCheck,
  FileText,
  Briefcase,
  Globe,
  Code,
  Layers,
  Zap,
  CheckCircle2,
} from "lucide-react";
import {
  getAnnouncements,
  getPages,
  getLandingData,
  excerpt,
  type StrapiAnnouncement,
  type StrapiPage,
} from "@/lib/strapi";
import { SocialIcon } from "@/app/components/template/SocialIcon";
import { TestimonialSlider } from "@/app/components/TestimonialSlider";
import { GallerySlider } from "@/app/components/GallerySlider";
import { AnimatedSection } from "@/app/components/AnimatedSection";
import { FloatingPMBButton } from "@/app/components/FloatingPMBButton";
import { AnimatedCounter } from "@/app/components/AnimatedCounter";

const STAT_ICONS = [Users, GraduationCap, BookOpen, Building2] as const;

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

  return (
    <>
      {/* ========== HERO ========== */}
        <section className="relative min-h-[90vh] flex items-center py-24 text-white sm:py-32 overflow-hidden">
          <div className="absolute inset-0">
            <Image
              src={campus.assets.heroImage}
              alt="Gedung kampus"
              fill
              className="object-cover scale-105"
              priority
              sizes="100vw"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-slate-900/70 via-slate-900/60 to-slate-900/80" />
            <div className="absolute inset-0 bg-gradient-to-r from-teal-900/40 via-transparent to-cyan-900/40" />
          </div>
          
          {/* Decorative elements */}
          <div className="absolute top-1/4 right-0 w-[600px] h-[600px] rounded-full bg-gradient-to-br from-teal-500/20 to-cyan-500/10 blur-[120px]" aria-hidden />
          <div className="absolute bottom-0 left-0 w-[400px] h-[400px] rounded-full bg-gradient-to-tr from-cyan-500/15 to-teal-500/10 blur-[100px]" aria-hidden />
          
          <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 w-full">
            <div className="max-w-3xl">
              {/* Hero Badges */}
              <div className="mb-8 flex flex-wrap items-center gap-3">
                <span className="badge-white">
                  <ShieldCheck className="h-4 w-4 text-teal-300" />
                  Terakreditasi
                </span>
                <span className="badge-white">
                  <Code className="h-4 w-4 text-cyan-300" />
                  Kampus IT & Teknologi
                </span>
                <span className="badge-white">
                  <Briefcase className="h-4 w-4 text-teal-300" />
                  Siap Kerja
                </span>
              </div>
              
              <h1 className="text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl lg:text-[3.5rem] leading-[1.1]">
                <span className="block text-white">{campus.name}</span>
              </h1>
              
              <p className="mt-6 max-w-xl text-xl font-medium text-white/90 sm:text-2xl leading-relaxed">
                {campus.tagline}
              </p>
              
              <p className="mt-4 max-w-xl text-base leading-relaxed text-white/70 sm:text-lg">
                {campus.shortDesc}
              </p>
              
              <div className="mt-10 flex flex-wrap gap-4">
                <Link
                  href="#pmb"
                  className="group inline-flex items-center gap-2.5 rounded-full bg-white px-8 py-4 text-base font-semibold text-slate-900 shadow-2xl shadow-black/20 transition-all duration-300 hover:bg-teal-50 hover:shadow-teal-500/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2"
                >
                  Daftar Sekarang
                  <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-0.5" />
                </Link>
                <Link
                  href="#prodi"
                  className="inline-flex items-center gap-2.5 rounded-full border-2 border-white/30 bg-white/5 backdrop-blur-sm px-8 py-4 text-base font-semibold text-white transition-all duration-300 hover:bg-white/10 hover:border-white/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2"
                >
                  <GraduationCap className="h-5 w-5" />
                  Program Studi
                </Link>
              </div>
            </div>
          </div>
          
          {/* Scroll indicator */}
          <div className="scroll-indicator hidden sm:block">
            <div className="flex flex-col items-center gap-2 text-white/60">
              <span className="text-xs font-medium tracking-wider uppercase">Scroll</span>
              <div className="h-10 w-6 rounded-full border-2 border-white/30 p-1">
                <div className="h-2 w-1.5 mx-auto rounded-full bg-white/60 animate-bounce" />
              </div>
            </div>
          </div>
        </section>

        {/* ========== SAMBUTAN PIMPINAN ========== */}
        <AnimatedSection>
        <section id="sambutan" className="relative py-20 sm:py-28 overflow-hidden bg-white">
          <div className="absolute inset-0 mesh-gradient opacity-50" />
          <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
            <div className="grid gap-12 lg:grid-cols-[280px_1fr] lg:items-start">
              {/* Photo with decorative elements */}
              <div className="relative mx-auto lg:mx-0">
                <div className="absolute -inset-4 bg-gradient-to-br from-teal-500/20 to-cyan-500/20 rounded-3xl blur-xl" />
                <div className="relative h-56 w-56 lg:h-64 lg:w-64 overflow-hidden rounded-2xl shadow-xl">
                  <Image
                    src={campus.welcome.image}
                    alt="Sambutan pimpinan"
                    fill
                    className="object-cover"
                    sizes="256px"
                  />
                </div>
                <div className="absolute -bottom-3 -right-3 h-20 w-20 rounded-xl bg-gradient-to-br from-teal-500 to-cyan-500 flex items-center justify-center shadow-lg">
                  <Quote className="h-8 w-8 text-white" />
                </div>
              </div>
              
              {/* Content */}
              <div className="lg:pt-4">
                <span className="inline-block px-4 py-1.5 rounded-full bg-teal-100 text-teal-700 text-sm font-semibold mb-4">
                  Sambutan Pimpinan
                </span>
                <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl lg:text-4xl leading-tight">
                  {campus.welcome.title}
                </h2>
                <div className="mt-4 flex items-center gap-3">
                  <div className="h-1 w-12 rounded-full bg-gradient-to-r from-teal-500 to-cyan-500" />
                  <div>
                    <p className="text-lg font-semibold text-slate-900">
                      {campus.welcome.name}
                    </p>
                    <p className="text-sm text-slate-500">{campus.welcome.position}</p>
                  </div>
                </div>
                <blockquote className="mt-6 text-lg leading-relaxed text-slate-600 border-l-4 border-teal-500/30 pl-6 italic">
                  "{campus.welcome.quote}"
                </blockquote>
              </div>
            </div>
          </div>
        </section>
        </AnimatedSection>

        {/* ========== TENTANG KAMPUS ========== */}
        <AnimatedSection>
        <section id="tentang" className="relative py-20 sm:py-28 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-white to-slate-50" />
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-slate-200 to-transparent" />
          
          <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
            <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-start">
              {/* Left content */}
              <div>
                <span className="inline-block px-4 py-1.5 rounded-full bg-teal-100 text-teal-700 text-sm font-semibold mb-4">
                  Tentang Kami
                </span>
                <h2 className="text-3xl font-bold text-slate-900 sm:text-4xl">
                  {campus.about.title}
                </h2>
                <p className="mt-6 text-lg leading-relaxed text-slate-600">
                  {campus.about.description}
                </p>
                
                {/* Quick facts */}
                <div className="mt-8 grid grid-cols-2 gap-4">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-teal-100 flex items-center justify-center">
                      <CheckCircle2 className="h-5 w-5 text-teal-600" />
                    </div>
                    <span className="text-sm font-medium text-slate-700">Terakreditasi</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-teal-100 flex items-center justify-center">
                      <CheckCircle2 className="h-5 w-5 text-teal-600" />
                    </div>
                    <span className="text-sm font-medium text-slate-700">Berbasis Industri</span>
                  </div>
                </div>
              </div>
              
              {/* Right - Visi Misi cards */}
              <div className="space-y-6">
                <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm transition-all hover:shadow-lg hover:border-teal-200">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-teal-500 to-teal-600 flex items-center justify-center">
                      <Target className="h-6 w-6 text-white" />
                    </div>
                    <h3 className="text-xl font-semibold text-slate-900">Visi</h3>
                  </div>
                  <p className="text-slate-600 leading-relaxed">{campus.about.vision}</p>
                </div>
                
                <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm transition-all hover:shadow-lg hover:border-teal-200">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-cyan-500 to-cyan-600 flex items-center justify-center">
                      <ListChecks className="h-6 w-6 text-white" />
                    </div>
                    <h3 className="text-xl font-semibold text-slate-900">Misi</h3>
                  </div>
                  <ul className="space-y-3">
                    {campus.about.mission.map((m, i) => (
                      <li key={i} className="flex items-start gap-3 text-slate-600">
                        <CheckCircle2 className="h-5 w-5 text-teal-500 shrink-0 mt-0.5" />
                        <span>{m}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>
        </AnimatedSection>

        {/* ========== STATISTIK ========== */}
        <AnimatedSection>
        <section className="relative py-20 text-white overflow-hidden sm:py-24">
          <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900" />
          <div
            aria-hidden
            className="absolute inset-0 bg-cover bg-center opacity-10"
            style={{ backgroundImage: "url(/images/networking.jpg)" }}
          />
          {/* Decorative gradients */}
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-teal-500/20 rounded-full blur-[120px]" aria-hidden />
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-cyan-500/20 rounded-full blur-[120px]" aria-hidden />
          
          <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
            <div className="text-center mb-12">
              <h2 className="text-2xl font-bold text-white sm:text-3xl">Kampus dalam Angka</h2>
              <p className="mt-3 text-slate-400">Pencapaian dan pertumbuhan kami</p>
            </div>
            <div className="grid grid-cols-2 gap-6 sm:grid-cols-4 sm:gap-8">
              {campus.stats.map((s, i) => {
                const Icon = STAT_ICONS[i] ?? Users;
                return (
                  <div key={i} className="group relative">
                    <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-white/5 rounded-2xl blur-sm transition-all group-hover:from-white/15 group-hover:to-white/10" />
                    <div className="relative flex flex-col items-center rounded-2xl border border-white/10 bg-white/5 backdrop-blur-sm px-4 py-8 text-center transition-all hover:border-white/20 sm:px-6 sm:py-10">
                      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500 to-cyan-500 shadow-lg shadow-teal-500/30 transition-transform group-hover:scale-110 sm:h-16 sm:w-16">
                        <Icon className="h-7 w-7 text-white sm:h-8 sm:w-8" aria-hidden />
                      </div>
                      <AnimatedCounter 
                        value={s.value} 
                        className="text-3xl font-bold tabular-nums text-white sm:text-4xl lg:text-5xl" 
                      />
                      <p className="mt-3 text-sm font-medium text-slate-300 sm:text-base">{s.label}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
        </AnimatedSection>

        {/* ========== KENAPA PILIH KAMI? (USP) ========== */}
        <AnimatedSection>
        <section id="keunggulan" className="relative py-20 sm:py-28 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-slate-50 to-white" />
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-slate-200 to-transparent" />
          
          <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
            <div className="text-center max-w-2xl mx-auto">
              <span className="inline-block px-4 py-1.5 rounded-full bg-teal-100 text-teal-700 text-sm font-semibold mb-4">
                Keunggulan Kami
              </span>
              <h2 className="text-3xl font-bold text-slate-900 sm:text-4xl">
                Kenapa Pilih {campus.name.split(" ").slice(-2).join(" ")}?
              </h2>
              <p className="mt-4 text-lg text-slate-600 leading-relaxed">
                Kampus teknologi dengan kurikulum berbasis industri dan nilai-nilai Islam
              </p>
            </div>
            
            <div className="mt-16 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {[
                { icon: Code, title: "Kurikulum Berbasis Industri", desc: "Materi pembelajaran disusun bersama praktisi IT dan perusahaan teknologi terkemuka.", gradient: "from-teal-500 to-teal-600" },
                { icon: Briefcase, title: "Dosen Praktisi & Akademisi", desc: "Belajar langsung dari profesional yang berpengalaman di industri teknologi.", gradient: "from-cyan-500 to-cyan-600" },
                { icon: Cpu, title: "Lab & Fasilitas Modern", desc: "Laboratorium komputer dengan peralatan terkini dan akses internet cepat.", gradient: "from-teal-500 to-cyan-500" },
                { icon: Handshake, title: "Kerja Sama Perusahaan", desc: "Mitra dengan berbagai perusahaan IT untuk magang dan penempatan kerja.", gradient: "from-cyan-500 to-teal-500" },
                { icon: Award, title: "Program Sertifikasi", desc: "Pelatihan dan sertifikasi profesional untuk meningkatkan daya saing.", gradient: "from-teal-600 to-teal-500" },
                { icon: Globe, title: "Integrasi Nilai Islam", desc: "Pendidikan teknologi dengan landasan akhlak dan nilai-nilai Islami.", gradient: "from-cyan-600 to-cyan-500" },
              ].map((item, i) => {
                const IconComponent = item.icon;
                return (
                  <div key={i} className="group relative">
                    <div className="absolute inset-0 bg-gradient-to-br from-teal-500/5 to-cyan-500/5 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                    <div className="relative bg-white rounded-2xl border border-slate-200/80 p-8 transition-all duration-300 hover:border-slate-300 hover:shadow-xl hover:shadow-slate-200/50 hover:-translate-y-1">
                      <div className={`inline-flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-to-br ${item.gradient} text-white shadow-lg`}>
                        <IconComponent className="h-7 w-7" />
                      </div>
                      <h3 className="mt-5 text-lg font-semibold text-slate-900">{item.title}</h3>
                      <p className="mt-2 text-slate-600 leading-relaxed">{item.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
        </AnimatedSection>

        {/* ========== VIDEO PROFIL ========== */}
        {"video" in campus && (
        <AnimatedSection>
          <section id="video" className="border-b border-slate-200 bg-white py-16 sm:py-20">
            <div className="mx-auto max-w-6xl px-4 sm:px-6">
              <h2 className="flex items-center gap-2 font-serif text-2xl font-bold text-slate-900 sm:text-3xl">
                <Play className="h-7 w-7 shrink-0 text-teal-600" />
                {campus.video.title}
              </h2>
              <div className="mt-8 aspect-video overflow-hidden rounded-xl bg-slate-200">
                {campus.video.embedUrl ? (
                  <iframe
                    src={campus.video.embedUrl}
                    title={campus.video.title}
                    className="h-full w-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-slate-500">
                    <Play className="h-12 w-12" />
                    <span className="text-sm">Isi embedUrl di config (link embed YouTube)</span>
                  </div>
                )}
              </div>
            </div>
          </section>
        </AnimatedSection>
        )}

        {/* ========== KEIHIDUPAN KAMPUS / GALERI ========== */}
        <AnimatedSection>
        <section className="relative border-b border-slate-200 bg-teal-50/30 py-16 sm:py-20 overflow-hidden">
          <div
            aria-hidden
            className="absolute inset-0 bg-cover bg-center opacity-[0.06]"
            style={{ backgroundImage: `url(${campus.assets.backgroundPattern})` }}
          />
          <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
            <h2 className="flex items-center gap-2 font-serif text-2xl font-bold text-slate-900 sm:text-3xl">
              <Images className="h-7 w-7 shrink-0 text-teal-600" />
              Kehidupan Kampus
            </h2>
            <p className="mt-2 text-base text-slate-600">
              Aktivitas dan suasana kampus
            </p>
            <GallerySlider images={campus.assets.gallery} />
          </div>
        </section>
        </AnimatedSection>

        {/* ========== AGENDA KEGIATAN ========== */}
        {"agenda" in campus && campus.agenda.items.length > 0 && (
        <AnimatedSection>
          <section id="agenda" className="relative py-20 sm:py-28 bg-white overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-slate-200 to-transparent" />
            
            <div className="mx-auto max-w-6xl px-4 sm:px-6">
              <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 mb-12">
                <div>
                  <span className="inline-block px-4 py-1.5 rounded-full bg-teal-100 text-teal-700 text-sm font-semibold mb-4">
                    Agenda
                  </span>
                  <h2 className="text-3xl font-bold text-slate-900 sm:text-4xl">
                    {campus.agenda.title}
                  </h2>
                  <p className="mt-3 text-lg text-slate-600">{campus.agenda.subtitle}</p>
                </div>
                <Link
                  href="/agenda"
                  className="landing-cta-secondary self-start lg:self-auto"
                >
                  Semua Agenda
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
              
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {campus.agenda.items.map((item) => {
                  // Format tanggal dari dateFrom
                  const dateFrom = item.dateFrom ? new Date(item.dateFrom) : null;
                  const dateTo = item.dateTo ? new Date(item.dateTo) : null;
                  const isMultiDay = dateFrom && dateTo && dateFrom.toDateString() !== dateTo.toDateString();
                  const isSameMonth = dateFrom && dateTo && dateFrom.getMonth() === dateTo.getMonth();
                  const fromMonth = dateFrom?.toLocaleDateString("id-ID", { month: "short" }) ?? "";
                  const toMonth = dateTo?.toLocaleDateString("id-ID", { month: "short" }) ?? "";
                  
                  // Format tanggal lengkap
                  const dateFormatted = dateFrom?.toLocaleDateString("id-ID", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  }) ?? "";
                  
                  // Format waktu
                  const timeFormatted = dateFrom?.toLocaleTimeString("id-ID", {
                    hour: "2-digit",
                    minute: "2-digit",
                  });
                  const showTime = timeFormatted && timeFormatted !== "00:00";
                  
                  return (
                    <Link
                      key={item.slug}
                      href={`/agenda/${item.slug}`}
                      className="group rounded-xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:shadow-lg hover:border-teal-200 overflow-hidden"
                    >
                      {/* Poster/Image */}
                      <div className="relative h-48 w-full overflow-hidden bg-gradient-to-br from-teal-500 to-cyan-600">
                        {item.poster ? (
                          <Image
                            src={item.poster}
                            alt={item.title}
                            fill
                            className="object-cover transition-transform duration-300 group-hover:scale-105"
                            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center">
                            <Calendar className="h-16 w-16 text-white/50" />
                          </div>
                        )}
                        
                        {/* Date Badge */}
                        {dateFrom && (
                          <div className="absolute left-3 top-3 rounded-lg bg-white/95 px-3 py-2 text-center shadow-md backdrop-blur-sm">
                            {isMultiDay ? (
                              isSameMonth ? (
                                <>
                                  <div className="text-lg font-bold text-teal-600">
                                    {dateFrom.getDate()} - {dateTo!.getDate()}
                                  </div>
                                  <div className="text-xs font-medium uppercase text-slate-600">
                                    {fromMonth}
                                  </div>
                                </>
                              ) : (
                                <>
                                  <div className="text-sm font-bold text-teal-600 leading-tight">
                                    {dateFrom.getDate()} {fromMonth}
                                  </div>
                                  <div className="text-xs text-slate-400">s/d</div>
                                  <div className="text-sm font-bold text-teal-600 leading-tight">
                                    {dateTo!.getDate()} {toMonth}
                                  </div>
                                </>
                              )
                            ) : (
                              <>
                                <div className="text-2xl font-bold text-teal-600">
                                  {dateFrom.getDate()}
                                </div>
                                <div className="text-xs font-medium uppercase text-slate-600">
                                  {fromMonth}
                                </div>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                      
                      {/* Content */}
                      <div className="p-5">
                        <h3 className="font-semibold text-slate-900 line-clamp-2 group-hover:text-teal-700 transition-colors">
                          {item.title}
                        </h3>
                        
                        <div className="mt-3 space-y-2">
                          {/* Tanggal */}
                          {dateFormatted && (
                            <div className="flex items-center gap-2 text-sm text-slate-600">
                              <Calendar className="h-4 w-4 shrink-0 text-teal-600" />
                              <span>{dateFormatted}</span>
                            </div>
                          )}
                          
                          {/* Waktu */}
                          {showTime && (
                            <div className="flex items-center gap-2 text-sm text-slate-600">
                              <Clock className="h-4 w-4 shrink-0 text-teal-600" />
                              <span>{timeFormatted} WIB</span>
                            </div>
                          )}
                          
                          {/* Lokasi */}
                          {item.location && (
                            <div className="flex items-center gap-2 text-sm text-slate-600">
                              <MapPin className="h-4 w-4 shrink-0 text-teal-600" />
                              <span className="line-clamp-1">{item.location}</span>
                            </div>
                          )}
                        </div>
                        
                        {/* CTA */}
                        <div className="mt-4 flex items-center gap-1 text-sm font-medium text-teal-600 group-hover:text-teal-700">
                          Lihat Detail
                          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          </section>
        </AnimatedSection>
        )}

        {/* ========== PENGUMUMAN TERBARU ========== */}
        <AnimatedSection>
        <section id="pengumuman" className="relative py-20 sm:py-28 overflow-hidden">
          <div className="absolute inset-0 mesh-gradient" />
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-slate-200 to-transparent" />
          
          <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
            <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 mb-12">
              <div>
                <span className="inline-block px-4 py-1.5 rounded-full bg-teal-100 text-teal-700 text-sm font-semibold mb-4">
                  Pengumuman
                </span>
                <h2 className="text-3xl font-bold text-slate-900 sm:text-4xl">
                  Pengumuman Terbaru
                </h2>
                <p className="mt-3 text-lg text-slate-600">
                  Informasi dan pengumuman resmi dari kampus
                </p>
              </div>
              <Link
                href="/daftar-pengumuman"
                className="landing-cta-secondary self-start lg:self-auto"
              >
                Semua Pengumuman
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            
            {announcements.length === 0 ? (
              <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-white/50 p-12 text-center">
                <Megaphone className="mx-auto h-12 w-12 text-slate-300" />
                <p className="mt-4 text-slate-500">Belum ada pengumuman. Pastikan Strapi berjalan dan ada data published.</p>
              </div>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {announcements.map((a) => (
                  <Link
                    key={a.documentId}
                    href={`/pengumuman/${a.slug ?? a.documentId}`}
                    className="group bg-white rounded-2xl border border-slate-200 p-6 transition-all duration-300 hover:border-teal-300 hover:shadow-xl hover:shadow-slate-200/50 hover:-translate-y-1"
                  >
                    <div className="flex items-center gap-3 mb-4">
                      <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-teal-500 to-cyan-500 flex items-center justify-center">
                        <Megaphone className="h-5 w-5 text-white" />
                      </div>
                      {a.publishedAt && (
                        <time
                          dateTime={a.publishedAt}
                          className="text-sm text-slate-500"
                        >
                          {new Date(a.publishedAt).toLocaleDateString("id-ID", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </time>
                      )}
                    </div>
                    <h3 className="text-lg font-semibold text-slate-900 line-clamp-2 group-hover:text-teal-700 transition-colors">
                      {a.title ?? "Tanpa judul"}
                    </h3>
                    <p className="mt-2 text-slate-600 leading-relaxed line-clamp-2">
                      {excerpt(a.body)}
                    </p>
                    <div className="mt-4 flex items-center gap-1 text-sm font-medium text-teal-600 group-hover:text-teal-700">
                      Baca selengkapnya
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>
        </AnimatedSection>

        {/* ========== FASILITAS ========== */}
        {"facilities" in campus && (
        <AnimatedSection>
          <section id="fasilitas" className="relative py-20 sm:py-28 overflow-hidden">
            {/* Background decorations */}
            <div className="absolute inset-0 bg-gradient-to-b from-slate-50 via-white to-slate-50" />
            <div aria-hidden className="absolute inset-0 bg-cover bg-center opacity-[0.03]" style={{ backgroundImage: `url(${campus.assets.backgroundPattern})` }} />
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-slate-200 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-slate-200 to-transparent" />
            
            {/* Decorative blobs */}
            <div className="absolute top-1/4 -left-32 w-64 h-64 bg-teal-500/10 rounded-full blur-[100px]" aria-hidden />
            <div className="absolute bottom-1/4 -right-32 w-64 h-64 bg-cyan-500/10 rounded-full blur-[100px]" aria-hidden />
            
            <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
              {/* Header */}
              <div className="text-center max-w-2xl mx-auto mb-14">
                <span className="inline-block px-4 py-1.5 rounded-full bg-teal-100 text-teal-700 text-sm font-semibold mb-4">
                  Fasilitas
                </span>
                <h2 className="text-3xl font-bold text-slate-900 sm:text-4xl">
                  {campus.facilities.title}
                </h2>
                <p className="mt-4 text-lg text-slate-600 leading-relaxed">
                  {campus.facilities.subtitle}
                </p>
              </div>
              
              {/* Facilities Grid */}
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {campus.facilities.items.map((f, i) => {
                  const iconPathOrUrl = typeof f.icon === "string" && (f.icon.startsWith("/") || f.icon.startsWith("http")) ? f.icon : null;
                  // Gradient variations for each card
                  const gradients = [
                    "from-teal-500 to-teal-600",
                    "from-cyan-500 to-cyan-600", 
                    "from-teal-500 to-cyan-500",
                    "from-cyan-500 to-teal-500",
                  ];
                  const gradient = gradients[i % gradients.length];
                  
                  return (
                    <div 
                      key={i} 
                      className="group relative"
                    >
                      {/* Card glow effect on hover */}
                      <div className="absolute -inset-0.5 bg-gradient-to-r from-teal-500 to-cyan-500 rounded-2xl opacity-0 group-hover:opacity-20 blur transition-all duration-500" />
                      
                      <div className="relative h-full bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm transition-all duration-300 hover:shadow-xl hover:border-teal-200/50 hover:-translate-y-1">
                        {/* Index number */}
                        <div className="absolute top-4 right-4 text-4xl font-bold text-slate-100 group-hover:text-teal-100 transition-colors select-none">
                          0{i + 1}
                        </div>
                        
                        {/* Icon */}
                        <div className={`relative flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-to-br ${gradient} text-white shadow-lg transition-transform duration-300 group-hover:scale-110`}>
                          {iconPathOrUrl ? (
                            <img src={iconPathOrUrl} alt="" className="h-6 w-6 object-contain brightness-0 invert" />
                          ) : (
                            <>
                              {f.icon === "wifi" && <Wifi className="h-6 w-6" />}
                              {f.icon === "cpu" && <Cpu className="h-6 w-6" />}
                              {f.icon === "book" && <BookOpen className="h-6 w-6" />}
                              {(f.icon === "building" || !f.icon) && <Building2 className="h-6 w-6" />}
                            </>
                          )}
                        </div>
                        
                        {/* Content */}
                        <h3 className="mt-5 text-lg font-semibold text-slate-900 group-hover:text-teal-700 transition-colors">
                          {f.title}
                        </h3>
                        <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                          {f.description}
                        </p>
                        
                        {/* Bottom accent line */}
                        <div className="absolute bottom-0 left-6 right-6 h-0.5 bg-gradient-to-r from-teal-500 to-cyan-500 rounded-full transform scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-left" />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        </AnimatedSection>
        )}

        {/* ========== PROGRAM STUDI ========== */}
        <AnimatedSection>
        <section id="prodi" className="relative py-20 sm:py-28 bg-white overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-slate-200 to-transparent" />
          
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 mb-12">
              <div>
                <span className="inline-block px-4 py-1.5 rounded-full bg-teal-100 text-teal-700 text-sm font-semibold mb-4">
                  Program Studi
                </span>
                <h2 className="text-3xl font-bold text-slate-900 sm:text-4xl">
                  Program Studi Unggulan
                </h2>
                <p className="mt-3 text-lg text-slate-600 max-w-2xl">
                  Kurikulum berbasis kompetensi industri dengan integrasi nilai-nilai Islam
                </p>
              </div>
              <Link
                href="/prodi"
                className="landing-cta-secondary self-start lg:self-auto"
              >
                Lihat Semua
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {campus.programs.map((p) => {
                // Tentukan icon dan warna berdasarkan fakultas
                const facultyLower = (p.faculty ?? "").toLowerCase();
                let FacultyIcon = GraduationCap;
                let gradient = "from-teal-500 to-cyan-500";
                let shadowColor = "shadow-teal-500/20";
                let hoverBorder = "hover:border-teal-300";
                let hoverText = "group-hover:text-teal-700";
                let hoverArrow = "group-hover:text-teal-500";
                
                // Fakultas Ilmu Komputer - icon Code/Cpu, warna biru-cyan
                if (facultyLower.includes("komputer") || facultyLower.includes("informatika") || facultyLower.includes("teknologi")) {
                  FacultyIcon = Cpu;
                  gradient = "from-blue-500 to-cyan-500";
                  shadowColor = "shadow-blue-500/20";
                  hoverBorder = "hover:border-blue-300";
                  hoverText = "group-hover:text-blue-700";
                  hoverArrow = "group-hover:text-blue-500";
                }
                // Fakultas Komunikasi & Bisnis - icon Megaphone/Briefcase, warna ungu-pink
                else if (facultyLower.includes("komunikasi") || facultyLower.includes("bisnis")) {
                  FacultyIcon = Megaphone;
                  gradient = "from-purple-500 to-pink-500";
                  shadowColor = "shadow-purple-500/20";
                  hoverBorder = "hover:border-purple-300";
                  hoverText = "group-hover:text-purple-700";
                  hoverArrow = "group-hover:text-purple-500";
                }
                // Fakultas Sains - icon Layers/Zap, warna teal-emerald
                else if (facultyLower.includes("sains") || facultyLower.includes("matematika")) {
                  FacultyIcon = Layers;
                  gradient = "from-teal-500 to-emerald-500";
                  shadowColor = "shadow-teal-500/20";
                  hoverBorder = "hover:border-teal-300";
                  hoverText = "group-hover:text-teal-700";
                  hoverArrow = "group-hover:text-teal-500";
                }
                // Fakultas Teknik - icon Zap/Cpu, warna orange-amber
                else if (facultyLower.includes("teknik") || facultyLower.includes("engineering")) {
                  FacultyIcon = Zap;
                  gradient = "from-orange-500 to-amber-500";
                  shadowColor = "shadow-orange-500/20";
                  hoverBorder = "hover:border-orange-300";
                  hoverText = "group-hover:text-orange-700";
                  hoverArrow = "group-hover:text-orange-500";
                }
                // Fakultas Ekonomi - icon Briefcase, warna emerald-green
                else if (facultyLower.includes("ekonomi") || facultyLower.includes("manajemen") || facultyLower.includes("akuntansi")) {
                  FacultyIcon = Briefcase;
                  gradient = "from-emerald-500 to-green-500";
                  shadowColor = "shadow-emerald-500/20";
                  hoverBorder = "hover:border-emerald-300";
                  hoverText = "group-hover:text-emerald-700";
                  hoverArrow = "group-hover:text-emerald-500";
                }
                
                return (
                  <Link
                    key={p.slug}
                    href={`/prodi/${p.slug}`}
                    className={`group relative bg-white rounded-2xl border border-slate-200 p-6 transition-all duration-300 ${hoverBorder} hover:shadow-xl hover:-translate-y-1`}
                  >
                    <div className="flex items-start gap-4">
                      <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${gradient} text-white shadow-lg ${shadowColor} transition-transform duration-300 group-hover:scale-110`}>
                        <FacultyIcon className="h-6 w-6" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className={`font-semibold text-slate-900 ${hoverText} transition-colors`}>
                          {p.name}
                        </h3>
                        {p.faculty && (
                          <p className="mt-1 text-sm text-slate-500">{p.faculty}</p>
                        )}
                      </div>
                      <ArrowRight className={`h-5 w-5 text-slate-300 ${hoverArrow} group-hover:translate-x-1 transition-all shrink-0`} />
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
        </AnimatedSection>

        {/* ========== PMB (PENERIMAAN MAHASISWA BARU) ========== */}
        <AnimatedSection>
        <section id="pmb" className="relative py-24 sm:py-32 overflow-hidden">
          {/* Modern gradient background */}
          <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900" />
          
          {/* Animated gradient orbs */}
          <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-gradient-to-br from-teal-500/30 to-cyan-500/20 rounded-full blur-[100px] animate-pulse" aria-hidden />
          <div className="absolute bottom-0 right-1/4 w-[400px] h-[400px] bg-gradient-to-br from-cyan-500/25 to-teal-500/15 rounded-full blur-[80px]" aria-hidden />
          
          {/* Grid pattern overlay */}
          <div className="absolute inset-0 tech-grid-bg opacity-30" aria-hidden />
          
          <div className="relative z-10 mx-auto max-w-5xl px-4 sm:px-6">
            <div className="text-center">
              {/* Animated badge */}
              <div className="mb-8 inline-flex items-center gap-3 rounded-full bg-gradient-to-r from-teal-500/20 to-cyan-500/20 border border-teal-400/30 backdrop-blur-sm px-5 py-2.5">
                <span className="relative flex h-3 w-3">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-teal-400 opacity-75"></span>
                  <span className="relative inline-flex h-3 w-3 rounded-full bg-teal-400"></span>
                </span>
                <span className="text-sm font-semibold text-teal-300 tracking-wide">Pendaftaran Dibuka</span>
              </div>
              
              <h2 className="text-4xl font-bold text-white sm:text-5xl md:text-6xl tracking-tight">
                {campus.pmb.title}
              </h2>
              <p className="mt-6 text-xl font-medium text-slate-300 sm:text-2xl">{campus.pmb.subtitle}</p>
              {campus.pmb.description && (
                <p className="mx-auto mt-4 max-w-2xl text-lg leading-relaxed text-slate-400">{campus.pmb.description}</p>
              )}
              
              {/* Period badge */}
              <div className="mt-8 inline-flex items-center gap-3 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm px-6 py-3">
                <Calendar className="h-5 w-5 text-teal-400" />
                <span className="text-base font-medium text-white">{campus.pmb.period}</span>
              </div>
              
              <div className="mt-12 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
                <a
                  href={campus.pmb.ctaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex items-center gap-3 rounded-full bg-gradient-to-r from-teal-500 to-cyan-500 px-10 py-5 text-lg font-bold text-white shadow-2xl shadow-teal-500/30 transition-all duration-300 hover:shadow-teal-500/40 hover:scale-[1.02] focus-visible:outline focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2"
                >
                  {campus.pmb.ctaText}
                  <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
                </a>
                <Link
                  href="#fasilitas"
                  className="inline-flex items-center gap-2 rounded-full border-2 border-white/20 bg-white/5 backdrop-blur-sm px-8 py-4 text-base font-semibold text-white transition-all hover:bg-white/10 hover:border-white/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2"
                >
                  Lihat Fasilitas
                </Link>
              </div>
            </div>
          </div>
        </section>
        </AnimatedSection>

        {/* ========== PRESTASI ========== */}
        {"achievements" in campus && (
        <AnimatedSection>
          <section id="prestasi" className="relative border-b border-slate-200 bg-slate-50/80 py-16 sm:py-20 overflow-hidden">
            <div className="mx-auto max-w-6xl px-4 sm:px-6">
              <h2 className="flex items-center gap-2 font-serif text-2xl font-bold text-slate-900 sm:text-3xl">
                <Award className="h-7 w-7 shrink-0 text-teal-600" />
                {campus.achievements.title}
              </h2>
              <p className="mt-2 text-base text-slate-600">{campus.achievements.subtitle}</p>
              <ul className="mt-8 grid gap-4 sm:grid-cols-2">
                {campus.achievements.items.map((a, i) => (
                  <li key={i} className="landing-card rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:border-teal-200">
                    <p className="font-serif font-semibold text-slate-900">{a.title}</p>
                    <p className="text-sm text-teal-600">{a.year}</p>
                    <p className="mt-1 text-sm text-slate-600">{a.description}</p>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </AnimatedSection>
        )}

        {/* ========== AKREDITASI ========== */}
        {"accreditations" in campus && campus.accreditations && (
        <AnimatedSection>
          <section id="akreditasi" className="relative border-b border-slate-200 bg-teal-50/40 py-16 sm:py-20 overflow-hidden">
            <div className="mx-auto max-w-6xl px-4 sm:px-6">
              <h2 className="flex items-center gap-2 font-serif text-2xl font-bold text-slate-900 sm:text-3xl">
                <ShieldCheck className="h-7 w-7 shrink-0 text-teal-600" />
                {campus.accreditations.title}
              </h2>
              <p className="mt-2 text-base text-slate-600">{campus.accreditations.subtitle}</p>
              <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {campus.accreditations.items.map((acc, i) => (
                  <div key={i} className="landing-card rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:border-teal-200">
                    {acc.badge && (
                      <div className="mb-3 flex justify-center">
                        <Image
                          src={acc.badge}
                          alt={`Badge ${acc.level}`}
                          width={80}
                          height={80}
                          className="h-20 w-20 object-contain"
                        />
                      </div>
                    )}
                    <h3 className="font-serif font-semibold text-slate-900">{acc.program}</h3>
                    <div className="mt-2 flex items-center gap-2">
                      <span className="inline-flex rounded-full bg-teal-100 px-3 py-1 text-sm font-medium text-teal-800">
                        {acc.level}
                      </span>
                      {acc.year && <span className="text-sm text-slate-500">{acc.year}</span>}
                    </div>
                    {acc.certificateUrl && (
                      <a
                        href={acc.certificateUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-3 inline-flex items-center gap-1 text-sm text-teal-600 hover:underline"
                      >
                        Lihat Sertifikat
                        <ArrowRight className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </section>
        </AnimatedSection>
        )}

        {/* ========== BEASISWA ========== */}
        {"scholarships" in campus && (
        <AnimatedSection>
          <section id="beasiswa" className="relative border-b border-slate-200 bg-teal-50/50 py-12 sm:py-16 overflow-hidden">
            <div aria-hidden className="absolute inset-0 bg-cover bg-center opacity-[0.06]" style={{ backgroundImage: `url(${campus.assets.backgroundPattern})` }} />
            <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
              <h2 className="flex items-center gap-2 font-serif text-2xl font-bold text-slate-900 sm:text-3xl">
                <Gift className="h-7 w-7 shrink-0 text-teal-600" />
                {campus.scholarships.title}
              </h2>
              <p className="mt-2 text-base text-slate-600">{campus.scholarships.subtitle}</p>
              <ul className="mt-6 flex flex-wrap gap-4">
                {campus.scholarships.items.map((s, i) => (
                  <li key={i}>
                    <a href={s.link} className="inline-flex items-center gap-2 rounded-xl border border-teal-200 bg-white px-5 py-3 text-sm font-medium text-teal-800 transition-colors hover:bg-teal-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-500 focus-visible:outline-offset-2">
                      {s.name}
                      <span className="text-slate-500">— {s.deadline}</span>
                      <ArrowRight className="h-4 w-4" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </AnimatedSection>
        )}

        {/* ========== LAYANAN & TAUTAN CEPAT ========== */}
        {"quickLinks" in campus && (
        <AnimatedSection>
          <section id="layanan" className="border-b border-slate-200 bg-white py-12 sm:py-16">
            <div className="mx-auto max-w-6xl px-4 sm:px-6">
              <h2 className="flex items-center gap-2 font-serif text-2xl font-bold text-slate-900 sm:text-3xl">
                <Link2 className="h-7 w-7 shrink-0 text-teal-600" />
                {campus.quickLinks.title}
              </h2>
              <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {campus.quickLinks.items.map((item, i) => {
                  const iconMap = {
                    login: LogIn,
                    "user-plus": UserPlus,
                    book: BookOpen,
                    "graduation-cap": GraduationCap,
                    library: BookMarked,
                    mail: Mail,
                  };
                  const Icon = iconMap[item.icon as keyof typeof iconMap] ?? Link2;
                  return (
                    <a
                      key={i}
                      href={item.href}
                      target={item.href.startsWith("http") ? "_blank" : undefined}
                      rel={item.href.startsWith("http") ? "noopener noreferrer" : undefined}
                      className="landing-card flex min-h-[88px] flex-col items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-4 text-center shadow-sm hover:border-teal-300 hover:bg-teal-50/30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-500 focus-visible:outline-offset-2"
                    >
                      <Icon className="h-6 w-6 shrink-0 text-teal-600" />
                      <span className="text-sm font-medium text-slate-700">{item.label}</span>
                    </a>
                  );
                })}
              </div>
            </div>
          </section>
        </AnimatedSection>
        )}

        {/* ========== MITRA / KERJA SAMA ========== */}
        {"partners" in campus && campus.partners.items.length > 0 && (
        <AnimatedSection>
          <section id="mitra" className="relative border-b border-slate-200 bg-slate-100/50 py-12 sm:py-16 overflow-hidden">
            <div aria-hidden className="absolute inset-0 bg-cover bg-center opacity-[0.06]" style={{ backgroundImage: `url(${campus.assets.backgroundPattern})` }} />
            <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
              <h2 className="flex items-center gap-2 font-serif text-2xl font-bold text-slate-900 sm:text-3xl">
                <Handshake className="h-7 w-7 shrink-0 text-teal-600" />
                {campus.partners.title}
              </h2>
              <p className="mt-2 text-base text-slate-600">{campus.partners.subtitle}</p>
              <ul className="mt-6 flex flex-wrap items-center justify-center gap-6 sm:gap-8">
                {campus.partners.items.map((p, i) => (
                  <li key={i}>
                    <a
                      href={p.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex flex-col items-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-4 shadow-sm transition-all duration-200 hover:border-teal-200 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-500 focus-visible:outline-offset-2"
                    >
                      {"logo" in p && p.logo ? (
                        <Image src={p.logo} alt={p.name} width={80} height={40} className="h-10 w-auto object-contain" />
                      ) : (
                        <span className="text-sm font-semibold text-slate-700">{p.name}</span>
                      )}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </AnimatedSection>
        )}

        {/* ========== TESTIMONI ALUMNI ========== */}
        {"testimonials" in campus && (
        <AnimatedSection>
          <section id="testimoni" className="border-b border-slate-200 bg-teal-50/30 py-16 sm:py-20">
            <div className="mx-auto max-w-6xl px-4 sm:px-6">
              <h2 className="flex items-center gap-2 font-serif text-2xl font-bold text-slate-900 sm:text-3xl">
                <MessageCircle className="h-7 w-7 shrink-0 text-teal-600" />
                {campus.testimonials.title}
              </h2>
              <p className="mt-2 text-base text-slate-600">{campus.testimonials.subtitle}</p>
              <TestimonialSlider
                items={campus.testimonials.items.map((t) => ({
                  quote: t.quote,
                  name: t.name,
                  program: t.program,
                  photo: "photo" in t ? (t.photo as string) : undefined,
                }))}
              />
            </div>
          </section>
        </AnimatedSection>
        )}

        {/* ========== FAQ ========== */}
        {"faq" in campus && (
        <AnimatedSection>
          <section id="faq" className="relative py-20 sm:py-28 overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-b from-slate-50 to-white" />
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-slate-200 to-transparent" />
            
            <div className="relative z-10 mx-auto max-w-3xl px-4 sm:px-6">
              <div className="text-center mb-12">
                <span className="inline-block px-4 py-1.5 rounded-full bg-teal-100 text-teal-700 text-sm font-semibold mb-4">
                  FAQ
                </span>
                <h2 className="text-3xl font-bold text-slate-900 sm:text-4xl">
                  {campus.faq.title}
                </h2>
                <p className="mt-3 text-lg text-slate-600">{campus.faq.subtitle}</p>
              </div>
              
              <div className="space-y-4">
                {campus.faq.items.map((item, i) => (
                  <details key={i} className="group bg-white rounded-2xl border border-slate-200 transition-all hover:border-teal-200 hover:shadow-md">
                    <summary className="flex cursor-pointer list-none items-center gap-4 p-6 font-medium text-slate-900 [&::-webkit-details-marker]:hidden focus-visible:rounded-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-500 focus-visible:outline-offset-2">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-100 text-teal-600 group-open:bg-teal-500 group-open:text-white transition-colors">
                        <HelpCircle className="h-5 w-5" />
                      </div>
                      <span className="min-w-0 flex-1 text-left text-lg">{item.question}</span>
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500 transition-all group-open:rotate-180 group-open:bg-teal-100 group-open:text-teal-600">
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                      </div>
                    </summary>
                    <div className="px-6 pb-6">
                      <div className="pl-14 text-slate-600 leading-relaxed">{item.answer}</div>
                    </div>
                  </details>
                ))}
              </div>
            </div>
          </section>
        </AnimatedSection>
        )}

        {/* ========== BLOG / BERITA & ARTIKEL ========== */}
        {"blog" in campus && campus.blog && (
        <AnimatedSection>
          <section id="blog" className="relative border-b border-slate-200 bg-teal-50/40 py-16 sm:py-20 overflow-hidden">
            <div aria-hidden className="absolute inset-0 bg-cover bg-center opacity-[0.06]" style={{ backgroundImage: `url(${campus.assets.backgroundPattern})` }} />
            <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
              <h2 className="flex items-center gap-2 font-serif text-2xl font-bold text-slate-900 sm:text-3xl">
                <FileText className="h-7 w-7 shrink-0 text-teal-600" />
                {campus.blog.title}
              </h2>
              <p className="mt-2 text-base text-slate-600">{campus.blog.subtitle}</p>
              {campus.blog.items.length === 0 ? (
                <p className="mt-8 rounded-lg border border-dashed border-slate-300 bg-white p-8 text-center text-slate-500">
                  Belum ada artikel. Tambahkan artikel di Strapi Content Manager.
                </p>
              ) : (
                <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {campus.blog.items.map((article) => (
                    <li key={article.slug} className="landing-card overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm hover:border-teal-200">
                      <Link href={`/blog/${article.slug}`} className="block focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-500 focus-visible:outline-offset-2 rounded-2xl">
                        {article.coverImage && (
                          <div className="relative h-48 w-full overflow-hidden rounded-t-2xl">
                            <Image
                              src={article.coverImage}
                              alt={article.title}
                              fill
                              className="object-cover"
                              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                            />
                          </div>
                        )}
                        <div className="p-6">
                          <h3 className="font-serif text-lg font-semibold text-slate-900 line-clamp-2">
                            {article.title}
                          </h3>
                          {article.excerpt && (
                            <p className="mt-2 text-sm leading-relaxed text-slate-600 line-clamp-3">
                              {article.excerpt}
                            </p>
                          )}
                          {article.publishedAt && (
                            <time
                              dateTime={article.publishedAt}
                              className="mt-3 flex items-center gap-1 text-xs text-slate-400"
                            >
                              <Calendar className="h-3.5 w-3.5 shrink-0" />
                              {new Date(article.publishedAt).toLocaleDateString("id-ID", {
                                day: "numeric",
                                month: "long",
                                year: "numeric",
                              })}
                            </time>
                          )}
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
              {campus.blog.items.length > 0 && (
                <div className="mt-10 text-center">
                  <Link
                    href="/blog"
                    className="landing-cta-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-400 focus-visible:outline-offset-2"
                  >
                    Semua Artikel
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              )}
            </div>
          </section>
        </AnimatedSection>
        )}

        {/* ========== KONTAK & LOKASI ========== */}
        <AnimatedSection>
        <section id="kontak" className="relative py-20 sm:py-28 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900" />
          <div className="absolute top-0 left-1/3 w-[500px] h-[500px] bg-teal-500/10 rounded-full blur-[120px]" aria-hidden />
          
          <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
            <div className="text-center mb-12">
              <span className="inline-block px-4 py-1.5 rounded-full bg-teal-500/20 text-teal-300 text-sm font-semibold mb-4">
                Kontak
              </span>
              <h2 className="text-3xl font-bold text-white sm:text-4xl">
                {campus.contact.title}
              </h2>
            </div>
            
            <div className="grid gap-8 lg:grid-cols-2">
              {/* Contact info */}
              <div className="bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 p-8">
                <h3 className="text-xl font-semibold text-white mb-6">Informasi Kontak</h3>
                
                <div className="space-y-5">
                  <div className="flex items-start gap-4">
                    <div className="h-12 w-12 rounded-xl bg-teal-500/20 flex items-center justify-center shrink-0">
                      <MapPin className="h-6 w-6 text-teal-400" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-400">Alamat</p>
                      <p className="mt-1 text-white">{campus.contact.address}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start gap-4">
                    <div className="h-12 w-12 rounded-xl bg-teal-500/20 flex items-center justify-center shrink-0">
                      <Phone className="h-6 w-6 text-teal-400" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-400">Telepon</p>
                      <p className="mt-1 text-white">{campus.contact.phone}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start gap-4">
                    <div className="h-12 w-12 rounded-xl bg-teal-500/20 flex items-center justify-center shrink-0">
                      <Mail className="h-6 w-6 text-teal-400" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-400">Email</p>
                      <a href={`mailto:${campus.contact.email}`} className="mt-1 text-teal-400 hover:text-teal-300 transition-colors">
                        {campus.contact.email}
                      </a>
                    </div>
                  </div>
                  
                  <div className="flex items-start gap-4">
                    <div className="h-12 w-12 rounded-xl bg-teal-500/20 flex items-center justify-center shrink-0">
                      <Clock className="h-6 w-6 text-teal-400" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-400">Jam Operasional</p>
                      <p className="mt-1 text-white">{campus.contact.hours}</p>
                    </div>
                  </div>
                </div>
                
                {/* Social links */}
                <div className="mt-8 pt-6 border-t border-white/10">
                  <p className="text-sm font-medium text-slate-400 mb-4">Ikuti Kami</p>
                  <div className="flex gap-3">
                    {campus.contact.social.map((s) => (
                      <a
                        key={s.name}
                        href={s.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-slate-300 transition-all hover:bg-teal-500 hover:text-white"
                        aria-label={s.name}
                      >
                        <SocialIcon name={s.icon} className="h-5 w-5" />
                      </a>
                    ))}
                  </div>
                </div>
              </div>
              
              {/* Map */}
              <div>
                {campus.mapEmbedUrl ? (
                  <div className="h-full">
                    <div className="relative h-full min-h-[350px] overflow-hidden rounded-2xl border border-white/10">
                      <iframe
                        src={campus.mapEmbedUrl}
                        title="Peta lokasi kampus"
                        className="absolute inset-0 h-full w-full"
                        allowFullScreen
                        loading="lazy"
                        referrerPolicy="no-referrer-when-downgrade"
                        sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
                      />
                    </div>
                    {!campus.mapEmbedUrl.includes("pb=") && (
                      <div className="mt-3 rounded-lg bg-amber-500/10 border border-amber-500/20 p-3">
                        <p className="text-xs text-amber-300">
                          Untuk lokasi lebih akurat, gunakan URL embed dari Google Maps: Share → Embed a map
                        </p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="h-full min-h-[350px] rounded-2xl border border-white/10 bg-white/5 flex flex-col items-center justify-center">
                    <MapPin className="h-12 w-12 text-slate-500" />
                    <a
                      href={campus.contact.mapUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-4 text-teal-400 hover:text-teal-300 transition-colors"
                    >
                      Lihat di Google Maps →
                    </a>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
        </AnimatedSection>

        {/* Floating PMB Button for Mobile */}
        <FloatingPMBButton ctaUrl={campus.pmb.ctaUrl} ctaText={campus.pmb.ctaText} />
    </>
  );
}
