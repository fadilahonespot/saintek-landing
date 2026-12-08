'use client';

import { useCallback, useEffect, useState, useMemo, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '../contexts/AuthContext';
import {
  getMahasiswaByUser,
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
  listMyTugasSubmissions,
  getMyQuizSubmission,
  getTahunAkademikAktif,
  getStrapiMediaUrl,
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
  CheckCircle,
  Gamepad2,
  ChevronRight,
} from 'lucide-react';
import { showToast } from '../components/Toast';
import FilePreviewModal from '../components/FilePreviewModal';
import MateriAjarCommentsModal from '../components/MateriAjarCommentsModal';
import MateriAjarRatingModal from '../components/MateriAjarRatingModal';
import MateriAjarDetailModal from '../components/MateriAjarDetailModal';
import { SkeletonTable } from '../components/SkeletonLoader';
import { useDebounce } from '../hooks/useDebounce';
import { downloadFile } from '../utils/download';
import SearchInput from '../components/SearchInput';
import QuizModal from '../components/QuizModal';
import { HelpCircle } from 'lucide-react';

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

  const [tahunAkademik, setTahunAkademik] = useState(() => searchParams.get('tahunAkademik') || '');
  const [semester, setSemester] = useState(() => searchParams.get('semester') || '');
  const [activeConfig, setActiveConfig] = useState<{ tahunAkademik: string; semester: string } | null>(null);

  // Load active academic config
  useEffect(() => {
    if (!token) return;
    getTahunAkademikAktif(token).then((res) => {
      if (res.data) {
        setActiveConfig(res.data);
        if (!tahunAkademik) setTahunAkademik(res.data.tahunAkademik);
        if (!semester) setSemester(res.data.semester);
      }
    });
  }, [token]);

  const [selectedJadwalId, setSelectedJadwalId] = useState<string>(() => searchParams.get('jadwalId') || '');
  const [list, setList] = useState<any[]>([]);
  const [jadwalList, setJadwalList] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [previewItem, setPreviewItem] = useState<any | null>(null);
  const [progressMap, setProgressMap] = useState<Record<number, { status: string; progress: number; lastAccessed: string | null; timeSpent: number }>>({});
  const [submissionsMap, setSubmissionsMap] = useState<Record<number, any>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedJenis, setSelectedJenis] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'deadline' | 'pertemuan' | 'title-asc' | 'title-desc'>('pertemuan');
  const [showFilters, setShowFilters] = useState(false);
  const [commentsModalItem, setCommentsModalItem] = useState<{ id: number; judul: string } | null>(null);
  const [bookmarkIds, setBookmarkIds] = useState<number[]>([]);
  const [downloadedIds, setDownloadedIds] = useState<number[]>([]);
  const [viewMode, setViewMode] = useState<'list' | 'grid' | 'timeline'>('list');
  const [showBookmarkedOnly, setShowBookmarkedOnly] = useState(false);
  const [ratingModalItem, setRatingModalItem] = useState<{ id: number; judul: string } | null>(null);
  const [detailModalItem, setDetailModalItem] = useState<any | null>(null);
  const [quizModalItem, setQuizModalItem] = useState<any | null>(null);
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
          setMahasiswaData(mhsInfo);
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
      setSubmissionsMap({});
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

      // Load submissions
      try {
        const subRes = await listMyTugasSubmissions(String(mahasiswaId), token);
        const nextSub: Record<number, any> = {};
        (subRes.data || []).forEach((s: any) => {
          if (s.materiAjar?.id) nextSub[s.materiAjar.id] = s;
        });

        // Load quiz submissions for the loaded kuis items
        const kuisItems = (res.data || []).filter((m: any) => m.jenis === 'kuis');
        if (kuisItems.length > 0) {
          await Promise.allSettled(
            kuisItems.map(async (kuis) => {
              try {
                const quizRes = await getMyQuizSubmission(mahasiswaId, kuis.id, token);
                if (quizRes.data) {
                  nextSub[kuis.id] = quizRes.data;
                }
              } catch (e) {
                // ignore error per quiz
              }
            })
          );
        }

        setSubmissionsMap(nextSub);
      } catch (e) {
        console.error('Failed to load submissions:', e);
        setSubmissionsMap({});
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

  const autoOpenedMateriRef = useRef<string | null>(null);

  // Handle auto-open comment modal from query param (notification link)
  useEffect(() => {
    const materiIdFromParam = searchParams.get('materi');
    if (!materiIdFromParam) {
      autoOpenedMateriRef.current = null;
      return;
    }

    if (materiIdFromParam && list.length > 0 && autoOpenedMateriRef.current !== materiIdFromParam) {
      const item = list.find((m: any) => String(m.id) === materiIdFromParam);
      if (item) {
        setCommentsModalItem({ id: item.id, judul: item.judul });
        autoOpenedMateriRef.current = materiIdFromParam;
        // Scroll to the item if possible
        const el = document.getElementById(`materi-${item.id}`);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }, [searchParams, list]);

  const jenisLabel: Record<string, string> = { rps: 'RPS', materi: 'Materi', tugas: 'Tugas', kuis: 'Kuis' };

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
          const tA = a.tanggal || a.createdAt || 0;
          const tB = b.tanggal || b.createdAt || 0;
          return new Date(tB).getTime() - new Date(tA).getTime();
        case 'oldest':
          const tA2 = a.tanggal || a.createdAt || 0;
          const tB2 = b.tanggal || b.createdAt || 0;
          return new Date(tA2).getTime() - new Date(tB2).getTime();
        case 'deadline':
          // Deadline terdekat di atas. Jika tidak ada deadline, taruh di bawah.
          const dA = a.deadline ? new Date(a.deadline).getTime() : Infinity;
          const dB = b.deadline ? new Date(b.deadline).getTime() : Infinity;
          return dA - dB;
        case 'pertemuan':
          const pertemuanA = a.pertemuanKe ?? 0;
          const pertemuanB = b.pertemuanKe ?? 0;
          return pertemuanB - pertemuanA;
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

  /**
   * Lampiran file diunduh via blob (hindari about:blank#blocked akibat popup),
   * sedangkan tautan eksternal tetap dibuka di tab baru.
   */
  const handleAttachmentClick = (
    e: React.MouseEvent,
    item: any,
    fileUrl: string | null,
    linkUrl: string | null
  ) => {
    if (!linkUrl) return;
    handleDownloadClick(item, linkUrl);
    if (item.file && fileUrl) {
      e.preventDefault();
      downloadFile(fileUrl, item.file.name);
    }
  };

  const getStatusBadge = (materiId: number) => {
    if (submissionsMap[materiId]) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-100 text-emerald-700">
          <CheckCircle2 className="h-3 w-3" />
          Selesai
        </span>
      );
    }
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
    const completed = items.filter((item) => {
      if (submissionsMap[item.id]) return true;
      return progressMap[item.id]?.status === 'completed';
    }).length;
    return Math.round((completed / items.length) * 100);
  };

  /** Tampilan 5 bintang (terisi sesuai rata-rata), klik untuk buka modal ulasan */
  const renderRatingStars = (item: any, starSize: 'sm' | 'md' = 'sm') => {
    const stats = statsMap[item.id];
    // Jika belum ada ulasan, tampilkan 5 bintang kosong (filled = 0)
    const average = stats?.average ?? 0;
    const count = stats?.ratingCount ?? 0;
    const filled = Math.min(5, Math.max(0, Math.round(average)));
    const sizeCls = starSize === 'sm' ? 'h-4 w-4' : 'h-5 w-5';

    return (
      <button
        type="button"
        onClick={() => setRatingModalItem({ id: item.id, judul: item.judul })}
        className="inline-flex items-center gap-0.5 text-amber-500 hover:opacity-80 transition-opacity cursor-pointer group/stars"
        title={count > 0 ? `${average} dari ${count} ulasan — Klik untuk beri ulasan` : 'Belum ada ulasan — Klik untuk beri ulasan'}
      >
        {[1, 2, 3, 4, 5].map((i) => (
          <Star
            key={i}
            className={`${sizeCls} transition-all ${i <= filled ? 'fill-amber-500' : 'fill-none text-slate-200 group-hover/stars:text-slate-300'}`}
          />
        ))}
        {count > 0 && <span className="ml-1 text-[10px] font-bold text-slate-400 group-hover/stars:text-teal-600">({count})</span>}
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
      <div className="mb-10">
        <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight">
          Materi <span className="text-teal-600">Perkuliahan</span>
        </h1>
        <p className="text-lg text-slate-500 font-medium mt-2">
          Akses RPS, materi ajar, dan tugas kuliah Anda di sini
        </p>
      </div>

      <div className="space-y-5 mb-8">
        {/* Basic Filters - card style */}
        <div className="flex flex-wrap gap-4 p-5 rounded-3xl bg-white/80 backdrop-blur shadow-sm ring-1 ring-slate-200/60">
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
              {!tahunAkademik && <option value="">Memuat...</option>}
              {availableYears.map((year) => (
                <option key={year} value={year}>
                  {year} {activeConfig?.tahunAkademik === year ? '(Aktif)' : ''}
                </option>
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
              {!semester && <option value="">Memuat...</option>}
              <option value="ganjil">Ganjil {activeConfig?.semester === 'ganjil' ? '(Aktif)' : ''}</option>
              <option value="genap">Genap {activeConfig?.semester === 'genap' ? '(Aktif)' : ''}</option>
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
        <div className="flex flex-wrap items-end gap-4 p-5 rounded-3xl bg-white/80 backdrop-blur shadow-sm ring-1 ring-slate-200/60">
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
              <option value="newest">Terbaru Rilis</option>
              <option value="oldest">Terlama Rilis</option>
              <option value="deadline">Deadline Terdekat</option>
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
          <div className="rounded-3xl bg-slate-50/80 p-5 ring-1 ring-slate-200/60">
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
                {(['rps', 'materi', 'tugas', 'kuis'] as const).map((jenis) => (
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
        <div className="flex flex-col items-center justify-center py-16 px-6 text-center rounded-3xl bg-white/80 backdrop-blur shadow-sm ring-1 ring-slate-200/60">
          <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-slate-100 to-slate-50 flex items-center justify-center mb-6 ring-1 ring-slate-200/50">
            <FileText className="h-12 w-12 text-slate-300" />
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
        <div className="space-y-8">
          {Array.from(groupedByJadwal.entries()).map(([jadwalId, items]) => {
            const jadwal = jadwalList.find((j: any) => j.id === jadwalId) || items[0]?.jadwal;
            const matakuliah = jadwal?.matakuliah;
            return (
              <div key={jadwalId} className="group/matakuliah">
                <div className="flex items-center justify-between mb-4 px-2">
                  <div className="flex items-center gap-4">
                    <div className="p-3 rounded-2xl bg-teal-500 shadow-lg shadow-teal-500/20 ring-4 ring-white">
                      <BookOpen className="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <h2 className="font-bold text-slate-900 text-xl">
                        {matakuliah?.nama ?? jadwal?.displayName ?? 'Matakuliah'}
                      </h2>
                      <p className="text-sm text-slate-500 font-medium">
                        {jadwal?.kelas && `Kelas ${jadwal.kelas} • `}
                        {jadwal?.tahunAkademik} • Semester {jadwal?.semester === 'ganjil' ? 'Ganjil' : 'Genap'}
                      </p>
                    </div>
                  </div>
                  <div className="text-right hidden sm:block">
                    <div className="flex items-center gap-2 mb-1 justify-end">
                      <span className="text-xs font-bold text-teal-600 uppercase tracking-widest bg-teal-50 px-2 py-1 rounded-lg">PROGRES BELAJAR</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-32 h-2 rounded-full bg-slate-100 overflow-hidden ring-1 ring-slate-200/50">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-teal-400 to-teal-600 transition-all duration-700"
                          style={{ width: `${getProgressPercentage(items)}%` }}
                        />
                      </div>
                      <span className="text-sm font-bold text-slate-700">{getProgressPercentage(items)}%</span>
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-3xl shadow-sm ring-1 ring-slate-200/60 overflow-hidden divide-y divide-slate-100">
                  {items.map((item: any) => {
                    const fileUrl = item.file?.url ? getStrapiMediaUrl(item.file.url) : null;
                    const linkUrl = item.link || fileUrl;
                    const stats = statsMap[item.id];
                    const diskusCount = stats?.commentCount ?? 0;
                    const deadlineDate = item.deadline ? new Date(item.deadline) : null;
                    const isOverdue = item.jenis === 'tugas' && deadlineDate && deadlineDate < new Date() && !submissionsMap[item.id];

                    return (
                      <div
                        key={item.id}
                        id={`materi-${item.id}`}
                        className={`group/item p-4 sm:p-5 transition-all hover:bg-slate-50/50 flex flex-col md:flex-row gap-4 md:items-center ${isOverdue ? 'bg-rose-50/30' : ''}`}
                      >
                        {/* Type & Meeting Info */}
                        <div className="flex items-center gap-4 md:w-48 shrink-0">
                          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-transform group-hover/item:scale-110 duration-300 ${item.jenis === 'tugas' ? 'bg-violet-50 text-violet-600 ring-1 ring-violet-200/50' :
                            item.jenis === 'rps' ? 'bg-teal-50 text-teal-600 ring-1 ring-teal-200/50' :
                              item.jenis === 'kuis' ? 'bg-rose-50 text-rose-600 ring-1 ring-rose-200/50' :
                                'bg-blue-50 text-blue-600 ring-1 ring-blue-200/50'
                            }`}>
                            {item.jenis === 'kuis' ? <Gamepad2 className="h-6 w-6" /> : <FileText className="h-6 w-6" />}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">PERTEMUAN</span>
                              <span className="text-sm font-black text-slate-600">{item.pertemuanKe ?? '-'}</span>
                            </div>
                            <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase ${item.jenis === 'tugas' ? 'bg-violet-100 text-violet-700' :
                              item.jenis === 'rps' ? 'bg-teal-100 text-teal-700' :
                                item.jenis === 'kuis' ? 'bg-rose-100 text-rose-700' :
                                  'bg-blue-100 text-blue-700'
                              }`}>
                              {jenisLabel[item.jenis] || item.jenis}
                            </span>
                          </div>
                        </div>

                        {/* Title & Description */}
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <button
                              type="button"
                              onClick={() => setDetailModalItem(item)}
                              className="text-left font-bold text-slate-900 hover:text-teal-600 transition-colors text-base line-clamp-1"
                            >
                              {item.judul}
                            </button>
                            {getNewOrUpdatedBadge(item)}
                          </div>
                          <p className="text-sm text-slate-500 line-clamp-1 italic">
                            {item.deskripsi || 'Tidak ada deskripsi'}
                          </p>

                          {/* Rich meta tags for mobile/tablet */}
                          <div className="mt-2 flex flex-wrap items-center gap-3 md:hidden">
                            <div className="flex shadow-sm ring-1 ring-slate-100 rounded-lg p-0.5 bg-white">
                              {renderRatingStars(item)}
                            </div>
                            {getStatusBadge(item.id)}
                            {item.jenis === 'tugas' && (
                              <div className={`px-2 py-1 rounded text-[10px] font-bold ${isOverdue ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-600'}`}>
                                DEADLINE: {deadlineDate ? deadlineDate.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }) : '-'}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Status & Deadline (Desktop Only) */}
                        <div className="hidden md:flex flex-col items-end gap-2 w-44 shrink-0">
                          <div className="flex shadow-sm ring-1 ring-slate-100 rounded-lg p-1 bg-white">
                            {renderRatingStars(item)}
                          </div>
                          {getStatusBadge(item.id)}
                          {item.jenis === 'tugas' && (
                            <div className="text-right">
                              <p className={`text-[10px] font-bold tracking-widest uppercase ${isOverdue ? 'text-rose-500' : 'text-slate-400'}`}>
                                {isOverdue ? 'TERLAMBAT' : 'DEADLINE'}
                              </p>
                              <p className={`text-xs font-black ${isOverdue ? 'text-rose-600' : 'text-slate-700'}`}>
                                {deadlineDate ? deadlineDate.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '-'}
                              </p>
                            </div>
                          )}
                          {item.jenis !== 'tugas' && item.tanggal && (
                            <div className="text-right">
                              <p className="text-[10px] font-bold text-slate-400 tracking-widest uppercase">DIRILIS</p>
                              <p className="text-xs font-bold text-slate-700">
                                {new Date(item.tanggal).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}
                              </p>
                            </div>
                          )}
                        </div>

                        {/* Action Bar */}
                        <div className="flex items-center justify-between md:justify-end gap-2 pt-3 md:pt-0 border-t md:border-t-0 border-slate-100 md:w-48 shrink-0">
                          <button
                            type="button"
                            onClick={() => setCommentsModalItem({ id: item.id, judul: item.judul })}
                            className="p-2.5 rounded-xl bg-slate-100 text-slate-500 hover:bg-teal-50 hover:text-teal-600 transition-all relative group/diskusi"
                            title="Buka diskusi"
                          >
                            <MessageCircle className="h-4.5 w-4.5" />
                            {diskusCount > 0 && (
                              <span className="absolute -top-1 -right-1 w-4 h-4 bg-teal-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center ring-2 ring-white">
                                {diskusCount}
                              </span>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleToggleBookmark(item.id)}
                            className={`p-2.5 rounded-xl transition-all ${bookmarkIds.includes(item.id) ? 'text-amber-500 bg-amber-50 ring-1 ring-amber-200' : 'text-slate-400 bg-slate-100 hover:text-amber-500 hover:bg-amber-50'}`}
                            title="Bookmark"
                          >
                            <Star className={`h-4.5 w-4.5 ${bookmarkIds.includes(item.id) ? 'fill-current' : ''}`} />
                          </button>

                          {(linkUrl || item.videoUrl || item.embedCode) && (
                            <>
                              <button
                                onClick={() => handlePreviewOpen(item)}
                                className="p-2.5 rounded-xl bg-slate-100 text-teal-600 hover:bg-teal-600 hover:text-white transition-all"
                                title="Pratinjau"
                              >
                                <Eye className="h-4.5 w-4.5" />
                              </button>
                              <a
                                href={linkUrl || undefined}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="p-2.5 rounded-xl bg-teal-50 text-teal-600 hover:bg-teal-600 hover:text-white transition-all"
                                onClick={(e) => {
                                  if (!linkUrl && (item.videoUrl || item.embedCode)) {
                                    e.preventDefault();
                                    handlePreviewOpen(item);
                                  } else {
                                    handleAttachmentClick(e, item, fileUrl, linkUrl);
                                  }
                                }}
                                title={item.file ? 'Unduh File' : 'Buka Link'}
                              >
                                <ExternalLink className="h-4.5 w-4.5" />
                              </a>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredAndSortedList.map((item: any) => {
            const fileUrl = item.file?.url ? getStrapiMediaUrl(item.file.url) : null;
            const linkUrl = item.link || fileUrl;
            const deskripsiShort = item.deskripsi ? item.deskripsi.replace(/\s+/g, ' ').slice(0, 80) + (item.deskripsi.length > 80 ? '…' : '') : '';
            const tanggalFormatted = item.tanggal ? new Date(item.tanggal).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
            return (
              <div
                key={item.id}
                id={`materi-${item.id}`}
                className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200/60 hover:shadow-xl hover:shadow-slate-200/40 hover:-translate-y-1 transition-all flex flex-col group/card"
              >
                <div className="flex items-start justify-between gap-2 mb-4">
                  <div className={`p-2 rounded-xl ${item.jenis === 'tugas' ? 'bg-violet-50 text-violet-600' :
                    item.jenis === 'rps' ? 'bg-teal-50 text-teal-600' : 'bg-blue-50 text-blue-600'
                    }`}>
                    <FileText className="h-5 w-5" />
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleToggleBookmark(item.id)}
                      className={`p-2 rounded-xl transition-all ${bookmarkIds.includes(item.id) ? 'text-amber-500 bg-amber-50 shadow-inner' : 'text-slate-400 hover:text-amber-500 hover:bg-slate-100'}`}
                      title="Bookmark"
                    >
                      <Star className={`h-4 w-4 ${bookmarkIds.includes(item.id) ? 'fill-current' : ''}`} />
                    </button>
                    {getNewOrUpdatedBadge(item)}
                  </div>
                </div>

                <div className="mb-4">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Pertemuan {item.pertemuanKe ?? '-'}</span>
                  <button type="button" onClick={() => setDetailModalItem(item)} className="text-left w-full group">
                    <h3 className="font-bold text-slate-900 mb-2 line-clamp-2 group-hover:text-teal-600 transition-colors text-lg leading-snug">{item.judul}</h3>
                  </button>
                  {deskripsiShort && <p className="text-sm text-slate-500 line-clamp-2 leading-relaxed">{deskripsiShort}</p>}
                </div>

                <div className="mt-auto">
                  <div className="flex flex-col gap-2 py-4 border-t border-slate-50">
                    <div className="flex items-center justify-between">
                      {getStatusBadge(item.id)}
                      {item.jenis === 'tugas' && (
                        <span className="text-[10px] font-black text-rose-500 bg-rose-50 px-2 py-0.5 rounded">TUGAS</span>
                      )}
                    </div>
                    {item.jenis === 'tugas' && item.deadline && (
                      <div className="flex items-center justify-between text-[11px] font-bold">
                        <span className="text-slate-400">DEADLINE</span>
                        <span className="text-rose-500">{new Date(item.deadline).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t border-slate-50">
                    <div className="flex items-center gap-2">
                      {renderRatingStars(item)}
                    </div>
                    <button
                      type="button"
                      onClick={() => setCommentsModalItem({ id: item.id, judul: item.judul })}
                      className="inline-flex items-center gap-1 text-slate-500 font-bold hover:text-teal-600 transition-colors text-xs"
                    >
                      <MessageCircle className="h-4 w-4" />
                      {statsMap[item.id]?.commentCount ?? 0}
                    </button>
                  </div>

                  <div className="flex items-center gap-2 mt-4">
                    <button
                      onClick={() => handlePreviewOpen(item)}
                      className="flex-1 px-4 py-2 rounded-xl bg-teal-50 text-teal-700 text-sm font-bold hover:bg-teal-100 transition-colors flex items-center justify-center gap-2"
                    >
                      <Eye className="h-4 w-4" />
                      Buka
                    </button>
                    {linkUrl && (
                      <a
                        href={linkUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => handleAttachmentClick(e, item, fileUrl, linkUrl)}
                        className="p-2 rounded-xl bg-slate-50 text-slate-500 hover:bg-slate-100 transition-colors"
                        title="Unduh"
                      >
                        <Download className="h-4 w-4" />
                      </a>
                    )}
                  </div>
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
                    const fileUrl = item.file?.url ? getStrapiMediaUrl(item.file.url) : null;
                    const linkUrl = item.link || fileUrl;
                    return (
                      <div key={item.id} id={`materi-${item.id}`} className="relative">
                        <span className="absolute -left-[33px] top-2 w-4 h-4 rounded-full bg-teal-500 ring-4 ring-white shadow-sm" />
                        <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200/60 hover:shadow-md transition-shadow">
                          <div className="flex items-center gap-2 mb-2">
                            <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-teal-500/10 text-teal-700">{jenisLabel[item.jenis]}</span>
                            {getNewOrUpdatedBadge(item)}
                          </div>
                          <button type="button" onClick={() => setDetailModalItem(item)} className="text-left w-full group">
                            <p className="font-bold text-slate-900 group-hover:text-teal-600 transition-colors">{item.judul}</p>
                          </button>
                          <p className="text-sm text-slate-500 mt-0.5">Pertemuan {item.pertemuanKe ?? '—'}</p>
                          <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-[11px] font-medium border-t border-slate-50 pt-1.5 uppercase tracking-wider">
                            <span className="text-teal-600">Terbit: {new Date(item.tanggal).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
                            {item.jenis === 'tugas' && item.deadline && (
                              <span className="text-rose-500">Deadline: {new Date(item.deadline).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
                            )}
                          </div>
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
                            {linkUrl && <a href={linkUrl} target="_blank" rel="noopener noreferrer" onClick={(e) => handleAttachmentClick(e, item, fileUrl, linkUrl)} className="text-sm font-medium text-slate-600 hover:text-slate-800">Unduh</a>}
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
        token={token}
        mahasiswaId={mahasiswaId}
        statusBadge={detailModalItem ? getStatusBadge(detailModalItem.id) : undefined}
        stats={detailModalItem ? statsMap[detailModalItem.id] : undefined}
        isBookmarked={detailModalItem ? bookmarkIds.includes(detailModalItem.id) : false}
        isDownloaded={detailModalItem ? downloadedIds.includes(detailModalItem.id) : false}
        onToggleBookmark={detailModalItem ? () => handleToggleBookmark(detailModalItem.id) : undefined}
        onPreview={detailModalItem ? () => { setPreviewItem(detailModalItem); setDetailModalItem(null); } : undefined}
        onOpenDiskusi={detailModalItem ? () => { setCommentsModalItem({ id: detailModalItem.id, judul: detailModalItem.judul }); setDetailModalItem(null); } : undefined}
        onOpenRating={detailModalItem ? () => { setRatingModalItem({ id: detailModalItem.id, judul: detailModalItem.judul }); setDetailModalItem(null); } : undefined}
        onOpenQuiz={detailModalItem?.jenis === 'kuis' ? () => { setQuizModalItem(detailModalItem); setDetailModalItem(null); } : undefined}
        onDownload={detailModalItem ? (url) => handleDownloadClick(detailModalItem, url) : undefined}
        onSubmissionSuccess={() => loadMateri()}
      />

      {/* Quiz Modal */}
      {quizModalItem && (
        <QuizModal
          isOpen={!!quizModalItem}
          onClose={(refetch) => {
            setQuizModalItem(null);
            if (refetch) loadMateri();
          }}
          materiAjar={quizModalItem}
          mahasiswaId={mahasiswaId}
          token={token as string}
          currentAttempt={submissionsMap[quizModalItem.id]?.attemptNumber || 0}
        />
      )}
    </div>
  );
}
