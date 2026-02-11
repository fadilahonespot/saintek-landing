'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { getPengumuman } from '../../lib/api';
import { Bell, Search, FileText, ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { showToast } from '../../components/Toast';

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
      (p.content && p.content.replace(/<[^>]+>/g, '').toLowerCase().includes(searchQuery.toLowerCase()))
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
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">Pengumuman</h1>
        <p className="text-slate-600 mt-2">Informasi dan pengumuman penting</p>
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
          <div className="space-y-4">
            {filtered.map((p) => {
              const contentText = p.content
                ? p.content.replace(/<[^>]+>/g, '').substring(0, 200)
                : '';
              const title = p.title ?? p.slug ?? 'Tanpa judul';
              return (
                <article
                  key={p.id}
                  className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition-shadow"
                >
                  <h2 className="text-lg font-semibold text-slate-900 mb-2">{title}</h2>
                  <p className="text-sm text-slate-500 mb-2">
                    {p.publishedAt ? formatDate(p.publishedAt) : ''}
                  </p>
                  <p className="text-slate-600 text-sm mb-4">{contentText}{contentText.length >= 200 ? '...' : ''}</p>
                  {p.slug && (
                    <div className="pt-4 border-t border-slate-200">
                      <Link
                        href={`/siakad/dosen/pengumuman/${p.slug}`}
                        className="inline-flex items-center gap-2 text-teal-600 hover:text-teal-700 font-medium text-sm"
                      >
                        <FileText className="h-4 w-4" />
                        Baca Selengkapnya
                      </Link>
                    </div>
                  )}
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
