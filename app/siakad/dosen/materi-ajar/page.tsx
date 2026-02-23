'use client';

import { useCallback, useEffect, useRef, useState, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '../../contexts/AuthContext';
import { getDosenByNidn, getMateriAjarJadwal, getMateriAjarList, createMateriAjar, updateMateriAjar, uploadFile, getMateriAjarStats, getTahunAkademikAktif } from '../../lib/api';
import { FileText, Plus, Loader2, ExternalLink, Star, MessageCircle, Pencil, Eye, EyeOff } from 'lucide-react';
import { showToast } from '../../components/Toast';
import MateriAjarRatingModal from '../../components/MateriAjarRatingModal';
import MateriAjarCommentsModal from '../../components/MateriAjarCommentsModal';
import MateriAjarDetailModal from '../../components/MateriAjarDetailModal';

const STRAPI_URL = process.env.NEXT_PUBLIC_STRAPI_URL || 'http://localhost:1337';

export default function DosenMateriAjarPage() {
  const { user, token } = useAuth();
  const searchParams = useSearchParams();
  const [dosen, setDosen] = useState<any>(null);

  // Generate daftar tahun akademik otomatis (5 tahun ke belakang)
  const availableYears = useMemo(() => {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();
    const activeStart = currentMonth >= 8 ? currentYear : currentYear - 1;

    const years = [];
    for (let i = 0; i >= -5; i--) {
      const start = activeStart + i;
      years.push(`${start}/${start + 1}`);
    }
    return years;
  }, []);

  const [tahunAkademik, setTahunAkademik] = useState(() => searchParams.get('tahunAkademik') || '');
  const [semester, setSemester] = useState(() => searchParams.get('semester') || '');
  const [activeConfig, setActiveConfig] = useState<{ tahunAkademik: string; semester: string } | null>(null);
  const [jadwalList, setJadwalList] = useState<any[]>([]);
  const [selectedJadwalId, setSelectedJadwalId] = useState<string>(() => searchParams.get('jadwalId') || '');
  const [list, setList] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    jenis: 'materi',
    judul: '',
    deskripsi: '',
    pertemuanKe: '',
    tanggal: '',
    link: '',
    videoUrl: '',
    embedCode: '',
    tampilkanKeMahasiswa: true,
  });
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [statsMap, setStatsMap] = useState<Record<number, { average: number; ratingCount: number; commentCount: number }>>({});
  const [togglingId, setTogglingId] = useState<number | null>(null);
  const skipMateriLoadRef = useRef(!searchParams.get('jadwalId'));
  const [ratingModalItem, setRatingModalItem] = useState<{ id: number; judul: string } | null>(null);
  const [commentsModalItem, setCommentsModalItem] = useState<{ id: number; judul: string } | null>(null);
  const [detailModalItem, setDetailModalItem] = useState<any | null>(null);
  const [editingItem, setEditingItem] = useState<any | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [pagination, setPagination] = useState<{ page: number; pageSize: number; total: number; pageCount: number }>({
    page: 1,
    pageSize: 10,
    total: 0,
    pageCount: 0,
  });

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

  useEffect(() => {
    if (!token || !user?.username) {
      setDosen(null);
      setJadwalList([]);
      setList([]);
      setSelectedJadwalId('');
      setStatsMap({});
      return;
    }
    let cancelled = false;
    setDosen(null);
    setJadwalList([]);
    setList([]);
    getDosenByNidn(user.username, token).then((d) => {
      if (cancelled) return;
      setDosen(d);
      if (!d) setSelectedJadwalId('');
    });
    return () => { cancelled = true; };
  }, [token, user?.username]);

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

  const dosenIdRef = useRef<number | null>(null);
  useEffect(() => {
    dosenIdRef.current = dosen?.id ?? null;
  }, [dosen?.id]);

  const loadJadwal = useCallback(async () => {
    if (!dosen || !token) return;
    const loadingForId = dosen.id;
    try {
      const res = await getMateriAjarJadwal(loadingForId, token, tahunAkademik, semester);
      if (dosenIdRef.current !== loadingForId) return;
      setJadwalList(res.data || []);
    } catch {
      if (dosenIdRef.current === loadingForId) setJadwalList([]);
    }
  }, [dosen, token, tahunAkademik, semester]);

  useEffect(() => {
    if (dosen) loadJadwal();
  }, [dosen, loadJadwal]);

  useEffect(() => {
    if (selectedJadwalId && jadwalList.length > 0) {
      const exists = jadwalList.some((j: any) => String(j.id) === selectedJadwalId);
      if (!exists) setSelectedJadwalId('');
    }
  }, [jadwalList, selectedJadwalId]);

  const loadMateri = useCallback(async () => {
    if (!dosen || !token) {
      setList([]);
      setStatsMap({});
      setPagination((p) => ({ ...p, total: 0, pageCount: 0 }));
      return;
    }
    const loadingForId = dosen.id;
    setLoading(true);
    try {
      const res = await getMateriAjarList(
        loadingForId,
        token,
        selectedJadwalId ? Number(selectedJadwalId) : undefined,
        page,
        pageSize,
        tahunAkademik,
        semester
      );
      const data = res.data || [];
      if (dosenIdRef.current !== loadingForId) return;
      setList(data);
      if (res.pagination) setPagination(res.pagination);
      const materiIds = data.map((m: any) => m.id).filter(Boolean);
      if (materiIds.length > 0) {
        try {
          const statsRes = await getMateriAjarStats(materiIds, token);
          if (dosenIdRef.current !== loadingForId) return;
          setStatsFromResponse(statsRes.data);
        } catch {
          if (dosenIdRef.current === loadingForId) setStatsMap({});
        }
      } else {
        setStatsMap({});
      }
    } catch (error: any) {
      if (dosenIdRef.current !== loadingForId) return;
      showToast(error?.message || 'Gagal memuat materi ajar', 'error');
      setList([]);
      setStatsMap({});
    } finally {
      if (dosenIdRef.current === loadingForId) setLoading(false);
    }
  }, [dosen, token, selectedJadwalId, page, pageSize, tahunAkademik, semester, setStatsFromResponse]);

  useEffect(() => {
    if (!dosen || !token) return;
    if (skipMateriLoadRef.current) return;
    loadMateri();
  }, [dosen, token, selectedJadwalId, page, loadMateri]);

  const resetForm = () => {
    setForm({ jenis: 'materi', judul: '', deskripsi: '', pertemuanKe: '', tanggal: '', link: '', videoUrl: '', embedCode: '', tampilkanKeMahasiswa: true });
    setFile(null);
    setEditingItem(null);
  };

  const openEditForm = (item: any) => {
    const jadwalId = item.jadwal?.id ?? item.jadwal;
    setEditingItem(item);
    setForm({
      jenis: item.jenis || 'materi',
      judul: item.judul || '',
      deskripsi: item.deskripsi || '',
      pertemuanKe: item.pertemuanKe != null ? String(item.pertemuanKe) : '',
      tanggal: item.tanggal ? new Date(item.tanggal).toISOString().slice(0, 10) : '',
      link: item.link || '',
      videoUrl: item.videoUrl || '',
      embedCode: item.embedCode || '',
      tampilkanKeMahasiswa: item.tampilkanKeMahasiswa !== false,
    });
    setFile(null);
    if (jadwalId) setSelectedJadwalId(String(jadwalId));
    setShowForm(true);
    setDetailModalItem(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dosen || !token) return;
    if (!form.judul.trim()) {
      showToast('Judul wajib diisi', 'error');
      return;
    }
    if (!editingItem && !selectedJadwalId) {
      showToast('Pilih kelas terlebih dahulu', 'error');
      return;
    }
    if (!editingItem && !form.link.trim() && !file && !form.videoUrl.trim() && !form.embedCode.trim()) {
      showToast('Isi link, unggah file, atau masukkan videoUrl/embedCode', 'error');
      return;
    }
    setSubmitting(true);
    try {
      if (editingItem) {
        let fileId: number | null | undefined = undefined;
        if (file) {
          const up = await uploadFile(file, token);
          fileId = up.id;
        }
        await updateMateriAjar(dosen.id, editingItem.id, token, {
          jenis: form.jenis,
          judul: form.judul.trim(),
          deskripsi: form.deskripsi.trim() || undefined,
          pertemuanKe: form.pertemuanKe !== '' ? Number(form.pertemuanKe) : undefined,
          tanggal: form.tanggal || undefined,
          link: form.link.trim() || undefined,
          fileId,
          videoUrl: form.videoUrl.trim() || undefined,
          embedCode: form.embedCode.trim() || undefined,
          tampilkanKeMahasiswa: form.tampilkanKeMahasiswa,
        });
        showToast('Materi ajar berhasil diperbarui', 'success');
        resetForm();
        setShowForm(false);
        loadMateri();
      } else {
        let fileId: number | undefined;
        if (file) {
          const up = await uploadFile(file, token);
          fileId = up.id;
        }
        await createMateriAjar(dosen.id, token, {
          jadwalId: Number(selectedJadwalId),
          jenis: form.jenis,
          judul: form.judul.trim(),
          deskripsi: form.deskripsi.trim() || undefined,
          pertemuanKe: form.pertemuanKe !== '' ? Number(form.pertemuanKe) : undefined,
          tanggal: form.tanggal || undefined,
          link: form.link.trim() || undefined,
          fileId,
          videoUrl: form.videoUrl.trim() || undefined,
          embedCode: form.embedCode.trim() || undefined,
          tampilkanKeMahasiswa: form.tampilkanKeMahasiswa,
        });
        showToast('Materi ajar berhasil ditambahkan', 'success');
        resetForm();
        setShowForm(false);
        loadMateri();
      }
    } catch (error: any) {
      showToast(error?.message || (editingItem ? 'Gagal memperbarui materi ajar' : 'Gagal menambah materi ajar'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const jenisLabel: Record<string, string> = { rps: 'RPS', materi: 'Materi', tugas: 'Tugas' };

  const handleToggleTampilkan = async (item: any) => {
    if (!dosen || !token) return;
    const next = !(item.tampilkanKeMahasiswa !== false);
    setTogglingId(item.id);
    try {
      await updateMateriAjar(dosen.id, item.id, token, { tampilkanKeMahasiswa: next });
      showToast(next ? 'Materi ditampilkan ke mahasiswa' : 'Materi disembunyikan dari mahasiswa', 'success');
      loadMateri();
    } catch (error: any) {
      showToast(error?.message || 'Gagal mengubah', 'error');
    } finally {
      setTogglingId(null);
    }
  };

  const renderRatingStars = (item: any) => {
    const stats = statsMap[item.id];
    if (!stats || stats.ratingCount === 0) return <span className="text-slate-300">—</span>;
    const filled = Math.min(5, Math.max(0, Math.round(stats.average)));
    return (
      <button
        type="button"
        onClick={() => setRatingModalItem({ id: item.id, judul: item.judul })}
        className="inline-flex items-center gap-0.5 text-amber-500 hover:opacity-80 transition-opacity cursor-pointer"
        title={`${stats.average} dari ${stats.ratingCount} ulasan — Klik untuk lihat ulasan`}
      >
        {[1, 2, 3, 4, 5].map((i) => (
          <Star key={i} className={`h-4 w-4 ${i <= filled ? 'fill-amber-500' : 'fill-none text-slate-200'}`} />
        ))}
      </button>
    );
  };

  if (!dosen) {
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
          Upload atau tautan RPS, materi ajar, dan tugas per matakuliah.
        </p>
      </div>

      <div className="flex flex-wrap gap-4 p-5 rounded-2xl bg-white/80 backdrop-blur shadow-sm ring-1 ring-slate-200/60 mb-6">
        <div>
          <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Tahun Akademik</label>
          <select
            value={tahunAkademik}
            onChange={(e) => {
              const v = e.target.value;
              setTahunAkademik(v);
              setSelectedJadwalId('');
              setList([]);
              setPage(1);
              skipMateriLoadRef.current = true;
              if (dosen && token) {
                getMateriAjarJadwal(dosen.id, token, v, semester).then((res) => setJadwalList(res.data || [])).catch(() => setJadwalList([]));
              }
            }}
            className="px-4 py-2.5 rounded-xl bg-slate-50 border-0 text-slate-800 font-medium focus:ring-2 focus:ring-teal-500/30 focus:bg-white transition-all outline-none"
          >
            {!tahunAkademik && <option value="">Memuat...</option>}
            {availableYears.map(year => (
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
              const v = e.target.value;
              setSemester(v);
              setSelectedJadwalId('');
              setList([]);
              setPage(1);
              skipMateriLoadRef.current = true;
              if (dosen && token) {
                getMateriAjarJadwal(dosen.id, token, tahunAkademik, v).then((res) => setJadwalList(res.data || [])).catch(() => setJadwalList([]));
              }
            }}
            className="px-4 py-2.5 rounded-xl bg-slate-50 border-0 text-slate-800 font-medium focus:ring-2 focus:ring-teal-500/30 focus:bg-white transition-all outline-none"
          >
            <option value="ganjil">Ganjil {activeConfig?.semester === 'ganjil' ? '(Aktif)' : ''}</option>
            <option value="genap">Genap {activeConfig?.semester === 'genap' ? '(Aktif)' : ''}</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Kelas / Matakuliah</label>
          <select
            value={selectedJadwalId}
            onChange={(e) => {
              const v = e.target.value;
              setSelectedJadwalId(v);
              setPage(1);
              skipMateriLoadRef.current = false;
            }}
            className="px-4 py-2.5 rounded-xl bg-slate-50 border-0 text-slate-800 font-medium focus:ring-2 focus:ring-teal-500/30 focus:bg-white transition-all outline-none min-w-[220px]"
          >
            <option value="">Semua kelas</option>
            {jadwalList.map((j: any) => (
              <option key={j.id} value={j.id}>
                {j.matakuliah?.nama ?? j.displayName} {j.kelas ? `(${j.kelas})` : ''}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-end">
          <button
            type="button"
            onClick={() => {
              if (!showForm) {
                setEditingItem(null);
                resetForm();
              }
              setShowForm((v) => !v);
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-teal-500 text-white rounded-xl font-semibold hover:bg-teal-600 shadow-md shadow-teal-500/25 transition-all"
          >
            <Plus className="h-5 w-5" />
            Tambah RPS/Materi/Tugas
          </button>
        </div>
      </div>

      {showForm && (
        <div className="rounded-2xl bg-white p-6 mb-6 shadow-sm ring-1 ring-slate-200/60">
          <h2 className="font-bold text-slate-900 mb-4">{editingItem ? 'Edit Materi Ajar' : 'Tambah Baru'}</h2>
          {!editingItem && !selectedJadwalId && (
            <div className="mb-4 p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm">
              Pilih <strong>Kelas / Matakuliah</strong> di filter atas terlebih dahulu untuk menambah RPS/Materi/Tugas.
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Jenis</label>
              <select
                value={form.jenis}
                onChange={(e) => setForm((f) => ({ ...f, jenis: e.target.value }))}
                className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500"
              >
                <option value="rps">RPS</option>
                <option value="materi">Materi Ajar</option>
                <option value="tugas">Tugas</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Judul *</label>
              <input
                type="text"
                value={form.judul}
                onChange={(e) => setForm((f) => ({ ...f, judul: e.target.value }))}
                placeholder="Contoh: RPS Bahasa Inggris"
                className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Deskripsi (opsional)</label>
              <textarea
                value={form.deskripsi}
                onChange={(e) => setForm((f) => ({ ...f, deskripsi: e.target.value }))}
                placeholder="Ringkasan atau penjelasan singkat materi"
                rows={3}
                className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Pertemuan ke (opsional)</label>
                <input
                  type="number"
                  min={1}
                  max={16}
                  value={form.pertemuanKe}
                  onChange={(e) => setForm((f) => ({ ...f, pertemuanKe: e.target.value }))}
                  placeholder="1–16"
                  className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Tanggal (opsional)</label>
                <input
                  type="date"
                  value={form.tanggal}
                  onChange={(e) => setForm((f) => ({ ...f, tanggal: e.target.value }))}
                  className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Link (opsional)</label>
              <input
                type="url"
                value={form.link}
                onChange={(e) => setForm((f) => ({ ...f, link: e.target.value }))}
                placeholder="https://..."
                className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">File (opsional)</label>
              <input
                type="file"
                accept=".pdf,.doc,.docx,.ppt,.pptx,.jpg,.jpeg,.png,.gif,.mp4,.mp3"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                className="w-full px-4 py-2 rounded-lg border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Video / Link Konten (opsional)</label>
              <input
                type="url"
                value={form.videoUrl}
                onChange={(e) => setForm((f) => ({ ...f, videoUrl: e.target.value }))}
                placeholder="YouTube, Vimeo, Google Form, Google Slides, CodePen, JSFiddle..."
                className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500"
              />
              <p className="text-xs text-slate-500 mt-1">
                Video: YouTube, Vimeo. Konten interaktif: link Google Form, Google Slides, CodePen, JSFiddle (akan ditampilkan sebagai embed).
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Embed Code (opsional)</label>
              <textarea
                value={form.embedCode}
                onChange={(e) => setForm((f) => ({ ...f, embedCode: e.target.value }))}
                placeholder='Paste kode embed HTML (iframe), mis. dari H5P, atau embed dari platform lain...'
                rows={3}
                className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500 font-mono text-sm"
              />
              <p className="text-xs text-slate-500 mt-1">
                Untuk H5P, kuis, atau konten yang menyediakan kode embed (iframe). Bisa paste langsung kode &lt;iframe&gt;...&lt;/iframe&gt;.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.tampilkanKeMahasiswa}
                  onChange={(e) => setForm((f) => ({ ...f, tampilkanKeMahasiswa: e.target.checked }))}
                  className="w-4 h-4 rounded border-slate-300 text-teal-500 focus:ring-teal-500"
                />
                <span className="text-sm font-medium text-slate-700">Tampilkan ke mahasiswa</span>
              </label>
              <span className="text-xs text-slate-500">Materi hanya muncul di panel mahasiswa jika dicentang</span>
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={submitting || (!editingItem && !selectedJadwalId)}
                className="px-4 py-2 bg-teal-500 text-white rounded-lg font-medium hover:bg-teal-600 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? <Loader2 className="h-5 w-5 animate-spin" /> : editingItem ? 'Simpan perubahan' : 'Simpan'}
              </button>
              <button
                type="button"
                onClick={() => { resetForm(); setShowForm(false); }}
                className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-10 h-10 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : list.length === 0 ? (
        <div className="rounded-2xl bg-white/80 backdrop-blur shadow-sm ring-1 ring-slate-200/60 p-12 text-center">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-slate-100 to-slate-50 flex items-center justify-center mx-auto mb-5 ring-1 ring-slate-200/50">
            <FileText className="h-10 w-10 text-slate-400" />
          </div>
          <p className="text-slate-600 font-medium">
            {selectedJadwalId ? 'Belum ada RPS/materi/tugas untuk kelas ini.' : 'Pilih kelas untuk melihat atau menambah materi ajar.'}
          </p>
        </div>
      ) : (
        <div className="rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/60 overflow-hidden">
          <div className="px-6 py-5 bg-gradient-to-r from-slate-50 to-teal-50/30">
            <h2 className="font-bold text-slate-900 text-lg">Daftar RPS / Materi / Tugas</h2>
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
                  <th className="py-4 px-5 w-24" title="Tampil ke mahasiswa">Tampil</th>
                  <th className="py-4 px-5 w-28">Rating</th>
                  <th className="py-4 px-5 w-20">Diskusi</th>
                  <th className="py-4 px-5 w-24">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {list.map((item: any) => {
                  const fileUrl = item.file?.url ? `${STRAPI_URL}${item.file.url}` : null;
                  const linkUrl = item.link || fileUrl;
                  const deskripsiShort = item.deskripsi
                    ? item.deskripsi.replace(/\s+/g, ' ').slice(0, 60) + (item.deskripsi.length > 60 ? '…' : '')
                    : '—';
                  const tanggalFormatted = item.tanggal
                    ? new Date(item.tanggal).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
                    : '—';
                  const stats = statsMap[item.id];
                  const commentCount = stats?.commentCount ?? 0;
                  return (
                    <tr key={item.id} className="border-t border-slate-100/80 hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-5">
                        <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-teal-500/10 text-teal-700">
                          {jenisLabel[item.jenis] || item.jenis}
                        </span>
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
                        {deskripsiShort}
                      </td>
                      <td className="py-3 px-5 text-slate-500">{item.pertemuanKe ?? '—'}</td>
                      <td className="py-3 px-5 text-slate-500">{tanggalFormatted}</td>
                      <td className="py-3 px-5">
                        <button
                          type="button"
                          onClick={() => handleToggleTampilkan(item)}
                          disabled={togglingId === item.id}
                          className="inline-flex items-center gap-1.5"
                          title={item.tampilkanKeMahasiswa !== false ? 'Ditampilkan ke mahasiswa — Klik untuk sembunyikan' : 'Disembunyikan dari mahasiswa — Klik untuk tampilkan'}
                        >
                          {togglingId === item.id ? (
                            <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
                          ) : item.tampilkanKeMahasiswa !== false ? (
                            <Eye className="h-4 w-4 text-teal-600" />
                          ) : (
                            <EyeOff className="h-4 w-4 text-slate-400" />
                          )}
                          <span className={item.tampilkanKeMahasiswa !== false ? 'text-teal-600 font-medium' : 'text-slate-400'}>
                            {item.tampilkanKeMahasiswa !== false ? 'Ya' : 'Tidak'}
                          </span>
                        </button>
                      </td>
                      <td className="py-3 px-5">{renderRatingStars(item)}</td>
                      <td className="py-3 px-5">
                        <button
                          type="button"
                          onClick={() => setCommentsModalItem({ id: item.id, judul: item.judul })}
                          className="inline-flex items-center gap-1.5 text-slate-600 font-medium hover:text-teal-600 hover:bg-teal-50/50 rounded-lg px-1.5 py-0.5 -mx-1.5 transition-colors"
                          title={`${commentCount} komentar — Klik untuk buka diskusi`}
                        >
                          <MessageCircle className="h-4 w-4 text-slate-400" />
                          {commentCount}
                        </button>
                      </td>
                      <td className="py-3 px-5">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditForm(item)}
                            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-slate-600 hover:text-teal-600 hover:bg-teal-50 font-medium text-sm transition-colors"
                            title="Edit"
                          >
                            <Pencil className="h-4 w-4" />
                            Edit
                          </button>
                          {linkUrl ? (
                            <a
                              href={linkUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-teal-600 hover:text-teal-700 font-medium"
                            >
                              <ExternalLink className="h-4 w-4" />
                              {item.file ? 'Unduh' : 'Link'}
                            </a>
                          ) : (
                            <span className="text-slate-300">—</span>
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
      )}

      {!loading && list.length > 0 && pagination.pageCount > 0 && (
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

      {ratingModalItem && (
        <MateriAjarRatingModal
          isOpen={!!ratingModalItem}
          onClose={() => setRatingModalItem(null)}
          materiAjarId={ratingModalItem.id}
          materiJudul={ratingModalItem.judul}
          mahasiswaId={null}
          token={token}
          onSuccess={() => loadMateri()}
        />
      )}

      {commentsModalItem && (
        <MateriAjarCommentsModal
          isOpen={!!commentsModalItem}
          onClose={() => setCommentsModalItem(null)}
          materiAjarId={commentsModalItem.id}
          materiJudul={commentsModalItem.judul}
          mahasiswaId={null}
          dosenId={dosen?.id ?? null}
          token={token}
          onSuccess={() => loadMateri()}
        />
      )}

      {/* Detail Modal (dari klik judul) */}
      <MateriAjarDetailModal
        isOpen={!!detailModalItem}
        onClose={() => setDetailModalItem(null)}
        item={detailModalItem}
        strapiUrl={STRAPI_URL}
        variant="dosen"
        stats={detailModalItem ? statsMap[detailModalItem.id] : undefined}
        onOpenDiskusi={detailModalItem ? () => { setCommentsModalItem({ id: detailModalItem.id, judul: detailModalItem.judul }); setDetailModalItem(null); } : undefined}
        onOpenRating={detailModalItem ? () => { setRatingModalItem({ id: detailModalItem.id, judul: detailModalItem.judul }); setDetailModalItem(null); } : undefined}
        onDownload={detailModalItem ? (url) => { window.open(url, '_blank'); } : undefined}
        onEdit={detailModalItem ? () => { openEditForm(detailModalItem); setDetailModalItem(null); } : undefined}
      />
    </div>
  );
}
