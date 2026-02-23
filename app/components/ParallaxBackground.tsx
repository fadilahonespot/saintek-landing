"use client";

import { useEffect, useState } from "react";

export function ParallaxBackground() {
    const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });

    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            // Get percentage of mouse position
            const x = (e.clientX / window.innerWidth - 0.5) * 2;
            const y = (e.clientY / window.innerHeight - 0.5) * 2;
            setMousePosition({ x, y });
        };

        window.addEventListener("mousemove", handleMouseMove);
        return () => window.removeEventListener("mousemove", handleMouseMove);
    }, []);

    return (
        <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
            {/* Primary Blob */}
            <div
                className="absolute top-1/4 -right-20 w-[600px] h-[600px] rounded-full bg-gradient-to-br from-teal-500/25 to-cyan-500/15 blur-[120px] transition-transform duration-700 ease-out"
                style={{
                    transform: `translate(${mousePosition.x * 30}px, ${mousePosition.y * 30}px)`,
                }}
            />

            {/* Secondary Blob */}
            <div
                className="absolute bottom-1/4 -left-20 w-[500px] h-[500px] rounded-full bg-gradient-to-tr from-cyan-500/20 to-teal-500/15 blur-[100px] transition-transform duration-1000 ease-out delay-75"
                style={{
                    transform: `translate(${mousePosition.x * -40}px, ${mousePosition.y * -40}px)`,
                }}
            />

            {/* Tertiary Accent */}
            <div
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[400px] rounded-full bg-gradient-to-r from-teal-900/10 to-transparent blur-[140px] transition-transform duration-500 ease-out"
                style={{
                    transform: `translate(${mousePosition.x * 15}px, ${mousePosition.y * 15}px)`,
                }}
            />
        </div>
    );
}
