'use client';

import { useAuth } from '../contexts/AuthContext';
import { Bell, Calendar, FileText, ChevronLeft, ChevronRight } from 'lucide-react';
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
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900">Pengumuman</h1>
          <p className="text-slate-600 mt-2">Informasi dan pengumuman penting untuk mahasiswa</p>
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
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Pengumuman</h1>
          <p className="text-slate-600 mt-2">Informasi dan pengumuman penting untuk mahasiswa</p>
        </div>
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
          <div className="space-y-4">
            {pengumumanList.map((pengumuman) => {
              const contentText = pengumuman.content
                ? stripHtml(pengumuman.content).substring(0, 200)
                : '';
              
              return (
                <Link
                  key={pengumuman.id}
                  href={pengumuman.slug ? `/siakad/pengumuman/${pengumuman.slug}` : '/siakad/pengumuman'}
                  className="block bg-white rounded-xl border border-slate-200 p-6 shadow-sm hover:shadow-md hover:border-teal-300 transition-all"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <h3 className="text-lg font-semibold text-slate-900 mb-2 line-clamp-2">
                        {pengumuman.title || 'Tanpa judul'}
                      </h3>
                      {contentText && (
                        <p className="text-slate-600 text-sm line-clamp-2 mb-3">
                          {contentText}...
                        </p>
                      )}
                      <div className="flex items-center gap-4 text-xs text-slate-500">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-4 w-4" />
                          {formatDate(pengumuman.publishedAt || pengumuman.createdAt || '')}
                        </span>
                      </div>
                    </div>
                    <FileText className="h-6 w-6 text-slate-300 flex-shrink-0" />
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
                      className={`px-3 py-2 rounded-lg border transition-colors ${
                        currentPage === pageNum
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
