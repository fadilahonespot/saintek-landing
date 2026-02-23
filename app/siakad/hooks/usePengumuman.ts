import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { getPengumuman } from '../lib/api';
import { showToast } from '../components/Toast';
import { useDebounce } from './useDebounce';
import type { Pengumuman } from '../types';

/**
 * Custom hook untuk manage Pengumuman data
 */
export function usePengumuman() {
  const { token, isDosen } = useAuth();
  const [pengumumanList, setPengumumanList] = useState<Pengumuman[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearchQuery = useDebounce(searchQuery, 300);
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState<{
    page: number;
    pageSize: number;
    pageCount: number;
    total: number;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const itemsPerPage = 10;

  const loadPengumuman = useCallback(async () => {
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const res = await getPengumuman(
        token,
        itemsPerPage,
        isDosen ? 'dosen' : 'mahasiswa',
        currentPage
      );
      setPengumumanList(res.data || []);
      if (res.meta?.pagination) {
        setPagination(res.meta.pagination);
      }
    } catch (err: any) {
      const errorMsg = err?.message || 'Gagal memuat pengumuman';
      setError(errorMsg);
      showToast(errorMsg, 'error');
    } finally {
      setLoading(false);
    }
  }, [token, currentPage, isDosen, itemsPerPage]);

  // Filter pengumuman berdasarkan search query
  const filteredPengumuman = pengumumanList.filter((p) => {
    if (!debouncedSearchQuery) return true;
    const query = debouncedSearchQuery.toLowerCase();
    return (
      p.title?.toLowerCase().includes(query) ||
      p.content?.toLowerCase().includes(query) ||
      (typeof p.body === 'string' && p.body.toLowerCase().includes(query))
    );
  });

  useEffect(() => {
    loadPengumuman();
  }, [loadPengumuman]);

  return {
    pengumumanList: filteredPengumuman,
    loading,
    error,
    searchQuery,
    setSearchQuery,
    currentPage,
    setCurrentPage,
    pagination,
    loadPengumuman,
    totalItems: pagination?.total || 0,
  };
}
