'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'framer-motion';
import * as LucideIcons from 'lucide-react';
import { ArrowRight, GraduationCap, ShieldCheck, Code, Briefcase } from 'lucide-react';
import { ParallaxBackground } from '../ParallaxBackground';

// Default badges fallback if no badges created
const DEFAULT_BADGES = [
    { icon: 'ShieldCheck', label: 'Terakreditasi' },
    { icon: 'Code', label: 'Kampus IT & Teknologi' },
    { icon: 'Briefcase', label: 'Siap Kerja' }
];

interface HeroBadge {
    icon?: string;
    label: string;
}

interface HeroProps {
    data: {
        title?: string;
        subtitle?: string;
        description?: string;
        bgImage?: any;
        ctaLabel?: string;
        ctaUrl?: string;
        secondaryCtaLabel?: string;
        secondaryCtaUrl?: string;
        badges?: HeroBadge[];
    };
    globalData: any;
}

const Hero: React.FC<HeroProps> = ({ data, globalData }) => {
    const campus = globalData;

    // Support both flattened and non-flattened Strapi response structures
    const d = (data as any).attributes || data;

    // Diagnostic logging for development
    if (process.env.NODE_ENV === 'development') {
        console.log('[Hero] Data from Strapi:', d);
    }

    // Resolving data sources: prefer component data, fallback to global campus data
    const title = d.title || campus?.name || 'Universitas Saintek Muhammadiyah';
    const subtitle = d.subtitle || campus?.tagline;
    const description = d.description || campus?.shortDesc;

    // Resolve Image URL
    let imageUrl = campus?.assets?.heroImage || '/images/hero-fallback.jpg';
    if (d.bgImage) {
        if (typeof d.bgImage === 'string') imageUrl = d.bgImage;
        else if (d.bgImage.url) imageUrl = d.bgImage.url;
        else if (d.bgImage.data?.attributes?.url) imageUrl = d.bgImage.data.attributes.url;
    }

    const hasBadges = d.badges && Array.isArray(d.badges) && d.badges.length > 0;
    const renderBadges = hasBadges ? d.badges : DEFAULT_BADGES;

    const ctaLabel = d.ctaLabel || 'Daftar Sekarang';
    const ctaUrl = d.ctaUrl || '#pmb';

    const secondaryCtaLabel = d.secondaryCtaLabel || 'Program Studi';
    const secondaryCtaUrl = d.secondaryCtaUrl || '#prodi';

    return (
        <section className="relative min-h-[90vh] flex items-center py-24 text-white sm:py-32 overflow-hidden">

            {/* Background Image with Overlay */}
            <div className="absolute inset-0">
                <Image
                    src={imageUrl}
                    alt={title}
                    fill
                    className="object-cover scale-105"
                    priority
                    sizes="100vw"
                />
                <div className="absolute inset-0 bg-gradient-to-b from-slate-900/70 via-slate-900/60 to-slate-900/80" />
                <div className="absolute inset-0 bg-gradient-to-r from-teal-900/40 via-transparent to-cyan-900/40" />
            </div>

            {/* Decorative elements with Parallax */}
            <ParallaxBackground />

            <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 w-full">
                <div className="max-w-3xl">
                    {/* Hero Badges */}
                    <div className="mb-6 sm:mb-8 flex flex-wrap items-center gap-2 sm:gap-3">
                        {renderBadges!.map((badge: HeroBadge, i: number) => {
                            const IconComponent = (LucideIcons as any)[badge.icon || 'Star'] || LucideIcons.Star;
                            return (
                                <span key={i} className="badge-white text-[10px] sm:text-[0.8125rem] px-2.5 py-1 sm:px-3.5 sm:py-1.5">
                                    <IconComponent className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-teal-300" />
                                    {badge.label}
                                </span>
                            );
                        })}
                    </div>

                    <motion.div
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8 }}
                    >
                        <h1 className="text-3xl font-bold tracking-tight sm:text-5xl md:text-6xl lg:text-[3.5rem] leading-[1.2] sm:leading-[1.1]">
                            <span className="block text-white">{title}</span>
                        </h1>

                        {subtitle && (
                            <p className="mt-4 sm:mt-6 max-w-xl text-lg font-medium text-white/90 sm:text-2xl leading-relaxed">
                                {subtitle}
                            </p>
                        )}

                        {description && (
                            <p className="mt-3 sm:mt-4 max-w-xl text-sm leading-relaxed text-white/70 sm:text-lg">
                                {description}
                            </p>
                        )}

                        <div className="mt-8 sm:mt-10 flex flex-col sm:flex-row flex-wrap gap-4">
                            <Link
                                href={ctaUrl}
                                className="group inline-flex items-center justify-center gap-2.5 rounded-full bg-white px-6 py-3.5 sm:px-8 sm:py-4 text-sm sm:text-base font-semibold text-slate-900 shadow-2xl shadow-black/20 transition-all duration-300 hover:bg-teal-50 hover:shadow-teal-500/20"
                            >
                                {ctaLabel}
                                <ArrowRight className="h-4 w-4 sm:h-5 sm:w-5 transition-transform group-hover:translate-x-0.5" />
                            </Link>

                            <Link
                                href={secondaryCtaUrl}
                                className="inline-flex items-center justify-center gap-2.5 rounded-full border-2 border-white/30 bg-white/5 backdrop-blur-sm px-6 py-3.5 sm:px-8 sm:py-4 text-sm sm:text-base font-semibold text-white transition-all duration-300 hover:bg-white/10 hover:border-white/50"
                            >
                                <GraduationCap className="h-4 w-4 sm:h-5 sm:w-5" />
                                {secondaryCtaLabel}
                            </Link>
                        </div>
                    </motion.div>
                </div>
            </div>

            {/* Scroll indicator */}
            <div className="scroll-indicator hidden sm:block">
                <div className="flex flex-col items-center gap-2 text-white/60">
                    <span className="text-xs font-medium tracking-wider uppercase">Scroll</span>
                    <div className="h-10 w-6 rounded-full border-2 border-white/30 p-1">
                        <div className="h-2 w-1.5 mx-auto rounded-full bg-white/60 animate-bounce" />
                    </div>
                </div>
            </div>
        </section>
    );
};

export default Hero;
