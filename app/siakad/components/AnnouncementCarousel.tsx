'use client';

import { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Calendar, ArrowRight } from 'lucide-react';
import { getStrapiMediaUrl } from '../lib/api';
import { stripHtml } from '../utils/format';
import { useAuth } from '../contexts/AuthContext';

interface Announcement {
    id: number;
    title: string;
    slug?: string;
    content?: string;
    body?: string;
    publishedAt?: string;
    cover?: any;
}

interface AnnouncementCarouselProps {
    announcements: Announcement[];
    loading?: boolean;
}

export default function AnnouncementCarousel({ announcements, loading }: AnnouncementCarouselProps) {
    const { isDosen } = useAuth();
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isPaused, setIsPaused] = useState(false);

    const nextSlide = useCallback(() => {
        setCurrentIndex((prevIndex) => (prevIndex + 1) % announcements.length);
    }, [announcements.length]);

    const prevSlide = () => {
        setCurrentIndex((prevIndex) => (prevIndex - 1 + announcements.length) % announcements.length);
    };

    useEffect(() => {
        if (announcements.length <= 1 || isPaused) return;

        const interval = setInterval(nextSlide, 5000);
        return () => clearInterval(interval);
    }, [announcements.length, isPaused, nextSlide]);

    if (loading) {
        return (
            <div className="w-full h-64 md:h-80 bg-slate-100 rounded-2xl animate-pulse" />
        );
    }

    if (!announcements || announcements.length === 0) {
        return null;
    }

    const current = announcements[currentIndex];
    const coverUrl = current.cover ? getStrapiMediaUrl(current.cover) : null;

    // Determine the correct detail link
    const detailSlug = current.slug || current.id;
    const detailUrl = `/siakad/${isDosen ? 'dosen/' : ''}pengumuman/${detailSlug}`;

    return (
        <div
            className="relative w-full h-64 md:h-80 overflow-hidden rounded-2xl group shadow-lg"
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
        >
            {/* Background Image / Gradient */}
            <div className="absolute inset-0 transition-all duration-700 ease-in-out">
                {coverUrl ? (
                    <img
                        src={coverUrl}
                        alt={current.title}
                        className="w-full h-full object-cover transform scale-105 group-hover:scale-110 transition-transform duration-10000"
                    />
                ) : (
                    <div className={`w-full h-full bg-gradient-to-br ${currentIndex % 2 === 0 ? 'from-teal-500 to-emerald-700' : 'from-indigo-500 to-purple-700'}`} />
                )}
                {/* Overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/90 via-slate-900/40 to-transparent" />
            </div>

            {/* Content */}
            <div className="absolute inset-0 p-6 md:p-10 flex flex-col justify-end text-white">
                <div className="max-w-3xl animate-in fade-in slide-in-from-bottom-4 duration-500" key={current.id}>
                    <div className="flex items-center gap-2 mb-3">
                        <span className="px-2.5 py-0.5 bg-teal-500 text-white text-[10px] font-bold uppercase tracking-wider rounded-full">
                            Pengumuman
                        </span>
                        <div className="flex items-center gap-1.5 text-xs text-slate-300">
                            <Calendar className="h-3 w-3" />
                            {new Date(current.publishedAt || Date.now()).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
                        </div>
                    </div>

                    <h2 className="text-2xl md:text-3xl font-bold mb-3 line-clamp-2 leading-tight">
                        {current.title}
                    </h2>

                    <p className="text-slate-200 text-sm md:text-base line-clamp-2 mb-6 max-w-2xl hidden md:block">
                        {stripHtml(current.content || current.body || '').substring(0, 160)}...
                    </p>

                    <Link
                        href={detailUrl}
                        className="inline-flex items-center gap-2 px-5 py-2.5 bg-white text-slate-900 rounded-lg font-semibold hover:bg-teal-50 transition-colors text-sm"
                    >
                        Baca Selengkapnya
                        <ArrowRight className="h-4 w-4" />
                    </Link>
                </div>
            </div>

            {/* Navigation arrows (only if more than 1) */}
            {announcements.length > 1 && (
                <>
                    <button
                        onClick={prevSlide}
                        className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/20 hover:bg-black/40 text-white flex items-center justify-center backdrop-blur-md opacity-0 group-hover:opacity-100 transition-opacity"
                        aria-label="Previous slide"
                    >
                        <ChevronLeft className="h-6 w-6" />
                    </button>
                    <button
                        onClick={nextSlide}
                        className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/20 hover:bg-black/40 text-white flex items-center justify-center backdrop-blur-md opacity-0 group-hover:opacity-100 transition-opacity"
                        aria-label="Next slide"
                    >
                        <ChevronRight className="h-6 w-6" />
                    </button>
                </>
            )}

            {/* Indicators */}
            {announcements.length > 1 && (
                <div className="absolute bottom-4 right-6 flex gap-2">
                    {announcements.map((_, idx) => (
                        <button
                            key={idx}
                            onClick={() => setCurrentIndex(idx)}
                            className={`h-1.5 rounded-full transition-all duration-300 ${idx === currentIndex ? 'w-8 bg-white' : 'w-2 bg-white/40'
                                }`}
                            aria-label={`Go to slide ${idx + 1}`}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}
