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
            className="flex shrink-0 flex-col items-start gap-6 rounded-3xl border border-slate-100 bg-white p-8 text-left w-[85vw] max-w-[380px] sm:w-[calc(50%-0.5rem)] sm:max-w-none lg:w-[calc(33.333%-0.67rem)] shadow-sm hover:shadow-xl hover:shadow-teal-500/5 transition-all duration-300 group relative"
            style={{ scrollSnapAlign: "start" }}
          >
            {/* Background Quote Icon */}
            <div className="absolute top-6 right-8 opacity-5 group-hover:opacity-10 transition-opacity">
              <svg width="48" height="38" viewBox="0 0 48 38" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M12.915 37.05C8.835 37.05 5.51 35.69 2.94 32.97C0.369998 30.25 -0.19 26.61 1.26 22.05L6.645 6.45C7.275 4.77 8.355 3.3 9.885 2.04C11.415 0.779998 13.065 0.15 14.835 0.15H17.265C17.745 0.15 18.06 0.285 18.21 0.555L19.29 2.175C19.44 2.445 19.38 2.67 19.11 2.85L15.465 5.145C13.845 6.135 12.585 7.17 11.685 8.25C10.785 9.33 10.335 10.59 10.335 12.03C10.335 12.57 10.425 13.02 10.605 13.38C10.785 13.74 11.085 13.92 11.505 13.92H16.365C17.805 13.92 18.99 14.385 19.92 15.315C20.85 16.245 21.315 17.43 21.315 18.87V32.01C21.315 33.45 20.85 34.65 19.92 35.61C18.99 36.57 17.805 37.05 16.365 37.05H12.915ZM39.105 37.05C35.025 37.05 31.7 35.69 29.13 32.97C26.56 30.25 26 26.61 27.45 22.05L32.835 6.45C33.465 4.77 34.545 3.3 36.075 2.04C37.605 0.779998 39.255 0.15 41.025 0.15H43.455C43.935 0.15 44.25 0.285 44.4 0.555L45.48 2.175C45.63 2.445 45.57 2.67 45.3 2.85L41.655 5.145C40.035 6.135 38.775 7.17 37.875 8.25C36.975 9.33 36.525 10.59 36.525 12.03C36.525 12.57 36.615 13.02 36.795 13.38C36.975 13.74 37.275 13.92 37.695 13.92H42.555C43.995 13.92 45.18 14.385 46.11 15.315C47.04 16.245 47.505 17.43 47.505 18.87V32.01C47.505 33.45 47.04 34.65 46.11 35.61C45.18 36.57 43.995 37.05 42.555 37.05H39.105Z" fill="currentColor" />
              </svg>
            </div>

            <p className="text-base text-slate-600 leading-relaxed italic relative z-10 flex-1">
              &ldquo;{t.quote}&rdquo;
            </p>

            <div className="flex items-center gap-4 pt-4 border-t border-slate-50 w-full relative z-10">
              <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl bg-slate-100 ring-2 ring-teal-50 group-hover:ring-teal-200 transition-all">
                {t.photo ? (
                  <Image
                    src={t.photo}
                    alt={t.name}
                    fill
                    className="object-cover"
                    sizes="56px"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-teal-50 font-bold text-teal-600">
                    {t.name.charAt(0)}
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h4 className="font-bold text-slate-900 truncate">{t.name}</h4>
                <p className="text-xs font-semibold text-teal-600">{t.program}</p>
                <p className="text-[10px] text-slate-400 mt-0.5">Alumni SAINTEK</p>
              </div>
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
