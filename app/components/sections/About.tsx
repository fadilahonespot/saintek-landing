'use client';

import React from 'react';
import { Target, ListChecks, CheckCircle2 } from 'lucide-react';
import { motion } from 'framer-motion';

interface AboutProps {
    data: {
        showVisionMission?: boolean;
        title?: string;
        description?: string;
        vision?: string;
        mission?: string[];
    };
    globalData: any;
}

export default function About({ data, globalData }: AboutProps) {
    const campus = globalData;

    // Support both flattened and non-flattened Strapi response structures
    const d = (data as any).attributes || data;

    // Prefer local data if available
    const title = d.title || campus?.about?.title;
    const description = d.description || campus?.about?.description;
    const vision = d.vision || campus?.about?.vision;
    const mission = d.mission || campus?.about?.mission || [];

    if (!title && !campus?.about) return null;

    return (
        <section id="tentang" className="relative py-20 sm:py-28 overflow-hidden bg-slate-50">
            <div className="container relative z-10 mx-auto px-4 sm:px-6 max-w-6xl">
                <div className="grid lg:grid-cols-2 gap-16 items-start">
                    {/* Left content */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                    >
                        <span className="inline-block px-4 py-1.5 rounded-full bg-teal-100 text-teal-700 text-sm font-semibold mb-6">
                            Tentang Kami
                        </span>
                        <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-slate-900 mb-6 sm:mb-8 tracking-tight">
                            {title}
                        </h2>
                        <p className="text-base sm:text-lg text-slate-600 leading-relaxed mb-8 sm:mb-10">
                            {description}
                        </p>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                            {['Terakreditasi', 'Berbasis Industri'].map((fact, i) => (
                                <div key={i} className="flex items-center gap-3 p-3 sm:p-4 bg-white rounded-2xl shadow-sm border border-slate-100">
                                    <CheckCircle2 className="h-5 w-5 text-teal-500 shrink-0" />
                                    <span className="font-bold text-slate-700 text-sm sm:text-base">{fact}</span>
                                </div>
                            ))}
                        </div>
                    </motion.div>

                    {/* Right - Visi Misi */}
                    {d.showVisionMission && (
                        <div className="space-y-6">
                            <motion.div
                                initial={{ opacity: 0, scale: 0.95 }}
                                whileInView={{ opacity: 1, scale: 1 }}
                                className="bg-white rounded-[2rem] border border-slate-200 p-8 shadow-sm hover:shadow-xl transition-all"
                            >
                                <div className="flex items-center gap-4 mb-6">
                                    <div className="h-12 w-12 rounded-2xl bg-teal-500 flex items-center justify-center text-white shadow-lg shadow-teal-500/20">
                                        <Target size={24} />
                                    </div>
                                    <h3 className="text-2xl font-bold text-slate-900">Visi</h3>
                                </div>
                                <p className="text-slate-600 leading-relaxed text-lg">{vision}</p>
                            </motion.div>

                            <motion.div
                                initial={{ opacity: 0, scale: 0.95 }}
                                whileInView={{ opacity: 1, scale: 1 }}
                                transition={{ delay: 0.1 }}
                                className="bg-white rounded-[2rem] border border-slate-200 p-8 shadow-sm hover:shadow-xl transition-all"
                            >
                                <div className="flex items-center gap-4 mb-6">
                                    <div className="h-12 w-12 rounded-2xl bg-cyan-500 flex items-center justify-center text-white shadow-lg shadow-cyan-500/20">
                                        <ListChecks size={24} />
                                    </div>
                                    <h3 className="text-2xl font-bold text-slate-900">Misi</h3>
                                </div>
                                <ul className="space-y-4">
                                    {mission.map((m: string, i: number) => (
                                        <li key={i} className="flex items-start gap-4 text-slate-600 group">
                                            <div className="h-6 w-6 rounded-full bg-teal-50 flex items-center justify-center text-teal-500 flex-shrink-0 mt-0.5 group-hover:bg-teal-500 group-hover:text-white transition-colors">
                                                <CheckCircle2 size={14} />
                                            </div>
                                            <span className="leading-relaxed font-medium">{m}</span>
                                        </li>
                                    ))}
                                </ul>
                            </motion.div>
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
}
