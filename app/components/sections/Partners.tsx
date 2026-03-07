'use client';

import React from 'react';
import Image from 'next/image';
import { motion } from 'framer-motion';

interface PartnersProps {
    data: {
        title?: string;
        subtitle?: string;
    };
    globalData: any;
}

export default function Partners({ data, globalData }: PartnersProps) {
    const campus = globalData;
    const partners = campus?.partners?.items || [];

    // Diagnostic logging for development
    if (process.env.NODE_ENV === 'development') {
        console.log('[Partners] Data from Strapi:', partners);
    }

    const title = data.title || 'Mitra Strategis';
    const subtitle = data.subtitle || 'Bekerjasama dengan berbagai institusi terkemuka untuk mencetak lulusan unggul.';

    if (!partners || partners.length === 0) return null;

    return (
        <section id="mitra" className="py-16 sm:py-24 bg-white overflow-hidden">
            <div className="container mx-auto px-4 sm:px-6 max-w-6xl">
                <div className="text-center mb-16">
                    <motion.h2
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        className="text-3xl sm:text-4xl font-bold text-slate-900 mb-4"
                    >
                        {title}
                    </motion.h2>
                    <motion.p
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: 0.1 }}
                        className="text-slate-600 max-w-2xl mx-auto text-lg"
                    >
                        {subtitle}
                    </motion.p>
                </div>

                <div className="relative overflow-hidden py-4 -mx-4 sm:-mx-6">
                    {/* Efek Gradient Overlay di kiri dan kanan */}
                    <div className="absolute left-0 top-0 bottom-0 w-20 bg-gradient-to-r from-white to-transparent z-10 pointer-events-none" />
                    <div className="absolute right-0 top-0 bottom-0 w-20 bg-gradient-to-l from-white to-transparent z-10 pointer-events-none" />

                    <motion.div
                        className="flex gap-8 items-center w-max"
                        animate={{
                            x: ['0%', '-33.33%']
                        }}
                        transition={{
                            duration: 30,
                            repeat: Infinity,
                            ease: "linear"
                        }}
                    >
                        {/* Render dua kali untuk looping sempurna */}
                        {[...partners, ...partners, ...partners].map((partner: any, idx: number) => (
                            <div
                                key={`${partner.id || idx}-${idx}`}
                                className="group relative w-36 h-20 sm:w-44 sm:h-24 flex-shrink-0 bg-white border border-slate-100 rounded-xl p-4 flex items-center justify-center transition-all duration-300 hover:border-teal-100 hover:shadow-lg hover:shadow-slate-100"
                            >
                                {partner.logo ? (
                                    <div className="relative w-full h-full">
                                        <Image
                                            src={partner.logo}
                                            alt={partner.name}
                                            fill
                                            className="object-contain transition-transform duration-300 group-hover:scale-105"
                                            sizes="180px"
                                        />
                                    </div>
                                ) : (
                                    <div className="text-[10px] text-slate-400 font-bold px-2 text-center uppercase tracking-tight">
                                        {partner.name}
                                    </div>
                                )}
                            </div>
                        ))}
                    </motion.div>
                </div>
            </div>
        </section>
    );
}
