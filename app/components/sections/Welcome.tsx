'use client';

import React from 'react';
import Image from 'next/image';
import { Quote } from 'lucide-react';
import { motion } from 'framer-motion';

interface WelcomeProps {
    data: {
        showTitle?: boolean;
        title?: string;
        name?: string;
        position?: string;
        image?: { url: string };
        quote?: string;
    };
    globalData: any;
}

export default function Welcome({ data, globalData }: WelcomeProps) {
    const campus = globalData;

    // Support both flattened and non-flattened Strapi response structures
    const d = (data as any).attributes || data;

    // Diagnostic logging for development
    if (process.env.NODE_ENV === 'development') {
        console.log('[Welcome] Data from Strapi:', d);
    }

    // Prefer component-specific data (data/d) if available, fallback to globalData (campus)
    const title = d.title || campus?.welcome?.title || "Sambutan Pimpinan";
    const name = d.name || campus?.welcome?.name || "Pimpinan Kampus";
    const position = d.position || campus?.welcome?.position || "Rektor / Dekan";
    const quote = d.quote || campus?.welcome?.quote || "Selamat datang di universitas kami.";

    // Handle image extraction from various Strapi media formats
    let image = campus?.welcome?.image;
    if (d.image) {
        if (typeof d.image === 'string') {
            image = d.image;
        } else if (d.image.url) {
            image = d.image.url;
        } else if (d.image.data?.attributes?.url) {
            image = d.image.data.attributes.url;
        }
    }

    // Ensure the image URL is resolved if it's a relative path
    if (image && !image.startsWith('http') && !image.startsWith('/')) {
        const STRAPI_URL = process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337";
        image = `${STRAPI_URL.replace(/\/$/, '')}/${image.replace(/^\//, '')}`;
    }

    if (!title && !campus?.welcome) return null;

    return (
        <section id="sambutan" className="relative py-24 overflow-hidden bg-white">
            {/* Background elements */}
            <div className="absolute top-0 right-0 w-1/3 h-full bg-teal-50/50 -skew-x-12 transform origin-top-right transition-all duration-1000" />

            <div className="container mx-auto px-6 relative z-10">
                <div className="flex flex-col lg:flex-row items-center gap-16">
                    {/* Image Block (Further reduced size) */}
                    <motion.div
                        initial={{ opacity: 0, x: -50 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.8 }}
                        className="w-full lg:w-3/12 max-w-[300px] mx-auto lg:mx-0"
                    >
                        <div className="relative group">
                            {/* Decorative frame */}
                            <div className="absolute -inset-4 border-2 border-teal-600/10 rounded-2xl transform rotate-3 transition-transform duration-500 group-hover:rotate-0" />
                            <div className="absolute -inset-4 border-2 border-cyan-600/10 rounded-2xl transform -rotate-2 transition-transform duration-500 group-hover:rotate-0" />

                            {/* Main image container */}
                            <div className="relative aspect-[3/4] overflow-hidden rounded-2xl shadow-2xl bg-slate-100 border-4 border-white">
                                <Image
                                    src={(image && image !== 'undefined') ? image : '/gedung-depan.jpg'}
                                    alt={name || "Pimpinan Kampus"}
                                    fill
                                    className="object-cover transform transition-transform duration-700 group-hover:scale-105"
                                    sizes="(max-width: 768px) 100vw, 25vw"
                                    priority
                                />

                                {/* Overlay badge */}
                                <div className="absolute bottom-0 left-0 right-0 p-4 pt-8 bg-gradient-to-t from-teal-900/90 via-teal-900/40 to-transparent">
                                    <div className="relative">
                                        <h3 className="text-lg font-bold text-white mb-0.5 drop-shadow-md tracking-tight">
                                            {name || "Rektor Universitas"}
                                        </h3>
                                        <p className="text-teal-100/80 font-medium text-[9px] tracking-widest uppercase flex items-center gap-2">
                                            <span className="w-3 h-[1px] bg-teal-400/50" />
                                            {position || "Rektor / Dekan"}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Floating decorative elements */}
                            <div className="absolute -top-6 -right-6 w-20 h-20 bg-teal-600/5 rounded-full blur-2xl animate-pulse" />
                            <div className="absolute -bottom-10 -left-10 w-24 h-24 bg-cyan-600/5 rounded-full blur-3xl animate-pulse delay-700" />
                        </div>
                    </motion.div>

                    {/* Text Block (Expanded for balance) */}
                    <motion.div
                        initial={{ opacity: 0, x: 50 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.8, delay: 0.2 }}
                        className="w-full lg:w-9/12"
                    >
                        <div className="space-y-8">
                            <div className="inline-flex items-center gap-3 px-3 py-1.5 sm:px-4 sm:py-2 rounded-full bg-teal-50 border border-teal-100 text-teal-700 font-semibold text-xs sm:text-sm mb-4">
                                <span className="flex h-1.5 w-1.5 sm:h-2 sm:w-2 rounded-full bg-teal-500 animate-ping" />
                                {title || "Sambutan Pimpinan"}
                            </div>

                            <div className="relative">
                                <Quote className="absolute -top-8 -left-4 sm:-top-10 sm:-left-6 w-12 h-12 sm:w-20 sm:h-20 text-teal-600/5 rotate-12" />
                                <div className="relative">
                                    <div
                                        className="text-base sm:text-lg lg:text-xl text-slate-600 leading-relaxed font-medium italic mb-6 sm:mb-8"
                                        dangerouslySetInnerHTML={{ __html: quote || "" }}
                                    />
                                </div>
                            </div>

                            <div className="h-1 w-20 bg-gradient-to-r from-teal-600 to-cyan-500 rounded-full" />

                            <div className="pt-4 flex items-center gap-4 sm:gap-6">
                                <div className="flex -space-x-2 sm:-space-x-3">
                                    {[1, 2, 3].map((i) => (
                                        <div key={i} className="w-8 h-8 sm:w-10 sm:h-10 rounded-full border-2 border-white bg-slate-200 overflow-hidden ring-2 ring-teal-50">
                                            <div className="w-full h-full bg-teal-100" />
                                        </div>
                                    ))}
                                    <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full border-2 border-white bg-teal-600 flex items-center justify-center text-[8px] sm:text-[10px] text-white font-bold ring-2 ring-teal-50">
                                        +5K
                                    </div>
                                </div>
                                <div className="text-xs sm:text-sm">
                                    <p className="font-bold text-slate-800">Berkembang Bersama</p>
                                    <p className="text-slate-500 font-medium whitespace-nowrap">Lulusan USM</p>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                </div>
            </div>
        </section>
    );
}
