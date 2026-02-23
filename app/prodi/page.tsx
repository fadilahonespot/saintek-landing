import Link from "next/link";
import Image from "next/image";
import { getLandingData } from "@/lib/strapi";
import { GraduationCap, ArrowRight, Users, BookOpen, Award } from "lucide-react";

export const metadata = {
    title: "Program Studi — SAINTEK",
    description: "Daftar seluruh program studi di Fakultas Sains dan Teknologi. Temukan program studi yang sesuai dengan minat dan bakat Anda.",
};

export default async function ProdiListPage() {
    const campus = await getLandingData();
    const programs = campus.programs;

    // Kelompokkan berdasarkan fakultas
    const grouped = programs.reduce<Record<string, typeof programs>>((acc, p) => {
        const key = p.faculty ?? "Lainnya";
        if (!acc[key]) acc[key] = [];
        acc[key].push(p);
        return acc;
    }, {});

    const faculties = Object.keys(grouped).sort();

    return (
        <div className="min-h-screen bg-slate-50">
            {/* Header */}
            <div className="bg-gradient-to-br from-slate-900 via-teal-950 to-slate-900 py-20 sm:py-32 text-white relative overflow-hidden">
                <div className="absolute inset-0 opacity-10" style={{ backgroundImage: "radial-gradient(ellipse at 60% 50%, #0CD3D3 0%, transparent 70%)" }} />
                <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
                    {/* Breadcrumb */}
                    <nav className="mb-8 flex items-center gap-2 text-sm text-white/50">
                        <Link href="/" className="hover:text-white transition-colors">Beranda</Link>
                        <span>/</span>
                        <span className="text-white">Program Studi</span>
                    </nav>
                    <div className="max-w-2xl">
                        <h1 className="text-4xl font-bold sm:text-6xl leading-tight mb-6">
                            Program Studi <span className="text-teal-400">Saintek</span>
                        </h1>
                        <p className="text-lg text-white/60 leading-relaxed">
                            Temukan program studi yang sesuai dengan minat Anda di lingkungan akademik yang inovatif dan berbasis nilai Islam.
                            {programs.length > 0 && (
                                <span className="block mt-4 text-teal-300 font-semibold">
                                    Tersedia {programs.length} pilihan program studi untuk masa depan Anda.
                                </span>
                            )}
                        </p>
                    </div>
                </div>
            </div>

            {/* Content */}
            <div className="mx-auto max-w-6xl px-4 sm:px-6 py-20">
                {programs.length === 0 ? (
                    <div className="text-center py-24 bg-white rounded-3xl border border-slate-200 shadow-sm text-slate-400">
                        <GraduationCap className="h-16 w-16 mx-auto mb-4 opacity-20" />
                        <p className="text-lg">Belum ada program studi tersedia saat ini.</p>
                    </div>
                ) : (
                    <div className="space-y-24">
                        {faculties.map((faculty) => (
                            <div key={faculty}>
                                {/* Faculty header */}
                                <div className="mb-10 flex items-center justify-between border-b border-slate-200 pb-4">
                                    <div className="flex items-center gap-4">
                                        <div className="h-10 w-1.5 rounded-full bg-gradient-to-b from-teal-500 to-cyan-500 shadow-sm shadow-teal-500/20" />
                                        <h2 className="text-2xl font-extrabold text-slate-800 tracking-tight">{faculty}</h2>
                                    </div>
                                    <span className="inline-flex items-center rounded-full bg-slate-100 border border-slate-200 px-4 py-1.5 text-[13px] font-bold text-slate-500">
                                        {grouped[faculty].length} Jurusan
                                    </span>
                                </div>

                                {/* Program cards cluster */}
                                <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
                                    {grouped[faculty].map((p, i) => (
                                        <Link
                                            key={p.slug}
                                            href={`/prodi/${p.slug}`}
                                            className="group relative flex flex-col rounded-3xl border border-slate-100 bg-white transition-all duration-300 hover:border-teal-400/50 hover:shadow-[0_30px_60px_rgba(13,211,211,0.1)] hover:-translate-y-2 overflow-hidden"
                                        >
                                            {/* Card Cover Background */}
                                            <div className="relative h-32 w-full overflow-hidden bg-slate-100">
                                                {p.coverUrl ? (
                                                    <Image
                                                        src={p.coverUrl}
                                                        alt=""
                                                        fill
                                                        className="object-cover transition-transform duration-500 group-hover:scale-110"
                                                    />
                                                ) : (
                                                    <div className="h-full w-full bg-slate-50 relative">
                                                        <div className="absolute inset-0 bg-gradient-to-br from-teal-50 to-cyan-50" />
                                                    </div>
                                                )}
                                                <div className="absolute inset-0 bg-gradient-to-t from-white via-white/20 to-transparent" />
                                            </div>

                                            {/* Card Content Wrapper */}
                                            <div className="p-7 pt-0 flex-1 flex flex-col">
                                                {/* Header Region (Floated) */}
                                                <div className="flex items-end justify-between mb-8 relative z-10 -mt-12">
                                                    <div className="relative">
                                                        {p.logoUrl ? (
                                                            <div className="flex h-24 w-24 items-center justify-center rounded-3xl bg-white p-3 shadow-xl ring-1 ring-slate-100 transition-all duration-500 group-hover:scale-105">
                                                                <Image
                                                                    src={p.logoUrl}
                                                                    alt={p.name}
                                                                    width={80}
                                                                    height={80}
                                                                    className="h-full w-full object-contain p-1"
                                                                />
                                                            </div>
                                                        ) : (
                                                            <div className="flex h-24 w-24 items-center justify-center rounded-3xl bg-gradient-to-br from-teal-500 to-cyan-500 text-white shadow-xl shadow-teal-500/20 transition-all duration-500 group-hover:scale-105 group-hover:rotate-6">
                                                                <GraduationCap className="h-12 w-12" />
                                                            </div>
                                                        )}
                                                        {p.akreditasiLevel && (
                                                            <div className="absolute -bottom-2 -right-2 flex h-8 items-center justify-center rounded-xl bg-teal-600 px-3 py-1 shadow-lg shadow-teal-600/20 ring-1 ring-white/20">
                                                                <span className="text-[11px] font-extrabold uppercase tracking-widest text-white">
                                                                    {p.akreditasiLevel}
                                                                </span>
                                                            </div>
                                                        )}
                                                    </div>
                                                    <span className="text-[14px] font-black tabular-nums text-slate-100 group-hover:text-teal-400/20 transition-colors mb-2">
                                                        {String(i + 1).padStart(2, "0")}
                                                    </span>
                                                </div>

                                                {/* Body Region */}
                                                <div className="flex-1 relative z-10">
                                                    <h3 className="text-xl font-bold text-slate-900 group-hover:text-teal-600 transition-colors leading-tight mb-3">
                                                        {p.name}
                                                    </h3>
                                                    {p.description && (
                                                        <p className="text-[15px] text-slate-500 line-clamp-3 leading-relaxed mb-6 group-hover:text-slate-700 transition-colors">
                                                            {p.description}
                                                        </p>
                                                    )}
                                                </div>

                                                {/* Footer Region */}
                                                <div className="mt-6 pt-6 border-t border-slate-50 flex items-center justify-between relative z-10">
                                                    <div className="min-w-0 pr-4">
                                                        {p.namaKaprodi ? (
                                                            <>
                                                                <p className="text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-1">Ketua Program Studi</p>
                                                                <p className="text-sm text-slate-800 font-bold truncate group-hover:text-teal-800 transition-colors">
                                                                    {p.namaKaprodi}
                                                                </p>
                                                            </>
                                                        ) : (
                                                            <p className="text-[11px] font-semibold text-slate-400">Detail Akademik</p>
                                                        )}
                                                    </div>
                                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-50 text-slate-400 shadow-sm transition-all duration-500 group-hover:bg-teal-500 group-hover:text-white group-hover:shadow-teal-500/30">
                                                        <ArrowRight className="h-5 w-5 transform group-hover:translate-x-1 transition-transform" />
                                                    </div>
                                                </div>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {/* Stats bar */}
                {programs.length > 0 && (
                    <div className="mt-16 rounded-2xl border border-slate-200 bg-white p-6">
                        <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 text-center">
                            <div>
                                <p className="text-3xl font-bold text-teal-600">{programs.length}</p>
                                <p className="mt-1 text-sm text-slate-500 font-medium">Program Studi</p>
                            </div>
                            <div>
                                <p className="text-3xl font-bold text-teal-600">{faculties.length}</p>
                                <p className="mt-1 text-sm text-slate-500 font-medium">Fakultas</p>
                            </div>
                            <div className="col-span-2 sm:col-span-1">
                                <p className="text-3xl font-bold text-teal-600">
                                    {programs.filter((p) => p.akreditasiLevel).length}
                                </p>
                                <p className="mt-1 text-sm text-slate-500 font-medium">Prodi Terakreditasi</p>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
