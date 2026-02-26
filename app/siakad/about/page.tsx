'use client';

import { Info, Mail, User, GraduationCap, Building2, Github, Globe, Code2, Database, ShieldCheck, Zap, Linkedin } from 'lucide-react';
import { Card, CardContent } from '../components/Card';

export default function AboutPage() {
    return (
        <div className="max-w-4xl mx-auto py-8 px-4">
            {/* Header Section */}
            <div className="mb-12 text-center">
                <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-teal-50 text-teal-600 mb-6 shadow-sm border border-teal-100">
                    <Info className="h-10 w-10" />
                </div>
                <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight">
                    Tentang <span className="text-teal-600">Aplikasi SIAKAD</span>
                </h1>
                <p className="text-lg text-slate-600 font-medium mt-3 max-w-2xl mx-auto">
                    Sistem Informasi Akademik Terpadu (SIAKAD) Universitas Saintek Muhammadiyah.
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {/* Main Content - Research Attribution */}
                <div className="md:col-span-2 space-y-6">
                    <Card className="overflow-hidden border-none shadow-premium bg-white">
                        <div className="h-2 bg-gradient-to-r from-teal-500 to-cyan-500" />
                        <CardContent className="p-8">
                            <h2 className="text-2xl font-bold text-slate-900 mb-6 flex items-center gap-2">
                                <Code2 className="h-6 w-6 text-teal-600" />
                                Informasi Proyek
                            </h2>
                            <p className="text-slate-700 leading-relaxed mb-8 text-lg">
                                Aplikasi ini dikembangkan sebagai bagian dari proyek penelitian skripsi yang berfokus pada pengembangan
                                <strong> Content Management System (CMS)</strong> yang dioptimalkan untuk kebutuhan institusi pendidikan tinggi,
                                khususnya <strong>Universitas Saintek Muhammadiyah</strong>.
                            </p>

                            <div className="space-y-4">
                                <div className="flex items-start gap-4 p-5 rounded-2xl bg-slate-50 border border-slate-100 transition-all hover:bg-white hover:shadow-md group">
                                    <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center shadow-sm text-teal-600 shrink-0 group-hover:scale-110 transition-transform">
                                        <User className="h-6 w-6" />
                                    </div>
                                    <div>
                                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Peneliti / Pengembang</p>
                                        <p className="text-slate-900 font-bold text-xl">Ahmad Fadilah</p>
                                    </div>
                                </div>

                                <div className="flex items-start gap-4 p-5 rounded-2xl bg-slate-50 border border-slate-100 transition-all hover:bg-white hover:shadow-md group">
                                    <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center shadow-sm text-teal-600 shrink-0 group-hover:scale-110 transition-transform">
                                        <GraduationCap className="h-6 w-6" />
                                    </div>
                                    <div>
                                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Nomor Induk Mahasiswa</p>
                                        <p className="text-slate-900 font-bold text-xl text-teal-700">20300039</p>
                                    </div>
                                </div>

                                <div className="flex items-start gap-4 p-5 rounded-2xl bg-slate-50 border border-slate-100 transition-all hover:bg-white hover:shadow-md group">
                                    <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center shadow-sm text-teal-600 shrink-0 group-hover:scale-110 transition-transform">
                                        <Building2 className="h-6 w-6" />
                                    </div>
                                    <div>
                                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Institusi</p>
                                        <p className="text-slate-900 font-bold text-xl">Universitas Saintek Muhammadiyah</p>
                                    </div>
                                </div>

                                <div className="flex items-start gap-4 p-5 rounded-2xl bg-slate-50 border border-slate-100 transition-all hover:bg-white hover:shadow-md group">
                                    <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center shadow-sm text-teal-600 shrink-0 group-hover:scale-110 transition-transform">
                                        <Mail className="h-6 w-6" />
                                    </div>
                                    <div>
                                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Email Kontak</p>
                                        <a href="mailto:ahmad.fadilah7@gmail.com" className="text-teal-600 font-extrabold text-xl hover:underline decoration-2 underline-offset-4">
                                            ahmad.fadilah7@gmail.com
                                        </a>
                                    </div>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Sidebar - Tech Stack / Links */}
                <div className="space-y-6">
                    <Card className="border-none shadow-premium bg-slate-900 text-white">
                        <CardContent className="p-6">
                            <h3 className="text-lg font-bold mb-6 flex items-center gap-2 text-teal-400">
                                <Zap className="h-5 w-5" />
                                Tech Stack Detail
                            </h3>
                            <div className="space-y-4">
                                <div className="flex justify-between items-center text-sm border-b border-slate-800 pb-2">
                                    <span className="text-slate-400">Frontend</span>
                                    <span className="font-bold text-teal-500">Next.js 16.1.6</span>
                                </div>
                                <div className="flex justify-between items-center text-sm border-b border-slate-800 pb-2">
                                    <span className="text-slate-400">Backend</span>
                                    <span className="font-bold text-teal-500">Strapi v5.34.0</span>
                                </div>
                                <div className="flex justify-between items-center text-sm border-b border-slate-800 pb-2">
                                    <span className="text-slate-400">UI Library</span>
                                    <span className="font-bold text-teal-500">React 19.2.3</span>
                                </div>
                                <div className="flex justify-between items-center text-sm">
                                    <span className="text-slate-400">Database</span>
                                    <span className="font-bold text-teal-500">PostgreSQL</span>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="border-none shadow-premium bg-white">
                        <CardContent className="p-6">
                            <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
                                <ShieldCheck className="h-5 w-5 text-teal-600" />
                                Sinergi Akademik
                            </h3>
                            <p className="text-sm text-slate-600 leading-relaxed mb-6">
                                Proyek ini menjembatani teknologi modern dan administrasi kampus untuk menciptakan ekosistem digital yang efisien.
                            </p>
                            <div className="grid grid-cols-2 gap-3">
                                <a
                                    href="https://github.com/fadilahonespot/skripsi"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center justify-center gap-2 py-2 px-4 rounded-xl bg-slate-900 text-white text-sm font-bold hover:bg-slate-800 transition-colors text-center"
                                >
                                    <Github className="h-4 w-4" />
                                    Source
                                </a>
                                <a
                                    href="https://ahmadfadilah.com"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center justify-center gap-2 py-2 px-4 rounded-xl bg-teal-50 text-teal-700 text-sm font-bold hover:bg-teal-100 transition-colors text-center"
                                >
                                    <Globe className="h-4 w-4" />
                                    Website
                                </a>
                                <a
                                    href="https://www.linkedin.com/in/ahmadfadilah65/"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="col-span-2 flex items-center justify-center gap-2 py-2 px-4 rounded-xl bg-[#0077B5] text-white text-sm font-bold hover:opacity-90 transition-opacity text-center"
                                >
                                    <Linkedin className="h-4 w-4" />
                                    LinkedIn Profile
                                </a>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>

            {/* Footer Branding */}
            <div className="mt-16 text-center border-t border-slate-200 pt-8">
                <p className="text-slate-500 text-sm font-bold">
                    &copy; {new Date().getFullYear()} Ahmad Fadilah. All Rights Reserved.
                </p>
                <p className="text-slate-400 text-xs mt-1">
                    Powered by Next.js & Strapi CMS for Universitas Saintek Muhammadiyah.
                </p>
            </div>
        </div>
    );
}
