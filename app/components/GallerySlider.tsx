"use client";

import Image from "next/image";
import { useRef, useState, useEffect, useCallback } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

type Props = {
  images: readonly string[] | ReadonlyArray<{ src: string; alt?: string }>;
};

export function GallerySlider({ images }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(images.length > 1);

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
  }, [images.length, updateScrollState]);

  function scroll(direction: "left" | "right") {
    const el = scrollRef.current;
    if (!el) return;
    const step = el.clientWidth;
    el.scrollBy({ left: direction === "left" ? -step : step, behavior: "smooth" });
    setTimeout(updateScrollState, 350);
  }

  if (images.length === 0) return null;

  const items = images.map((img) =>
    typeof img === "string" ? { src: img, alt: undefined } : img
  );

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
        {items.map((item, i) => (
          <div
            key={item.src}
            className="relative shrink-0 overflow-hidden rounded-xl bg-slate-200 shadow-md w-[85vw] max-w-[340px] sm:w-[calc(50%-0.5rem)] sm:max-w-none lg:w-[calc(33.333%-0.67rem)] aspect-[4/3]"
            style={{ scrollSnapAlign: "start" }}
          >
            <Image
              src={item.src}
              alt={item.alt ?? `Kegiatan kampus ${i + 1}`}
              fill
              className="object-cover transition hover:scale-105"
              sizes="(max-width: 640px) 85vw, (max-width: 1024px) 50vw, 33vw"
            />
          </div>
        ))}
      </div>

      {items.length > 1 && (
        <div className="mt-5 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => scroll("left")}
            disabled={!canScrollLeft}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:bg-slate-50 hover:text-teal-600 disabled:pointer-events-none disabled:opacity-40"
            aria-label="Galeri sebelumnya"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => scroll("right")}
            disabled={!canScrollRight}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:bg-slate-50 hover:text-teal-600 disabled:pointer-events-none disabled:opacity-40"
            aria-label="Galeri berikutnya"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      )}
    </div>
  );
}
