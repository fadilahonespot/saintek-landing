"use client";

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Megaphone, FileText } from 'lucide-react';
import { motion } from 'framer-motion';
import { excerpt, resolveStrapiMediaUrl } from '@/lib/strapi';
import { AnimatedSection } from '../AnimatedSection';

interface NewsProps {
    data: {
        title?: string;
        subtitle?: string;
        limit?: number;
    };
    globalData: any;
}

export default function News({ data, globalData }: NewsProps) {
    const announcements = globalData?.announcements || [];
    const displayNews = announcements.slice(0, data.limit || 3);
    const title = data.title || 'Pengumuman Terbaru';
    const subtitle = data.subtitle || 'Informasi dan pengumuman resmi dari kampus';

    return (
        <AnimatedSection>
            <section id="pengumuman" className="relative py-16 sm:py-28 overflow-hidden">
                <div className="absolute inset-0 mesh-gradient" />
                <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-slate-200 to-transparent" />

                <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
                    <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 mb-10 sm:mb-12">
                        <div>
                            <span className="inline-block px-4 py-1.5 rounded-full bg-teal-100 text-teal-700 text-sm font-semibold mb-4">
                                Pengumuman
                            </span>
                            <h2 className="text-3xl font-bold text-slate-900 sm:text-4xl tracking-tight">
                                {title}
                            </h2>
                            <p className="mt-3 text-base sm:text-lg text-slate-600">
                                {subtitle}
                            </p>
                        </div>
                        <Link
                            href="/daftar-pengumuman"
                            className="landing-cta-secondary w-full sm:w-auto self-start lg:self-auto"
                        >
                            Semua Pengumuman
                            <ArrowRight className="h-4 w-4" />
                        </Link>
                    </div>

                    {displayNews.length === 0 ? (
                        <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-white/50 p-12 text-center">
                            <Megaphone className="mx-auto h-12 w-12 text-slate-300" />
                            <p className="mt-4 text-slate-500">Belum ada pengumuman. Pastikan Strapi berjalan dan ada data published.</p>
                        </div>
                    ) : (
                        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                            {displayNews.map((a: any, i: number) => (
                                <motion.div
                                    key={a.documentId}
                                    initial={{ opacity: 0, y: 20 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    transition={{ delay: i * 0.1 }}
                                    className="h-full"
                                >
                                    <Link
                                        href={`/pengumuman/${a.slug ?? a.documentId}`}
                                        className="group bg-white rounded-2xl border border-slate-200 overflow-hidden transition-all duration-300 hover:border-teal-300 hover:shadow-xl hover:shadow-slate-200/50 hover:-translate-y-1 flex flex-col h-full"
                                    >
                                        <div className="relative h-44 sm:h-48 w-full overflow-hidden bg-slate-100">
                                            {a.cover?.url ? (
                                                <Image
                                                    src={resolveStrapiMediaUrl(a.cover.url) ?? ""}
                                                    alt={a.title ?? ""}
                                                    fill
                                                    className="object-cover transition-transform duration-500 group-hover:scale-110"
                                                />
                                            ) : (
                                                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100">
                                                    <Megaphone className="h-12 w-12 text-slate-200 transition-transform duration-500 group-hover:scale-110 group-hover:rotate-12" />
                                                </div>
                                            )}

                                            {a.publishedAt && (
                                                <div className="absolute top-3 left-3 px-3 py-1.5 rounded-lg bg-white/90 backdrop-blur-md shadow-sm border border-white/20">
                                                    <time dateTime={a.publishedAt} className="text-[11px] font-bold text-slate-600">
                                                        {new Date(a.publishedAt).toLocaleDateString("id-ID", {
                                                            day: "numeric",
                                                            month: "short",
                                                            year: "numeric",
                                                        })}
                                                    </time>
                                                </div>
                                            )}
                                        </div>

                                        <div className="p-5 sm:p-6 flex-1 flex flex-col">
                                            <h3 className="text-base sm:text-lg font-bold text-slate-900 line-clamp-2 group-hover:text-teal-700 transition-colors leading-tight mb-2">
                                                {a.title ?? "Tanpa judul"}
                                            </h3>
                                            <p className="text-xs sm:text-sm text-slate-500 leading-relaxed line-clamp-2 mb-4">
                                                {excerpt(a.body)}
                                            </p>

                                            <div className="mt-auto pt-4 flex items-center justify-between border-t border-slate-50">
                                                <div className="flex items-center gap-1 text-sm font-bold text-teal-600 group-hover:text-teal-700">
                                                    Baca
                                                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                                                </div>

                                                {a.file?.url && (
                                                    <div
                                                        onClick={(e) => {
                                                            e.preventDefault();
                                                            window.open(resolveStrapiMediaUrl(a.file?.url) ?? "", "_blank");
                                                        }}
                                                        className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-50 text-slate-500 hover:bg-teal-50 hover:text-teal-600 transition-colors"
                                                        title="Unduh Lampiran"
                                                    >
                                                        <FileText className="h-4 w-4" />
                                                        <span className="text-[10px] font-bold uppercase tracking-wider">Lampiran</span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </Link>
                                </motion.div>
                            ))}
                        </div>
                    )}
                </div>
            </section>
        </AnimatedSection>
    );
}
