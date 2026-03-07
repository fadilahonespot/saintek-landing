"use client";

import { MessageCircle } from "lucide-react";
import { AnimatedSection } from "../AnimatedSection";
import { TestimonialSlider } from "../TestimonialSlider";

export default function Testimonials({ data, globalData }: { data: any, globalData: any }) {
    // Support both flattened and non-flattened Strapi response structures
    const d = (data as any).attributes || data;

    const items = d.items || globalData?.testimonials?.items || [];
    const limit = d.limit || 10;
    const filteredItems = items.slice(0, limit);

    if (filteredItems.length === 0) return null;

    return (
        <AnimatedSection>
            <section id="testimoni" className="border-b border-slate-200 bg-teal-50/30 py-16 sm:py-20">
                <div className="mx-auto max-w-6xl px-4 sm:px-6">
                    <h2 className="flex items-center gap-2 font-serif text-2xl font-bold text-slate-900 sm:text-3xl">
                        <MessageCircle className="h-7 w-7 shrink-0 text-teal-600" />
                        {d.title || globalData?.testimonials?.title || "Testimoni Alumni"}
                    </h2>
                    <p className="mt-2 text-base text-slate-600">
                        {d.subtitle || globalData?.testimonials?.subtitle || "Kata mereka tentang USM"}
                    </p>
                    <TestimonialSlider
                        items={filteredItems.map((t: any) => ({
                            quote: t.quote,
                            name: t.name,
                            program: t.program,
                            photo: t.photo,
                        }))}
                    />
                </div>
            </section>
        </AnimatedSection>
    );
}
