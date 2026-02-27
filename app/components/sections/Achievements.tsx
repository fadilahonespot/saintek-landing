'use client';

import React from 'react';
import { Award } from 'lucide-react';
import { motion } from 'framer-motion';

interface AchievementsProps {
    data: {
        title?: string;
        subtitle?: string;
        showSubtitle?: boolean;
        items?: any[];
    };
    globalData: any;
}

export default function Achievements({ data, globalData }: AchievementsProps) {
    const campus = globalData;
    const items = data.items || campus?.achievements?.items || [];
    const title = data.title || campus?.achievements?.title || 'Pencapaian';
    const subtitle = data.subtitle || campus?.achievements?.subtitle;

    if (!items.length && !campus?.achievements) return null;

    return (
        <section id="prestasi" className="relative py-24 sm:py-32 overflow-hidden bg-white">
            <div className="mx-auto max-w-6xl px-4 sm:px-6">
                <div className="text-center mb-16">
                    <span className="inline-block px-4 py-1.5 rounded-full bg-amber-50 text-amber-600 text-sm font-bold uppercase tracking-widest mb-4 border border-amber-100">
                        Pencapaian
                    </span>
                    <h2 className="text-3xl font-bold text-slate-900 sm:text-4xl md:text-5xl tracking-tight">
                        {title}
                    </h2>
                    {data.showSubtitle && subtitle && (
                        <p className="mt-4 text-lg text-slate-600 max-w-2xl mx-auto">{subtitle}</p>
                    )}
                </div>

                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-2">
                    {items.map((a: any, i: number) => (
                        <motion.div
                            key={i}
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.1 }}
                            className="group relative overflow-hidden rounded-3xl border border-slate-100 bg-white p-8 transition-all duration-300 hover:border-teal-500/30 hover:shadow-[0_20px_40px_rgba(13,211,211,0.05)]"
                        >
                            <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition-opacity">
                                <Award className="h-24 w-24 text-teal-600" />
                            </div>
                            <div className="relative z-10">
                                <div className="mb-4 inline-flex items-center justify-center rounded-xl bg-teal-50 px-3 py-1 text-xs font-bold text-teal-700">
                                    {a.year}
                                </div>
                                <h3 className="text-xl font-bold text-slate-900 group-hover:text-teal-600 transition-colors mb-3">
                                    {a.title}
                                </h3>
                                <p className="text-slate-600 leading-relaxed">
                                    {a.description}
                                </p>
                            </div>
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
}
