'use client';

import { useState, useEffect } from 'react';
import { X, Loader2, User, Calendar, Award, Clock, ChevronDown, ChevronUp, CheckCircle2, XCircle } from 'lucide-react';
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
    const [questions, setQuestions] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [expandedId, setExpandedId] = useState<number | null>(null);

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
            setQuestions(res.questions || []);
        } catch (err: any) {
            showToast(err.message || 'Gagal memuat hasil kuis', 'error');
        } finally {
            setLoading(false);
        }
    }

    if (!isOpen) return null;

    const toggleExpand = (id: number) => {
        setExpandedId(expandedId === id ? null : id);
    };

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
                        <div className="flex flex-col gap-4">
                            {submissions.map((sub) => (
                                <div key={sub.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm transition-all overflow-hidden group">
                                    <div className="p-5 flex flex-col md:flex-row md:items-center gap-4 cursor-pointer hover:bg-slate-50/50 transition-colors" onClick={() => toggleExpand(sub.id)}>
                                        <div className="h-14 w-14 rounded-2xl bg-slate-900 flex items-center justify-center text-white flex-shrink-0 shadow-lg shadow-slate-200 overflow-hidden">
                                            {sub.mahasiswa?.foto?.url ? (
                                                <img
                                                    src={sub.mahasiswa.foto.url.startsWith('http') ? sub.mahasiswa.foto.url : `${strapiUrl}${sub.mahasiswa.foto.url}`}
                                                    alt={sub.mahasiswa?.nama || 'Foto'}
                                                    className="w-full h-full object-cover"
                                                    onError={(e) => {
                                                        (e.target as HTMLImageElement).style.display = 'none';
                                                        (e.target as HTMLElement).nextElementSibling?.classList.remove('hidden');
                                                    }}
                                                />
                                            ) : null}
                                            <User className={`h-7 w-7 ${sub.mahasiswa?.foto?.url ? 'hidden' : ''}`} />
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <h4 className="font-bold text-slate-900 leading-tight truncate">{sub.mahasiswa?.nama || 'Tanpa Nama'}</h4>
                                            <p className="text-xs text-slate-500 font-bold mt-0.5">{sub.mahasiswa?.nim || '-'}</p>
                                            <div className="flex flex-wrap items-center gap-3 mt-2">
                                                <span className="flex items-center gap-1 text-[10px] font-bold text-slate-400">
                                                    <Calendar className="h-3 w-3" />
                                                    {new Date(sub.finishedAt || sub.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}
                                                </span>
                                                <span className="flex items-center gap-1 text-[10px] font-bold text-slate-400">
                                                    <Clock className="h-3 w-3" />
                                                    {Math.floor((sub.timeSpent || 0) / 60)}m {(sub.timeSpent || 0) % 60}s
                                                </span>
                                                <span className="text-[10px] font-bold text-slate-400">
                                                    Percobaan #{sub.attemptNumber}
                                                </span>
                                                <span className={`px-2 py-0.5 rounded-lg text-[10px] font-bold ${sub.score >= 60 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                                                    {sub.score >= 60 ? 'LULUS' : 'GAGAL'}
                                                </span>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-6">
                                            <div className="text-right">
                                                <div className={`text-2xl font-black ${sub.score >= 80 ? 'text-emerald-600' : sub.score >= 60 ? 'text-amber-600' : 'text-rose-600'}`}>
                                                    {Math.round(sub.score)}
                                                </div>
                                                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">SKOR</div>
                                            </div>
                                            <div className="text-slate-300 group-hover:text-slate-500">
                                                {expandedId === sub.id ? <ChevronUp className="h-6 w-6" /> : <ChevronDown className="h-6 w-6" />}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Expanded Detail Jawaban */}
                                    {expandedId === sub.id && (
                                        <div className="border-t border-slate-100 bg-slate-50/50 p-5 md:p-6 animate-in slide-in-from-top-4 duration-300">
                                            <h5 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">Detail Jawaban Mahasiswa</h5>

                                            {sub.answers && Array.isArray(sub.answers) ? (
                                                <div className="space-y-4">
                                                    {sub.answers.map((ans: any, idx: number) => {
                                                        const qSource = questions?.find((q) => q.id === ans.questionId);
                                                        const options = qSource?.options || [];

                                                        const isCorrect = ans.isCorrect;
                                                        const noAnswer = ans.selectedOption === null || ans.selectedOption === -1;

                                                        const selectedText = noAnswer ? 'Tidak dijawab' : (options[ans.selectedOption] || `Opsi ${ans.selectedOption}`);
                                                        const correctText = options[ans.correctOption] || `Opsi ${ans.correctOption}`;

                                                        return (
                                                            <div key={idx} className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm relative overflow-hidden">
                                                                <div className={`absolute top-0 left-0 w-1.5 h-full ${isCorrect ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                                                                <div className="mb-3 pl-2 flex items-start justify-between gap-4">
                                                                    <p className="text-sm font-semibold text-slate-900 leading-relaxed">
                                                                        <span className="text-slate-400 mr-2">{idx + 1}.</span>
                                                                        {ans.question || qSource?.question || 'Pertanyaan tidak ditemukan'}
                                                                    </p>
                                                                    {isCorrect ? (
                                                                        <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />
                                                                    ) : (
                                                                        <XCircle className="h-5 w-5 text-rose-500 shrink-0 mt-0.5" />
                                                                    )}
                                                                </div>

                                                                <div className="pl-6 space-y-2">
                                                                    <div className={`flex items-start gap-2 p-2.5 rounded-xl text-sm font-medium ${isCorrect ? 'bg-emerald-50 text-emerald-800 border border-emerald-100' : 'bg-rose-50 text-rose-800 border border-rose-100'}`}>
                                                                        <span className="w-20 shrink-0 opacity-70 text-xs mt-0.5 uppercase tracking-wider font-bold">Jawaban:</span>
                                                                        <span>{selectedText}</span>
                                                                    </div>

                                                                    {!isCorrect && !noAnswer && (
                                                                        <div className="flex items-start gap-2 p-2.5 rounded-xl text-sm font-medium bg-emerald-50 text-emerald-800 border border-emerald-100 mt-2 opacity-80">
                                                                            <span className="w-20 shrink-0 opacity-70 text-xs mt-0.5 uppercase tracking-wider font-bold">Kunci:</span>
                                                                            <span>{correctText}</span>
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            ) : (
                                                <div className="text-center py-6">
                                                    <p className="text-sm text-slate-500 font-medium">Data jawaban detail tidak tersedia untuk percobaan ini.</p>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
