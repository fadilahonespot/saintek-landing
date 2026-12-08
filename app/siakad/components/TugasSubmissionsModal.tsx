'use client';

import { useState, useEffect } from 'react';
import { X, Loader2, Link2, FileText, Send, CheckCircle, User, Calendar, ExternalLink, Download, Clock } from 'lucide-react';
import { getTugasSubmissions, gradeTugasSubmission, getStrapiMediaUrl } from '../lib/api';
import { showToast } from './Toast';
import { downloadFile } from '../utils/download';

type TugasSubmissionsModalProps = {
    isOpen: boolean;
    onClose: () => void;
    materiAjar: { id: number; documentId: string; judul: string; deadline?: string };
    dosenId: number;
    token: string;
    strapiUrl: string;
};

export default function TugasSubmissionsModal({
    isOpen,
    onClose,
    materiAjar,
    dosenId,
    token,
    strapiUrl,
}: TugasSubmissionsModalProps) {
    const [submissions, setSubmissions] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [gradingId, setGradingId] = useState<string | null>(null);
    const [gradeForm, setGradeForm] = useState({ nilai: '', umpanBalik: '' });
    const [submittingGrade, setSubmittingGrade] = useState(false);

    useEffect(() => {
        if (isOpen && materiAjar && token) {
            loadSubmissions();
        }
    }, [isOpen, materiAjar?.documentId, token]);

    async function loadSubmissions() {
        setLoading(true);
        try {
            const res = await getTugasSubmissions(String(dosenId), materiAjar.documentId, token);
            setSubmissions(res.data || []);
        } catch (err: any) {
            showToast(err.message || 'Gagal memuat daftar pengumpulan', 'error');
        } finally {
            setLoading(false);
        }
    }

    function handleStartGrade(sub: any) {
        setGradingId(sub.documentId || sub.id);
        setGradeForm({
            nilai: sub.nilai != null ? String(sub.nilai) : '',
            umpanBalik: sub.umpanBalik || '',
        });
    }

    async function handleSaveGrade(e: React.FormEvent) {
        e.preventDefault();
        if (!gradingId) return;

        if (!gradeForm.nilai || isNaN(Number(gradeForm.nilai))) {
            showToast('Harap isi nilai dengan angka valid (0-100)', 'error');
            return;
        }

        setSubmittingGrade(true);
        try {
            await gradeTugasSubmission(String(dosenId), gradingId, token, {
                nilai: Number(gradeForm.nilai),
                umpanBalik: gradeForm.umpanBalik.trim() || undefined,
            });
            showToast('Penilaian berhasil disimpan', 'success');
            setGradingId(null);
            loadSubmissions();
        } catch (err: any) {
            showToast(err.message || 'Gagal menyimpan penilaian', 'error');
        } finally {
            setSubmittingGrade(false);
        }
    }

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
            <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden transition-all">
                {/* Header */}
                <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-white sticky top-0 z-10">
                    <div>
                        <h2 className="text-xl font-black text-slate-900 uppercase tracking-tight">Daftar Pengumpulan</h2>
                        <p className="text-sm text-slate-500 font-medium">{materiAjar.judul}</p>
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
                            <Loader2 className="h-10 w-10 animate-spin text-teal-600 mb-4" />
                            <p className="text-slate-500 font-bold animate-pulse">Memuat data pengumpulan...</p>
                        </div>
                    ) : submissions.length === 0 ? (
                        <div className="text-center py-20 bg-white rounded-3xl border border-slate-100 shadow-sm">
                            <div className="bg-slate-50 h-20 w-20 rounded-full flex items-center justify-center mx-auto mb-6">
                                <FileText className="h-10 w-10 text-slate-300" />
                            </div>
                            <h3 className="text-lg font-bold text-slate-900 mb-2">Belum ada pengumpulan</h3>
                            <p className="text-slate-500 max-w-xs mx-auto text-sm leading-relaxed font-medium">
                                Mahasiswa di kelas ini belum ada yang mengumpulkan tugas untuk materi ini.
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-6">
                            {submissions.map((sub) => {
                                const isLate = materiAjar.deadline && new Date(sub.tanggalSubmit) > new Date(materiAjar.deadline);
                                const isSelected = gradingId === (sub.documentId || sub.id);

                                return (
                                    <div key={sub.id} className={`group bg-white rounded-3xl border transition-all duration-300 ${isSelected ? 'ring-4 ring-teal-500/10 border-teal-500 shadow-xl' : 'border-slate-100 hover:shadow-lg shadow-sm hover:border-slate-200'}`}>
                                        <div className="p-6">
                                            <div className="flex flex-wrap items-start justify-between gap-6">
                                                <div className="flex items-center gap-4 min-w-0">
                                                    <div className="h-14 w-14 rounded-2xl bg-slate-900 flex items-center justify-center text-white flex-shrink-0 shadow-lg shadow-slate-200 overflow-hidden">
                                                        {sub.mahasiswa?.foto?.url ? (
                                                            <img
                                                                src={sub.mahasiswa.foto.url.startsWith('http') ? sub.mahasiswa.foto.url : `${strapiUrl}${sub.mahasiswa.foto.url}`}
                                                                alt={sub.mahasiswa?.nama || 'Foto Mahasiswa'}
                                                                className="w-full h-full object-cover"
                                                                onError={(e) => {
                                                                    (e.target as HTMLImageElement).style.display = 'none';
                                                                    (e.target as HTMLElement).nextElementSibling?.classList.remove('hidden');
                                                                }}
                                                            />
                                                        ) : null}
                                                        <User className={`h-7 w-7 ${sub.mahasiswa?.foto?.url ? 'hidden' : ''}`} />
                                                    </div>
                                                    <div className="min-w-0">
                                                        <h4 className="font-black text-slate-900 text-lg leading-tight truncate">{sub.mahasiswa?.nama || 'Tanpa Nama'}</h4>
                                                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1">
                                                            <span className="text-sm text-slate-500 font-bold tracking-tight uppercase">{sub.mahasiswa?.nim || 'No NIM'}</span>
                                                            <span className="flex items-center gap-1.5 text-xs font-bold text-slate-400 bg-slate-50 px-2 py-0.5 rounded-lg border border-slate-100">
                                                                <Calendar className="h-3 w-3" />
                                                                {new Date(sub.tanggalSubmit).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                                                            </span>
                                                            {isLate && (
                                                                <span className="text-[10px] font-black uppercase tracking-tighter bg-rose-50 text-rose-600 px-2 py-0.5 rounded-lg border border-rose-100 animate-pulse">
                                                                    Terlambat
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="flex flex-col items-end gap-2">
                                                    <div className="flex items-center gap-3">
                                                        {sub.nilai != null && (
                                                            <div className="flex flex-col items-end">
                                                                <span className="text-[10px] uppercase font-black text-emerald-600 tracking-wider">Nilai</span>
                                                                <span className="text-3xl font-black text-slate-900 leading-none">{sub.nilai}</span>
                                                            </div>
                                                        )}
                                                        <button
                                                            onClick={() => handleStartGrade(sub)}
                                                            className={`px-6 py-2.5 rounded-2xl font-black text-sm uppercase tracking-wider transition-all shadow-md ${isSelected ? 'bg-slate-200 text-slate-500' : 'bg-slate-900 text-white hover:bg-slate-800 hover:shadow-lg'}`}
                                                            disabled={isSelected}
                                                        >
                                                            {sub.nilai != null ? 'Edit Nilai' : 'Beri Nilai'}
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Catatan & Link */}
                                            <div className="mt-6 pt-6 border-t border-slate-50 grid grid-cols-1 md:grid-cols-2 gap-6">
                                                <div className="space-y-4">
                                                    {sub.catatan && (
                                                        <div>
                                                            <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest block mb-1">Catatan Mahasiswa</span>
                                                            <p className="text-sm text-slate-700 font-medium italic leading-relaxed">"{sub.catatan}"</p>
                                                        </div>
                                                    )}
                                                    <div className="flex flex-wrap gap-2">
                                                        {sub.link && (
                                                            <a href={sub.link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-teal-50 text-teal-700 text-xs font-bold hover:bg-teal-100 transition-colors border border-teal-100">
                                                                <Link2 className="h-3.5 w-3.5" /> Buka Link Tugas
                                                            </a>
                                                        )}
                                                        {sub.file && (
                                                            <a href={getStrapiMediaUrl(sub.file.url)} target="_blank" rel="noopener noreferrer" onClick={(e) => { e.preventDefault(); downloadFile(getStrapiMediaUrl(sub.file.url), sub.file.name); }} className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-sky-50 text-sky-700 text-xs font-bold hover:bg-sky-100 transition-colors border border-sky-100">
                                                                <Download className="h-3.5 w-3.5" /> Unduh File Tugas
                                                            </a>
                                                        )}
                                                    </div>
                                                </div>

                                                {/* Umpan Balik */}
                                                {sub.umpanBalik && !isSelected && (
                                                    <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100/50">
                                                        <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest block mb-1">Feedback Dosen</span>
                                                        <p className="text-xs text-slate-600 font-medium leading-relaxed">{sub.umpanBalik}</p>
                                                    </div>
                                                )}
                                            </div>

                                            {/* Grading Form Form */}
                                            {isSelected && (
                                                <div className="mt-6 pt-6 border-t-2 border-slate-50 animate-in fade-in slide-in-from-top-4 duration-300">
                                                    <form onSubmit={handleSaveGrade} className="bg-slate-50 rounded-3xl p-6 border border-teal-200">
                                                        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                                                            <div className="md:col-span-1">
                                                                <label className="block text-xs font-black text-slate-500 uppercase mb-2 tracking-widest">Input Nilai</label>
                                                                <input
                                                                    type="number"
                                                                    min="0"
                                                                    max="100"
                                                                    autoFocus
                                                                    value={gradeForm.nilai}
                                                                    onChange={(e) => setGradeForm(f => ({ ...f, nilai: e.target.value }))}
                                                                    className="w-full h-14 text-center text-3xl font-black rounded-2xl border-0 ring-1 ring-slate-200 focus:ring-4 focus:ring-teal-500/20 focus:bg-white transition-all outline-none"
                                                                    placeholder="0"
                                                                    required
                                                                />
                                                            </div>
                                                            <div className="md:col-span-3">
                                                                <label className="block text-xs font-black text-slate-500 uppercase mb-2 tracking-widest">Umpan Balik / Feedback</label>
                                                                <textarea
                                                                    rows={1}
                                                                    value={gradeForm.umpanBalik}
                                                                    onChange={(e) => setGradeForm(f => ({ ...f, umpanBalik: e.target.value }))}
                                                                    className="w-full h-14 px-5 py-3.5 rounded-2xl border-0 ring-1 ring-slate-200 focus:ring-4 focus:ring-teal-500/20 focus:bg-white transition-all outline-none resize-none text-sm font-medium"
                                                                    placeholder="Tulis saran atau evaluasi..."
                                                                />
                                                            </div>
                                                        </div>
                                                        <div className="flex gap-2 mt-6">
                                                            <button
                                                                type="submit"
                                                                disabled={submittingGrade}
                                                                className="flex-1 h-12 flex items-center justify-center gap-2 bg-teal-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-teal-700 transition-all shadow-lg shadow-teal-500/20"
                                                            >
                                                                {submittingGrade ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                                                                Simpan Penilaian
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => setGradingId(null)}
                                                                className="px-6 h-12 bg-white text-slate-500 border border-slate-200 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-50 transition-all"
                                                            >
                                                                Batal
                                                            </button>
                                                        </div>
                                                    </form>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
