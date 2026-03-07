'use client';

import React from 'react';
import Link from 'next/link';
import { HelpCircle, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';

interface FAQProps {
    data: {
        title?: string;
        subtitle?: string;
        items?: Array<{ question: string; answer: string }>;
    };
    globalData: any;
}

export default function FAQ({ data, globalData }: FAQProps) {
    const campus = globalData;

    // Support both flattened and non-flattened Strapi response structures
    const d = (data as any).attributes || data;

    const title = d.title || campus?.faq?.title || 'Pertanyaan yang Sering Diajukan';
    const subtitle = d.subtitle || campus?.faq?.subtitle || 'Temukan jawaban cepat untuk pertanyaan umum seputar kampus kami.';
    const items = d.items || campus?.faq?.items || [];

    if (items.length === 0) return null;

    return (
        <section id="faq" className="relative py-16 sm:py-32 overflow-hidden bg-slate-50/50">
            <div className="mx-auto max-w-4xl px-4 sm:px-6">
                <div className="text-center mb-10 sm:mb-16">
                    <span className="inline-block items-center gap-2 px-3 py-1 sm:px-4 sm:py-1.5 rounded-full bg-teal-50 text-teal-700 text-[10px] sm:text-sm font-bold uppercase tracking-widest mb-4">
                        <HelpCircle className="h-3.5 w-3.5 sm:h-4 sm:w-4 inline mr-2" />
                        Bantuan
                    </span>
                    <h2 className="text-2xl sm:text-4xl lg:text-5xl font-bold text-slate-900 tracking-tight">
                        {title}
                    </h2>
                    <p className="mt-4 text-base sm:text-lg text-slate-600 max-w-2xl mx-auto">{subtitle}</p>
                </div>

                <div className="grid gap-4">
                    {items.map((item: any, i: number) => (
                        <details key={i} className="group bg-white rounded-3xl border border-slate-100 transition-all duration-300 hover:border-teal-500/20 hover:shadow-xl hover:shadow-teal-500/5">
                            <summary className="flex cursor-pointer list-none items-center gap-4 p-6 sm:p-8 font-bold text-slate-900 [&::-webkit-details-marker]:hidden">
                                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-slate-50 text-slate-400 group-open:bg-teal-500 group-open:text-white transition-all duration-300 shadow-inner">
                                    <span className="text-base">?</span>
                                </div>
                                <span className="min-w-0 flex-1 text-left text-lg sm:text-xl group-hover:text-teal-600 transition-colors">{item.question}</span>
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-100 text-slate-400 transition-all duration-500 group-open:rotate-180 group-open:bg-teal-50 group-open:text-teal-600 group-open:border-teal-100">
                                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M19 9l-7 7-7-7" /></svg>
                                </div>
                            </summary>
                            <div className="px-6 pb-8 sm:px-8">
                                <div className="pl-0 sm:pl-16 text-slate-600 text-lg leading-relaxed border-t border-slate-50 pt-6">
                                    {item.answer}
                                </div>
                            </div>
                        </details>
                    ))}
                </div>

                <div className="mt-16 text-center">
                    <div className="inline-flex flex-col sm:flex-row items-center gap-4 p-8 rounded-3xl bg-white border border-slate-100 shadow-sm">
                        <p className="text-slate-600 font-medium">Masih punya pertanyaan lainnya?</p>
                        <Link href="#kontak" className="inline-flex items-center gap-2 font-bold text-teal-600 hover:text-teal-700 transition-all group">
                            Hubungi Tim Kami
                            <ArrowRight className="h-4 w-4 transform group-hover:translate-x-1" />
                        </Link>
                    </div>
                </div>
            </div>
        </section>
    );
}
