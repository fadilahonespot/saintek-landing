'use client';

import React from 'react';
import { MapPin, Phone, Mail, Clock, ArrowRight } from 'lucide-react';
import { SocialIcon } from '@/app/components/template/SocialIcon';

interface ContactProps {
    data: {
        title?: string;
        address?: string;
        phone?: string;
        email?: string;
        hours?: string;
        mapEmbedUrl?: string;
        showSocials?: boolean;
    };
    globalData: any;
}

export default function Contact({ data, globalData }: ContactProps) {
    const campus = globalData;
    const title = data.title || campus?.contact?.title || 'Hubungi Kami';
    const address = data.address || campus?.contact?.address;
    const phone = data.phone || campus?.contact?.phone;
    const email = data.email || campus?.contact?.email;
    const hours = data.hours || campus?.contact?.hours;
    const mapEmbedUrl = data.mapEmbedUrl || campus?.mapEmbedUrl || campus?.contact?.mapEmbedUrl;
    const socials = campus?.contact?.social || [];

    if (!address && !campus?.contact) return null;

    return (
        <section id="kontak" className="relative py-16 sm:py-28 overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900" />
            <div className="absolute top-0 left-1/3 w-[500px] h-[500px] bg-teal-500/10 rounded-full blur-[120px]" aria-hidden />

            <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
                <div className="text-center mb-10 sm:mb-12">
                    <span className="inline-block px-4 py-1.5 rounded-full bg-teal-500/20 text-teal-300 text-sm font-semibold mb-4">
                        Kontak
                    </span>
                    <h2 className="text-2xl font-bold text-white sm:text-4xl tracking-tight">
                        {title}
                    </h2>
                </div>

                <div className="grid gap-8 lg:grid-cols-2">
                    {/* Contact info */}
                    <div className="bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 p-8">
                        <h3 className="text-xl font-semibold text-white mb-6">Informasi Kontak</h3>

                        <div className="space-y-5">
                            {address && (
                                <div className="flex items-start gap-4">
                                    <div className="h-12 w-12 rounded-xl bg-teal-500/20 flex items-center justify-center shrink-0">
                                        <MapPin className="h-6 w-6 text-teal-400" />
                                    </div>
                                    <div>
                                        <p className="text-sm font-medium text-slate-400">Alamat</p>
                                        <p className="mt-1 text-white">{address}</p>
                                    </div>
                                </div>
                            )}

                            {phone && (
                                <div className="flex items-start gap-4">
                                    <div className="h-12 w-12 rounded-xl bg-teal-500/20 flex items-center justify-center shrink-0">
                                        <Phone className="h-6 w-6 text-teal-400" />
                                    </div>
                                    <div>
                                        <p className="text-sm font-medium text-slate-400">Telepon</p>
                                        <p className="mt-1 text-white">{phone}</p>
                                    </div>
                                </div>
                            )}

                            {email && (
                                <div className="flex items-start gap-4">
                                    <div className="h-12 w-12 rounded-xl bg-teal-500/20 flex items-center justify-center shrink-0">
                                        <Mail className="h-6 w-6 text-teal-400" />
                                    </div>
                                    <div>
                                        <p className="text-sm font-medium text-slate-400">Email</p>
                                        <a href={`mailto:${email}`} className="mt-1 text-teal-400 hover:text-teal-300 transition-colors">
                                            {email}
                                        </a>
                                    </div>
                                </div>
                            )}

                            {hours && (
                                <div className="flex items-start gap-4">
                                    <div className="h-12 w-12 rounded-xl bg-teal-500/20 flex items-center justify-center shrink-0">
                                        <Clock className="h-6 w-6 text-teal-400" />
                                    </div>
                                    <div>
                                        <p className="text-sm font-medium text-slate-400">Jam Operasional</p>
                                        <p className="mt-1 text-white">{hours}</p>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Social links */}
                        {socials.length > 0 && data.showSocials !== false && (
                            <div className="mt-8 pt-6 border-t border-white/10">
                                <p className="text-sm font-medium text-slate-400 mb-4">Ikuti Kami</p>
                                <div className="flex gap-3">
                                    {socials.map((s: any) => (
                                        <a
                                            key={s.name}
                                            href={s.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-slate-300 transition-all hover:bg-teal-500 hover:text-white"
                                            aria-label={s.name}
                                        >
                                            <SocialIcon name={s.icon} className="h-5 w-5" />
                                        </a>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Map */}
                    <div>
                        {mapEmbedUrl ? (
                            <div className="h-full">
                                <div className="relative h-full min-h-[350px] overflow-hidden rounded-2xl border border-white/10">
                                    <iframe
                                        src={mapEmbedUrl}
                                        title="Peta lokasi kampus"
                                        className="h-full w-full"
                                        loading="lazy"
                                        allowFullScreen
                                    />
                                </div>
                            </div>
                        ) : campus?.contact?.mapUrl ? (
                            <div className="h-full min-h-[350px] rounded-2xl border border-white/10 bg-white/5 flex flex-col items-center justify-center">
                                <MapPin className="h-12 w-12 text-slate-500" />
                                <a
                                    href={campus.contact.mapUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="mt-4 text-teal-400 hover:text-teal-300 transition-colors"
                                >
                                    Lihat di Google Maps →
                                </a>
                            </div>
                        ) : null}
                    </div>
                </div>
            </div>
        </section>
    );
}
