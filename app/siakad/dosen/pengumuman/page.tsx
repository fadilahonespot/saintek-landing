'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { getPengumuman, getStrapiMediaUrl } from '../../lib/api';
import { Bell, Search, FileText, ChevronLeft, ChevronRight, Calendar } from 'lucide-react';
import Link from 'next/link';
import { showToast } from '../../components/Toast';
import { stripHtml } from '../../utils/format';

export default function DosenPengumumanPage() {
  const { token } = useAuth();
  const [pengumumanList, setPengumumanList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState<{ page: number; pageSize: number; pageCount: number; total: number } | null>(null);
  const itemsPerPage = 10;

  useEffect(() => {
    async function loadData() {
      if (!token) return;
      try {
        const res = await getPengumuman(token, itemsPerPage, 'dosen', currentPage);
        setPengumumanList(res.data || []);
        if (res.meta?.pagination) {
          setPagination(res.meta.pagination);
        }
      } catch (error: any) {
        showToast(error?.message || 'Gagal memuat pengumuman', 'error');
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [token, currentPage]);

  const formatDate = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleDateString('id-ID', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    } catch {
      return dateString;
    }
  };

  const filtered = pengumumanList.filter(
    (p) =>
      (p.title && p.title.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (stripHtml(p.content || p.body).toLowerCase().includes(searchQuery.toLowerCase()))
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-teal-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-600">Memuat pengumuman...</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-10">
        <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight">
          Info <span className="text-teal-600">Pengumuman</span>
        </h1>
        <p className="text-lg text-slate-500 font-medium mt-2">Dapatkan informasi terbaru seputar kegiatan akademik USM</p>
      </div>

      <div className="mb-6">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
          <input
            type="text"
            placeholder="Cari pengumuman..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-4 py-3 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-sm">
          <Bell className="h-12 w-12 text-slate-300 mx-auto mb-4" />
          <p className="text-slate-600">
            {searchQuery ? 'Tidak ada pengumuman yang sesuai' : 'Belum ada pengumuman'}
          </p>
        </div>
      ) : (
        <>
          <div className="space-y-6">
            {filtered.map((p) => {
              const contentText = stripHtml(p.content || p.body).substring(0, 200);
              const title = p.title ?? p.slug ?? 'Tanpa judul';
              const coverUrl = getStrapiMediaUrl(p.cover);

              return (
                <article
                  key={p.id}
                  className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col sm:flex-row"
                >
                  {/* Image Side */}
                  <div className="sm:w-48 h-40 sm:h-auto shrink-0 bg-slate-100 relative overflow-hidden">
                    {coverUrl ? (
                      <img src={coverUrl} alt={title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-slate-50">
                        <Bell className="h-8 w-8 text-slate-200" />
                      </div>
                    )}
                  </div>

                  {/* Content Side */}
                  <div className="flex-1 p-6 flex flex-col">
                    <div className="flex items-start justify-between gap-4 mb-2">
                      <h2 className="text-lg font-bold text-slate-900 leading-tight">{title}</h2>
                      {p.file && (
                        <div className="shrink-0 flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 text-amber-600 text-[10px] font-bold uppercase tracking-wider border border-amber-100">
                          <FileText className="h-3 w-3" />
                          File
                        </div>
                      )}
                    </div>

                    <p className="text-xs text-slate-400 font-medium mb-3 flex items-center gap-1.5">
                      <Calendar className="h-3 w-3 text-teal-600" />
                      {p.publishedAt ? formatDate(p.publishedAt) : ''}
                    </p>

                    <p className="text-slate-600 text-sm mb-4 line-clamp-2">{contentText}{contentText.length >= 200 ? '...' : ''}</p>

                    {p.slug && (
                      <div className="mt-auto pt-4 border-t border-slate-50">
                        <Link
                          href={`/siakad/dosen/pengumuman/${p.slug}`}
                          className="inline-flex items-center gap-2 text-teal-600 hover:text-teal-700 font-bold text-xs uppercase tracking-wide"
                        >
                          Lihat Detail
                          <ChevronRight className="h-4 w-4" />
                        </Link>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          {/* Pagination */}
          {pagination && pagination.pageCount > 1 && !searchQuery && (
            <div className="mt-8 flex items-center justify-center gap-2">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="flex items-center gap-1 px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft className="h-4 w-4" />
                Sebelumnya
              </button>

              <div className="flex items-center gap-1">
                {Array.from({ length: Math.min(5, pagination.pageCount) }, (_, i) => {
                  let pageNum: number;
                  if (pagination.pageCount <= 5) {
                    pageNum = i + 1;
                  } else if (currentPage <= 3) {
                    pageNum = i + 1;
                  } else if (currentPage >= pagination.pageCount - 2) {
                    pageNum = pagination.pageCount - 4 + i;
                  } else {
                    pageNum = currentPage - 2 + i;
                  }

                  return (
                    <button
                      key={pageNum}
                      onClick={() => setCurrentPage(pageNum)}
                      className={`px-3 py-2 rounded-lg border transition-colors ${currentPage === pageNum
                        ? 'bg-teal-600 text-white border-teal-600'
                        : 'border-slate-300 text-slate-700 hover:bg-slate-50'
                        }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}
              </div>

              <button
                onClick={() => setCurrentPage((p) => Math.min(pagination.pageCount, p + 1))}
                disabled={currentPage === pagination.pageCount}
                className="flex items-center gap-1 px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Selanjutnya
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}

          {pagination && (
            <div className="mt-4 text-center text-sm text-slate-600">
              Menampilkan {((currentPage - 1) * itemsPerPage) + 1} - {Math.min(currentPage * itemsPerPage, pagination.total)} dari {pagination.total} pengumuman
            </div>
          )}
        </>
      )}
    </div>
  );
}
