'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, CheckCircle2, ChevronRight, ChevronLeft, Clock, Award, AlertCircle, RefreshCcw } from 'lucide-react';
import { submitQuiz } from '../lib/api';
import { showToast } from './Toast';

interface Question {
    id: number;
    question: string;
    options: string[];
}

interface QuizModalProps {
    isOpen: boolean;
    onClose: (refetch?: boolean) => void;
    materiAjar: any;
    mahasiswaId: number;
    token: string;
    currentAttempt?: number;
}

export default function QuizModal({ isOpen, onClose, materiAjar, mahasiswaId, token, currentAttempt = 0 }: QuizModalProps) {
    const [currentStep, setCurrentStep] = useState<'intro' | 'working' | 'result'>('intro');
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
    const [answers, setAnswers] = useState<Record<number, number>>({});
    const [timeSpent, setTimeSpent] = useState(0);
    const [timeLeft, setTimeLeft] = useState<number | null>(null);
    const [startedAt, setStartedAt] = useState<number | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [result, setResult] = useState<any>(null);
    const [direction, setDirection] = useState(0); // 1 forward, -1 backward

    const timerRef = useRef<NodeJS.Timeout | null>(null);

    const questions = materiAjar?.questions || [];

    useEffect(() => {
        if (currentStep === 'working') {
            timerRef.current = setInterval(() => {
                if (startedAt && materiAjar.quizDuration) {
                    const elapsedSeconds = Math.floor((Date.now() - startedAt) / 1000);
                    const remaining = Math.max(0, (materiAjar.quizDuration * 60) - elapsedSeconds);
                    setTimeLeft(remaining);
                    setTimeSpent(elapsedSeconds);
                    if (remaining <= 0) {
                        if (timerRef.current) clearInterval(timerRef.current);
                        handleSubmit(true); // force submit
                    }
                } else {
                    setTimeSpent((prev) => prev + 1);
                }
            }, 1000);
        } else {
            if (timerRef.current) clearInterval(timerRef.current);
        }
        return () => {
            if (timerRef.current) clearInterval(timerRef.current);
        };
    }, [currentStep, answers, startedAt, materiAjar.quizDuration]);

    useEffect(() => {
        if (!isOpen) { return; }
        // Recover state when opened
        const storageKey = `quiz_started_${mahasiswaId}_${materiAjar?.id}`;
        const savedStartedAt = localStorage.getItem(storageKey);

        if (savedStartedAt && materiAjar?.quizDuration) {
            const pastStartedAt = parseInt(savedStartedAt, 10);
            const elapsedSeconds = Math.floor((Date.now() - pastStartedAt) / 1000);
            const remaining = Math.max(0, (materiAjar.quizDuration * 60) - elapsedSeconds);

            if (remaining > 0) {
                setStartedAt(pastStartedAt);
                setTimeLeft(remaining);
                setTimeSpent(elapsedSeconds);

                // Restore answers if available
                const savedAnswers = localStorage.getItem(`quiz_answers_${mahasiswaId}_${materiAjar?.id}`);
                if (savedAnswers) {
                    try { setAnswers(JSON.parse(savedAnswers)); } catch (e) { }
                }
                // Wait automatically jump back into working if unfinished
                setCurrentStep('working');
            } else {
                // Expired while closed, force submit
                setStartedAt(pastStartedAt);
                // optionally auto submit immediately
            }
        }
    }, [isOpen, materiAjar, mahasiswaId]);

    const saveAnswers = (newAnswers: any) => {
        setAnswers(newAnswers);
        if (materiAjar?.id) {
            localStorage.setItem(`quiz_answers_${mahasiswaId}_${materiAjar.id}`, JSON.stringify(newAnswers));
        }
    }

    if (!isOpen || !materiAjar) return null;

    const handleStart = () => {
        setCurrentStep('working');
        setTimeSpent(0);
        const now = Date.now();
        setStartedAt(now);
        const storageKey = `quiz_started_${mahasiswaId}_${materiAjar?.id}`;
        localStorage.setItem(storageKey, now.toString());

        if (materiAjar.quizDuration) {
            setTimeLeft(materiAjar.quizDuration * 60);
        } else {
            setTimeLeft(null);
        }
        setAnswers({});
        if (materiAjar?.id) {
            localStorage.removeItem(`quiz_answers_${mahasiswaId}_${materiAjar.id}`);
        }
        setCurrentQuestionIndex(0);
    };

    const paginate = (newDirection: number) => {
        setDirection(newDirection);
        setCurrentQuestionIndex(prev => prev + newDirection);
    };

    const handleSelectOption = (questionId: number, optionIndex: number) => {
        saveAnswers({ ...answers, [questionId]: optionIndex });

        // Auto move to next question if not the last one
        if (currentQuestionIndex < questions.length - 1) {
            setTimeout(() => {
                paginate(1);
            }, 600); // Small delay to let student see their choice
        }
    };

    const handleSubmit = async (forced = false) => {
        if (!forced) {
            const totalAnswered = Object.keys(answers).length;
            if (totalAnswered < questions.length) {
                if (!confirm('Anda belum menjawab semua pertanyaan. Yakin ingin mengirim?')) return;
            }
        }

        setIsLoading(true);
        try {
            const formattedAnswers = questions.map((q: any) => ({
                questionId: q.id,
                selectedOption: answers[q.id] !== undefined ? answers[q.id] : -1,
            }));

            const res = await submitQuiz(mahasiswaId, materiAjar.id, token, {
                answers: formattedAnswers,
                timeSpent,
            });

            // Cleanup local storage
            localStorage.removeItem(`quiz_started_${mahasiswaId}_${materiAjar?.id}`);
            localStorage.removeItem(`quiz_answers_${mahasiswaId}_${materiAjar?.id}`);

            setResult(res.data);
            setCurrentStep('result');
            showToast('Kuis berhasil dikirim', 'success');
        } catch (error: any) {
            showToast(error?.message || 'Gagal mengirim kuis', 'error');
        } finally {
            setIsLoading(false);
        }
    };

    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            {/* Backdrop */}
            <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => currentStep !== 'working' && onClose()} />

            {/* Modal */}
            <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">

                {/* Header */}
                <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                    <div>
                        <h3 className="font-bold text-slate-900 line-clamp-1">{materiAjar.judul}</h3>
                        <p className="text-xs text-slate-500 font-medium">Kuis Interaktif • {questions.length} Pertanyaan</p>
                    </div>
                    <button
                        onClick={() => currentStep !== 'working' ? onClose() : showToast('Selesaikan kuis terlebih dahulu', 'info')}
                        className="p-2 rounded-xl hover:bg-slate-200/50 text-slate-400 transition-colors"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {/* Content */}
                <div className="p-6 md:p-8 min-h-[300px] max-h-[70vh] overflow-y-auto">

                    {currentStep === 'intro' && (
                        <div className="text-center py-4">
                            <div className="w-20 h-20 rounded-3xl bg-teal-100 text-teal-600 flex items-center justify-center mx-auto mb-6">
                                < Award className="h-10 w-10" />
                            </div>
                            <h4 className="text-2xl font-extrabold text-slate-900 mb-2">Siap untuk Mulai?</h4>
                            <p className="text-slate-500 mb-8 max-w-sm mx-auto leading-relaxed">
                                Uji pemahaman Anda tentang materi ini. Hasil kuis akan otomatis tercatat dalam progres akademik Anda.
                            </p>

                            <div className="grid grid-cols-2 gap-4 mb-8 text-left">
                                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                                    <div className="flex items-center gap-2 mb-1 text-teal-600">
                                        <Clock className="h-4 w-4" />
                                        <span className="text-xs font-bold uppercase tracking-wider">Waktu</span>
                                    </div>
                                    <p className="text-sm font-semibold text-slate-700">
                                        {materiAjar.quizDuration ? `${materiAjar.quizDuration} Menit` : 'Tidak Terbatas'}
                                    </p>
                                </div>
                                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                                    <div className="flex items-center gap-2 mb-1 text-teal-600">
                                        <RefreshCcw className="h-4 w-4" />
                                        <span className="text-xs font-bold uppercase tracking-wider">Percobaan</span>
                                    </div>
                                    <p className="text-sm font-semibold text-slate-700">
                                        {currentAttempt + 1} {materiAjar.maxAttempts ? `/ ${materiAjar.maxAttempts}` : ''}
                                    </p>
                                </div>
                            </div>

                            {materiAjar.maxAttempts && currentAttempt >= materiAjar.maxAttempts ? (
                                <div className="p-4 rounded-2xl bg-rose-50 border border-rose-100 flex items-start gap-3 text-left mb-8">
                                    <AlertCircle className="h-5 w-5 text-rose-500 shrink-0 mt-0.5" />
                                    <div>
                                        <p className="text-sm font-bold text-rose-800">Batas Percobaan Tercapai</p>
                                        <p className="text-xs text-rose-600 font-medium leading-relaxed">
                                            Anda sudah menggunakan semua kesempatan untuk mengerjakan kuis ini.
                                        </p>
                                    </div>
                                </div>
                            ) : (
                                <button
                                    onClick={handleStart}
                                    className="w-full py-4 bg-teal-500 hover:bg-teal-600 text-white font-bold rounded-2xl shadow-lg shadow-teal-500/20 transition-all flex items-center justify-center gap-2 group"
                                >
                                    Mulai Sekarang
                                    <ChevronRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
                                </button>
                            )}
                        </div>
                    )}

                    {currentStep === 'working' && (
                        <div>
                            {/* Progress & Timer */}
                            <div className="flex items-center justify-between mb-8">
                                <div className="flex items-center gap-2">
                                    <span className="bg-teal-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">SOAL {currentQuestionIndex + 1}/{questions.length}</span>
                                    <div className="w-32 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                        <div
                                            className="h-full bg-teal-500 transition-all duration-300"
                                            style={{ width: `${((currentQuestionIndex + 1) / questions.length) * 100}%` }}
                                        />
                                    </div>
                                </div>
                                <div className="flex items-center gap-2 text-slate-500 font-mono text-sm font-bold bg-slate-100 px-3 py-1 rounded-lg">
                                    <Clock className={`h-4 w-4 ${timeLeft !== null && timeLeft <= 60 ? 'text-rose-600 animate-pulse' : 'text-teal-600'}`} />
                                    <span className={timeLeft !== null && timeLeft <= 60 ? 'text-rose-600 animate-pulse' : ''}>
                                        {timeLeft !== null ? formatTime(timeLeft) : formatTime(timeSpent)}
                                    </span>
                                </div>
                            </div>

                            {/* Question with Instagram-style Slide Animation */}
                            <div className="relative mb-8 overflow-hidden min-h-[350px]">
                                <AnimatePresence initial={false} custom={direction} mode="wait">
                                    <motion.div
                                        key={currentQuestionIndex}
                                        custom={direction}
                                        initial={{ x: direction > 0 ? 50 : -50, opacity: 0 }}
                                        animate={{ x: 0, opacity: 1 }}
                                        exit={{ x: direction < 0 ? 50 : -50, opacity: 0 }}
                                        transition={{
                                            x: { type: "spring", stiffness: 400, damping: 35 },
                                            opacity: { duration: 0.2 }
                                        }}
                                        className="w-full"
                                    >
                                        <h4 className="text-lg md:text-xl font-bold text-slate-900 leading-tight mb-6">
                                            {questions[currentQuestionIndex].question}
                                        </h4>

                                        <div className="space-y-3">
                                            {questions[currentQuestionIndex].options.map((option: string, idx: number) => (
                                                <button
                                                    key={idx}
                                                    onClick={() => handleSelectOption(questions[currentQuestionIndex].id, idx)}
                                                    className={`w-full p-4 text-left rounded-2xl border-2 transition-all flex items-start gap-4 ${answers[questions[currentQuestionIndex].id] === idx
                                                        ? 'bg-teal-50 border-teal-500 text-teal-900 ring-4 ring-teal-500/10'
                                                        : 'bg-white border-slate-100 text-slate-600 hover:border-slate-300'
                                                        }`}
                                                >
                                                    <span className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 border-2 font-bold text-xs ${answers[questions[currentQuestionIndex].id] === idx
                                                        ? 'bg-teal-500 border-teal-500 text-white'
                                                        : 'border-slate-200 text-slate-400'
                                                        }`}>
                                                        {String.fromCharCode(65 + idx)}
                                                    </span>
                                                    <span className="font-medium pt-0.5">{option}</span>
                                                </button>
                                            ))}
                                        </div>
                                    </motion.div>
                                </AnimatePresence>
                            </div>

                            {/* Nav */}
                            <div className="flex items-center justify-between gap-4">
                                <button
                                    disabled={currentQuestionIndex === 0}
                                    onClick={() => paginate(-1)}
                                    className="px-6 py-3 rounded-xl border-2 border-slate-100 font-bold text-slate-500 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed transition-all flex items-center gap-2"
                                >
                                    <ChevronLeft className="h-5 w-5" />
                                    Sebelumnya
                                </button>

                                {currentQuestionIndex === questions.length - 1 ? (
                                    <button
                                        onClick={() => handleSubmit(false)}
                                        disabled={isLoading}
                                        className="px-8 py-3 bg-teal-500 hover:bg-teal-600 text-white font-bold rounded-xl shadow-lg shadow-teal-500/20 transition-all flex items-center gap-2"
                                    >
                                        {isLoading ? 'Mengirim...' : 'Kirim Jawaban'}
                                    </button>
                                ) : (
                                    <button
                                        onClick={() => paginate(1)}
                                        className="px-8 py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl shadow-lg transition-all flex items-center gap-2"
                                    >
                                        Selanjutnya
                                        <ChevronRight className="h-5 w-5" />
                                    </button>
                                )}
                            </div>
                        </div>
                    )}

                    {currentStep === 'result' && result && (
                        <div className="text-center py-2 animate-in fade-in slide-in-from-bottom-4 duration-500">
                            <div className="relative inline-block mb-6">
                                <div className="w-24 h-24 rounded-full border-8 border-teal-500/20 flex items-center justify-center mx-auto bg-white">
                                    <span className="text-3xl font-black text-teal-600">{Math.round(result.score)}</span>
                                </div>
                                <div className="absolute -bottom-2 -right-2 bg-amber-400 text-white p-2 rounded-xl shadow-lg">
                                    <Award className="h-5 w-5" />
                                </div>
                            </div>

                            <h4 className="text-2xl font-extrabold text-slate-900 mb-1">Kuis Selesai!</h4>
                            <p className="text-slate-500 mb-6 font-medium">Anda berhasil menjawab <span className="text-teal-600 font-bold">{result.correctCount}</span> dari <span className="font-bold">{result.totalQuestions}</span> soal.</p>

                            <div className="bg-slate-50 rounded-3xl p-6 mb-8 text-left border border-slate-100">
                                <h5 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Ringkasan Pengerjaan</h5>
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between">
                                        <span className="text-sm text-slate-500">Percobaan Ke</span>
                                        <span className="text-sm font-bold text-slate-700">#{result.attemptNumber}</span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <span className="text-sm text-slate-500">Waktu Pengerjaan</span>
                                        <span className="text-sm font-bold text-slate-700">{formatTime(timeSpent)}</span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <span className="text-sm text-slate-500">Status Materi</span>
                                        <div className="flex items-center gap-1.5 text-emerald-600 font-bold text-sm">
                                            <CheckCircle2 className="h-4 w-4" />
                                            Tuntas
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <button
                                    onClick={() => setCurrentStep('intro')}
                                    className="py-3.5 rounded-2xl border-2 border-slate-100 font-bold text-slate-600 hover:bg-slate-50 transition-all flex items-center justify-center gap-2"
                                >
                                    <RefreshCcw className="h-4 w-4" />
                                    Coba Lagi
                                </button>
                                <button
                                    onClick={() => onClose(true)}
                                    className="py-3.5 rounded-2xl bg-teal-500 hover:bg-teal-600 text-white font-bold transition-all shadow-lg shadow-teal-500/20"
                                >
                                    Selesai
                                </button>
                            </div>
                        </div>
                    )}

                </div>

                {/* Footer info (working mode only) */}
                {currentStep === 'working' && (
                    <div className="px-6 py-4 bg-amber-50 border-t border-amber-100 flex items-center gap-3">
                        <AlertCircle className="h-5 w-5 text-amber-500 shrink-0" />
                        <p className="text-xs text-amber-700 font-medium">
                            Jangan menutup halaman atau berpindah tab agar pengerjaan kuis tetap tersimpan.
                        </p>
                    </div>
                )}
            </div>
        </div >
    );
}
