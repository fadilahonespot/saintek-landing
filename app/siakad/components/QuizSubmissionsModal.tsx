'use client';

import { useState, useEffect } from 'react';
import { X, Loader2, User, Calendar, Award, Clock } from 'lucide-react';
import { getQuizSubmissions } from '../lib/api';
import { showToast } from './Toast';

type QuizSubmissionsModalProps = {
    isOpen: boolean;
    onClose: () => void;
    materiAjar: { id: number; documentId: string; judul: string };
    dosenId: number;
    token: string;
    strapiUrl: string;
};

export default function QuizSubmissionsModal({
    isOpen,
    onClose,
    materiAjar,
    dosenId,
    token,
    strapiUrl,
}: QuizSubmissionsModalProps) {
    const [submissions, setSubmissions] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (isOpen && materiAjar && token) {
            loadSubmissions();
        }
    }, [isOpen, materiAjar?.id, token]);

    async function loadSubmissions() {
        setLoading(true);
        try {
            const res = await getQuizSubmissions(String(dosenId), String(materiAjar.id), token);
            setSubmissions(res.data || []);
        } catch (err: any) {
            showToast(err.message || 'Gagal memuat hasil kuis', 'error');
        } finally {
            setLoading(false);
        }
    }

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
            <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden transition-all">
                {/* Header */}
                <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-white sticky top-0 z-10">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-rose-500 text-white rounded-2xl shadow-lg shadow-rose-200">
                            <Award className="h-6 w-6" />
                        </div>
                        <div>
                            <h2 className="text-xl font-black text-slate-900 uppercase tracking-tight">Hasil Kuis Mahasiswa</h2>
                            <p className="text-sm text-slate-500 font-medium line-clamp-1">{materiAjar.judul}</p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2.5 rounded-2xl bg-slate-50 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-all outline-none"
                    >
                        <X className="h-6 w-6" />
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto bg-slate-50/50 p-8">
                    {loading ? (
                        <div className="flex flex-col items-center justify-center py-20 grayscale opacity-50">
                            <Loader2 className="h-10 w-10 animate-spin text-rose-600 mb-4" />
                            <p className="text-slate-500 font-bold animate-pulse">Memuat hasil kuis...</p>
                        </div>
                    ) : submissions.length === 0 ? (
                        <div className="text-center py-20 bg-white rounded-3xl border border-slate-100 shadow-sm">
                            <div className="bg-slate-50 h-20 w-20 rounded-full flex items-center justify-center mx-auto mb-6">
                                <Award className="h-10 w-10 text-slate-300" />
                            </div>
                            <h3 className="text-lg font-bold text-slate-900 mb-2">Belum ada yang mengerjakan</h3>
                            <p className="text-slate-500 max-w-xs mx-auto text-sm leading-relaxed font-medium">
                                Mahasiswa di kelas ini belum ada yang menyelesaikan kuis untuk materi ini.
                            </p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {submissions.map((sub) => (
                                <div key={sub.id} className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm hover:shadow-md transition-all group">
                                    <div className="flex items-center gap-4">
                                        <div className="h-14 w-14 rounded-2xl bg-slate-900 flex items-center justify-center text-white flex-shrink-0 shadow-lg shadow-slate-200 overflow-hidden">
                                            {sub.mahasiswa?.foto?.url ? (
                                                <img
                                                    src={`${strapiUrl}${sub.mahasiswa.foto.url}`}
                                                    alt={sub.mahasiswa?.nama}
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                <User className="h-7 w-7" />
                                            )}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <h4 className="font-bold text-slate-900 leading-tight truncate">{sub.mahasiswa?.nama || 'Tanpa Nama'}</h4>
                                            <p className="text-xs text-slate-500 font-bold mt-0.5">{sub.mahasiswa?.nim || '-'}</p>
                                            <div className="flex items-center gap-3 mt-2">
                                                <span className="flex items-center gap-1 text-[10px] font-bold text-slate-400">
                                                    <Calendar className="h-3 w-3" />
                                                    {new Date(sub.finishedAt || sub.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}
                                                </span>
                                                <span className="flex items-center gap-1 text-[10px] font-bold text-slate-400">
                                                    <Clock className="h-3 w-3" />
                                                    {Math.floor((sub.timeSpent || 0) / 60)}m {(sub.timeSpent || 0) % 60}s
                                                </span>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <div className={`text-2xl font-black ${sub.score >= 80 ? 'text-emerald-600' : sub.score >= 60 ? 'text-amber-600' : 'text-rose-600'}`}>
                                                {Math.round(sub.score)}
                                            </div>
                                            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">SKOR</div>
                                        </div>
                                    </div>
                                    <div className="mt-4 pt-4 border-t border-slate-50 flex items-center justify-between">
                                        <span className="text-[10px] font-bold text-slate-400">Percobaan #{sub.attemptNumber}</span>
                                        <span className={`px-2 py-0.5 rounded-lg text-[10px] font-bold ${sub.score >= 60 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                                            {sub.score >= 60 ? 'LULUS' : 'GAGAL'}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
