'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, GraduationCap } from 'lucide-react';
import { motion } from 'framer-motion';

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
    const subtitle = data.subtitle;

    return (
        <section id="prodi" className="py-24 bg-white relative overflow-hidden">
            <div className="container px-4 mx-auto max-w-6xl">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-16">
                    <div className="max-w-2xl">
                        <span className="inline-block px-4 py-1.5 rounded-full bg-teal-100 text-teal-700 text-sm font-semibold mb-4">
                            Program Studi
                        </span>
                        <h2 className="text-4xl md:text-5xl font-bold text-slate-900 tracking-tight">
                            {title}
                        </h2>
                        {subtitle && <p className="mt-4 text-lg text-slate-600">{subtitle}</p>}
                    </div>
                    <Link
                        href="/prodi"
                        className="inline-flex items-center gap-2 text-teal-600 font-bold hover:gap-4 transition-all"
                    >
                        Lihat Semua <ArrowRight size={20} />
                    </Link>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {displayPrograms.map((p: any, i: number) => (
                        <motion.div
                            key={p.slug}
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.1 }}
                        >
                            <Link
                                href={`/prodi/${p.slug}`}
                                className="group block h-full bg-white rounded-[2.5rem] border border-slate-100 shadow-sm hover:shadow-2xl hover:border-teal-100 transition-all overflow-hidden"
                            >
                                <div className="relative h-40 bg-slate-50">
                                    {p.coverUrl ? (
                                        <Image src={p.coverUrl} alt={p.name} fill className="object-cover opacity-80 group-hover:scale-110 transition-transform duration-500" />
                                    ) : (
                                        <div className="absolute inset-0 bg-gradient-to-br from-teal-50 to-cyan-50" />
                                    )}
                                    <div className="absolute inset-0 bg-gradient-to-t from-white to-transparent" />
                                </div>

                                <div className="p-8 pt-0 -mt-12 relative z-10">
                                    <div className="w-20 h-20 bg-white rounded-3xl shadow-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                                        {p.logoUrl ? (
                                            <Image src={p.logoUrl} alt="" width={48} height={48} />
                                        ) : (
                                            <GraduationCap className="w-10 h-10 text-teal-600" />
                                        )}
                                    </div>

                                    <h3 className="text-2xl font-bold text-slate-900 mb-4 group-hover:text-teal-600 transition-colors">
                                        {p.name}
                                    </h3>
                                    <p className="text-slate-500 line-clamp-2 leading-relaxed mb-8">
                                        {p.description}
                                    </p>

                                    <div className="flex items-center justify-between pt-6 border-t border-slate-50">
                                        <span className="text-xs font-black uppercase tracking-widest text-slate-400 group-hover:text-teal-500">
                                            {p.akreditasiLevel || 'Terakreditasi'}
                                        </span>
                                        <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-slate-400 group-hover:bg-teal-500 group-hover:text-white transition-all">
                                            <ArrowRight size={18} />
                                        </div>
                                    </div>
                                </div>
                            </Link>
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
}
