'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { getPengumuman } from '../lib/api';
import { Bell, Calendar, FileText, Search, ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { showToast } from '../components/Toast';

export default function PengumumanPage() {
  const { token, isDosen } = useAuth();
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
        const res = await getPengumuman(token, itemsPerPage, isDosen ? 'dosen' : 'mahasiswa', currentPage);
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
  }, [token, currentPage, isDosen]);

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

  const filteredPengumuman = pengumumanList.filter((p) =>
    p.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.content?.toLowerCase().includes(searchQuery.toLowerCase())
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
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Pengumuman</h1>
          <p className="text-slate-600 mt-2">Informasi dan pengumuman penting untuk mahasiswa</p>
        </div>
      </div>

      {/* Search */}
      <div className="mb-6">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-slate-400" />
          <input
            type="text"
            placeholder="Cari pengumuman..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-4 py-3 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
        </div>
      </div>

      {/* Pengumuman List */}
      {filteredPengumuman.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-sm">
          <Bell className="h-12 w-12 text-slate-300 mx-auto mb-4" />
          <p className="text-slate-600">
            {searchQuery ? 'Tidak ada pengumuman yang sesuai dengan pencarian' : 'Belum ada pengumuman'}
          </p>
        </div>
      ) : (
        <>
          <div className="space-y-4">
            {filteredPengumuman.map((pengumuman) => {
              // Extract text from content (remove HTML tags)
              const contentText = pengumuman.content
                ? pengumuman.content.replace(/<[^>]+>/g, '').substring(0, 200)
                : '';
              
              return (
                <div
                  key={pengumuman.id}
                  className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-teal-500 to-cyan-500 flex items-center justify-center">
                          <Bell className="h-5 w-5 text-white" />
                        </div>
                        <div className="flex-1">
                          <h3 className="text-lg font-semibold text-slate-900 mb-1">
                            {pengumuman.title || 'Tanpa Judul'}
                          </h3>
                          <div className="flex items-center gap-4 text-sm text-slate-500">
                            <div className="flex items-center gap-1">
                              <Calendar className="h-4 w-4" />
                              <span>{formatDate(pengumuman.publishedAt)}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                      {contentText && (
                        <p className="text-slate-600 mt-3 line-clamp-3">{contentText}...</p>
                      )}
                    </div>
                  </div>
                  {pengumuman.slug && (
                    <div className="mt-4 pt-4 border-t border-slate-200">
                      <Link
                        href={`/siakad/pengumuman/${pengumuman.slug}`}
                        className="inline-flex items-center gap-2 text-teal-600 hover:text-teal-700 font-medium text-sm"
                      >
                        <FileText className="h-4 w-4" />
                        Baca Selengkapnya
                      </Link>
                    </div>
                  )}
                </div>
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
