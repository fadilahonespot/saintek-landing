"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useEffect, useCallback, useRef } from "react";
import { ChevronLeft, ChevronRight, Calendar, MapPin, Clock, ArrowRight } from "lucide-react";

export type AgendaItem = {
    title: string;
    dateFrom: string;
    dateTo?: string;
    location: string;
    slug: string;
    poster?: string;
};

type Props = { items: AgendaItem[] };

export function AgendaSlider({ items }: Props) {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isAutoPlay, setIsAutoPlay] = useState(true);
    const timerRef = useRef<NodeJS.Timeout | null>(null);
    const touchStartX = useRef<number | null>(null);
    const touchEndX = useRef<number | null>(null);

    const nextSlide = useCallback(() => {
        setCurrentIndex((prev) => (prev + 1) % items.length);
    }, [items.length]);

    const prevSlide = useCallback(() => {
        setCurrentIndex((prev) => (prev - 1 + items.length) % items.length);
    }, [items.length]);

    // Touch handlers for swipe
    const handleTouchStart = (e: React.TouchEvent) => {
        touchStartX.current = e.targetTouches[0].clientX;
    };

    const handleTouchMove = (e: React.TouchEvent) => {
        touchEndX.current = e.targetTouches[0].clientX;
    };

    const handleTouchEnd = () => {
        if (!touchStartX.current || !touchEndX.current) return;

        const distance = touchStartX.current - touchEndX.current;
        const minSwipeDistance = 50;

        if (distance > minSwipeDistance) {
            nextSlide();
        } else if (distance < -minSwipeDistance) {
            prevSlide();
        }

        touchStartX.current = null;
        touchEndX.current = null;
    };

    useEffect(() => {
        if (isAutoPlay && items.length > 1) {
            timerRef.current = setInterval(nextSlide, 5000);
        }
        return () => {
            if (timerRef.current) clearInterval(timerRef.current);
        };
    }, [isAutoPlay, nextSlide, items.length]);

    if (items.length === 0) return null;

    const currentItem = items[currentIndex];

    // Date formatting logic
    const dateFrom = currentItem.dateFrom ? new Date(currentItem.dateFrom) : null;
    const dateTo = currentItem.dateTo ? new Date(currentItem.dateTo) : null;
    const isMultiDay = dateFrom && dateTo && dateFrom.toDateString() !== dateTo.toDateString();
    const fromMonth = dateFrom?.toLocaleDateString("id-ID", { month: "long" }) ?? "";
    const fromDay = dateFrom?.getDate() ?? "";
    const fromYear = dateFrom?.getFullYear() ?? "";

    const timeFormatted = dateFrom?.toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
    });
    const showTime = timeFormatted && timeFormatted !== "00:00";

    return (
        <div
            className="relative w-full max-w-5xl mx-auto overflow-hidden rounded-3xl bg-slate-900 shadow-2xl group/slider"
            onMouseEnter={() => setIsAutoPlay(false)}
            onMouseLeave={() => setIsAutoPlay(true)}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            style={{ touchAction: "pan-y" }}
        >
            {/* Main Content Area */}
            <div className="flex flex-col md:flex-row min-h-[400px]">
                {/* Poster Side */}
                <div className="relative w-full md:w-1/2 h-64 md:h-auto overflow-hidden">
                    <div className="relative h-full w-full overflow-hidden">
                        {currentItem.poster ? (
                            <Image
                                key={currentItem.slug}
                                src={currentItem.poster}
                                alt={currentItem.title}
                                fill
                                className="object-cover animate-in fade-in zoom-in duration-700"
                                priority
                            />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center bg-teal-900/20">
                                <Calendar className="h-20 w-20 text-teal-500/30" />
                            </div>
                        )}
                    </div>
                    {/* Decorative Gradient overlay */}
                    <div className="absolute inset-0 bg-gradient-to-t md:bg-gradient-to-r from-slate-900 via-slate-900/40 to-transparent" />
                </div>

                {/* Details Side */}
                <div className="relative w-full md:w-1/2 p-8 md:p-12 flex flex-col justify-center bg-slate-900">
                    <div className="mb-4">
                        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/10 text-teal-400 text-[10px] sm:text-xs font-bold uppercase tracking-wider border border-teal-500/20">
                            <span className="flex h-1.5 w-1.5 rounded-full bg-teal-400 animate-pulse" />
                            Agenda Terdekat
                        </span>
                    </div>

                    <Link
                        href={`/agenda/${currentItem.slug}`}
                        className="group/title inline-block"
                    >
                        <h3 className="text-2xl sm:text-3xl md:text-4xl font-black text-white leading-tight mb-6 group-hover/title:text-teal-400 transition-colors">
                            {currentItem.title}
                        </h3>
                    </Link>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 mb-8">
                        <div className="flex items-start gap-3">
                            <div className="mt-1 h-8 w-8 shrink-0 rounded-lg bg-white/5 flex items-center justify-center text-teal-400">
                                <Calendar className="h-4 w-4" />
                            </div>
                            <div>
                                <p className="text-[10px] uppercase font-bold text-slate-500 tracking-widest mb-0.5">Waktu</p>
                                <p className="text-sm font-semibold text-slate-200">
                                    {fromDay} {fromMonth} {fromYear}
                                    {showTime && ` • ${timeFormatted} WIB`}
                                </p>
                            </div>
                        </div>
                        <div className="flex items-start gap-3">
                            <div className="mt-1 h-8 w-8 shrink-0 rounded-lg bg-white/5 flex items-center justify-center text-teal-400">
                                <MapPin className="h-4 w-4" />
                            </div>
                            <div>
                                <p className="text-[10px] uppercase font-bold text-slate-500 tracking-widest mb-0.5">Lokasi</p>
                                <p className="text-sm font-semibold text-slate-200 line-clamp-1">{currentItem.location}</p>
                            </div>
                        </div>
                    </div>

                    <div className="mt-auto">
                        <Link
                            href={`/agenda/${currentItem.slug}`}
                            className="inline-flex items-center gap-3 rounded-xl bg-teal-500 px-6 py-3 text-sm font-bold text-white shadow-xl shadow-teal-500/20 transition-all hover:bg-teal-400 hover:scale-105 active:scale-100"
                        >
                            Daftar / Lihat Detail
                            <ArrowRight className="h-4 w-4" />
                        </Link>
                    </div>
                </div>
            </div>

            {/* Navigation Controls */}
            {items.length > 1 && (
                <>
                    <div className="hidden md:block absolute top-1/2 -translate-y-1/2 left-4 transition-all duration-300 opacity-0 group-hover/slider:opacity-100">
                        <button
                            onClick={prevSlide}
                            className="h-12 w-12 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-white flex items-center justify-center hover:bg-teal-500 transition-all"
                            aria-label="Previous agenda"
                        >
                            <ChevronLeft className="h-6 w-6" />
                        </button>
                    </div>
                    <div className="hidden md:block absolute top-1/2 -translate-y-1/2 right-4 transition-all duration-300 opacity-0 group-hover/slider:opacity-100">
                        <button
                            onClick={nextSlide}
                            className="h-12 w-12 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-white flex items-center justify-center hover:bg-teal-500 transition-all"
                            aria-label="Next agenda"
                        >
                            <ChevronRight className="h-6 w-6" />
                        </button>
                    </div>

                    {/* Indicators */}
                    <div className="absolute bottom-6 left-8 md:left-auto md:right-12 flex gap-2">
                        {items.map((_, i) => (
                            <button
                                key={i}
                                onClick={() => setCurrentIndex(i)}
                                className={`h-1.5 rounded-full transition-all duration-500 ${i === currentIndex ? "w-8 bg-teal-500" : "w-1.5 bg-white/20 hover:bg-white/40"
                                    }`}
                                aria-label={`Go to slide ${i + 1}`}
                            />
                        ))}
                    </div>
                </>
            )}
        </div>
    );
}
