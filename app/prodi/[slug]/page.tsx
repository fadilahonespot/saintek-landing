import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  GraduationCap,
  Target,
  ListChecks,
  Award,
  User,
  ArrowLeft,
  BookOpen,
  Calendar,
  Building,
  ChevronRight,
  FileText
} from "lucide-react";
import { getLandingData } from "@/lib/strapi";
import { FacilitySlider } from "@/app/components/FacilitySlider";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const campus = await getLandingData();
  const prodi = campus.programs.find((p) => p.slug === slug);

  return {
    title: prodi ? `${prodi.name} — SAINTEK` : "Program Studi",
    description: prodi?.description || "Detail program studi Fakultas Sains dan Teknologi.",
  };
}

export default async function ProdiDetail({ params }: Props) {
  const { slug } = await params;
  const campus = await getLandingData();
  const prodi = campus.programs.find((p) => p.slug === slug);

  if (!prodi) notFound();

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      {/* Hero Header */}
      <div className="relative bg-slate-900 pt-32 pb-20 sm:pt-40 sm:pb-32 overflow-hidden">
        {/* Background Cover Image */}
        {prodi.coverUrl ? (
          <div className="absolute inset-0 z-0">
            <Image
              src={prodi.coverUrl}
              alt=""
              fill
              priority
              className="object-cover opacity-40"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/40 to-slate-900/60" />
          </div>
        ) : (
          <>
            <div className="absolute inset-0 opacity-20" style={{ backgroundImage: "radial-gradient(circle at 70% 30%, #0CD3D3 0%, transparent 50%), radial-gradient(circle at 10% 80%, #0CD3D3 0%, transparent 40%)" }} />
            <div className="absolute inset-0 tech-grid-bg opacity-10" />
          </>
        )}

        {/* Additional Overlay if cover exists to ensure readability */}
        {prodi.coverUrl && (
          <div className="absolute inset-0 tech-grid-bg opacity-20 z-0" />
        )}

        <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
          <Link
            href="/prodi"
            className="inline-flex items-center gap-2 text-teal-400 font-semibold mb-8 hover:text-teal-300 transition-colors group"
          >
            <ArrowLeft className="h-4 w-4 transform group-hover:-translate-x-1 transition-transform" />
            Kembali ke Daftar Prodi
          </Link>

          <div className="flex flex-col md:flex-row md:items-center gap-8 md:gap-12">
            {/* Logo Section */}
            <div className="shrink-0">
              <div className="flex h-32 w-32 items-center justify-center rounded-3xl bg-white p-4 shadow-2xl shadow-teal-500/20 ring-1 ring-white/10">
                {prodi.logoUrl ? (
                  <Image src={prodi.logoUrl} alt={prodi.name} width={100} height={100} className="h-full w-full object-contain" />
                ) : (
                  <GraduationCap className="h-16 w-16 text-teal-500" />
                )}
              </div>
            </div>

            {/* Info Section */}
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-3 mb-4">
                <span className="inline-block px-3 py-1 rounded-full bg-teal-500/10 border border-teal-500/30 text-teal-400 text-xs font-bold uppercase tracking-widest">
                  {prodi.faculty || "Program Studi"}
                </span>
                {prodi.akreditasiLevel && (
                  <span className="inline-block px-3 py-1 rounded-full bg-white/10 border border-white/20 text-white text-xs font-bold uppercase tracking-widest">
                    Akreditasi {prodi.akreditasiLevel}
                  </span>
                )}
              </div>
              <h1 className="text-4xl font-extrabold text-white sm:text-6xl tracking-tight leading-tight">
                {prodi.name}
              </h1>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="mx-auto max-w-6xl px-4 sm:px-6 -mt-10 relative z-20">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* Left Column: Vision, Mission, Description */}
          <div className="lg:col-span-2 space-y-8">
            {/* Summary Card */}
            <div className="bg-white rounded-3xl p-8 sm:p-10 shadow-sm border border-slate-100">
              <h2 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-teal-600" />
                Profil Program Studi
              </h2>
              <div className="prose prose-slate max-w-none">
                <p className="text-lg text-slate-600 leading-relaxed">
                  {prodi.description || "Program studi ini berfokus pada pengembangan keahlian teknologi dan sains dengan mengintegrasikan nilai-nilai keislaman untuk mencetak lulusan yang profesional dan berkepribadian mulia."}
                </p>
              </div>
            </div>

            {/* Vision & Mission Card */}
            <div className="bg-white rounded-3xl p-8 sm:p-10 shadow-sm border border-slate-100 overflow-hidden relative">
              <div className="absolute top-0 right-0 p-8 opacity-5">
                <Target className="h-40 w-40 text-teal-600" />
              </div>

              <div className="relative z-10 space-y-12">
                {/* Vision */}
                <section>
                  <div className="flex items-center gap-3 mb-6">
                    <div className="h-10 w-10 flex items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                      <Target className="h-6 w-6" />
                    </div>
                    <h3 className="text-2xl font-bold text-slate-900 tracking-tight">Visi</h3>
                  </div>
                  <p className="text-lg text-slate-600 font-medium italic border-l-4 border-teal-500 pl-6 py-2">
                    "{prodi.visi || `Menjadi Program Studi ${prodi.name} yang unggul dan kompetitif di tingkat nasional pada tahun 2030.`}"
                  </p>
                </section>

                {/* Mission */}
                <section>
                  <div className="flex items-center gap-3 mb-6">
                    <div className="h-10 w-10 flex items-center justify-center rounded-xl bg-cyan-50 text-cyan-600">
                      <ListChecks className="h-6 w-6" />
                    </div>
                    <h3 className="text-2xl font-bold text-slate-900 tracking-tight">Misi</h3>
                  </div>
                  {prodi.misi ? (
                    <div className="prose prose-slate max-w-none text-slate-600">
                      {/* Assuming misi is a string/markdown, for now using whitespace preservation */}
                      <p className="whitespace-pre-line leading-relaxed">
                        {prodi.misi}
                      </p>
                    </div>
                  ) : (
                    <ul className="space-y-4">
                      {[
                        "Menyelenggarakan pendidikan berkualitas berbasis kurikulum industri.",
                        "Melaksanakan penelitian inovatif yang bermanfaat bagi masyarakat.",
                        "Menjalin kerjasama strategis dengan instansi pemerintah dan swasta.",
                        "Menginternalisasi nilai-nilai Islam dalam perkuliahan."
                      ].map((m, i) => (
                        <li key={i} className="flex items-start gap-3 text-slate-600">
                          <ChevronRight className="h-5 w-5 text-teal-500 shrink-0 mt-0.5" />
                          <span className="leading-relaxed">{m}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>
            </div>

            {/* Prodi Facilities Section */}
            {prodi.facilities && prodi.facilities.length > 0 && (
              <div className="bg-white rounded-3xl p-8 sm:p-10 shadow-sm border border-slate-100">
                <h2 className="text-xl font-bold text-slate-900 mb-8 flex items-center gap-2">
                  <Building className="h-5 w-5 text-teal-600" />
                  Fasilitas Unggulan {prodi.name}
                </h2>
                <FacilitySlider items={prodi.facilities.map(f => ({
                  title: f.title,
                  description: f.description,
                  image: f.image
                }))} />
              </div>
            )}

            {/* Prodi Partners Section */}
            {prodi.partners && prodi.partners.length > 0 && (
              <div className="bg-white rounded-3xl p-8 sm:p-10 shadow-sm border border-slate-100">
                <h2 className="text-xl font-bold text-slate-900 mb-8 flex items-center gap-2">
                  <Award className="h-5 w-5 text-teal-600" />
                  Mitra Industri & Kerja Sama
                </h2>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
                  {prodi.partners.map((p, i) => (
                    <div
                      key={i}
                      className="group relative h-24 sm:h-28 bg-white border border-slate-100 rounded-2xl p-4 flex flex-col items-center justify-center transition-all duration-300 hover:border-teal-100 hover:shadow-lg hover:shadow-slate-100 hover:-translate-y-1"
                    >
                      <div className="relative w-full h-12 mb-2 flex items-center justify-center">
                        {p.logo ? (
                          <img
                            src={p.logo}
                            alt={p.name}
                            className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <Building className="h-8 w-8 text-slate-300" />
                        )}
                      </div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest text-center opacity-70 group-hover:opacity-100 transition-opacity">
                        {p.name}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Prodi Scholarships Section */}
            {prodi.scholarships && prodi.scholarships.length > 0 && (
              <div className="bg-white rounded-3xl p-8 sm:p-10 shadow-sm border border-slate-100 relative overflow-hidden">
                <div className="absolute top-0 right-0 p-8 opacity-5">
                  <GraduationCap className="h-32 w-32 text-teal-600" />
                </div>
                <h2 className="text-xl font-bold text-slate-900 mb-8 flex items-center gap-2 relative z-10">
                  <GraduationCap className="h-5 w-5 text-teal-600" />
                  Peluang Beasiswa Khusus
                </h2>
                <div className="space-y-4 relative z-10">
                  {prodi.scholarships.map((s, i) => (
                    <div key={i} className="p-6 rounded-2xl bg-gradient-to-r from-slate-50 to-white border border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all hover:bg-white hover:shadow-md hover:border-teal-500/20">
                      <div>
                        <h3 className="text-base font-bold text-slate-900 mb-1">{s.name}</h3>
                        <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
                          <Calendar className="h-3.5 w-3.5" />
                          Batas Pendaftaran: <span className="text-teal-600 font-bold">{s.deadline}</span>
                        </div>
                      </div>
                      {s.link && (
                        <a
                          href={s.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-10 items-center justify-center px-4 rounded-xl bg-white text-xs font-bold text-slate-900 border border-slate-200 shadow-sm hover:bg-slate-900 hover:text-white transition-all uppercase tracking-wider"
                        >
                          Info Lanjut
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Sidebar Info */}
          <div className="space-y-8">
            {/* Kaprodi Card - Theme Aligned Version */}
            <div className="relative overflow-hidden bg-white rounded-[2rem] p-8 shadow-sm border border-slate-100 group">
              {/* Decorative Elements */}
              <div className="absolute top-0 right-0 w-32 h-32 bg-teal-50/50 rounded-full blur-3xl -mr-16 -mt-16 transition-all duration-700 group-hover:bg-teal-100/50" />

              <div className="relative z-10 flex flex-col items-center">
                <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-teal-50 text-teal-700 text-[10px] font-bold uppercase tracking-widest mb-8 border border-teal-100/50">
                  <User className="h-3.5 w-3.5" />
                  Pimpinan Prodi
                </span>

                {/* Photo Frame with Advanced Ring Effect */}
                <div className="relative mb-8">
                  <div className="absolute -inset-3 rounded-full border border-dashed border-teal-200 animate-[spin_30s_linear_infinite]" />
                  <div className="absolute -inset-1 rounded-full border-2 border-teal-500/10" />

                  <div className="h-32 w-32 rounded-full bg-slate-50 flex items-center justify-center p-1 ring-1 ring-slate-100 overflow-hidden relative shadow-lg shadow-teal-900/5">
                    {prodi.fotoKaprodiUrl ? (
                      <Image
                        src={prodi.fotoKaprodiUrl}
                        alt={prodi.namaKaprodi || "Kaprodi"}
                        fill
                        className="object-cover rounded-full transition-transform duration-500 group-hover:scale-110"
                      />
                    ) : (
                      <div className="w-full h-full bg-teal-50 flex items-center justify-center">
                        <User className="h-16 w-16 text-teal-200" />
                      </div>
                    )}
                  </div>
                </div>

                <div className="text-center mb-8">
                  <h3 className="text-xl font-bold tracking-tight text-slate-900 mb-2">
                    {prodi.namaKaprodi || "Nama Kaprodi"}
                  </h3>
                  <div className="flex items-center justify-center gap-2 text-xs text-slate-500 font-medium">
                    <Building className="h-3.5 w-3.5 text-teal-500" />
                    Ketua Program Studi
                  </div>
                </div>

                {/* NIDN Information - Light Card Style */}
                <div className="w-full bg-slate-50 border border-slate-100 rounded-2xl p-4 transition-colors group-hover:bg-teal-50/30 group-hover:border-teal-100/50">
                  <div className="flex items-center gap-3 mb-3 pb-3 border-b border-slate-200/50">
                    <div className="h-8 w-8 rounded-lg bg-white flex items-center justify-center shadow-sm border border-slate-100">
                      <Award className="h-4 w-4 text-teal-600" />
                    </div>
                    <div className="flex flex-col">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Nomor Induk Dosen</span>
                      <span className="text-[11px] font-extrabold text-slate-600 uppercase">Verifikasi NIDN</span>
                    </div>
                  </div>
                  <p className="text-center text-lg font-mono font-bold tracking-[0.1em] text-slate-700">
                    {prodi.nidnKaprodi || "0000000000"}
                  </p>
                </div>
              </div>
            </div>

            {/* Accreditation Card */}
            {prodi.akreditasiLevel && (
              <div className="bg-white rounded-3xl p-8 shadow-sm border border-slate-100 relative overflow-hidden group">
                <div className="absolute top-0 right-0 -mt-4 -mr-4 h-24 w-24 bg-teal-50 rounded-full opacity-50 group-hover:scale-110 transition-transform duration-500" />
                <h2 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2 relative z-10">
                  <Award className="h-5 w-5 text-teal-600" />
                  Akreditasi Terkini
                </h2>

                <div className="relative z-10 space-y-6">
                  {/* Badge & Level */}
                  <div className="flex items-center gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-100">
                    {prodi.akreditasiBadge ? (
                      <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-white shadow-sm">
                        <img
                          src={prodi.akreditasiBadge}
                          alt="Badge Akreditasi"
                          className="h-full w-full object-contain"
                        />
                      </div>
                    ) : (
                      <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-teal-600 text-white shadow-lg shadow-teal-600/20">
                        <span className="text-xl font-black">{prodi.akreditasiLevel.slice(0, 1)}</span>
                      </div>
                    )}
                    <div>
                      <p className="text-sm font-bold text-slate-900">Terakreditasi {prodi.akreditasiLevel}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5 uppercase tracking-wider font-semibold">Status Berlaku</p>
                    </div>
                  </div>

                  {/* Details */}
                  <div className="space-y-4">
                    <div className="flex flex-col gap-1 py-3 border-b border-slate-50">
                      <span className="text-xs text-slate-400 font-bold uppercase tracking-widest">Lembaga</span>
                      <span className="text-sm text-slate-800 font-bold">
                        {prodi.akreditasiInstitution || "BAN-PT"}
                      </span>
                    </div>

                    <div className="flex flex-col gap-1 py-3 border-b border-slate-50">
                      <span className="text-xs text-slate-400 font-bold uppercase tracking-widest">Nomor SK</span>
                      <span className="text-sm text-slate-800 font-bold leading-relaxed break-words">
                        {prodi.akreditasiNoSK || "-"}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="py-3 border-b border-slate-100">
                        <span className="block text-xs text-slate-400 font-bold uppercase tracking-widest mb-1">Tahun SK</span>
                        <span className="text-sm font-bold text-slate-900">{prodi.akreditasiYear || "-"}</span>
                      </div>
                      <div className="py-3 border-b border-slate-100">
                        <span className="block text-xs text-slate-400 font-bold uppercase tracking-widest mb-1">Status</span>
                        <span className="inline-flex items-center rounded-full bg-green-50 px-2.5 py-1 text-[10px] font-bold text-green-700 uppercase">Aktif</span>
                      </div>
                    </div>
                  </div>

                  {/* Certificate Link */}
                  {prodi.akreditasiCertificateUrl && (
                    <a
                      href={prodi.akreditasiCertificateUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex w-full items-center justify-center gap-2 rounded-2xl bg-teal-50 py-4 text-xs font-bold text-teal-700 transition-all hover:bg-teal-100 border border-teal-100"
                    >
                      <FileText className="h-4 w-4" />
                      Lihat Sertifikat Resmi
                    </a>
                  )}
                </div>
              </div>
            )}

            {/* Quick Stats / Info */}
            <div className="bg-white rounded-3xl p-8 shadow-sm border border-slate-100">
              <h2 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2">
                <Building className="h-5 w-5 text-teal-600" />
                Informasi Umum
              </h2>
              <div className="space-y-6">
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Fakultas</p>
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-lg bg-teal-50 flex items-center justify-center text-teal-600">
                      <Building className="h-4 w-4" />
                    </div>
                    <p className="text-sm font-semibold text-slate-700">{prodi.faculty || "-"}</p>
                  </div>
                </div>

                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Masa Studi</p>
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-lg bg-cyan-50 flex items-center justify-center text-cyan-600">
                      <Calendar className="h-4 w-4" />
                    </div>
                    <p className="text-sm font-semibold text-slate-700">{prodi.masaStudi || "8 Semester (4 Tahun)"}</p>
                  </div>
                </div>

                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Gelar Lulusan</p>
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-lg bg-teal-50 flex items-center justify-center text-teal-600">
                      <GraduationCap className="h-4 w-4" />
                    </div>
                    <p className="text-sm font-semibold text-slate-700">{prodi.gelar || "Sarjana (S.Kom/S.T/...)"}</p>
                  </div>
                </div>
              </div>

              <Link
                href="/pmb"
                className="mt-10 flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 py-4 text-sm font-bold text-white transition-all hover:bg-teal-600 hover:shadow-lg hover:shadow-teal-600/20"
              >
                Daftar Sekarang
                <ChevronRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
