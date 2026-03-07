'use client';

import React from 'react';
import * as LucideIcons from 'lucide-react';
import { ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { AnimatedSection } from '../AnimatedSection';

interface FeatureItem {
    icon?: string;
    title: string;
    description?: string;
    ctaUrl?: string;
    gradient?: string;
}

interface FeaturesProps {
    data: {
        title?: string;
        description?: string;
        items?: FeatureItem[];
    };
    globalData: any;
}

const Features: React.FC<FeaturesProps> = ({ data, globalData }) => {
    const campus = globalData;

    // Support both flattened and non-flattened Strapi response structures
    const d = (data as any).attributes || data;

    const title = d.title || campus?.features?.title || 'Kenapa Pilih Kami?';
    const subtitle = d.description || campus?.features?.subtitle;
    const items = d.items || campus?.features?.items || [];

    if (items.length === 0) return null;

    return (
        <section id="keunggulan" className="py-16 sm:py-32 relative overflow-hidden bg-white">
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-slate-200 to-transparent" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-teal-500/5 rounded-full blur-[120px] pointer-events-none" aria-hidden />

            <div className="container px-4 mx-auto relative z-10 max-w-6xl">
                <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-20">
                    <h2 className="text-2xl sm:text-4xl lg:text-5xl font-bold text-slate-900 tracking-tight leading-tight">
                        {title}
                    </h2>
                    {subtitle && (
                        <p className="mt-4 sm:mt-6 text-base sm:text-xl text-slate-600 leading-relaxed">
                            {subtitle}
                        </p>
                    )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {items.map((item: FeatureItem, idx: number) => {
                        const IconComponent = (LucideIcons as any)[item.icon || 'Star'] || LucideIcons.Star;

                        return (
                            <AnimatedSection key={idx} delay={idx * 100}>
                                <div className="group relative h-full">
                                    <div className="absolute -inset-2 rounded-[2rem] bg-gradient-to-br from-teal-500/20 to-cyan-500/20 opacity-0 blur-xl transition-all duration-500 group-hover:opacity-100" />
                                    <div className="relative h-full flex flex-col bg-white rounded-3xl border border-slate-100 p-8 shadow-sm transition-all duration-500 hover:border-teal-500/30 hover:-translate-y-2 group-hover:shadow-2xl group-hover:shadow-teal-500/10">
                                        <div className={`flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br ${item.gradient || 'from-teal-500 to-cyan-500'} text-white shadow-xl shadow-teal-500/20 mb-8 transition-transform duration-500 group-hover:scale-110 group-hover:rotate-3`}>
                                            <IconComponent className="h-8 w-8" />
                                        </div>
                                        <h3 className="text-xl font-bold text-slate-900 mb-3 group-hover:text-teal-600 transition-colors">
                                            {item.title}
                                        </h3>
                                        <p className="text-slate-600 leading-relaxed group-hover:text-slate-700 transition-colors">
                                            {item.description}
                                        </p>

                                        {item.ctaUrl ? (
                                            <Link href={item.ctaUrl} className="mt-8 pt-8 border-t border-slate-50 flex items-center text-sm font-bold text-teal-600 opacity-0 -translate-x-4 transition-all duration-500 group-hover:opacity-100 group-hover:translate-x-0">
                                                Detail Lanjut
                                                <ArrowRight className="ml-2 h-4 w-4" />
                                            </Link>
                                        ) : (
                                            <div className="mt-8 pt-8 border-t border-slate-50 flex items-center text-sm font-bold text-teal-600 opacity-0 -translate-x-4 transition-all duration-500 group-hover:opacity-100 group-hover:translate-x-0">
                                                Detail Lanjut
                                                <ArrowRight className="ml-2 h-4 w-4" />
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </AnimatedSection>
                        );
                    })}
                </div>
            </div>
        </section>
    );
};

export default Features;
