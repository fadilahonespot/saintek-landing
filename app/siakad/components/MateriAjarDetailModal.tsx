'use client';

import { X, FileText, ExternalLink, Download, MessageCircle, Star, Eye, Link2, Pencil } from 'lucide-react';

export type MateriAjarDetailModalProps = {
  isOpen: boolean;
  onClose: () => void;
  item: any;
  strapiUrl: string;
  /** Panel mahasiswa: tampilkan status, bookmark, preview/unduh/diskusi/rating */
  variant: 'mahasiswa' | 'dosen';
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
  /** Panel dosen: buka form edit */
  onEdit?: () => void;
};

const jenisLabel: Record<string, string> = { rps: 'RPS', materi: 'Materi', tugas: 'Tugas' };

export default function MateriAjarDetailModal({
  isOpen,
  onClose,
  item,
  strapiUrl,
  variant,
  statusBadge,
  stats,
  isBookmarked,
  isDownloaded,
  onToggleBookmark,
  onPreview,
  onOpenDiskusi,
  onOpenRating,
  onDownload,
  onEdit,
}: MateriAjarDetailModalProps) {
  if (!isOpen || !item) return null;

  const fileUrl = item.file?.url ? `${strapiUrl}${item.file.url}` : null;
  const linkUrl = item.link || fileUrl;
  const hasPreview = linkUrl || item.videoUrl || item.embedCode;
  const tanggalFormatted = item.tanggal
    ? new Date(item.tanggal).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
    : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
      <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] flex flex-col">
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
              <div className="flex flex-wrap gap-3 mt-2 text-sm text-slate-500">
                {item.pertemuanKe != null && <span>Pertemuan ke-{item.pertemuanKe}</span>}
                {tanggalFormatted && <span>{tanggalFormatted}</span>}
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

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {item.deskripsi && (
            <div>
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Deskripsi</h3>
              <p className="text-slate-700 text-sm whitespace-pre-wrap">{item.deskripsi}</p>
            </div>
          )}

          {(item.link || item.file || item.videoUrl || item.embedCode) && (
            <div>
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Konten</h3>
              <ul className="space-y-1.5 text-sm text-slate-700">
                {item.file && (
                  <li className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-slate-400" />
                    File: {item.file.name || 'Lampiran'}
                  </li>
                )}
                {item.link && (
                  <li className="flex items-center gap-2">
                    <Link2 className="h-4 w-4 text-slate-400" />
                    Link
                  </li>
                )}
                {(item.videoUrl || item.embedCode) && (
                  <li className="flex items-center gap-2">
                    <Eye className="h-4 w-4 text-slate-400" />
                    Video / Embed
                  </li>
                )}
              </ul>
            </div>
          )}

          {item.relatedTasks && Array.isArray(item.relatedTasks) && item.relatedTasks.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Tugas terkait</h3>
              <ul className="space-y-1 text-sm">
                {item.relatedTasks.map((task: any) => (
                  <li key={task.id} className="text-slate-700">
                    • {task.judul || 'Tugas'}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {(stats?.ratingCount !== undefined || stats?.commentCount !== undefined) && (
            <div className="flex items-center gap-4 text-sm">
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
            </div>
          )}
        </div>

        <div className="p-6 border-t border-slate-100 flex flex-wrap gap-2 flex-shrink-0">
          {variant === 'mahasiswa' && onToggleBookmark && (
            <button
              type="button"
              onClick={onToggleBookmark}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl font-medium transition-colors ${
                isBookmarked ? 'bg-amber-50 text-amber-600' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Star className={`h-4 w-4 ${isBookmarked ? 'fill-amber-500' : ''}`} />
              {isBookmarked ? 'Hapus bookmark' : 'Bookmark'}
            </button>
          )}
          {hasPreview && onPreview && (
            <button
              type="button"
              onClick={onPreview}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-50 text-teal-700 font-medium hover:bg-teal-100"
            >
              <Eye className="h-4 w-4" />
              Preview
            </button>
          )}
          {linkUrl && onDownload && (
            <a
              href={linkUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onDownload(linkUrl)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-medium hover:bg-slate-200"
            >
              <ExternalLink className="h-4 w-4" />
              {item.file ? 'Unduh' : 'Buka link'}
            </a>
          )}
          {onOpenDiskusi && (
            <button
              type="button"
              onClick={onOpenDiskusi}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-medium hover:bg-slate-200"
            >
              <MessageCircle className="h-4 w-4" />
              Diskusi
            </button>
          )}
          {onOpenRating && (
            <button
              type="button"
              onClick={onOpenRating}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-50 text-amber-700 font-medium hover:bg-amber-100"
            >
              <Star className="h-4 w-4" />
              Rating & Ulasan
            </button>
          )}
          {variant === 'dosen' && onEdit && (
            <button
              type="button"
              onClick={onEdit}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 text-white font-medium hover:bg-slate-700"
            >
              <Pencil className="h-4 w-4" />
              Edit
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
