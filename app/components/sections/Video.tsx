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
    const title = data.title || campus?.video?.title || 'Video Profil';
    const embedUrl = data.embedUrl || campus?.video?.embedUrl;

    if (!embedUrl) return null;

    return (
        <section id="video" className="border-b border-slate-200 bg-white py-16 sm:py-20">
            <div className="mx-auto max-w-6xl px-4 sm:px-6">
                <h2 className="flex items-center gap-2 font-serif text-2xl font-bold text-slate-900 sm:text-3xl">
                    <Play className="h-7 w-7 shrink-0 text-teal-600" />
                    {title}
                </h2>
                <div className="mt-8 aspect-video overflow-hidden rounded-xl bg-slate-200 shadow-2xl">
                    <iframe
                        src={embedUrl}
                        title={title}
                        className="h-full w-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                    />
                </div>
            </div>
        </section>
    );
}
