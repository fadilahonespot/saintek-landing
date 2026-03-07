"use client";

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { FileText, Calendar, User, ArrowRight } from 'lucide-react';
import { AnimatedSection } from '../AnimatedSection';

export default function Blog({ data, globalData }: { data: any, globalData: any }) {
    const items = globalData?.blog?.items || [];
    const limit = data.limit || 3;
    const filteredItems = items.slice(0, limit);

    return (
        <AnimatedSection>
            <section id="blog" className="relative border-b border-slate-200 bg-teal-50/40 py-12 sm:py-20 overflow-hidden">
                <div aria-hidden className="absolute inset-0 bg-cover bg-center opacity-[0.06]" style={{ backgroundImage: `url(${globalData?.assets?.backgroundPattern})` }} />
                <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
                    <h2 className="flex items-center gap-2 font-serif text-xl sm:text-3xl font-bold text-slate-900">
                        <FileText className="h-6 w-6 sm:h-7 sm:w-7 shrink-0 text-teal-600" />
                        {data.title || globalData?.blog?.title || "Berita & Artikel"}
                    </h2>
                    <p className="mt-2 text-sm sm:text-base text-slate-600">
                        {data.subtitle || globalData?.blog?.subtitle || "Informasi terbaru dari kampus"}
                    </p>

                    {filteredItems.length === 0 ? (
                        <p className="mt-8 rounded-lg border border-dashed border-slate-300 bg-white p-8 text-center text-slate-500">
                            Belum ada artikel. Tambahkan artikel di Strapi Content Manager.
                        </p>
                    ) : (
                        <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                            {filteredItems.map((article: any) => (
                                <li key={article.slug} className="landing-card overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm hover:border-teal-200 transition-all">
                                    <Link href={`/blog/${article.slug}`} className="block focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-500 focus-visible:outline-offset-2 rounded-2xl">
                                        {article.coverImage && (
                                            <div className="relative h-44 sm:h-48 w-full overflow-hidden rounded-t-2xl">
                                                <Image
                                                    src={article.coverImage}
                                                    alt={article.title}
                                                    fill
                                                    className="object-cover"
                                                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                                                />
                                            </div>
                                        )}
                                        <div className="p-5 sm:p-6">
                                            <h3 className="font-serif text-base sm:text-lg font-semibold text-slate-900 line-clamp-2">
                                                {article.title}
                                            </h3>
                                            {article.excerpt && (
                                                <p className="mt-2 text-xs sm:text-sm leading-relaxed text-slate-600 line-clamp-3">
                                                    {article.excerpt}
                                                </p>
                                            )}
                                            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
                                                {article.publishedAt && (
                                                    <time
                                                        dateTime={article.publishedAt}
                                                        className="flex items-center gap-1 text-[10px] sm:text-xs text-slate-400"
                                                    >
                                                        <Calendar className="h-3.5 w-3.5 shrink-0" />
                                                        {new Date(article.publishedAt).toLocaleDateString("id-ID", {
                                                            day: "numeric",
                                                            month: "long",
                                                            year: "numeric",
                                                        })}
                                                    </time>
                                                )}
                                                {article.authorName && (
                                                    <span className="flex items-center gap-1 text-[10px] sm:text-xs text-slate-400">
                                                        <User className="h-3.5 w-3.5 shrink-0" />
                                                        <span className="truncate max-w-[100px] sm:max-w-[120px]">
                                                            {article.authorName}
                                                        </span>
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}

                    {filteredItems.length > 0 && (
                        <div className="mt-8 sm:mt-10 text-center">
                            <Link
                                href="/blog"
                                className="landing-cta-primary w-full sm:w-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-400 focus-visible:outline-offset-2"
                            >
                                Semua Artikel
                                <ArrowRight className="h-4 w-4" />
                            </Link>
                        </div>
                    )}
                </div>
            </section>
        </AnimatedSection>
    );
}
