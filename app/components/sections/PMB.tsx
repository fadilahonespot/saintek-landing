'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, Calendar } from 'lucide-react';

interface PMBProps {
    data: {
        title?: string;
        subtitle?: string;
        description?: string;
        ctaText?: string;
        ctaUrl?: string;
        period?: string;
    };
    globalData: any; // Passing the campus data here
}

export default function PMB({ data, globalData }: PMBProps) {
    const pmbGlobal = globalData?.pmb;

    // Prefer local data if available
    const title = data.title || pmbGlobal?.title;
    const subtitle = data.subtitle || pmbGlobal?.subtitle;
    const description = data.description || pmbGlobal?.description;
    const ctaText = data.ctaText || pmbGlobal?.ctaText;
    const ctaUrl = data.ctaUrl || pmbGlobal?.ctaUrl;
    const period = data.period || pmbGlobal?.period;

    if (!title && !pmbGlobal) return null;

    return (
        <section id="pmb" className="relative py-24 sm:py-32 overflow-hidden bg-slate-900">
            {/* Background decoration */}
            <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900" />
            <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-teal-500/20 rounded-full blur-[100px] animate-pulse" />
            <div className="absolute bottom-0 right-1/4 w-[400px] h-[400px] bg-cyan-500/20 rounded-full blur-[80px]" />

            <div className="container relative z-10 mx-auto px-4 sm:px-6">
                <div className="text-center max-w-4xl mx-auto">
                    {/* Animated badge */}
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        className="mb-8 inline-flex items-center gap-3 rounded-full bg-teal-500/10 border border-teal-500/30 backdrop-blur-sm px-5 py-2.5"
                    >
                        <span className="relative flex h-3 w-3">
                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-teal-400 opacity-75"></span>
                            <span className="relative inline-flex h-3 w-3 rounded-full bg-teal-400"></span>
                        </span>
                        <span className="text-sm font-semibold text-teal-300 tracking-wide">Pendaftaran Dibuka</span>
                    </motion.div>

                    <h2 className="text-4xl md:text-6xl font-bold text-white mb-6 tracking-tight">
                        {title}
                    </h2>
                    <p className="text-xl md:text-2xl text-slate-300 mb-6 font-medium">
                        {subtitle}
                    </p>

                    {description && (
                        <p className="text-lg text-slate-400 mb-10 leading-relaxed max-w-2xl mx-auto">
                            {description}
                        </p>
                    )}

                    {/* Period badge */}
                    <div className="mb-12 inline-flex items-center gap-3 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm px-6 py-4">
                        <Calendar className="h-6 w-6 text-teal-400" />
                        <span className="text-lg font-bold text-white">{period}</span>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center justify-center gap-5">
                        <Link
                            href={ctaUrl || '#'}
                            target="_blank"
                            className="group inline-flex items-center gap-3 rounded-full bg-gradient-to-r from-teal-500 to-cyan-500 px-10 py-5 text-lg font-bold text-white shadow-2xl shadow-teal-500/30 transition-all hover:scale-[1.02]"
                        >
                            {ctaText}
                            <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
                        </Link>

                        <Link
                            href="/#fasilitas"
                            className="inline-flex items-center gap-2 rounded-full border-2 border-white/20 bg-white/5 px-8 py-4 text-lg font-semibold text-white hover:bg-white/10 transition-all"
                        >
                            Lihat Fasilitas
                        </Link>
                    </div>
                </div>
            </div>
        </section>
    );
}
