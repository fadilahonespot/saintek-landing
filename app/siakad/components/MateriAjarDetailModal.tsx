'use client';

import { useState, useEffect } from 'react';
import { X, FileText, ExternalLink, Download, MessageCircle, Star, Eye, Link2, Pencil, Upload, Send, CheckCircle, Clock, AlertCircle, Award, ChevronRight } from 'lucide-react';
import { submitTugas, getMyTugasSubmission, uploadFile, getMyQuizSubmission, getStrapiMediaUrl } from '../lib/api';
import { showToast } from './Toast';
import { downloadFile } from '../utils/download';

export type MateriAjarDetailModalProps = {
  isOpen: boolean;
  onClose: () => void;
  item: any;
  strapiUrl: string;
  /** Panel mahasiswa: tampilkan status, bookmark, preview/unduh/diskusi/rating */
  variant: 'mahasiswa' | 'dosen';
  token?: string | null;
  mahasiswaId?: number | null;
  dosenId?: number | null;
  /** Hanya untuk mahasiswa */
  statusBadge?: React.ReactNode;
  stats?: { average: number; ratingCount: number; commentCount: number };
  isBookmarked?: boolean;
  isDownloaded?: boolean;
  onToggleBookmark?: () => void;
  onPreview?: () => void;
  onOpenDiskusi?: () => void;
  onOpenRating?: () => void;
  onDownload?: (url: string) => void;
  onSubmissionSuccess?: () => void;
  onOpenQuiz?: () => void;
  /** Panel dosen: buka form edit */
  onEdit?: () => void;
};

const jenisLabel: Record<string, string> = { rps: 'RPS', materi: 'Materi', tugas: 'Tugas', kuis: 'Kuis' };

export default function MateriAjarDetailModal({
  isOpen,
  onClose,
  item,
  strapiUrl,
  variant,
  token,
  mahasiswaId,
  dosenId,
  statusBadge,
  stats,
  isBookmarked,
  isDownloaded,
  onToggleBookmark,
  onPreview,
  onOpenDiskusi,
  onOpenRating,
  onDownload,
  onSubmissionSuccess,
  onOpenQuiz,
  onEdit,
}: MateriAjarDetailModalProps) {
  const [mySubmission, setMySubmission] = useState<any>(null);
  const [loadingSubmission, setLoadingSubmission] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Form pengumpulan (mahasiswa)
  const [subForm, setSubForm] = useState({ link: '', catatan: '' });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  useEffect(() => {
    if (isOpen && variant === 'mahasiswa' && (item?.jenis === 'tugas' || item?.jenis === 'kuis') && mahasiswaId && token) {
      loadMySubmission();
    } else {
      setMySubmission(null);
      setSubForm({ link: '', catatan: '' });
      setSelectedFile(null);
    }
  }, [isOpen, item?.id, mahasiswaId, token]);

  async function loadMySubmission() {
    if (!mahasiswaId || !token || !item?.id) return;
    setLoadingSubmission(true);
    try {
      const res = item.jenis === 'kuis'
        ? await getMyQuizSubmission(mahasiswaId, item.id, token)
        : await getMyTugasSubmission(String(mahasiswaId), item.documentId || item.id, token);
      if (res.data) {
        setMySubmission(res.data);
        setSubForm({
          link: res.data.link || '',
          catatan: res.data.catatan || '',
        });
      }
    } catch (err) {
      console.error('Failed to load submission:', err);
    } finally {
      setLoadingSubmission(false);
    }
  }

  async function handleSubmitTugas(e: React.FormEvent) {
    e.preventDefault();
    if (!mahasiswaId || !token || !item?.documentId) return;

    // Validasi deadline
    if (item.deadline) {
      const now = new Date();
      if (now > new Date(item.deadline)) {
        showToast('Batas waktu pengumpulan sudah berakhir', 'error');
        return;
      }
    }

    if (!subForm.link.trim() && !subForm.catatan.trim() && !selectedFile && !mySubmission?.file) {
      showToast('Harap isi link, catatan, atau unggah file', 'error');
      return;
    }

    setSubmitting(true);
    try {
      let fileId = undefined;
      if (selectedFile) {
        const up = await uploadFile(selectedFile, token);
        fileId = up.id;
      }

      await submitTugas(String(mahasiswaId), item.documentId, token, {
        link: subForm.link.trim() || undefined,
        catatan: subForm.catatan.trim() || undefined,
        fileId,
      });

      showToast('Tugas berhasil dikumpulkan', 'success');
      setSelectedFile(null);
      loadMySubmission();
      onSubmissionSuccess?.();
    } catch (err: any) {
      showToast(err.message || 'Gagal mengumpulkan tugas', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  if (!isOpen || !item) return null;

  const fileUrl = item.file?.url ? getStrapiMediaUrl(item.file.url) : null;
  const linkUrl = item.link || fileUrl;
  const hasPreview = linkUrl || item.videoUrl || item.embedCode;

  const tanggalFormatted = item.tanggal
    ? new Date(item.tanggal).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : null;
  const deadlineFormatted = item.deadline
    ? new Date(item.deadline).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : null;

  const isLate = item.deadline && new Date() > new Date(item.deadline);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
      <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col transition-all">
        {/* Header */}
        <div className="p-6 border-b border-slate-100 flex-shrink-0">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-2">
                <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-teal-500/10 text-teal-700">
                  {jenisLabel[item.jenis] || item.jenis}
                </span>
                {statusBadge}
                {variant === 'mahasiswa' && isDownloaded && (
                  <span className="text-xs font-medium text-slate-500 flex items-center gap-1">
                    <Download className="h-3 w-3" />
                    Pernah diunduh
                  </span>
                )}
              </div>
              <h2 className="text-xl font-bold text-slate-900 break-words">{item.judul}</h2>
              <div className="flex flex-col gap-1 mt-2 text-xs font-medium">
                {item.pertemuanKe != null && <span className="text-slate-500">Pertemuan ke-{item.pertemuanKe}</span>}
                {tanggalFormatted && (
                  <span className="text-teal-600">Terbit: {tanggalFormatted}</span>
                )}
                {item.jenis === 'tugas' && deadlineFormatted && (
                  <span className={`${isLate ? 'text-rose-500' : 'text-amber-600 flex items-center gap-1'}`}>
                    <Clock className="h-3 w-3" />
                    Batas Waktu: {deadlineFormatted} {isLate && '(Terlewat)'}
                  </span>
                )}
                {item.jenis === 'kuis' && item.quizDuration && (
                  <span className="text-amber-600 flex items-center gap-1 mt-1">
                    <Clock className="h-3 w-3" />
                    Waktu Pengerjaan: {item.quizDuration} Menit
                  </span>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 transition-colors flex-shrink-0"
              aria-label="Tutup"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Deskripsi */}
          {item.deskripsi && (
            <div>
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Instruksi / Deskripsi</h3>
              <p className="text-slate-700 text-sm whitespace-pre-wrap leading-relaxed">{item.deskripsi}</p>
            </div>
          )}

          {/* Lampiran Dosen */}
          {(item.link || item.file || item.videoUrl || item.embedCode) && (
            <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Lampiran Materi</h3>
              <div className="flex flex-wrap gap-2">
                {hasPreview && onPreview && (
                  <button onClick={onPreview} className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-teal-600 text-white text-xs font-medium hover:bg-teal-700 transition-colors">
                    <Eye className="h-3.5 w-3.5" /> Preview Materi
                  </button>
                )}
                {linkUrl && onDownload && (
                  <a
                    href={linkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => {
                      onDownload(linkUrl);
                      if (item.file) {
                        e.preventDefault();
                        downloadFile(linkUrl, item.file.name);
                      }
                    }}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 text-xs font-medium hover:bg-slate-50 transition-colors"
                  >
                    <ExternalLink className="h-3.5 w-3.5" /> {item.file ? 'Unduh File' : 'Buka Link'}
                  </a>
                )}
              </div>
            </div>
          )}

          {/* SECTION: KUIS (MAHASISWA) */}
          {variant === 'mahasiswa' && item.jenis === 'kuis' && (
            <div className="pt-4 border-t border-slate-100">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Award className="h-4 w-4 text-teal-600" />
                  Pengerjaan Kuis
                </h3>
              </div>

              {mySubmission ? (
                <div className="bg-emerald-50/80 border border-emerald-100 rounded-2xl p-6 text-center relative overflow-hidden group">
                  {/* Animated Background Blobs */}
                  <div className="absolute inset-0 overflow-hidden rounded-2xl pointer-events-none opacity-50">
                    <div className="absolute -top-10 -left-10 w-40 h-40 bg-teal-400/40 rounded-[40%_60%_70%_30%] mix-blend-multiply filter blur-xl animate-[spin_8s_linear_infinite]" />
                    <div className="absolute top-0 -right-8 w-40 h-40 bg-emerald-400/40 rounded-[60%_40%_30%_70%] mix-blend-multiply filter blur-xl animate-[spin_12s_linear_infinite_reverse]" />
                    <div className="absolute -bottom-10 left-16 w-48 h-48 bg-cyan-400/40 rounded-[50%_50%_60%_40%] mix-blend-multiply filter blur-xl animate-[spin_10s_linear_infinite]" />
                  </div>

                  <div className="relative inline-block mb-3 animate-in zoom-in duration-500 z-10">
                    <div className="w-16 h-16 rounded-full border-4 border-emerald-500/20 flex items-center justify-center mx-auto bg-white shadow-inner">
                      <span className="text-xl font-black text-emerald-600 drop-shadow-sm">{Math.round(mySubmission.highestScore ?? mySubmission.score)}</span>
                    </div>
                  </div>
                  <h4 className="text-sm font-bold text-emerald-900 relative z-10">Anda Sudah Mengerjakan</h4>
                  <p className="text-xs text-emerald-600 mt-1 relative z-10">Skor Tertinggi: {Math.round(mySubmission.highestScore ?? mySubmission.score)}</p>

                  {mySubmission.allSubmissions && mySubmission.allSubmissions.length > 0 && (
                    <div className="mt-4 pt-4 border-t border-emerald-200/60 flex flex-col gap-2 relative z-10 w-full max-w-sm mx-auto text-left">
                      <h5 className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider mb-1">Riwayat Pengerjaan</h5>
                      <div className="max-h-[140px] overflow-y-auto pr-1 space-y-1.5 custom-scrollbar">
                        {mySubmission.allSubmissions.map((sub: any, idx: number) => (
                          <div
                            key={idx}
                            className={`flex items-center justify-between p-3 rounded-xl text-xs transition-all duration-300 hover:scale-[1.02] hover:-translate-y-0.5 hover:shadow-md animate-in slide-in-from-bottom-2 fade-in fill-mode-backwards ${sub.score === mySubmission.highestScore ? 'bg-emerald-100 font-bold border-2 border-emerald-400 text-emerald-900 shadow-sm shadow-emerald-500/20' : 'bg-white border border-emerald-100 text-emerald-800 hover:border-emerald-300'}`}
                            style={{ animationDelay: `${idx * 100}ms` }}
                          >
                            <span className="flex items-center gap-2"><Clock className={`h-3.5 w-3.5 ${sub.score === mySubmission.highestScore ? 'text-emerald-500' : 'opacity-50'}`} /> Percobaan #{sub.attemptNumber}</span>
                            <span className="tabular-nums flex items-center gap-1.5"><Star className={`h-3 w-3 ${sub.score === mySubmission.highestScore ? 'fill-emerald-500 text-emerald-500' : 'opacity-0'}`} /> Skor: {Math.round(sub.score)}</span>
                          </div>
                        ))}
                      </div>
                      <p className="mt-1 text-[10px] text-emerald-800/80 italic font-medium text-center bg-white/40 p-2 rounded-lg border border-emerald-200/50">
                        * Nilai yang masuk ke rekap dosen adalah skor dari <strong className="text-emerald-900">percobaan terakhir</strong>.
                      </p>
                    </div>
                  )}

                  {(!item.maxAttempts || mySubmission.attemptNumber < item.maxAttempts) && (
                    <button
                      onClick={onOpenQuiz}
                      className="mt-5 px-6 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition-all shadow-md shadow-emerald-600/20"
                    >
                      Coba Lagi ({item.maxAttempts ? `Sisa ${item.maxAttempts - mySubmission.attemptNumber} Percobaan` : 'Tak Terbatas'})
                    </button>
                  )}
                </div>
              ) : (
                <div className="bg-slate-50 border border-slate-100 rounded-2xl p-6 text-center">
                  <div className="w-12 h-12 rounded-2xl bg-white border border-slate-200 flex items-center justify-center mx-auto mb-4 text-slate-400">
                    <Clock className="h-6 w-6" />
                  </div>
                  <h4 className="text-sm font-bold text-slate-900">Belum Ada Submission</h4>
                  <p className="text-xs text-slate-500 mt-1">Selesaikan kuis untuk menuntaskan materi ini.</p>

                  <button
                    onClick={onOpenQuiz}
                    className="mt-5 w-full py-3 bg-teal-500 hover:bg-teal-600 text-white text-sm font-bold rounded-xl transition-all shadow-lg shadow-teal-500/20 flex items-center justify-center gap-2"
                  >
                    Kerjakan Kuis Sekarang
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* SECTION: PENGUMPULAN TUGAS (MAHASISWA) */}
          {variant === 'mahasiswa' && item.jenis === 'tugas' && (
            <div className="pt-4 border-t border-slate-100">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Upload className="h-4 w-4 text-teal-600" />
                  Pengumpulan Tugas Anda
                </h3>
                {mySubmission && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-700">
                    <CheckCircle className="h-3 w-3" />
                    Sudah Dikumpulkan
                  </span>
                )}
              </div>

              {loadingSubmission ? (
                <div className="py-8 flex justify-center"><Clock className="h-6 w-6 text-teal-500 animate-spin" /></div>
              ) : (
                <form onSubmit={handleSubmitTugas} className="space-y-4">
                  {/* Status Nilai jika sudah dinilai */}
                  {mySubmission && mySubmission.nilai != null && (
                    <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-4 mb-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-semibold text-emerald-800 uppercase">Nilai Akhir</span>
                        <span className="text-2xl font-black text-emerald-600">{mySubmission.nilai}</span>
                      </div>
                      {mySubmission.umpanBalik && (
                        <div className="mt-2 text-xs text-emerald-700 italic border-t border-emerald-200/50 pt-2">
                          "{mySubmission.umpanBalik}"
                        </div>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase">Link Tugas (Opsional)</label>
                      <input
                        type="url"
                        disabled={submitting || (isLate && !mySubmission)}
                        value={subForm.link}
                        onChange={(e) => setSubForm(f => ({ ...f, link: e.target.value }))}
                        className="w-full px-4 py-2.5 text-sm rounded-xl bg-slate-50 border-0 ring-1 ring-slate-200 focus:ring-2 focus:ring-teal-500/50 focus:bg-white transition-all outline-none"
                        placeholder="https://google-drive-link-atau-github"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase">File Tugas {mySubmission?.file ? '(Sudah Ada)' : ''}</label>
                      <label className={`flex items-center justify-center gap-2 w-full px-4 py-2.5 text-sm rounded-xl border-2 border-dashed transition-all cursor-pointer ${selectedFile ? 'border-teal-500 bg-teal-50 text-teal-700' : 'border-slate-200 hover:border-teal-400 bg-slate-50 text-slate-500'
                        } ${(submitting || (isLate && !mySubmission)) ? 'opacity-50 pointer-events-none' : ''}`}>
                        <input
                          type="file"
                          className="hidden"
                          onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                          disabled={submitting || (isLate && !mySubmission)}
                        />
                        {selectedFile ? (
                          <span className="font-medium truncate max-w-[150px]">{selectedFile.name}</span>
                        ) : (
                          <>
                            <FileText className="h-4 w-4" />
                            <span>{mySubmission?.file ? 'Ganti File' : 'Pilih File'}</span>
                          </>
                        )}
                      </label>
                      {mySubmission?.file && !selectedFile && (
                        <a href={getStrapiMediaUrl(mySubmission.file.url)} target="_blank" rel="noopener noreferrer" className="text-[10px] text-teal-600 hover:underline mt-1 inline-block">
                          Buka file yang sudah dikirim
                        </a>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase">Catatan Tambahan</label>
                    <textarea
                      rows={3}
                      disabled={submitting || (isLate && !mySubmission)}
                      value={subForm.catatan}
                      onChange={(e) => setSubForm(f => ({ ...f, catatan: e.target.value }))}
                      className="w-full px-4 py-2.5 text-sm rounded-xl bg-slate-50 border-0 ring-1 ring-slate-200 focus:ring-2 focus:ring-teal-500/50 focus:bg-white transition-all outline-none resize-none"
                      placeholder="Tulis catatan untuk dosen di sini..."
                    />
                  </div>

                  {!isLate || mySubmission ? (
                    <button
                      type="submit"
                      disabled={submitting}
                      className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl font-bold transition-all ${submitting ? 'bg-slate-200 text-slate-500' : 'bg-slate-900 text-white hover:bg-slate-800 shadow-lg shadow-slate-200'
                        }`}
                    >
                      {submitting ? (
                        <Clock className="h-5 w-5 animate-spin" />
                      ) : (
                        <Send className="h-4 w-4" />
                      )}
                      {mySubmission ? 'Update Pengumpulan' : 'Kumpulkan Sekarang'}
                    </button>
                  ) : (
                    <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 border border-rose-100 text-rose-700 text-sm">
                      <AlertCircle className="h-5 w-5 flex-shrink-0" />
                      Maaf, batas waktu pengumpulan sudah lewat.
                    </div>
                  )}
                </form>
              )}
            </div>
          )}

          {/* Stats, Comments etc */}
          <div className="flex flex-wrap items-center gap-4 text-sm pt-4 border-t border-slate-100">
            {(stats?.ratingCount !== undefined || stats?.commentCount !== undefined) && (
              <>
                {stats.ratingCount > 0 && (
                  <span className="inline-flex items-center gap-1 text-amber-600 font-medium">
                    <Star className="h-4 w-4 fill-amber-400" />
                    {stats.average} ({stats.ratingCount} ulasan)
                  </span>
                )}
                <span className="inline-flex items-center gap-1 text-slate-600">
                  <MessageCircle className="h-4 w-4 text-slate-400" />
                  {stats.commentCount ?? 0} diskusi
                </span>
              </>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-6 border-t border-slate-100 flex flex-wrap gap-2 flex-shrink-0">
          {variant === 'mahasiswa' && onToggleBookmark && (
            <button
              type="button"
              onClick={onToggleBookmark}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl font-medium transition-colors ${isBookmarked ? 'bg-amber-50 text-amber-600' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
            >
              <Star className={`h-4 w-4 ${isBookmarked ? 'fill-amber-500' : ''}`} />
              {isBookmarked ? 'Hapus bookmark' : 'Bookmark'}
            </button>
          )}

          {onOpenDiskusi && (
            <button
              type="button"
              onClick={onOpenDiskusi}
              className="relative inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-50 text-slate-600 font-medium hover:bg-slate-100 transition-colors"
            >
              <MessageCircle className="h-4.5 w-4.5" />
              Diskusi
              {stats?.commentCount ? (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-teal-500 px-1 text-[10px] font-bold text-white shadow-sm shadow-teal-500/30">
                  {stats.commentCount > 99 ? '99+' : stats.commentCount}
                </span>
              ) : null}
            </button>
          )}

          {variant === 'mahasiswa' && onOpenRating && (
            <button
              type="button"
              onClick={onOpenRating}
              className="relative inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-50 text-amber-700 font-medium hover:bg-amber-100 transition-colors"
            >
              <Star className="h-4 w-4" />
              Rating & Ulasan
              {stats?.ratingCount ? (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-bold text-white shadow-sm shadow-amber-500/30">
                  {stats.ratingCount > 99 ? '99+' : stats.ratingCount}
                </span>
              ) : null}
            </button>
          )}

          {variant === 'dosen' && onEdit && (
            <button
              type="button"
              onClick={onEdit}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 text-white font-medium hover:bg-slate-700"
            >
              <Pencil className="h-4 w-4" />
              Edit Materi
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
