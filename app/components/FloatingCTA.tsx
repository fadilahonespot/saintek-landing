"use client";

import { MessageCircle } from "lucide-react";

interface FloatingCTAProps {
    whatsappNumber?: string;
}

export function FloatingCTA({ whatsappNumber = "628123456789" }: FloatingCTAProps) {
    // Sanitize phone number: remove non-numeric characters
    const sanitizedPhone = whatsappNumber.replace(/\D/g, "");
    const whatsappUrl = `https://wa.me/${sanitizedPhone}?text=${encodeURIComponent("Halo USM, saya ingin bertanya mengenai pendaftaran mahasiswa baru.")}`;

    return (
        <div className="fixed bottom-24 right-6 z-40 sm:bottom-6 flex flex-col items-end gap-3 pointer-events-none">
            {/* Label Tooltip */}
            <div className="bg-white px-4 py-2 rounded-xl shadow-xl border border-slate-100 text-sm font-bold text-slate-700 opacity-0 translate-y-2 transition-all duration-300 pointer-events-auto group-hover:opacity-100 group-hover:translate-y-0 hidden sm:block">
                Tanya USM via WhatsApp
            </div>

            {/* WhatsApp Button */}
            <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group pointer-events-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-2xl shadow-green-500/30 transition-all duration-300 hover:scale-110 hover:-rotate-6 active:scale-95"
                aria-label="Chat via WhatsApp"
            >
                <MessageCircle className="h-7 w-7 fill-white" />

                {/* Ring Animation */}
                <span className="absolute inset-0 rounded-full bg-[#25D366] animate-ping opacity-20" />
            </a>
        </div>
    );
}
