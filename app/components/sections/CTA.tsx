'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';

interface CTAProps {
    data: {
        title: string;
        description?: string;
        buttonLabel?: string;
        buttonUrl?: string;
    };
}

const CTA: React.FC<CTAProps> = ({ data }) => {
    // Support both flattened and non-flattened Strapi response structures
    const d = (data as any).attributes || data;

    return (
        <section className="py-12 sm:py-20">
            <div className="container px-4 mx-auto">
                <div className="relative overflow-hidden rounded-3xl sm:rounded-[2.5rem] bg-slate-900 px-6 py-12 sm:px-16 sm:py-20 text-center">
                    {/* Animated Background Gradients */}
                    <div className="absolute top-0 left-0 w-full h-full">
                        <div className="absolute top-1/2 left-1/4 w-96 h-96 bg-teal-500/20 rounded-full blur-[100px] animate-pulse" />
                        <div className="absolute bottom-1/2 right-1/4 w-96 h-96 bg-cyan-500/20 rounded-full blur-[100px] animate-pulse" style={{ animationDelay: '1s' }} />
                    </div>

                    <motion.div
                        initial={{ opacity: 0, scale: 0.9 }}
                        whileInView={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.6 }}
                        viewport={{ once: true }}
                        className="relative z-10 max-w-2xl mx-auto"
                    >
                        <h2 className="text-2xl sm:text-4xl md:text-5xl font-bold text-white mb-6 leading-tight">
                            {d.title}
                        </h2>
                        {d.description && (
                            <p className="text-base sm:text-lg text-slate-300 mb-10 leading-relaxed">
                                {d.description}
                            </p>
                        )}

                        {d.buttonLabel && d.buttonUrl && (
                            <Link
                                href={d.buttonUrl}
                                className="inline-flex items-center justify-center px-8 py-3.5 sm:px-10 sm:py-4 text-base sm:text-lg font-bold text-slate-900 bg-white rounded-full hover:bg-teal-50 transition-all shadow-xl"
                            >
                                {d.buttonLabel}
                            </Link>
                        )}
                    </motion.div>
                </div>
            </div>
        </section>
    );
};

export default CTA;
