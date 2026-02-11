"use client";

import Image from "next/image";
import { useRef, useState, useEffect, useCallback } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export type TestimonialItem = {
  quote: string;
  name: string;
  program: string;
  photo?: string;
};

type Props = { items: TestimonialItem[] };

export function TestimonialSlider({ items }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(items.length > 1);

  const updateScrollState = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 8);
    setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 8);
  }, []);

  useEffect(() => {
    updateScrollState();
    const el = scrollRef.current;
    if (el) {
      const ro = new ResizeObserver(updateScrollState);
      ro.observe(el);
      return () => ro.disconnect();
    }
  }, [items.length, updateScrollState]);

  function scroll(direction: "left" | "right") {
    const el = scrollRef.current;
    if (!el) return;
    const step = el.clientWidth;
    el.scrollBy({ left: direction === "left" ? -step : step, behavior: "smooth" });
    setTimeout(updateScrollState, 350);
  }

  if (items.length === 0) return null;

  return (
    <div className="relative mt-8">
      <div
        ref={scrollRef}
        onScroll={updateScrollState}
        className="flex gap-4 overflow-x-auto overflow-y-hidden pb-2 scroll-smooth"
        style={{
          scrollSnapType: "x mandatory",
          WebkitOverflowScrolling: "touch",
        }}
      >
        {items.map((t, i) => (
          <article
            key={i}
            className="flex shrink-0 flex-row items-stretch gap-4 rounded-xl border border-slate-200 bg-slate-50/50 p-4 text-left w-[85vw] max-w-[340px] sm:w-[calc(50%-0.5rem)] sm:max-w-none lg:w-[calc(33.333%-0.67rem)]"
            style={{ scrollSnapAlign: "start" }}
          >
            <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-full border-2 border-teal-100 bg-slate-200 sm:h-16 sm:w-16">
              {t.photo ? (
                <Image
                  src={t.photo}
                  alt={t.name}
                  fill
                  className="object-cover"
                  sizes="(max-width: 640px) 56px, 64px"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-lg font-bold text-slate-400 sm:text-xl">
                  {t.name.charAt(0)}
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1 overflow-hidden">
              <p className="break-words text-sm font-serif text-slate-700 leading-relaxed">&ldquo;{t.quote}&rdquo;</p>
              <footer className="mt-2 shrink-0 text-sm font-medium text-slate-900">{t.name}</footer>
              <p className="text-xs text-slate-500">{t.program}</p>
            </div>
          </article>
        ))}
      </div>

      {items.length > 1 && (
        <div className="mt-5 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => scroll("left")}
            disabled={!canScrollLeft}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:bg-slate-50 hover:text-teal-600 disabled:pointer-events-none disabled:opacity-40"
            aria-label="Testimoni sebelumnya"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => scroll("right")}
            disabled={!canScrollRight}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:bg-slate-50 hover:text-teal-600 disabled:pointer-events-none disabled:opacity-40"
            aria-label="Testimoni berikutnya"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      )}
    </div>
  );
}
