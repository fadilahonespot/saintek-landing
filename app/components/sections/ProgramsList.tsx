"use client";

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, GraduationCap } from 'lucide-react';
import { motion } from 'framer-motion';
import { AnimatedSection } from '../AnimatedSection';

interface ProgramsListProps {
    data: {
        title?: string;
        subtitle?: string;
        limit?: number;
    };
    globalData: any;
}

export default function ProgramsList({ data, globalData }: ProgramsListProps) {
    const campus = globalData;
    if (!campus?.programs) return null;

    const displayPrograms = campus.programs.slice(0, data.limit || 6);
    const title = data.title || 'Program Studi Unggulan';
    const subtitle = data.subtitle || 'Kurikulum berbasis kompetensi industri dengan integrasi nilai-nilai Islam';

    return (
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
                                {title}
                            </h2>
                            <p className="mt-3 text-lg text-slate-600 max-w-2xl">
                                {subtitle}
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

                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {displayPrograms.map((p: any, i: number) => (
                            <motion.div
                                key={p.slug}
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                transition={{ delay: i * 0.1 }}
                                className="h-full"
                            >
                                <Link
                                    href={`/prodi/${p.slug}`}
                                    className="group relative flex flex-col rounded-3xl border border-slate-100 bg-white transition-all duration-300 hover:border-teal-400/50 hover:shadow-[0_20px_50px_rgba(13,211,211,0.12)] hover:-translate-y-1.5 overflow-hidden h-full"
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
                                                <div className="absolute inset-0 opacity-10" style={{ backgroundImage: `url(${campus.assets?.backgroundPattern})`, backgroundSize: '100px' }} />
                                            </div>
                                        )}
                                        <div className="absolute inset-0 bg-gradient-to-t from-white via-white/20 to-transparent" />
                                    </div>

                                    {/* Card Content */}
                                    <div className="p-5 sm:p-6 pt-0 flex-1 flex flex-col">
                                        {/* Header: Logo/Icon + Accreditation (Floated) */}
                                        <div className="flex items-end justify-between mb-4 sm:mb-6 relative z-10 -mt-10 sm:-mt-12">
                                            <div className="relative">
                                                {p.logoUrl ? (
                                                    <div className="flex h-20 w-20 sm:h-24 sm:w-24 items-center justify-center rounded-2xl sm:rounded-3xl bg-white p-2.5 sm:p-3 shadow-xl ring-1 ring-slate-100 transition-all duration-500 group-hover:scale-105">
                                                        <Image
                                                            src={p.logoUrl}
                                                            alt={p.name}
                                                            width={80}
                                                            height={80}
                                                            className="h-full w-full object-contain p-0.5 sm:p-1"
                                                        />
                                                    </div>
                                                ) : (
                                                    <div className="flex h-20 w-20 sm:h-24 sm:w-24 items-center justify-center rounded-2xl sm:rounded-3xl bg-gradient-to-br from-teal-500 to-cyan-500 text-white shadow-xl shadow-teal-500/20 transition-all duration-500 group-hover:scale-105 group-hover:rotate-3">
                                                        <GraduationCap className="h-8 w-8 sm:h-10 sm:w-10" />
                                                    </div>
                                                )}
                                                {/* Floating Accreditation Badge */}
                                                {p.akreditasiLevel && (
                                                    <div className="absolute -bottom-1.5 -right-1.5 sm:-bottom-2 sm:-right-2 flex h-6 sm:h-7 items-center justify-center rounded-lg bg-teal-600 px-2 sm:px-2.5 py-0.5 sm:py-1 shadow-lg shadow-teal-600/20 ring-1 ring-white/20">
                                                        <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-widest text-white">
                                                            {p.akreditasiLevel}
                                                        </span>
                                                    </div>
                                                )}
                                            </div>

                                            <span className="text-[12px] font-bold tabular-nums text-slate-300 group-hover:text-teal-400/30 transition-colors mb-2">
                                                {String(i + 1).padStart(2, "0")}
                                            </span>
                                        </div>

                                        {/* Body: Title & Info */}
                                        <div className="flex-1 relative z-10">
                                            <h3 className="text-lg font-bold text-slate-900 group-hover:text-teal-600 transition-colors leading-tight mb-2">
                                                {p.name}
                                            </h3>

                                            {p.faculty && (
                                                <div className="flex items-center gap-1.5 mb-3">
                                                    <div className="h-1 w-1 rounded-full bg-teal-400" />
                                                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 group-hover:text-teal-500/60 transition-colors">
                                                        {p.faculty}
                                                    </p>
                                                </div>
                                            )}

                                            {p.description && (
                                                <p className="text-sm text-slate-500 line-clamp-2 leading-relaxed mb-4 group-hover:text-slate-600 transition-colors">
                                                    {p.description}
                                                </p>
                                            )}
                                        </div>

                                        {/* Footer: Kaprodi & CTA */}
                                        <div className="mt-4 pt-4 border-t border-slate-50 flex items-center justify-between relative z-10">
                                            <div className="min-w-0 flex-1 pr-4">
                                                {p.namaKaprodi ? (
                                                    <>
                                                        <p className="text-[10px] uppercase tracking-widest text-slate-400 font-bold mb-0.5">Kaprodi</p>
                                                        <p className="text-xs text-slate-700 font-semibold truncate group-hover:text-teal-700 transition-colors">
                                                            {p.namaKaprodi}
                                                        </p>
                                                    </>
                                                ) : (
                                                    <p className="text-[10px] uppercase tracking-widest text-slate-300 font-bold">Informasi Detail</p>
                                                )}
                                            </div>

                                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-50 text-slate-400 group-hover:bg-teal-500 group-hover:text-white transition-all duration-300">
                                                <ArrowRight className="h-4 w-4 transform group-hover:translate-x-0.5" />
                                            </div>
                                        </div>
                                    </div>
                                </Link>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </section>
        </AnimatedSection>
    );
}
