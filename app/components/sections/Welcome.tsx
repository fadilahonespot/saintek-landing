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
    // Prefer local data if available
    const title = data.title || campus?.welcome?.title;
    const name = data.name || campus?.welcome?.name;
    const position = data.position || campus?.welcome?.position;
    const image = data.image?.url || campus?.welcome?.image;
    const quote = data.quote || campus?.welcome?.quote;

    if (!title && !campus?.welcome) return null;

    return (
        <section id="sambutan" className="relative py-20 sm:py-28 overflow-hidden bg-white">
            <div className="absolute inset-0 mesh-gradient opacity-50" />
            <div className="container relative z-10 mx-auto px-4 sm:px-6">
                <div className="grid gap-12 lg:grid-cols-[280px_1fr] lg:items-start max-w-6xl mx-auto">
                    {/* Photo */}
                    <motion.div
                        initial={{ opacity: 0, x: -20 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        className="relative mx-auto lg:mx-0"
                    >
                        <div className="absolute -inset-4 bg-gradient-to-br from-teal-500/20 to-cyan-500/20 rounded-3xl blur-xl" />
                        <div className="relative h-56 w-56 lg:h-64 lg:w-64 overflow-hidden rounded-2xl shadow-xl">
                            {image && (
                                <Image
                                    src={image}
                                    alt="Sambutan pimpinan"
                                    fill
                                    className="object-cover"
                                />
                            )}
                        </div>
                        <div className="absolute -bottom-3 -right-3 h-16 w-16 rounded-xl bg-gradient-to-br from-teal-500 to-cyan-500 flex items-center justify-center shadow-lg">
                            <Quote className="h-6 w-6 text-white" />
                        </div>
                    </motion.div>

                    <div className="lg:pt-4">
                        {data.showTitle && (
                            <span className="inline-block px-4 py-1.5 rounded-full bg-teal-100 text-teal-700 text-sm font-semibold mb-4">
                                Sambutan Pimpinan
                            </span>
                        )}
                        <h2 className="text-3xl font-bold text-slate-900 sm:text-4xl leading-tight">
                            {title}
                        </h2>
                        <div className="mt-6 flex items-center gap-4">
                            <div className="h-1 w-12 rounded-full bg-gradient-to-r from-teal-500 to-cyan-500" />
                            <div>
                                <p className="text-xl font-bold text-slate-900">{name}</p>
                                <p className="text-slate-500 font-medium">{position}</p>
                            </div>
                        </div>
                        <blockquote className="mt-8 text-lg leading-relaxed text-slate-600 border-l-4 border-teal-500/30 pl-8 italic">
                            "{quote}"
                        </blockquote>
                    </div>
                </div>
            </div>
        </section>
    );
}
