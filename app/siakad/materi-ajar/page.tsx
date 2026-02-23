'use client';

import { useCallback, useEffect, useState, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '../contexts/AuthContext';
import {
  getMahasiswaByUser,
  getMahasiswaDetail,
  getMateriAjarMahasiswa,
  getMateriAjarProgress,
  markMateriAjarRead,
  getMateriAjarBookmarkIds,
  toggleMateriAjarBookmark,
  getMateriAjarDownloadedIds,
  logMateriAjarDownload,
  submitMateriAjarRating,
  getMateriAjarRating,
  getMyMateriAjarRating,
  getMateriAjarStats,
} from '../lib/api';
import {
  FileText,
  ExternalLink,
  BookOpen,
  Eye,
  CheckCircle2,
  Circle,
  Clock,
  Sparkles,
  Filter,
  Link2,
  MessageCircle,
  Star,
  LayoutGrid,
  List,
  GitBranch,
  Download,
  RefreshCw,
} from 'lucide-react';
import { showToast } from '../components/Toast';
import FilePreviewModal from '../components/FilePreviewModal';
import MateriAjarCommentsModal from '../components/MateriAjarCommentsModal';
import MateriAjarRatingModal from '../components/MateriAjarRatingModal';
import MateriAjarDetailModal from '../components/MateriAjarDetailModal';
import { SkeletonTable } from '../components/SkeletonLoader';
import { useDebounce } from '../hooks/useDebounce';
import SearchInput from '../components/SearchInput';

const STRAPI_URL = process.env.NEXT_PUBLIC_STRAPI_URL || 'http://localhost:1337';

export default function MateriAjarPage() {
  const { token } = useAuth();
  const searchParams = useSearchParams();
  const [mahasiswaId, setMahasiswaId] = useState<number | null>(null);
  const [mahasiswaData, setMahasiswaData] = useState<any>(null);

  // Generate daftar tahun akademik otomatis (Berdasarkan tahun masuk s.d. 1 tahun ke depan)
  const availableYears = useMemo(() => {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();
    // Logic: Sep-Dec adalah awal tahun akademik baru (A/B)
    const activeStart = currentMonth >= 8 ? currentYear : currentYear - 1;
    const endYear = activeStart + 1; // 1 tahun ke depan

    // Default tahun masuk adalah 4 tahun lalu jika data belum dimuat
    const startYear = mahasiswaData?.tahunMasuk ? Number(mahasiswaData.tahunMasuk) : activeStart - 4;

    const years = [];
    for (let sy = endYear; sy >= startYear; sy--) {
      years.push(`${sy}/${sy + 1}`);
    }
    return years;
  }, [mahasiswaData]);

  const [tahunAkademik, setTahunAkademik] = useState('');

  // Set default tahun akademik aktif
  useEffect(() => {
    if (!tahunAkademik) {
      const fromParam = searchParams.get('tahunAkademik');
      if (fromParam) {
        setTahunAkademik(fromParam);
      } else {
        const now = new Date();
        const curYear = now.getFullYear();
        const curMonth = now.getMonth();
        const activeStart = curMonth >= 8 ? curYear : curYear - 1;
        setTahunAkademik(`${activeStart}/${activeStart + 1}`);
      }
    }
  }, [searchParams, tahunAkademik]);
  const [semester, setSemester] = useState(() => searchParams.get('semester') || 'ganjil');
  const [selectedJadwalId, setSelectedJadwalId] = useState<string>(() => searchParams.get('jadwalId') || '');
  const [list, setList] = useState<any[]>([]);
  const [jadwalList, setJadwalList] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [previewItem, setPreviewItem] = useState<any | null>(null);
  const [progressMap, setProgressMap] = useState<Record<number, { status: string; progress: number; lastAccessed: string | null; timeSpent: number }>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedJenis, setSelectedJenis] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'pertemuan' | 'title-asc' | 'title-desc'>('newest');
  const [showFilters, setShowFilters] = useState(false);
  const [commentsModalItem, setCommentsModalItem] = useState<{ id: number; judul: string } | null>(null);
  const [bookmarkIds, setBookmarkIds] = useState<number[]>([]);
  const [downloadedIds, setDownloadedIds] = useState<number[]>([]);
  const [viewMode, setViewMode] = useState<'list' | 'grid' | 'timeline'>('list');
  const [showBookmarkedOnly, setShowBookmarkedOnly] = useState(false);
  const [ratingModalItem, setRatingModalItem] = useState<{ id: number; judul: string } | null>(null);
  const [detailModalItem, setDetailModalItem] = useState<any | null>(null);
  const [statsMap, setStatsMap] = useState<Record<number, { average: number; ratingCount: number; commentCount: number }>>({});
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [pagination, setPagination] = useState<{ page: number; pageSize: number; total: number; pageCount: number }>({
    page: 1,
    pageSize: 10,
    total: 0,
    pageCount: 0,
  });

  // Normalisasi stats dari API (key bisa string dari JSON) agar statsMap[id] dan statsMap[String(id)] sama
  const setStatsFromResponse = useCallback(
    (data: Record<string | number, { average: number; ratingCount: number; commentCount: number }> | undefined) => {
      if (!data || typeof data !== 'object') {
        setStatsMap({});
        return;
      }
      const next: Record<number, { average: number; ratingCount: number; commentCount: number }> = {};
      for (const key of Object.keys(data)) {
        const val = data[key];
        if (val && typeof val.average === 'number') {
          const numKey = Number(key);
          if (!Number.isNaN(numKey)) next[numKey] = val;
        }
      }
      setStatsMap(next);
    },
    []
  );

  // Debounce search query untuk mengurangi API calls
  const debouncedSearchQuery = useDebounce(searchQuery, 300);

  const refetchStats = useCallback(async () => {
    if (!token || list.length === 0) return;
    const ids = list.map((m: any) => m.id).filter(Boolean);
    if (ids.length === 0) return;
    try {
      const res = await getMateriAjarStats(ids, token);
      setStatsFromResponse(res.data);
    } catch {
      // ignore
    }
  }, [token, list, setStatsFromResponse]);

  useEffect(() => {
    async function loadMahasiswa() {
      if (!token) return;
      try {
        const mhsInfo = await getMahasiswaByUser(token);
        if (mhsInfo) {
          setMahasiswaId(mhsInfo.id);
          // Ambil detail lengkap untuk mendapatkan tahunMasuk
          const detail = await getMahasiswaDetail(mhsInfo.id, token);
          if (detail) setMahasiswaData(detail);
        }
      } catch (error: any) {
        showToast(error?.message || 'Gagal memuat data mahasiswa', 'error');
      }
    }
    loadMahasiswa();
  }, [token]);

  const loadMateri = useCallback(async () => {
    if (!mahasiswaId || !token) {
      setList([]);
      setJadwalList([]);
      setProgressMap({});
      setPagination((p) => ({ ...p, total: 0, pageCount: 0 }));
      return;
    }
    setLoading(true);
    try {
      const res = await getMateriAjarMahasiswa(
        mahasiswaId,
        token,
        tahunAkademik,
        semester,
        selectedJadwalId ? Number(selectedJadwalId) : undefined,
        page,
        pageSize
      );
      setList(res.data || []);
      setJadwalList(res.jadwalList || []);
      if (res.pagination) setPagination(res.pagination);

      // Load progress
      try {
        const progressRes = await getMateriAjarProgress(
          mahasiswaId,
          token,
          selectedJadwalId ? Number(selectedJadwalId) : undefined
        );
        setProgressMap(progressRes.data || {});
      } catch (error: any) {
        console.error('Failed to load progress:', error);
        setProgressMap({});
      }
      // Load stats (rating rata-rata + jumlah diskusi) untuk list
      const materiIds = (res.data || []).map((m: any) => m.id).filter(Boolean);
      if (materiIds.length > 0 && token) {
        try {
          const statsRes = await getMateriAjarStats(materiIds, token);
          setStatsFromResponse(statsRes.data);
        } catch {
          setStatsMap({});
        }
      } else {
        setStatsMap({});
      }
      // Load bookmark IDs and downloaded IDs
      try {
        const [bookmarkRes, downloadRes] = await Promise.all([
          getMateriAjarBookmarkIds(mahasiswaId, token),
          getMateriAjarDownloadedIds(mahasiswaId, token),
        ]);
        setBookmarkIds(bookmarkRes.data || []);
        setDownloadedIds(downloadRes.data || []);
      } catch (e) {
        setBookmarkIds([]);
        setDownloadedIds([]);
      }
    } catch (error: any) {
      showToast(error?.message || 'Gagal memuat materi ajar', 'error');
      setList([]);
      setJadwalList([]);
      setProgressMap({});
    } finally {
      setLoading(false);
    }
  }, [mahasiswaId, token, tahunAkademik, semester, selectedJadwalId, page, pageSize]);

  useEffect(() => {
    if (mahasiswaId) loadMateri();
  }, [mahasiswaId, loadMateri]);

  const jenisLabel: Record<string, string> = { rps: 'RPS', materi: 'Materi', tugas: 'Tugas' };

  // Filter and sort logic
  const filteredAndSortedList = useMemo(() => {
    let filtered = [...list];

    // Search filter (gunakan debounced query)
    if (debouncedSearchQuery.trim()) {
      const query = debouncedSearchQuery.toLowerCase().trim();
      filtered = filtered.filter((item) => {
        const judul = (item.judul || '').toLowerCase();
        const deskripsi = (item.deskripsi || '').toLowerCase();
        return judul.includes(query) || deskripsi.includes(query);
      });
    }

    // Jenis filter
    if (selectedJenis.length > 0) {
      filtered = filtered.filter((item) => selectedJenis.includes(item.jenis));
    }

    // Bookmark filter
    if (showBookmarkedOnly && bookmarkIds.length > 0) {
      filtered = filtered.filter((item) => bookmarkIds.includes(item.id));
    }

    // Sort
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'newest':
          const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
          const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
          return dateB - dateA;
        case 'oldest':
          const dateA2 = a.createdAt ? new Date(a.createdAt).getTime() : 0;
          const dateB2 = b.createdAt ? new Date(b.createdAt).getTime() : 0;
          return dateA2 - dateB2;
        case 'pertemuan':
          const pertemuanA = a.pertemuanKe ?? 999;
          const pertemuanB = b.pertemuanKe ?? 999;
          return pertemuanA - pertemuanB;
        case 'title-asc':
          return (a.judul || '').localeCompare(b.judul || '');
        case 'title-desc':
          return (b.judul || '').localeCompare(a.judul || '');
        default:
          return 0;
      }
    });

    return filtered;
  }, [list, debouncedSearchQuery, selectedJenis, sortBy, showBookmarkedOnly, bookmarkIds]);

  const handlePreviewOpen = async (item: any) => {
    setPreviewItem(item);
    // Mark as reading when preview opens
    if (mahasiswaId && token && item.id) {
      try {
        await markMateriAjarRead(mahasiswaId, item.id, token, 'reading', 0, 0);
        // Update local progress map
        setProgressMap((prev) => ({
          ...prev,
          [item.id]: {
            status: 'reading',
            progress: prev[item.id]?.progress || 0,
            lastAccessed: new Date().toISOString(),
            timeSpent: prev[item.id]?.timeSpent || 0,
          },
        }));
      } catch (error) {
        // Silent fail
      }
    }
  };

  const handlePreviewClose = async (item: any) => {
    setPreviewItem(null);
    // Mark as completed when preview closes
    if (mahasiswaId && token && item?.id) {
      try {
        await markMateriAjarRead(mahasiswaId, item.id, token, 'completed', 100, 0);
        // Update local progress map
        setProgressMap((prev) => ({
          ...prev,
          [item.id]: {
            status: 'completed',
            progress: 100,
            lastAccessed: new Date().toISOString(),
            timeSpent: prev[item.id]?.timeSpent || 0,
          },
        }));
      } catch (error) {
        // Silent fail
      }
    }
  };

  const handleToggleBookmark = async (materiAjarId: number) => {
    if (!mahasiswaId || !token) return;
    try {
      const res = await toggleMateriAjarBookmark(mahasiswaId, materiAjarId, token);
      setBookmarkIds((prev) =>
        res.data.bookmarked ? [...prev, materiAjarId] : prev.filter((id) => id !== materiAjarId)
      );
      showToast(res.message, 'success');
    } catch (error: any) {
      showToast(error?.message || 'Gagal mengubah bookmark', 'error');
    }
  };

  const handleDownloadClick = async (item: any, fileUrl: string | null) => {
    if (mahasiswaId && token && item?.id && fileUrl) {
      try {
        await logMateriAjarDownload(mahasiswaId, item.id, token, fileUrl);
        setDownloadedIds((prev) => (prev.includes(item.id) ? prev : [...prev, item.id]));
      } catch (e) { }
    }
  };

  const getStatusBadge = (materiId: number) => {
    const progress = progressMap[materiId];
    if (!progress || progress.status === 'unread') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 text-slate-600">
          <Circle className="h-3 w-3" />
          Belum dibaca
        </span>
      );
    }
    if (progress.status === 'reading') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-100 text-amber-700">
          <Clock className="h-3 w-3" />
          Sedang dibaca
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-100 text-emerald-700">
        <CheckCircle2 className="h-3 w-3" />
        Selesai
      </span>
    );
  };

  const getNewOrUpdatedBadge = (item: any) => {
    const now = new Date();
    const createdAt = item.createdAt ? new Date(item.createdAt) : null;
    const updatedAt = item.updatedAt ? new Date(item.updatedAt) : null;
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    if (updatedAt && updatedAt > sevenDaysAgo && createdAt && updatedAt.getTime() !== createdAt.getTime()) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-bold bg-blue-500/15 text-blue-700">
          <RefreshCw className="h-3 w-3" />
          DIPERBARUI
        </span>
      );
    }

    if (createdAt && createdAt > sevenDaysAgo) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-bold bg-emerald-500/15 text-emerald-700">
          <Sparkles className="h-3 w-3" />
          BARU
        </span>
      );
    }

    return null;
  };

  const getProgressPercentage = (items: any[]) => {
    if (items.length === 0) return 0;
    const completed = items.filter((item) => progressMap[item.id]?.status === 'completed').length;
    return Math.round((completed / items.length) * 100);
  };

  /** Tampilan 5 bintang (terisi sesuai rata-rata), klik untuk buka modal ulasan */
  const renderRatingStars = (item: any, starSize: 'sm' | 'md' = 'sm') => {
    const stats = statsMap[item.id];
    if (!stats || stats.ratingCount === 0) {
      return <span className="text-slate-300">—</span>;
    }
    const filled = Math.min(5, Math.max(0, Math.round(stats.average)));
    const sizeCls = starSize === 'sm' ? 'h-4 w-4' : 'h-5 w-5';
    return (
      <button
        type="button"
        onClick={() => setRatingModalItem({ id: item.id, judul: item.judul })}
        className="inline-flex items-center gap-0.5 text-amber-500 hover:opacity-80 transition-opacity cursor-pointer"
        title={`${stats.average} dari ${stats.ratingCount} ulasan — Klik untuk lihat ulasan`}
      >
        {[1, 2, 3, 4, 5].map((i) => (
          <Star
            key={i}
            className={`${sizeCls} ${i <= filled ? 'fill-amber-500' : 'fill-none text-slate-200'}`}
          />
        ))}
      </button>
    );
  };

  // Group by jadwal/matakuliah (using filtered list)
  const groupedByJadwal = useMemo(() => {
    const grouped = new Map<number, any[]>();
    for (const item of filteredAndSortedList) {
      const jadwalId = item.jadwal?.id ?? item.jadwal;
      if (jadwalId) {
        if (!grouped.has(jadwalId)) {
          grouped.set(jadwalId, []);
        }
        grouped.get(jadwalId)!.push(item);
      }
    }
    return grouped;
  }, [filteredAndSortedList]);

  if (!mahasiswaId) {
    return (
      <div className="flex justify-center py-12">
        <div className="w-10 h-10 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">RPS / Materi Ajar</h1>
        <p className="text-slate-500 mt-1.5 text-base">
          RPS, materi ajar, dan tugas untuk matakuliah yang Anda ambil.
        </p>
      </div>

      <div className="space-y-5 mb-8">
        {/* Basic Filters - card style */}
        <div className="flex flex-wrap gap-4 p-5 rounded-2xl bg-white/80 backdrop-blur shadow-sm ring-1 ring-slate-200/60">
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Tahun Akademik</label>
            <select
              value={tahunAkademik}
              onChange={(e) => {
                setTahunAkademik(e.target.value);
                setSelectedJadwalId('');
                setPage(1);
              }}
              className="px-4 py-2.5 rounded-xl bg-slate-50 border-0 text-slate-800 font-medium focus:ring-2 focus:ring-teal-500/30 focus:bg-white transition-all outline-none"
            >
              {availableYears.map(year => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Semester</label>
            <select
              value={semester}
              onChange={(e) => {
                setSemester(e.target.value);
                setSelectedJadwalId('');
                setPage(1);
              }}
              className="px-4 py-2.5 rounded-xl bg-slate-50 border-0 text-slate-800 font-medium focus:ring-2 focus:ring-teal-500/30 focus:bg-white transition-all outline-none"
            >
              <option value="ganjil">Ganjil</option>
              <option value="genap">Genap</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Matakuliah</label>
            <select
              value={selectedJadwalId}
              onChange={(e) => {
                setSelectedJadwalId(e.target.value);
                setPage(1);
              }}
              className="px-4 py-2.5 rounded-xl bg-slate-50 border-0 text-slate-800 font-medium focus:ring-2 focus:ring-teal-500/30 focus:bg-white transition-all outline-none min-w-[220px]"
            >
              <option value="">Semua matakuliah</option>
              {jadwalList.map((j: any) => (
                <option key={j.id} value={j.id}>
                  {j.matakuliah?.nama ?? j.displayName} {j.kelas ? `(${j.kelas})` : ''}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Search and tools */}
        <div className="flex flex-wrap items-end gap-4 p-5 rounded-2xl bg-white/80 backdrop-blur shadow-sm ring-1 ring-slate-200/60">
          <div className="flex-1 min-w-[280px]">
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Cari Materi</label>
            <SearchInput
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onClear={() => setSearchQuery('')}
              placeholder="Cari berdasarkan judul atau deskripsi..."
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Urutkan</label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="px-4 py-2.5 rounded-xl bg-slate-50 border-0 text-slate-800 font-medium focus:ring-2 focus:ring-teal-500/30 focus:bg-white transition-all outline-none"
            >
              <option value="newest">Terbaru → Terlama</option>
              <option value="oldest">Terlama → Terbaru</option>
              <option value="pertemuan">Berdasarkan Pertemuan</option>
              <option value="title-asc">Judul A-Z</option>
              <option value="title-desc">Judul Z-A</option>
            </select>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium transition-all ${showFilters || selectedJenis.length > 0
                ? 'bg-teal-500 text-white shadow-md shadow-teal-500/25'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
            >
              <Filter className="h-4 w-4" />
              Filter
              {selectedJenis.length > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-white/20 text-xs font-bold">
                  {selectedJenis.length}
                </span>
              )}
            </button>
            <div className="flex items-center gap-0.5 p-1 rounded-full bg-slate-100">
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`p-2 rounded-full transition-all ${viewMode === 'list' ? 'bg-white text-teal-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                title="Tabel"
              >
                <List className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`p-2 rounded-full transition-all ${viewMode === 'grid' ? 'bg-white text-teal-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                title="Grid"
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('timeline')}
                className={`p-2 rounded-full transition-all ${viewMode === 'timeline' ? 'bg-white text-teal-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                title="Timeline"
              >
                <GitBranch className="h-4 w-4" />
              </button>
            </div>
            <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={showBookmarkedOnly}
                onChange={(e) => setShowBookmarkedOnly(e.target.checked)}
                className="rounded-md border-slate-300 text-teal-500 focus:ring-teal-500/40"
              />
              <span className="text-sm font-medium text-slate-600">Bookmark saja</span>
            </label>
          </div>
        </div>

        {/* Advanced Filters Panel */}
        {showFilters && (
          <div className="rounded-2xl bg-slate-50/80 p-5 ring-1 ring-slate-200/60">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-slate-800">Filter Lanjutan</h3>
              <button
                onClick={() => {
                  setSelectedJenis([]);
                  setShowFilters(false);
                }}
                className="text-sm font-medium text-slate-500 hover:text-teal-600 transition-colors"
              >
                Reset
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Jenis Materi</label>
              <div className="flex flex-wrap gap-2">
                {(['rps', 'materi', 'tugas'] as const).map((jenis) => (
                  <button
                    key={jenis}
                    onClick={() => {
                      setSelectedJenis((prev) =>
                        prev.includes(jenis) ? prev.filter((j) => j !== jenis) : [...prev, jenis]
                      );
                    }}
                    className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${selectedJenis.includes(jenis)
                      ? 'bg-teal-500 text-white shadow-md shadow-teal-500/20'
                      : 'bg-white text-slate-600 ring-1 ring-slate-200/80 hover:ring-teal-300 hover:text-teal-700'
                      }`}
                  >
                    {jenisLabel[jenis]}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {loading ? (
        <SkeletonTable rows={5} />
      ) : filteredAndSortedList.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 px-6 text-center rounded-2xl bg-white/80 backdrop-blur shadow-sm ring-1 ring-slate-200/60">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-slate-100 to-slate-50 flex items-center justify-center mb-5 ring-1 ring-slate-200/50">
            <FileText className="h-10 w-10 text-slate-400" />
          </div>
          <h3 className="text-xl font-bold text-slate-900 mb-2">
            {searchQuery || selectedJenis.length > 0
              ? 'Tidak ada materi yang sesuai'
              : selectedJadwalId
                ? 'Belum ada materi ajar'
                : 'Belum ada materi ajar'}
          </h3>
          <p className="text-slate-500 max-w-md mb-5 leading-relaxed">
            {searchQuery || selectedJenis.length > 0
              ? 'Tidak ada materi yang sesuai dengan filter yang dipilih. Coba ubah filter atau hapus filter untuk melihat semua materi.'
              : selectedJadwalId
                ? 'Belum ada RPS, materi ajar, atau tugas untuk matakuliah ini.'
                : 'Belum ada RPS, materi ajar, atau tugas untuk semester yang dipilih.'}
          </p>
          <div className="rounded-xl bg-teal-50/80 ring-1 ring-teal-200/50 px-5 py-4 max-w-md mb-5 text-left">
            <p className="text-sm font-semibold text-teal-800 mb-1">Saran</p>
            <p className="text-sm text-teal-700/90">
              {selectedJadwalId
                ? 'Jika Anda seharusnya memiliki materi untuk matakuliah ini, hubungi dosen pengampu melalui email atau grup kelas.'
                : 'Pilih tahun akademik, semester, atau matakuliah di atas. Jika masalah tetap ada, hubungi bagian akademik.'}
            </p>
          </div>
          {(searchQuery || selectedJenis.length > 0) && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedJenis([]);
                setShowFilters(false);
              }}
              className="px-5 py-2.5 bg-teal-500 text-white font-semibold rounded-xl shadow-lg shadow-teal-500/25 hover:bg-teal-600 transition-all"
            >
              Hapus Filter
            </button>
          )}
        </div>
      ) : viewMode === 'list' ? (
        <div className="space-y-6">
          {Array.from(groupedByJadwal.entries()).map(([jadwalId, items]) => {
            const jadwal = jadwalList.find((j: any) => j.id === jadwalId) || items[0]?.jadwal;
            const matakuliah = jadwal?.matakuliah;
            return (
              <div key={jadwalId} className="rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/60 overflow-hidden">
                <div className="px-6 py-5 bg-gradient-to-r from-slate-50 to-teal-50/30">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-xl bg-white/80 ring-1 ring-slate-200/50">
                        <BookOpen className="h-5 w-5 text-teal-600" />
                      </div>
                      <h2 className="font-bold text-slate-900 text-lg">
                        {matakuliah?.nama ?? jadwal?.displayName ?? 'Matakuliah'}
                      </h2>
                    </div>
                    <span className="text-sm font-semibold text-slate-600 bg-white/80 px-3 py-1.5 rounded-lg">
                      {getProgressPercentage(items)}% selesai
                    </span>
                  </div>
                  <p className="text-sm text-slate-500 mb-3">
                    {jadwal?.kelas && `Kelas ${jadwal.kelas} • `}
                    {jadwal?.tahunAkademik} — Semester {jadwal?.semester === 'ganjil' ? 'Ganjil' : 'Genap'}
                  </p>
                  <div className="rounded-full h-2.5 bg-slate-200/80 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-teal-500 to-teal-600 transition-all duration-500"
                      style={{ width: `${getProgressPercentage(items)}%` }}
                    />
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-slate-500 text-xs font-semibold uppercase tracking-wider">
                        <th className="py-4 px-5">Jenis</th>
                        <th className="py-4 px-5">Judul</th>
                        <th className="py-4 px-5">Deskripsi</th>
                        <th className="py-4 px-5 w-24">Pert. ke</th>
                        <th className="py-4 px-5 w-28">Tanggal</th>
                        <th className="py-4 px-5 w-32">Status</th>
                        <th className="py-4 px-5 w-20">Rating</th>
                        <th className="py-4 px-5 w-16">Diskusi</th>
                        <th className="py-4 px-5 w-28">Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((item: any) => {
                        const fileUrl = item.file?.url ? `${STRAPI_URL}${item.file.url}` : null;
                        const linkUrl = item.link || fileUrl;
                        const deskripsiShort = item.deskripsi
                          ? item.deskripsi.replace(/\s+/g, ' ').slice(0, 60) + (item.deskripsi.length > 60 ? '…' : '')
                          : '—';
                        const tanggalFormatted = item.tanggal
                          ? new Date(item.tanggal).toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })
                          : '—';
                        return (
                          <tr key={item.id} id={`materi-${item.id}`} className="border-t border-slate-100/80 hover:bg-slate-50/70 transition-colors">
                            <td className="py-3 px-5">
                              <div className="flex items-center gap-2">
                                <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-teal-500/10 text-teal-700">
                                  {jenisLabel[item.jenis] || item.jenis}
                                </span>
                                {getNewOrUpdatedBadge(item)}
                              </div>
                            </td>
                            <td className="py-3 px-5">
                              <button
                                type="button"
                                onClick={() => setDetailModalItem(item)}
                                className="text-left font-semibold text-slate-900 hover:text-teal-600 hover:underline transition-colors"
                              >
                                {item.judul}
                              </button>
                            </td>
                            <td className="py-3 px-5 text-slate-500 max-w-[200px] truncate" title={item.deskripsi || ''}>
                              <div className="space-y-1">
                                <div>{deskripsiShort}</div>
                                {item.relatedTasks && Array.isArray(item.relatedTasks) && item.relatedTasks.length > 0 && (
                                  <div className="flex flex-wrap gap-1 mt-1">
                                    {item.relatedTasks.map((task: any) => (
                                      <a
                                        key={task.id}
                                        href={`#materi-${task.id}`}
                                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-medium bg-violet-100 text-violet-700 hover:bg-violet-200 transition-colors"
                                        title={task.judul}
                                      >
                                        <Link2 className="h-3 w-3" />
                                        {task.judul?.slice(0, 20)}
                                        {task.judul && task.judul.length > 20 ? '…' : ''}
                                      </a>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </td>
                            <td className="py-3 px-5 text-slate-500">{item.pertemuanKe ?? '—'}</td>
                            <td className="py-3 px-5 text-slate-500">{tanggalFormatted}</td>
                            <td className="py-3 px-5">
                              <div className="flex items-center gap-2 flex-wrap">
                                {getStatusBadge(item.id)}
                                {downloadedIds.includes(item.id) && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-medium bg-slate-100 text-slate-600" title="Pernah diunduh">
                                    <Download className="h-3 w-3" />
                                    Diunduh
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="py-3 px-5">
                              {renderRatingStars(item)}
                            </td>
                            <td className="py-3 px-5">
                              {(() => {
                                const stats = statsMap[item.id];
                                const count = stats?.commentCount ?? 0;
                                return (
                                  <button
                                    type="button"
                                    onClick={() => setCommentsModalItem({ id: item.id, judul: item.judul })}
                                    className="inline-flex items-center gap-1.5 text-slate-600 font-medium hover:text-teal-600 hover:bg-teal-50/50 rounded-lg px-1.5 py-0.5 -mx-1.5 transition-colors"
                                    title={`${count} komentar — Klik untuk buka diskusi`}
                                  >
                                    <MessageCircle className="h-4 w-4 text-slate-400" />
                                    {count}
                                  </button>
                                );
                              })()}
                            </td>
                            <td className="py-3 px-5">
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleToggleBookmark(item.id)}
                                  className={`p-2 rounded-lg transition-colors ${bookmarkIds.includes(item.id) ? 'text-amber-500 bg-amber-50' : 'text-slate-400 hover:text-amber-500 hover:bg-slate-100'}`}
                                  title={bookmarkIds.includes(item.id) ? 'Hapus bookmark' : 'Bookmark'}
                                >
                                  <Star className={`h-4 w-4 ${bookmarkIds.includes(item.id) ? 'fill-current' : ''}`} />
                                </button>
                                {linkUrl || item.videoUrl || item.embedCode ? (
                                  <>
                                    <button
                                      onClick={() => handlePreviewOpen(item)}
                                      className="p-2 rounded-lg text-slate-500 hover:text-teal-600 hover:bg-teal-50 transition-colors"
                                      title="Preview"
                                    >
                                      <Eye className="h-4 w-4" />
                                    </button>
                                    <a
                                      href={linkUrl || undefined}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="p-2 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition-colors inline-flex"
                                      onClick={(e) => {
                                        if (!linkUrl && (item.videoUrl || item.embedCode)) {
                                          e.preventDefault();
                                          setPreviewItem(item);
                                        } else if (linkUrl) {
                                          handleDownloadClick(item, linkUrl);
                                        }
                                      }}
                                      title={item.file ? 'Unduh' : 'Buka link'}
                                    >
                                      <ExternalLink className="h-4 w-4" />
                                    </a>
                                  </>
                                ) : (
                                  <span className="w-9 h-9 inline-flex items-center justify-center text-slate-300">—</span>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredAndSortedList.map((item: any) => {
            const fileUrl = item.file?.url ? `${STRAPI_URL}${item.file.url}` : null;
            const linkUrl = item.link || fileUrl;
            const deskripsiShort = item.deskripsi ? item.deskripsi.replace(/\s+/g, ' ').slice(0, 80) + (item.deskripsi.length > 80 ? '…' : '') : '';
            const tanggalFormatted = item.tanggal ? new Date(item.tanggal).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
            return (
              <div key={item.id} id={`materi-${item.id}`} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200/60 hover:shadow-lg hover:ring-slate-300/60 transition-all flex flex-col">
                <div className="flex items-start justify-between gap-2 mb-3">
                  <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-teal-500/10 text-teal-700">{jenisLabel[item.jenis] || item.jenis}</span>
                  <div className="flex items-center gap-1">
                    {getNewOrUpdatedBadge(item)}
                    <button type="button" onClick={() => handleToggleBookmark(item.id)} className={`p-2 rounded-lg transition-colors ${bookmarkIds.includes(item.id) ? 'text-amber-500 bg-amber-50' : 'text-slate-400 hover:text-amber-500 hover:bg-slate-100'}`} title="Bookmark"><Star className={`h-4 w-4 ${bookmarkIds.includes(item.id) ? 'fill-current' : ''}`} /></button>
                  </div>
                </div>
                <button type="button" onClick={() => setDetailModalItem(item)} className="text-left w-full">
                  <h3 className="font-bold text-slate-900 mb-1.5 line-clamp-2 hover:text-teal-600 transition-colors">{item.judul}</h3>
                </button>
                {deskripsiShort && <p className="text-sm text-slate-500 line-clamp-2 mb-3">{deskripsiShort}</p>}
                <p className="text-xs text-slate-400 mb-4">Pert. {item.pertemuanKe ?? '—'} · {tanggalFormatted}</p>
                <div className="flex items-center gap-4 text-sm mb-4">
                  {renderRatingStars(item, 'md')}
                  <button
                    type="button"
                    onClick={() => setCommentsModalItem({ id: item.id, judul: item.judul })}
                    className="inline-flex items-center gap-1 text-slate-600 font-medium hover:text-teal-600 transition-colors"
                    title="Buka diskusi"
                  >
                    <MessageCircle className="h-4 w-4 text-slate-400" />
                    {statsMap[item.id]?.commentCount ?? 0} diskusi
                  </button>
                </div>
                <div className="mt-auto flex flex-wrap gap-2 items-center pt-3 border-t border-slate-100">
                  {getStatusBadge(item.id)}
                  {downloadedIds.includes(item.id) && <span className="text-xs text-slate-500 font-medium">Diunduh</span>}
                  <button onClick={() => handlePreviewOpen(item)} className="text-sm font-medium text-teal-600 hover:text-teal-700">Preview</button>
                  {linkUrl && <a href={linkUrl} target="_blank" rel="noopener noreferrer" onClick={() => handleDownloadClick(item, linkUrl)} className="text-sm font-medium text-slate-600 hover:text-slate-800">Unduh</a>}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-10">
          {Array.from(groupedByJadwal.entries()).map(([jadwalId, items]) => {
            const jadwal = jadwalList.find((j: any) => j.id === jadwalId) || items[0]?.jadwal;
            const matakuliah = jadwal?.matakuliah;
            const sortedItems = [...items].sort((a: any, b: any) => (a.pertemuanKe ?? 999) - (b.pertemuanKe ?? 999));
            return (
              <div key={jadwalId}>
                <h2 className="font-bold text-slate-900 mb-5 flex items-center gap-3">
                  <span className="p-2 rounded-xl bg-teal-500/10">
                    <BookOpen className="h-5 w-5 text-teal-600" />
                  </span>
                  {matakuliah?.nama ?? jadwal?.displayName ?? 'Matakuliah'}
                </h2>
                <div className="relative border-l-2 border-slate-200 pl-8 space-y-4">
                  {sortedItems.map((item: any) => {
                    const fileUrl = item.file?.url ? `${STRAPI_URL}${item.file.url}` : null;
                    const linkUrl = item.link || fileUrl;
                    return (
                      <div key={item.id} id={`materi-${item.id}`} className="relative">
                        <span className="absolute -left-[33px] top-2 w-4 h-4 rounded-full bg-teal-500 ring-4 ring-white shadow-sm" />
                        <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200/60 hover:shadow-md transition-shadow">
                          <div className="flex items-center gap-2 mb-2">
                            <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-teal-500/10 text-teal-700">{jenisLabel[item.jenis]}</span>
                            {getNewOrUpdatedBadge(item)}
                          </div>
                          <button type="button" onClick={() => setDetailModalItem(item)} className="text-left w-full">
                            <p className="font-bold text-slate-900 hover:text-teal-600 transition-colors">{item.judul}</p>
                          </button>
                          <p className="text-sm text-slate-500 mt-0.5">Pertemuan {item.pertemuanKe ?? '—'}</p>
                          <div className="flex items-center gap-4 text-sm mt-2">
                            {renderRatingStars(item, 'md')}
                            <button
                              type="button"
                              onClick={() => setCommentsModalItem({ id: item.id, judul: item.judul })}
                              className="inline-flex items-center gap-1 text-slate-600 font-medium hover:text-teal-600 transition-colors"
                              title="Buka diskusi"
                            >
                              <MessageCircle className="h-4 w-4 text-slate-400" />
                              {statsMap[item.id]?.commentCount ?? 0} diskusi
                            </button>
                          </div>
                          <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t border-slate-100">
                            <button onClick={() => handlePreviewOpen(item)} className="text-sm font-medium text-teal-600 hover:text-teal-700">Preview</button>
                            {linkUrl && <a href={linkUrl} target="_blank" rel="noopener noreferrer" onClick={() => handleDownloadClick(item, linkUrl)} className="text-sm font-medium text-slate-600 hover:text-slate-800">Unduh</a>}
                            <button type="button" onClick={() => handleToggleBookmark(item.id)} className={`p-1.5 rounded-lg ${bookmarkIds.includes(item.id) ? 'text-amber-500 bg-amber-50' : 'text-slate-400 hover:bg-slate-100'}`}><Star className={`h-4 w-4 ${bookmarkIds.includes(item.id) ? 'fill-current' : ''}`} /></button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {!loading && filteredAndSortedList.length > 0 && pagination.pageCount > 0 && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white/80 backdrop-blur px-5 py-4 shadow-sm ring-1 ring-slate-200/60">
          <p className="text-sm text-slate-600">
            Menampilkan{' '}
            <span className="font-medium text-slate-800">
              {(pagination.page - 1) * pagination.pageSize + 1}–{Math.min(pagination.page * pagination.pageSize, pagination.total)}
            </span>{' '}
            dari <span className="font-medium text-slate-800">{pagination.total}</span> materi
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={pagination.page <= 1}
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-medium hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Sebelumnya
            </button>
            <span className="text-sm text-slate-600 px-2">
              Halaman {pagination.page} / {pagination.pageCount}
            </span>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(pagination.pageCount, p + 1))}
              disabled={pagination.page >= pagination.pageCount}
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-medium hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Selanjutnya
            </button>
          </div>
        </div>
      )}

      {/* File Preview Modal */}
      {previewItem && (
        <FilePreviewModal
          isOpen={!!previewItem}
          onClose={() => handlePreviewClose(previewItem)}
          file={
            previewItem.file
              ? {
                url: previewItem.file.url,
                name: previewItem.file.name,
                mime: previewItem.file.mime,
              }
              : undefined
          }
          link={previewItem.link}
          embedCode={previewItem.embedCode}
          videoUrl={previewItem.videoUrl}
          title={previewItem.judul}
        />
      )}

      {/* Comments / Diskusi Modal */}
      {commentsModalItem && (
        <MateriAjarCommentsModal
          isOpen={!!commentsModalItem}
          onClose={() => setCommentsModalItem(null)}
          onSuccess={refetchStats}
          materiAjarId={commentsModalItem.id}
          materiJudul={commentsModalItem.judul}
          mahasiswaId={mahasiswaId}
          dosenId={null}
          token={token}
        />
      )}

      {/* Rating Modal */}
      {ratingModalItem && (
        <MateriAjarRatingModal
          isOpen={!!ratingModalItem}
          onClose={() => setRatingModalItem(null)}
          onSuccess={refetchStats}
          materiAjarId={ratingModalItem.id}
          materiJudul={ratingModalItem.judul}
          mahasiswaId={mahasiswaId}
          token={token}
        />
      )}

      {/* Detail Modal (dari klik judul) */}
      <MateriAjarDetailModal
        isOpen={!!detailModalItem}
        onClose={() => setDetailModalItem(null)}
        item={detailModalItem}
        strapiUrl={STRAPI_URL}
        variant="mahasiswa"
        statusBadge={detailModalItem ? getStatusBadge(detailModalItem.id) : undefined}
        stats={detailModalItem ? statsMap[detailModalItem.id] : undefined}
        isBookmarked={detailModalItem ? bookmarkIds.includes(detailModalItem.id) : false}
        isDownloaded={detailModalItem ? downloadedIds.includes(detailModalItem.id) : false}
        onToggleBookmark={detailModalItem ? () => handleToggleBookmark(detailModalItem.id) : undefined}
        onPreview={detailModalItem ? () => { setPreviewItem(detailModalItem); setDetailModalItem(null); } : undefined}
        onOpenDiskusi={detailModalItem ? () => { setCommentsModalItem({ id: detailModalItem.id, judul: detailModalItem.judul }); setDetailModalItem(null); } : undefined}
        onOpenRating={detailModalItem ? () => { setRatingModalItem({ id: detailModalItem.id, judul: detailModalItem.judul }); setDetailModalItem(null); } : undefined}
        onDownload={detailModalItem ? (url) => handleDownloadClick(detailModalItem, url) : undefined}
      />
    </div>
  );
}
