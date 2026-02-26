'use client';

import { useAuth } from '../contexts/AuthContext';
import { Bell, Calendar, FileText, ChevronLeft, ChevronRight } from 'lucide-react';
import { getStrapiMediaUrl } from '../lib/api';
import Link from 'next/link';
import { usePengumuman } from '../hooks/usePengumuman';
import { SkeletonList } from '../components/SkeletonLoader';
import SearchInput from '../components/SearchInput';
import EmptyState from '../components/EmptyState';
import { formatDate, stripHtml } from '../utils/format';
import type { Pengumuman } from '../types';

export default function PengumumanPage() {
  const {
    pengumumanList,
    loading,
    searchQuery,
    setSearchQuery,
    currentPage,
    setCurrentPage,
    pagination,
  } = usePengumuman();

  if (loading) {
    return (
      <div>
        <div className="mb-10">
          <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight">
            Info <span className="text-teal-600">Pengumuman</span>
          </h1>
          <p className="text-lg text-slate-500 font-medium mt-2">Dapatkan informasi terbaru seputar kegiatan akademik</p>
        </div>
        <div className="mb-6">
          <div className="w-full h-12 bg-slate-100 rounded-lg animate-pulse" />
        </div>
        <SkeletonList items={5} />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-10">
        <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight">
          Info <span className="text-teal-600">Pengumuman</span>
        </h1>
        <p className="text-lg text-slate-500 font-medium mt-2">Dapatkan informasi terbaru seputar kegiatan akademik</p>
      </div>

      {/* Search */}
      <div className="mb-6">
        <SearchInput
          placeholder="Cari pengumuman..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onClear={() => setSearchQuery('')}
        />
      </div>

      {/* Pengumuman List */}
      {pengumumanList.length === 0 ? (
        <EmptyState
          icon={Bell}
          title={searchQuery ? 'Tidak ada pengumuman yang sesuai dengan pencarian' : 'Belum ada pengumuman'}
          description={
            searchQuery
              ? 'Coba gunakan kata kunci lain atau hapus filter pencarian'
              : 'Belum ada pengumuman yang tersedia saat ini'
          }
        />
      ) : (
        <>
          <div className="space-y-6">
            {pengumumanList.map((pengumuman) => {
              const rawContent = pengumuman.content || pengumuman.body || '';
              const contentText = stripHtml(rawContent).substring(0, 160);
              const coverUrl = getStrapiMediaUrl(pengumuman.cover);

              return (
                <Link
                  key={pengumuman.id}
                  href={pengumuman.slug ? `/siakad/pengumuman/${pengumuman.slug}` : '/siakad/pengumuman'}
                  className="group bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-xl hover:border-teal-500/30 transition-all flex flex-col sm:flex-row"
                >
                  {/* Image Side */}
                  <div className="sm:w-56 h-48 sm:h-auto shrink-0 bg-slate-100 relative overflow-hidden">
                    {coverUrl ? (
                      <img src={coverUrl} alt={pengumuman.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-slate-50">
                        <Bell className="h-10 w-10 text-slate-200" />
                      </div>
                    )}
                    {/* Date Badge */}
                    <div className="absolute top-4 left-4 p-2 bg-white/95 backdrop-blur-sm rounded-xl shadow-sm border border-slate-100 flex flex-col items-center min-w-[50px]">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">
                        {new Date(pengumuman.publishedAt || pengumuman.createdAt || '').toLocaleDateString('id-ID', { month: 'short' })}
                      </span>
                      <span className="text-lg font-black text-slate-900 leading-none">
                        {new Date(pengumuman.publishedAt || pengumuman.createdAt || '').getDate()}
                      </span>
                    </div>
                  </div>

                  {/* Content Side */}
                  <div className="flex-1 p-6 flex flex-col">
                    <div className="flex items-start justify-between gap-4 mb-2">
                      <h3 className="text-xl font-bold text-slate-900 group-hover:text-teal-600 transition-colors leading-tight line-clamp-2">
                        {pengumuman.title || 'Tanpa judul'}
                      </h3>
                      {pengumuman.file && (
                        <div className="shrink-0 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 text-amber-600 text-[10px] font-bold uppercase tracking-wider border border-amber-100 shadow-sm">
                          <FileText className="h-3 w-3" />
                          Lampiran
                        </div>
                      )}
                    </div>

                    <p className="text-sm text-slate-500 line-clamp-2 mb-6 leading-relaxed">
                      {contentText}...
                    </p>

                    <div className="mt-auto flex items-center justify-between pt-4 border-t border-slate-50">
                      <div className="flex items-center gap-2 text-xs text-slate-400 font-medium">
                        <Calendar className="h-4 w-4 text-teal-500" />
                        {formatDate(pengumuman.publishedAt || pengumuman.createdAt || '')}
                      </div>

                      <div className="flex items-center gap-1 text-teal-600 font-bold text-xs uppercase tracking-widest">
                        Baca
                        <ChevronRight className="h-4 w-4" />
                      </div>
                    </div>
                  </div>
                </Link>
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

          {pagination && !searchQuery && (
            <div className="mt-4 text-center text-sm text-slate-600">
              Menampilkan {((currentPage - 1) * 10) + 1} - {Math.min(currentPage * 10, pagination.total)} dari {pagination.total} pengumuman
            </div>
          )}
        </>
      )}
    </div>
  );
}
