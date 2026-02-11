"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowRight, X } from "lucide-react";

interface FloatingPMBButtonProps {
  ctaUrl: string;
  ctaText?: string;
}

export function FloatingPMBButton({ ctaUrl, ctaText = "Daftar PMB" }: FloatingPMBButtonProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);

  useEffect(() => {
    // Show button after scrolling 500px
    const handleScroll = () => {
      const scrollY = window.scrollY;
      setIsVisible(scrollY > 500);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  if (isDismissed || !isVisible) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 z-50 sm:hidden animate-in slide-in-from-bottom-4 duration-300">
      <div className="relative flex items-center gap-2 rounded-2xl bg-gradient-to-r from-teal-600 to-cyan-600 p-1 shadow-lg shadow-teal-500/30">
        <a
          href={ctaUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-bold text-teal-700 transition-colors hover:bg-teal-50"
        >
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-teal-400 opacity-75"></span>
            <span className="relative inline-flex h-2 w-2 rounded-full bg-teal-500"></span>
          </span>
          {ctaText}
          <ArrowRight className="h-4 w-4" />
        </a>
        <button
          onClick={() => setIsDismissed(true)}
          className="flex h-10 w-10 items-center justify-center rounded-xl text-white/80 transition-colors hover:bg-white/10 hover:text-white"
          aria-label="Tutup"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
