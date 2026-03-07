'use client';

import React from 'react';
import { Images } from 'lucide-react';
import { GallerySlider } from '../GallerySlider';

interface GalleryProps {
    data: {
        title?: string;
        images?: any[];
    };
    globalData: any;
}

export default function Gallery({ data, globalData }: GalleryProps) {
    const campus = globalData;

    // Support both flattened and non-flattened Strapi response structures
    const d = (data as any).attributes || data;

    const title = d.title || 'Kehidupan Kampus';

    // Map Strapi media objects to the format required by GallerySlider
    const localImages = d.images?.map((img: any) => ({
        src: img.url,
        alt: img.alternativeText || img.name
    }));

    const images = localImages || campus?.assets?.gallery;

    if (!images || images.length === 0) return null;

    return (
        <section className="relative border-b border-slate-200 bg-teal-50/30 py-12 sm:py-20 overflow-hidden">
            <div
                aria-hidden
                className="absolute inset-0 bg-cover bg-center opacity-[0.06]"
                style={{ backgroundImage: campus?.assets?.backgroundPattern ? `url(${campus.assets.backgroundPattern})` : 'none' }}
            />
            <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
                <h2 className="flex items-center gap-2 font-serif text-xl sm:text-3xl font-bold text-slate-900">
                    <Images className="h-6 w-6 sm:h-7 sm:w-7 shrink-0 text-teal-600" />
                    {title}
                </h2>
                <p className="mt-2 text-sm sm:text-base text-slate-600">
                    Aktivitas dan suasana kampus
                </p>
                <div className="mt-8 sm:mt-10">
                    <GallerySlider images={images} />
                </div>
            </div>
        </section>
    );
}
