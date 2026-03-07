'use client';

import React from 'react';
import { Play } from 'lucide-react';
import { motion } from 'framer-motion';

interface VideoProps {
    data: {
        title?: string;
        embedUrl?: string;
    };
    globalData: any;
}

export default function Video({ data, globalData }: VideoProps) {
    const campus = globalData;
    const d = (data as any).attributes || data;

    const title = d.title || campus?.video?.title || 'Video Profil Kampus';
    let embedUrl = d.embedUrl || campus?.video?.embedUrl;

    // Fallback conversion logic locally
    if (embedUrl && (embedUrl.includes('watch?v=') || embedUrl.includes('youtu.be/'))) {
        const id = embedUrl.split('v=')[1]?.split('&')[0] || embedUrl.split('youtu.be/')[1]?.split('?')[0];
        if (id) embedUrl = `https://www.youtube-nocookie.com/embed/${id}`;
    }

    if (!embedUrl) {
        return (
            <section id="video" className="py-20 bg-slate-50">
                <div className="container mx-auto px-4 text-center">
                    <p className="text-slate-400">Video belum tersedia.</p>
                </div>
            </section>
        );
    }

    return (
        <section id="video" className="relative py-16 sm:py-32 overflow-hidden bg-white">
            <div className="mx-auto max-w-6xl px-4 sm:px-6 relative z-10">
                <div className="text-center mb-10 sm:mb-12">
                    <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-slate-900 tracking-tight">
                        {title}
                    </h2>
                </div>

                <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.8 }}
                    className="relative aspect-video overflow-hidden rounded-2xl sm:rounded-[2rem] bg-slate-900 shadow-2xl border-4 sm:border-8 border-white group"
                >
                    <iframe
                        src={embedUrl}
                        title={title}
                        className="h-full w-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                    />
                </motion.div>
            </div>

            {/* Background Decorations */}
            <div className="absolute top-1/2 left-0 -translate-y-1/2 w-64 h-64 bg-teal-500/5 rounded-full blur-3xl -ml-32" />
            <div className="absolute top-1/2 right-0 -translate-y-1/2 w-64 h-64 bg-cyan-500/5 rounded-full blur-3xl -mr-32" />
        </section>
    );
}
