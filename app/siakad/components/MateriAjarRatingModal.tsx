'use client';

import { useEffect, useState } from 'react';
import { X, Star } from 'lucide-react';
import { submitMateriAjarRating, getMyMateriAjarRating, getMateriAjarRating } from '../lib/api';
import type { MateriAjarRatingItem } from '../lib/api';
import { showToast } from './Toast';

interface MateriAjarRatingModalProps {
  isOpen: boolean;
  onClose: () => void;
  materiAjarId: number;
  materiJudul: string;
  mahasiswaId: number | null;
  token: string | null;
  onSuccess?: () => void;
}

function StarsDisplay({ value, size = 'md' }: { value: number; size?: 'sm' | 'md' }) {
  const filled = Math.min(5, Math.max(0, Math.round(value)));
  const cls = size === 'sm' ? 'h-4 w-4' : 'h-5 w-5';
  return (
    <span className="inline-flex items-center gap-0.5 text-amber-500">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} className={`${cls} ${i <= filled ? 'fill-amber-500' : 'fill-none text-slate-200'}`} />
      ))}
    </span>
  );
}

export default function MateriAjarRatingModal({
  isOpen,
  onClose,
  materiAjarId,
  materiJudul,
  mahasiswaId,
  token,
  onSuccess,
}: MateriAjarRatingModalProps) {
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [aggregate, setAggregate] = useState<{ average: number; count: number; ratings?: MateriAjarRatingItem[] } | null>(null);

  useEffect(() => {
    if (!isOpen || !materiAjarId || !token) return;
    (async () => {
      try {
        const [myRes, aggRes] = await Promise.all([
          mahasiswaId ? getMyMateriAjarRating(mahasiswaId, materiAjarId, token) : Promise.resolve({ data: null }),
          getMateriAjarRating(materiAjarId, token),
        ]);
        setRating(myRes.data?.rating ?? 0);
        setFeedback(myRes.data?.feedback ?? '');
        setAggregate(aggRes.data ?? null);
      } catch (e) {
        setAggregate(null);
      }
    })();
  }, [isOpen, materiAjarId, mahasiswaId, token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mahasiswaId || !token || rating < 1) {
      showToast('Pilih rating 1-5 bintang', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await submitMateriAjarRating(mahasiswaId, materiAjarId, token, { rating, feedback: feedback.trim() || undefined });
      showToast('Rating berhasil dikirim', 'success');
      const aggRes = await getMateriAjarRating(materiAjarId, token);
      setAggregate(aggRes.data ?? null);
      onSuccess?.();
    } catch (error: any) {
      showToast(error?.message || 'Gagal mengirim rating', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const ratings = aggregate?.ratings ?? [];
  const hasUlasan = ratings.length > 0;

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
      <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] flex flex-col">
        <div className="p-6 pb-0 flex-shrink-0">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-900">Rating & Ulasan</h3>
            <button type="button" onClick={onClose} className="p-2 rounded-lg text-slate-500 hover:bg-slate-100">
              <X className="h-5 w-5" />
            </button>
          </div>
          <p className="text-sm text-slate-600 mb-4 truncate" title={materiJudul}>{materiJudul}</p>
          {aggregate && aggregate.count > 0 && (
            <div className="flex items-center gap-2 mb-4">
              <StarsDisplay value={aggregate.average} size="md" />
              <span className="text-sm text-slate-500">
                <span className="font-semibold text-amber-600">{aggregate.average}</span> ({aggregate.count} ulasan)
              </span>
            </div>
          )}
        </div>

        {/* Daftar ulasan - scrollable */}
        {hasUlasan && (
          <div className="px-6 flex-1 min-h-0 overflow-y-auto border-t border-slate-100">
            <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mt-4 mb-3">Ulasan</h4>
            <ul className="space-y-4 pb-4">
              {ratings.map((r: MateriAjarRatingItem) => (
                <li key={r.id} className="py-3 px-4 rounded-xl bg-slate-50/80">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <StarsDisplay value={r.rating} size="sm" />
                    <span className="text-xs text-slate-500">
                      {r.mahasiswa?.nama ?? r.mahasiswa?.nim ?? 'Anonim'}
                    </span>
                  </div>
                  {r.feedback && <p className="text-sm text-slate-700 mt-1">{r.feedback}</p>}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Form beri rating */}
        <div className="p-6 border-t border-slate-100 flex-shrink-0">
          <form onSubmit={handleSubmit}>
            <label className="block text-sm font-medium text-slate-700 mb-2">Beri rating Anda</label>
            <div className="flex gap-1 mb-3">
              {[1, 2, 3, 4, 5].map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setRating(v)}
                  onMouseEnter={() => setHoverRating(v)}
                  onMouseLeave={() => setHoverRating(0)}
                  className="p-1 focus:outline-none"
                >
                  <Star
                    className={`h-8 w-8 transition-colors ${
                      (hoverRating || rating) >= v ? 'text-amber-500 fill-amber-500' : 'text-slate-300'
                    }`}
                  />
                </button>
              ))}
            </div>
            <div className="mb-4">
              <label className="block text-sm font-medium text-slate-700 mb-1">Feedback (opsional)</label>
              <textarea
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="Materi membantu? Ada saran?"
                rows={2}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-teal-500/30 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50">
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting || rating < 1}
                className="px-4 py-2 bg-teal-500 text-white font-medium rounded-xl hover:bg-teal-600 disabled:opacity-50"
              >
                {submitting ? 'Mengirim...' : 'Kirim'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
