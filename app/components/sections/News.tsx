'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Megaphone, Calendar } from 'lucide-react';
import { motion } from 'framer-motion';

interface NewsProps {
    data: {
        title?: string;
        subtitle?: string;
        limit?: number;
    };
    globalData: any;
}

export default function News({ data, globalData }: NewsProps) {
    const campus = globalData;
    const announcements = globalData?.announcements || [];
    const displayNews = announcements.slice(0, data.limit || 3);
    const title = data.title || 'Informasi Terbaru';
    const subtitle = data.subtitle;

    return (
        <section id="pengumuman" className="py-24 bg-slate-50 relative overflow-hidden">
            <div className="container px-4 mx-auto max-w-6xl">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-16">
                    <div className="max-w-2xl">
                        <span className="inline-block px-4 py-1.5 rounded-full bg-teal-100 text-teal-700 text-sm font-semibold mb-4">
                            Pengumuman
                        </span>
                        <h2 className="text-4xl md:text-5xl font-bold text-slate-900 tracking-tight">
                            {title}
                        </h2>
                        {subtitle && <p className="mt-4 text-lg text-slate-600">{subtitle}</p>}
                    </div>
                    <Link
                        href="/daftar-pengumuman"
                        className="inline-flex items-center gap-2 text-teal-600 font-bold hover:gap-4 transition-all"
                    >
                        Semua Pengumuman <ArrowRight size={20} />
                    </Link>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {displayNews.map((n: any, i: number) => (
                        <motion.div
                            key={n.documentId}
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.1 }}
                        >
                            <Link
                                href={`/pengumuman/${n.slug}`}
                                className="group flex flex-col h-full bg-white rounded-[2rem] border border-slate-100 overflow-hidden hover:shadow-2xl hover:-translate-y-2 transition-all duration-300"
                            >
                                <div className="relative h-56 bg-slate-100">
                                    {n.cover?.url ? (
                                        <Image src={n.cover.url} alt={n.title} fill className="object-cover group-hover:scale-110 transition-transform duration-500" />
                                    ) : (
                                        <div className="flex h-full w-full items-center justify-center bg-teal-50">
                                            <Megaphone className="w-12 h-12 text-teal-200" />
                                        </div>
                                    )}
                                    {n.publishedAt && (
                                        <div className="absolute top-4 left-4 px-4 py-2 bg-white/90 backdrop-blur-md rounded-xl text-xs font-bold text-slate-700 shadow-sm border border-white/20">
                                            {new Date(n.publishedAt).toLocaleDateString("id-ID", {
                                                day: "numeric",
                                                month: "short",
                                                year: "numeric",
                                            })}
                                        </div>
                                    )}
                                </div>

                                <div className="p-8 flex-1 flex flex-col">
                                    <h3 className="text-xl font-bold text-slate-900 mb-4 line-clamp-2 group-hover:text-teal-600 transition-colors">
                                        {n.title}
                                    </h3>
                                    <div className="mt-auto pt-6 border-t border-slate-50 flex items-center text-teal-600 font-bold text-sm">
                                        Baca Selengkapnya
                                        <ArrowRight className="h-4 w-4 ml-2 group-hover:translate-x-2 transition-transform" />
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
