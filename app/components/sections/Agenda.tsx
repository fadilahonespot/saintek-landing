'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, Calendar } from 'lucide-react';
import { motion } from 'framer-motion';
import { AgendaSlider } from '../AgendaSlider';

interface AgendaProps {
    data: {
        title?: string;
        subtitle?: string;
        limit?: number;
    };
    globalData: any;
}

export default function Agenda({ data, globalData }: any) {
    const campus = globalData;

    // Support both flattened and non-flattened Strapi response structures
    const d = (data as any).attributes || data;

    // Diagnostic logging for development
    if (process.env.NODE_ENV === 'development') {
        console.log('[Agenda] Data from Strapi:', d);
    }

    // Resolving data sources: prefer component data, fallback to global campus data
    const items = campus?.agenda?.items || [];
    const title = d.title || campus?.agenda?.title || 'Agenda Kampus';
    const subtitle = d.subtitle || campus?.agenda?.subtitle || 'Kegiatan akademik dan kemahasiswaan mendatang';
    const limit = d.limit || 6;

    // Sort and limit items
    const displayItems = items.slice(0, limit);

    if (displayItems.length === 0) {
        return (
            <section id="agenda" className="relative py-20 sm:py-28 overflow-hidden bg-slate-50">
                <div className="container relative z-10 mx-auto px-4 max-w-6xl text-center">
                    <h2 className="text-3xl font-bold text-slate-900 mb-4">{title}</h2>
                    <p className="text-slate-500">Belum ada agenda kegiatan mendatang.</p>
                </div>
            </section>
        );
    }

    return (
        <section id="agenda" className="relative py-16 sm:py-28 bg-white overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-slate-200 to-transparent" />

            <div className="mx-auto max-w-6xl px-4 sm:px-6">
                <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 mb-10 sm:mb-12">
                    <div>
                        <span className="inline-block px-3 py-1 sm:px-4 sm:py-1.5 rounded-full bg-teal-100 text-teal-700 text-xs sm:text-sm font-semibold mb-4">
                            Agenda
                        </span>
                        <h2 className="text-2xl sm:text-4xl font-bold text-slate-900 tracking-tight">
                            {title}
                        </h2>
                        {subtitle && <p className="mt-3 text-base sm:text-lg text-slate-600">{subtitle}</p>}
                    </div>
                    <Link
                        href="/agenda"
                        className="landing-cta-secondary w-full sm:w-auto self-start lg:self-auto"
                    >
                        Semua Agenda
                        <ArrowRight className="h-4 w-4" />
                    </Link>
                </div>

                {displayItems.length > 0 ? (
                    <AgendaSlider items={displayItems} />
                ) : (
                    <div className="text-center py-12 bg-slate-50 rounded-3xl border border-dashed border-slate-200">
                        <Calendar className="h-12 w-12 text-slate-300 mx-auto mb-4" />
                        <p className="text-slate-500 font-medium">Belum ada agenda kegiatan mendatang.</p>
                    </div>
                )}
            </div>
        </section>
    );
}
