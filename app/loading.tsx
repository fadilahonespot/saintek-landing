import React from 'react';

export default function Loading() {
    return (
        <div className="fixed top-0 left-0 right-0 z-[9999] pointer-events-none">
            {/* Top Progress Bar */}
            <div className="h-1 w-full bg-teal-50/50 overflow-hidden">
                <div className="h-full bg-gradient-to-r from-teal-500 via-cyan-500 to-teal-500 animate-loading-bar origin-left shadow-[0_0_10px_rgba(20,184,166,0.5)]"></div>
            </div>

            {/* Optional: Subtle Overlay if the load is very slow */}
            <div className="absolute inset-0 h-screen w-screen bg-white/10 backdrop-blur-[2px] animate-pulse-subtle" />
        </div>
    );
}
