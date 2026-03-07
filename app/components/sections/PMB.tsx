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
        ctaSecondaryText?: string;
        ctaSecondaryUrl?: string;
        period?: string;
    };
    globalData: any; // Passing the campus data here
}

export default function PMB({ data, globalData }: PMBProps) {
    const pmbGlobal = globalData?.pmb;

    // Support both flattened and non-flattened Strapi response structures
    const d = (data as any).attributes || data;

    // Prefer local data if available
    const title = d.title || pmbGlobal?.title;
    const subtitle = d.subtitle || pmbGlobal?.subtitle;
    const description = d.description || pmbGlobal?.description;
    const ctaText = d.ctaText || pmbGlobal?.ctaText;
    const ctaUrl = d.ctaUrl || pmbGlobal?.ctaUrl;
    const ctaSecondaryText = d.ctaSecondaryText || 'Lihat Fasilitas';
    const ctaSecondaryUrl = d.ctaSecondaryUrl || '/#fasilitas';
    const period = d.period || pmbGlobal?.period;

    // Resolve Background Image URL
    let bgImageUrl = d.bgImage?.url;

    if (!title && !pmbGlobal) return null;

    return (
        <section id="pmb" className="relative py-24 sm:py-32 overflow-hidden bg-slate-900">
            {/* Base Theme Background (Always Present) */}
            <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 z-0" />
            <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-teal-500/20 rounded-full blur-[100px] animate-pulse z-0" />
            <div className="absolute bottom-0 right-1/4 w-[400px] h-[400px] bg-cyan-500/20 rounded-full blur-[80px] z-0" />

            {/* Optional Background Image Overlay */}
            {bgImageUrl && (
                <div className="absolute inset-0 z-0 overflow-hidden">
                    <img
                        src={bgImageUrl}
                        alt=""
                        className="h-full w-full object-cover opacity-25 mix-blend-overlay"
                    />
                    <div className="absolute inset-0 bg-slate-900/50" />
                </div>
            )}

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

                    <h2 className="text-3xl sm:text-4xl md:text-6xl font-bold text-white mb-6 tracking-tight">
                        {title}
                    </h2>
                    <p className="text-lg sm:text-xl md:text-2xl text-slate-300 mb-6 font-medium">
                        {subtitle}
                    </p>

                    {description && (
                        <p className="text-base sm:text-lg text-slate-400 mb-10 leading-relaxed max-w-2xl mx-auto">
                            {description}
                        </p>
                    )}

                    {/* Period badge */}
                    <div className="mb-10 sm:mb-12 inline-flex items-center gap-3 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm px-5 py-3 sm:px-6 sm:py-4">
                        <Calendar className="h-5 w-5 sm:h-6 sm:w-6 text-teal-400" />
                        <span className="text-base sm:text-lg font-bold text-white">{period}</span>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-5">
                        <Link
                            href={ctaUrl || '#'}
                            target="_blank"
                            className="group w-full sm:w-auto inline-flex items-center justify-center gap-3 rounded-full bg-gradient-to-r from-teal-500 to-cyan-500 px-8 py-4 sm:px-10 sm:py-5 text-base sm:text-lg font-bold text-white shadow-2xl shadow-teal-500/30 transition-all hover:scale-[1.02]"
                        >
                            {ctaText}
                            <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
                        </Link>

                        <Link
                            href={ctaSecondaryUrl}
                            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full border-2 border-white/20 bg-white/5 px-8 py-4 text-base sm:text-lg font-semibold text-white hover:bg-white/10 transition-all whitespace-nowrap"
                        >
                            {ctaSecondaryText}
                        </Link>
                    </div>
                </div>
            </div>
        </section>
    );
}
