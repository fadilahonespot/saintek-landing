"use client";

import Image from "next/image";
import { useRef, useState, useEffect, useCallback } from "react";
import { ChevronLeft, ChevronRight, Building } from "lucide-react";

export type FacilityItem = {
    title: string;
    description: string;
    image?: string;
};

type Props = { items: FacilityItem[] };

export function FacilitySlider({ items }: Props) {
    const scrollRef = useRef<HTMLDivElement>(null);
    const [canScrollLeft, setCanScrollLeft] = useState(false);
    const [canScrollRight, setCanScrollRight] = useState(false);

    const updateScrollState = useCallback(() => {
        const el = scrollRef.current;
        if (!el) return;
        setCanScrollLeft(el.scrollLeft > 10);
        setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 10);
    }, []);

    useEffect(() => {
        updateScrollState();
        const timer = setTimeout(updateScrollState, 500);
        window.addEventListener("resize", updateScrollState);
        return () => {
            window.removeEventListener("resize", updateScrollState);
            clearTimeout(timer);
        };
    }, [items.length, updateScrollState]);

    function scroll(direction: "left" | "right") {
        const el = scrollRef.current;
        if (!el) return;
        const scrollAmount = el.clientWidth * 0.8;
        el.scrollBy({ left: direction === "left" ? -scrollAmount : scrollAmount, behavior: "smooth" });
        setTimeout(updateScrollState, 400);
    }

    if (items.length === 0) return null;

    return (
        <div className="relative group/slider">
            <div
                ref={scrollRef}
                onScroll={updateScrollState}
                className="flex gap-6 overflow-x-auto overflow-y-hidden pb-8 no-scrollbar scroll-smooth pt-2 -mx-4 px-4 sm:mx-0 sm:px-0"
                style={{
                    scrollSnapType: "x mandatory",
                    WebkitOverflowScrolling: "touch",
                }}
            >
                {items.map((f, i) => (
                    <div
                        key={i}
                        className="shrink-0 w-[260px] sm:w-[320px] scroll-mt-2"
                        style={{ scrollSnapAlign: "start" }}
                    >
                        <div className="group/card flex flex-col h-full rounded-[2rem] bg-white border border-slate-100 shadow-sm transition-all duration-300 hover:shadow-2xl hover:shadow-teal-500/10 hover:-translate-y-2 overflow-hidden">
                            {/* Image Container */}
                            <div className="relative h-44 sm:h-52 w-full overflow-hidden bg-slate-100">
                                {f.image ? (
                                    <Image
                                        src={f.image}
                                        alt={f.title}
                                        fill
                                        className="object-cover transition-transform duration-700 group-hover/card:scale-110"
                                    />
                                ) : (
                                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100">
                                        <Building className="h-12 w-12 text-slate-200" />
                                    </div>
                                )}
                                {/* Decorative Gradient */}
                                <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover/card:opacity-100 transition-opacity duration-300" />
                            </div>

                            {/* Content */}
                            <div className="p-6">
                                <h3 className="text-lg font-bold text-slate-900 mb-2 leading-tight group-hover/card:text-teal-600 transition-colors">
                                    {f.title}
                                </h3>
                                <p className="text-sm text-slate-500 leading-relaxed line-clamp-3 italic">
                                    {f.description}
                                </p>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {(canScrollLeft || canScrollRight) && (
                <>
                    <button
                        type="button"
                        onClick={() => scroll("left")}
                        disabled={!canScrollLeft}
                        className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-4 flex h-12 w-12 items-center justify-center rounded-full bg-white text-slate-900 shadow-xl border border-slate-100 transition-all hover:bg-teal-600 hover:text-white disabled:pointer-events-none disabled:opacity-0 z-10 lg:translate-x-0"
                        aria-label="Fasilitas sebelumnya"
                    >
                        <ChevronLeft className="h-6 w-6" />
                    </button>
                    <button
                        type="button"
                        onClick={() => scroll("right")}
                        disabled={!canScrollRight}
                        className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-4 flex h-12 w-12 items-center justify-center rounded-full bg-white text-slate-900 shadow-xl border border-slate-100 transition-all hover:bg-teal-600 hover:text-white disabled:pointer-events-none disabled:opacity-0 z-10 lg:translate-x-0"
                        aria-label="Fasilitas berikutnya"
                    >
                        <ChevronRight className="h-6 w-6" />
                    </button>

                    {/* Scroll Progress Dots */}
                    <div className="flex justify-center gap-1.5 mt-2">
                        {items.map((_, i) => (
                            <div
                                key={i}
                                className={`h-1.5 rounded-full transition-all duration-300 ${i === 0 && !canScrollLeft ? 'w-4 bg-teal-500' : 'w-1.5 bg-slate-200'
                                    }`}
                            />
                        ))}
                    </div>
                </>
            )}
        </div>
    );
}
