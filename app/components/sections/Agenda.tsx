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

export default function Agenda({ data, globalData }: AgendaProps) {
    const campus = globalData;
    const items = campus?.agenda?.items || [];
    const title = data.title || campus?.agenda?.title || 'Agenda';
    const subtitle = data.subtitle || campus?.agenda?.subtitle;

    if (!items.length && !campus?.agenda) return null;

    return (
        <section id="agenda" className="relative py-20 sm:py-28 bg-white overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-slate-200 to-transparent" />

            <div className="mx-auto max-w-6xl px-4 sm:px-6">
                <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 mb-12">
                    <div>
                        <span className="inline-block px-4 py-1.5 rounded-full bg-teal-100 text-teal-700 text-sm font-semibold mb-4">
                            Agenda
                        </span>
                        <h2 className="text-3xl font-bold text-slate-900 sm:text-4xl">
                            {title}
                        </h2>
                        {subtitle && <p className="mt-3 text-lg text-slate-600">{subtitle}</p>}
                    </div>
                    <Link
                        href="/agenda"
                        className="landing-cta-secondary self-start lg:self-auto"
                    >
                        Semua Agenda
                        <ArrowRight className="h-4 w-4" />
                    </Link>
                </div>

                <AgendaSlider items={items.slice(0, data.limit || 6)} />
            </div>
        </section>
    );
}
