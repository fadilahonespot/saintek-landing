'use client';

import React from 'react';
import { Users, GraduationCap, BookOpen, Building2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { AnimatedCounter } from '../AnimatedCounter';

const STAT_ICONS = [Users, GraduationCap, BookOpen, Building2];

interface StatsProps {
    data: {
        title?: string;
        subtitle?: string;
        stats?: Array<{ label: string; value: number }>;
    };
    globalData: any;
}

export default function Stats({ data, globalData }: StatsProps) {
    const campus = globalData;

    // Support both flattened and non-flattened Strapi response structures
    const d = (data as any).attributes || data;

    const stats = d.stats || campus?.stats;
    const title = d.title || 'Kampus dalam Angka';
    const subtitle = d.subtitle;

    // Resolve Background Image URL
    let bgImageUrl = d.bgImage?.url;

    if (!stats) return null;

    return (
        <section className="relative py-20 text-white overflow-hidden sm:py-24 bg-slate-900">
            {/* Base Theme Background (Always Present) */}
            <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 z-0" />

            {/* Decorative orbs (Always Present) */}
            <div className="absolute top-0 left-1/4 w-96 h-96 bg-teal-500/10 rounded-full blur-[120px] z-0" />
            <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-cyan-500/10 rounded-full blur-[120px] z-0" />

            {/* Optional Background Image Overlay */}
            {bgImageUrl && (
                <div className="absolute inset-0 z-0 overflow-hidden">
                    <img
                        src={bgImageUrl}
                        alt=""
                        className="h-full w-full object-cover opacity-20 mix-blend-overlay"
                    />
                    <div className="absolute inset-0 bg-slate-900/40" />
                </div>
            )}

            <div className="container relative z-10 mx-auto px-4 sm:px-6 max-w-6xl">
                <div className="text-center mb-16">
                    <h2 className="text-3xl font-bold text-white mb-4">
                        {title}
                    </h2>
                    {subtitle && <p className="text-slate-400 mb-6">{subtitle}</p>}
                    <div className="h-1 w-20 bg-teal-500 mx-auto rounded-full" />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
                    {stats.map((s: any, i: number) => {
                        const Icon = STAT_ICONS[i] || Users;
                        return (
                            <motion.div
                                key={i}
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                transition={{ delay: i * 0.1 }}
                                className="group relative"
                            >
                                <div className="relative flex flex-col items-center rounded-3xl border border-white/10 bg-white/5 backdrop-blur-md p-6 sm:p-8 text-center transition-all hover:border-teal-500/50 hover:bg-white/10">
                                    <div className="mb-4 sm:mb-6 flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500 to-cyan-500 shadow-xl shadow-teal-500/20 group-hover:scale-110 group-hover:rotate-3 transition-transform">
                                        <Icon className="h-6 w-6 sm:h-8 sm:w-8 text-white" />
                                    </div>
                                    <AnimatedCounter
                                        value={s.value}
                                        className="text-3xl sm:text-4xl md:text-5xl font-bold tabular-nums text-white mb-2"
                                    />
                                    <p className="text-slate-400 font-bold uppercase tracking-widest text-[10px] sm:text-xs">
                                        {s.label}
                                    </p>
                                </div>
                            </motion.div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}
