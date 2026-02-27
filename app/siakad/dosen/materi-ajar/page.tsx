'use client';

import { useCallback, useEffect, useRef, useState, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '../../contexts/AuthContext';
import { getDosenByNidn, getMateriAjarJadwal, getMateriAjarList, createMateriAjar, updateMateriAjar, uploadFile, getMateriAjarStats, getTahunAkademikAktif } from '../../lib/api';
import { FileText, Plus, Loader2, ExternalLink, Star, MessageCircle, Pencil, Eye, EyeOff, Upload, Gamepad2, Trash2, CheckCircle2, List, X } from 'lucide-react';
import { showToast } from '../../components/Toast';
import MateriAjarRatingModal from '../../components/MateriAjarRatingModal';
import MateriAjarCommentsModal from '../../components/MateriAjarCommentsModal';
import MateriAjarDetailModal from '../../components/MateriAjarDetailModal';
import TugasSubmissionsModal from '../../components/TugasSubmissionsModal';
import QuizSubmissionsModal from '../../components/QuizSubmissionsModal';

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
    deadline: '',
    link: '',
    videoUrl: '',
    embedCode: '',
    questions: '',
    maxAttempts: '',
    quizDuration: '',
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
  const [submissionsModalItem, setSubmissionsModalItem] = useState<any | null>(null);
  const [quizSubmissionsModalItem, setQuizSubmissionsModalItem] = useState<any | null>(null);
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
    const id = searchParams.get('jadwalId');
    if (id) {
      setSelectedJadwalId(id);
      skipMateriLoadRef.current = false;
    }
  }, [searchParams]);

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

  const resetForm = () => {
    setForm({ jenis: 'materi', judul: '', deskripsi: '', pertemuanKe: '', tanggal: '', deadline: '', link: '', videoUrl: '', embedCode: '', questions: '', maxAttempts: '', quizDuration: '' });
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
      tanggal: item.tanggal ? new Date(new Date(item.tanggal).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '',
      deadline: item.deadline ? new Date(new Date(item.deadline).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '',
      link: item.link || '',
      videoUrl: item.videoUrl || '',
      embedCode: item.embedCode || '',
      questions: item.questions ? (typeof item.questions === 'string' ? item.questions : JSON.stringify(item.questions, null, 2)) : '',
      maxAttempts: item.maxAttempts != null ? String(item.maxAttempts) : '',
      quizDuration: item.quizDuration != null ? String(item.quizDuration) : '',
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
    // Unified validation for Create & Edit
    const hasLink = form.link.trim();
    const hasNewFile = !!file;
    const hasExistingFile = !!(editingItem?.file);
    const hasVideo = form.videoUrl.trim();
    const hasEmbed = form.embedCode.trim();

    const hasQuestions = form.jenis === 'kuis' && (
      Array.isArray((form as any).questions)
        ? (form as any).questions.length > 0
        : (form as any).questions && (form as any).questions.trim().length > 2
    );

    if (!hasLink && !hasNewFile && !hasExistingFile && !hasVideo && !hasEmbed && !hasQuestions) {
      // Assignments or Quizzes can be enough with description or questions
      if ((form.jenis !== 'tugas' && form.jenis !== 'kuis') || !form.deskripsi.trim()) {
        showToast('Isi link, unggah file, masukkan videoUrl/embedCode, atau isi kuis', 'error');
        return;
      }
    }
    setSubmitting(true);
    try {
      let parsedQuestions = null;
      if (form.jenis === 'kuis' && (form as any).questions) {
        try {
          parsedQuestions = typeof (form as any).questions === 'string'
            ? JSON.parse((form as any).questions)
            : (form as any).questions;

          if (!Array.isArray(parsedQuestions)) {
            throw new Error('Data pertanyaan harus berupa JSON Array ([...])');
          }

          // Additional internal validation for UI form
          for (let i = 0; i < parsedQuestions.length; i++) {
            const q = parsedQuestions[i];
            if (!q.question || !q.question.trim()) {
              throw new Error(`Pertanyaan ke-${i + 1} tidak boleh kosong`);
            }
            if (!q.options || q.options.length < 2) {
              throw new Error(`Pertanyaan ke-${i + 1} minimal harus memiliki 2 pilihan`);
            }
            if (q.options.some((opt: string) => !opt || !opt.trim())) {
              throw new Error(`Pilihan jawaban pada pertanyaan ke-${i + 1} tidak boleh ada yang kosong`);
            }
          }
        } catch (e: any) {
          showToast('Format JSON pertanyaan tidak valid: ' + e.message, 'error');
          setSubmitting(false);
          return;
        }
      }

      if (editingItem) {
        let fileId: number | null | undefined = undefined;
        if (file) {
          const up = await uploadFile(file, token);
          fileId = up.id;
        }
        await updateMateriAjar(dosen.id, editingItem.id, token, {
          jenis: form.jenis,
          judul: form.judul.trim(),
          deskripsi: form.deskripsi.trim() || null,
          pertemuanKe: form.pertemuanKe !== '' ? Number(form.pertemuanKe) : null,
          tanggal: form.tanggal || null,
          deadline: form.deadline || null,
          link: form.link.trim() || null,
          fileId,
          videoUrl: form.videoUrl.trim() || null,
          embedCode: form.embedCode.trim() || null,
          questions: parsedQuestions,
          maxAttempts: form.maxAttempts !== '' ? Number(form.maxAttempts) : null,
          quizDuration: form.quizDuration !== '' ? Number(form.quizDuration) : null,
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
          deskripsi: form.deskripsi.trim() || null,
          pertemuanKe: form.pertemuanKe !== '' ? Number(form.pertemuanKe) : null,
          tanggal: form.tanggal || null,
          deadline: form.deadline || null,
          link: form.link.trim() || null,
          fileId,
          videoUrl: form.videoUrl.trim() || null,
          embedCode: form.embedCode.trim() || null,
          questions: parsedQuestions,
          maxAttempts: form.maxAttempts !== '' ? Number(form.maxAttempts) : null,
          quizDuration: form.quizDuration !== '' ? Number(form.quizDuration) : null,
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

  const jenisLabel: Record<string, string> = { rps: 'RPS', materi: 'Materi', tugas: 'Tugas', kuis: 'Kuis' };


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
      <div className="mb-10">
        <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight">
          Materi <span className="text-teal-600">Ajar</span>
        </h1>
        <p className="text-lg text-slate-500 font-medium mt-2">
          Kelola rps, materi, dan tugas untuk mahasiswa Anda
        </p>
      </div>

      <div className="flex flex-wrap gap-4 p-5 rounded-3xl bg-white/80 backdrop-blur shadow-sm ring-1 ring-slate-200/60 mb-6">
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
        <div className="rounded-3xl bg-white p-7 mb-8 shadow-sm ring-1 ring-slate-200/60 border-t-4 border-teal-500">
          <h2 className="font-bold text-slate-900 mb-4">
            {editingItem ? 'Edit' : 'Tambah'} {form.jenis === 'rps' ? 'RPS' : form.jenis === 'tugas' ? 'Tugas' : 'Materi Ajar'}
          </h2>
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
                <option value="kuis">Kuis</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Judul {form.jenis === 'tugas' ? 'Tugas' : form.jenis === 'rps' ? 'RPS' : form.jenis === 'kuis' ? 'Kuis' : 'Materi'} *
              </label>
              <input
                type="text"
                value={form.judul}
                onChange={(e) => setForm((f) => ({ ...f, judul: e.target.value }))}
                placeholder={
                  form.jenis === 'rps' ? "Contoh: RPS Dasar-Dasar Pemrograman 2024" :
                    form.jenis === 'tugas' ? "Contoh: Tugas Mandiri - Implementasi Array" :
                      form.jenis === 'kuis' ? "Contoh: Kuis 01 - Dasar-Dasar Pemrograman" :
                        "Contoh: Materi 01 - Pengenalan React"
                }
                className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {form.jenis === 'tugas' ? 'Instruksi Tugas' : form.jenis === 'kuis' ? 'Petunjuk Kuis' : 'Deskripsi'} (opsional)
              </label>
              <textarea
                value={form.deskripsi}
                onChange={(e) => setForm((f) => ({ ...f, deskripsi: e.target.value }))}
                placeholder={
                  form.jenis === 'tugas' ? "Jelaskan instruksi pengerjaan tugas di sini..." :
                    form.jenis === 'kuis' ? "Berikan petunjuk atau aturan pengerjaan kuis..." :
                      "Ringkasan atau penjelasan singkat materi"
                }
                rows={3}
                className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500"
              />
            </div>
            {form.jenis !== 'rps' && (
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
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Jadwal Rilis (Otomatis)
                  </label>
                  <input
                    type="datetime-local"
                    value={form.tanggal}
                    onChange={(e) => setForm((f) => ({ ...f, tanggal: e.target.value }))}
                    className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500 text-sm"
                  />
                  <p className="text-[10px] text-slate-500 mt-1 italic">Kosongkan agar bisa langsung diakses mahasiswa</p>
                </div>
                {(form.jenis === 'tugas' || form.jenis === 'kuis') && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      {form.jenis === 'kuis' ? 'Batas Pengerjaan (Deadline)' : 'Deadline / Batas Selesai'}
                    </label>
                    <input
                      type="datetime-local"
                      value={form.deadline}
                      onChange={(e) => setForm((f) => ({ ...f, deadline: e.target.value }))}
                      className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500 text-sm"
                    />
                  </div>
                )}
                {form.jenis === 'kuis' && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Batas Maksimal Percobaan
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={form.maxAttempts}
                        onChange={(e) => setForm((f) => ({ ...f, maxAttempts: e.target.value }))}
                        placeholder="Misal: 1, 2, atau 3. Kosongkan jika tanpa batas"
                        className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Durasi Pengerjaan (Menit)
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={form.quizDuration}
                        onChange={(e) => setForm((f) => ({ ...f, quizDuration: e.target.value }))}
                        placeholder="Durasi waktu kuis (misalnya 60). Kosongkan jika tanpa batas waktu"
                        className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500"
                      />
                    </div>
                  </>
                )}
              </div>
            )}
            {form.jenis !== 'kuis' && (
              <>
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
              </>
            )}
            {form.jenis === 'materi' && (
              <>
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
              </>
            )}
            {form.jenis === 'kuis' && (
              <div className="bg-rose-50/50 p-6 rounded-2xl border border-rose-100 ring-4 ring-rose-500/5">
                <div className="flex items-center gap-2 mb-4">
                  <div className="p-2 bg-rose-500 text-white rounded-lg">
                    <Gamepad2 className="h-4 w-4" />
                  </div>
                  <h3 className="text-sm font-bold text-rose-900">Konfigurasi Pertanyaan Kuis</h3>
                </div>

                <div className="space-y-6">
                  {(() => {
                    const questions = Array.isArray((form as any).questions)
                      ? (form as any).questions
                      : (() => {
                        try {
                          return JSON.parse((form as any).questions || '[]');
                        } catch {
                          return [];
                        }
                      })();

                    const updateQuestions = (newQs: any[]) => {
                      setForm((f: any) => ({ ...f, questions: newQs }));
                    };

                    const addQuestion = () => {
                      const newId = questions.length > 0 ? Math.max(...questions.map((q: any) => q.id)) + 1 : 1;
                      updateQuestions([...questions, {
                        id: newId,
                        question: '',
                        options: ['', ''],
                        correctAnswer: 0
                      }]);
                    };

                    const removeQuestion = (index: number) => {
                      const newQs = [...questions];
                      newQs.splice(index, 1);
                      updateQuestions(newQs);
                    };

                    const updateQuestionField = (index: number, field: string, value: any) => {
                      const newQs = [...questions];
                      newQs[index] = { ...newQs[index], [field]: value };
                      updateQuestions(newQs);
                    };

                    const addOption = (qIndex: number) => {
                      const newQs = [...questions];
                      newQs[qIndex].options = [...newQs[qIndex].options, ''];
                      updateQuestions(newQs);
                    };

                    const removeOption = (qIndex: number, oIndex: number) => {
                      const newQs = [...questions];
                      if (newQs[qIndex].options.length <= 2) {
                        showToast('Minimal harus ada 2 pilihan jawaban', 'error');
                        return;
                      }
                      newQs[qIndex].options.splice(oIndex, 1);
                      if (newQs[qIndex].correctAnswer >= newQs[qIndex].options.length) {
                        newQs[qIndex].correctAnswer = 0;
                      }
                      updateQuestions(newQs);
                    };

                    const updateOption = (qIndex: number, oIndex: number, value: string) => {
                      const newQs = [...questions];
                      newQs[qIndex].options[oIndex] = value;
                      updateQuestions(newQs);
                    };

                    return (
                      <>
                        {questions.map((q: any, qIdx: number) => (
                          <div key={q.id} className="bg-white rounded-2xl border border-rose-100 p-6 shadow-sm relative group/q animate-in fade-in slide-in-from-top-2 duration-300">
                            <button
                              type="button"
                              onClick={() => removeQuestion(qIdx)}
                              className="absolute -top-3 -right-3 p-2 bg-white border border-rose-100 text-rose-500 rounded-full opacity-0 group-hover/q:opacity-100 transition-all hover:bg-rose-500 hover:text-white shadow-xl"
                              title="Hapus Pertanyaan"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>

                            <div className="flex items-start gap-4 mb-6">
                              <div className="w-10 h-10 rounded-xl bg-rose-500 text-white flex items-center justify-center font-black shrink-0">
                                {qIdx + 1}
                              </div>
                              <div className="flex-1">
                                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Pertanyaan</label>
                                <textarea
                                  value={q.question}
                                  onChange={(e) => updateQuestionField(qIdx, 'question', e.target.value)}
                                  placeholder="Tuliskan pertanyaan kuis di sini..."
                                  className="w-full bg-slate-50 border-0 ring-1 ring-slate-100 focus:ring-2 focus:ring-rose-500 rounded-xl px-4 py-3 text-sm font-medium transition-all outline-none resize-none"
                                  rows={2}
                                />
                              </div>
                            </div>

                            <div className="space-y-3">
                              <div className="flex items-center justify-between px-1">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Pilihan Jawaban</label>
                                <p className="text-[10px] text-rose-500 font-bold">*Pilih salah satu sebagai jawaban benar</p>
                              </div>

                              <div className="grid grid-cols-1 gap-3">
                                {q.options.map((opt: string, oIdx: number) => (
                                  <div key={oIdx} className="flex gap-2 group/opt items-center">
                                    <button
                                      type="button"
                                      onClick={() => updateQuestionField(qIdx, 'correctAnswer', oIdx)}
                                      className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${q.correctAnswer === oIdx
                                        ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-200'
                                        : 'bg-slate-100 text-slate-400 hover:bg-slate-200'
                                        }`}
                                    >
                                      {q.correctAnswer === oIdx ? <CheckCircle2 className="h-4 w-4" /> : <div className="h-2 w-2 rounded-full bg-current" />}
                                    </button>
                                    <input
                                      type="text"
                                      value={opt}
                                      onChange={(e) => updateOption(qIdx, oIdx, e.target.value)}
                                      placeholder={`Pilihan ${String.fromCharCode(65 + oIdx)}`}
                                      className={`flex-1 h-10 px-4 rounded-lg text-sm font-medium transition-all outline-none ${q.correctAnswer === oIdx
                                        ? 'bg-emerald-50/50 ring-1 ring-emerald-200 focus:ring-2 focus:ring-emerald-500'
                                        : 'bg-slate-50 ring-1 ring-slate-100 focus:ring-2 focus:ring-rose-500'
                                        }`}
                                    />
                                    <button
                                      type="button"
                                      onClick={() => removeOption(qIdx, oIdx)}
                                      className="p-2 text-slate-300 hover:text-rose-500 transition-colors"
                                      title="Hapus Pilihan"
                                    >
                                      <X className="h-4 w-4" />
                                    </button>
                                  </div>
                                ))}
                              </div>

                              <button
                                type="button"
                                onClick={() => addOption(qIdx)}
                                className="w-full py-2 border-2 border-dashed border-slate-100 rounded-xl text-slate-400 hover:border-rose-200 hover:text-rose-500 hover:bg-rose-50/50 transition-all font-bold text-xs flex items-center justify-center gap-2"
                              >
                                <Plus className="h-3 w-3" /> Tambah Pilihan Jawaban
                              </button>
                            </div>
                          </div>
                        ))}

                        <button
                          type="button"
                          onClick={addQuestion}
                          className="w-full py-6 border-2 border-dashed border-rose-200 rounded-2xl text-rose-500 hover:bg-rose-50/50 transition-all font-black text-sm flex flex-col items-center gap-2"
                        >
                          <div className="p-2 bg-rose-500 text-white rounded-full shadow-lg shadow-rose-200">
                            <Plus className="h-5 w-5" />
                          </div>
                          Tambah Pertanyaan Baru
                        </button>

                        <div className="mt-4 p-4 bg-white/60 rounded-2xl border border-rose-100 flex gap-3">
                          <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
                            <List className="h-5 w-5" />
                          </div>
                          <div>
                            <h4 className="text-xs font-black text-amber-900 uppercase">Tips Kuis Efektif</h4>
                            <p className="text-[10px] text-amber-700 font-medium leading-relaxed mt-1">
                              Berikan pertanyaan yang jelas dan pilihan jawaban yang tidak ambigu. Pastikan Anda telah menceklis tepat satu jawaban yang benar untuk setiap pertanyaan.
                            </p>
                          </div>
                        </div>
                      </>
                    );
                  })()}
                </div>
              </div>
            )}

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
        </div >
      )
      }

      {
        loading && (
          <div className="flex justify-center py-20">
            <Loader2 className="h-10 w-10 animate-spin text-teal-600" />
          </div>
        )
      }

      {
        !loading && list.length === 0 && (
          <div className="rounded-3xl bg-white/80 backdrop-blur shadow-sm ring-1 ring-slate-200/60 p-20 text-center">
            <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-slate-100 to-slate-50 flex items-center justify-center mx-auto mb-6 ring-1 ring-slate-200/50">
              <FileText className="h-12 w-12 text-slate-300" />
            </div>
            <p className="text-slate-600 font-bold text-lg max-w-md mx-auto leading-relaxed">
              {selectedJadwalId ? 'Belum ada RPS/materi/tugas untuk kelas ini. Klik tombol "Tambah" di atas untuk memulai.' : 'Silakan pilih kelas terlebih dahulu untuk mengelola materi ajar.'}
            </p>
          </div>
        )
      }

      {
        !loading && list.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between px-2 mb-2">
              <h2 className="font-bold text-slate-700 uppercase tracking-widest text-xs">Kelola Materi Ajar ({list.length})</h2>
            </div>
            <div className="bg-white rounded-3xl shadow-sm ring-1 ring-slate-200/60 overflow-hidden divide-y divide-slate-100">
              {list.map((item: any) => {
                const fileUrl = item.file?.url ? `${STRAPI_URL}${item.file.url}` : null;
                const linkUrl = item.link || fileUrl;
                const stats = statsMap[item.id];
                const commentCount = stats?.commentCount ?? 0;
                const deadlineDate = item.deadline ? new Date(item.deadline) : null;
                const isOverdue = item.jenis === 'tugas' && deadlineDate && deadlineDate < new Date();
                const releaseDate = item.tanggal ? new Date(item.tanggal) : null;
                const isPublished = !releaseDate || releaseDate <= new Date();

                return (
                  <div
                    key={item.id}
                    className={`group/item p-4 sm:p-6 transition-all hover:bg-slate-50/50 flex flex-col lg:flex-row gap-5 lg:items-center ${isOverdue ? 'bg-rose-50/20' : ''}`}
                  >
                    {/* Type & Meeting */}
                    <div className="flex items-center gap-4 lg:w-48 shrink-0">
                      <div className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-transform group-hover/item:scale-105 duration-300 ${item.jenis === 'tugas' ? 'bg-violet-50 text-violet-600 ring-1 ring-violet-200/50' :
                        item.jenis === 'rps' ? 'bg-teal-50 text-teal-600 ring-1 ring-teal-200/50' :
                          item.jenis === 'kuis' ? 'bg-rose-50 text-rose-600 ring-1 ring-rose-200/50' :
                            'bg-blue-50 text-blue-600 ring-1 ring-blue-200/50'
                        }`}>
                        {item.jenis === 'kuis' ? <Gamepad2 className="h-7 w-7" /> : <FileText className="h-7 w-7" />}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-black text-slate-400 uppercase tracking-tight">PERT.</span>
                          <span className="text-sm font-black text-slate-700">{item.pertemuanKe ?? '-'}</span>
                        </div>
                        <div className="flex flex-col gap-1 mt-1">
                          <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider w-fit ${item.jenis === 'tugas' ? 'bg-violet-100 text-violet-700' :
                            item.jenis === 'rps' ? 'bg-teal-100 text-teal-700' :
                              item.jenis === 'kuis' ? 'bg-rose-100 text-rose-700' :
                                'bg-blue-100 text-blue-700'
                            }`}>
                            {jenisLabel[item.jenis] || item.jenis}
                          </span>
                          <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider w-fit ${isPublished ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                            }`}>
                            {isPublished ? 'Terbit' : 'Belum Terbit'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <button
                        type="button"
                        onClick={() => setDetailModalItem(item)}
                        className="text-left font-bold text-slate-900 hover:text-teal-600 transition-colors text-lg line-clamp-1 mb-1"
                      >
                        {item.judul}
                      </button>
                      <p className="text-sm text-slate-500 line-clamp-1 leading-relaxed italic pr-4">
                        {item.deskripsi || 'Tidak ada deskripsi'}
                      </p>

                      {/* Meta tags (Mobile) */}
                      <div className="mt-3 flex flex-wrap gap-2 lg:hidden">
                        <span className={`px-2 py-1 rounded text-[10px] font-bold ${isPublished ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                          }`}>
                          {isPublished ? 'TERBIT' : 'BELUM TERBIT'}
                        </span>
                        <div className="flex items-center gap-2 text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-1 rounded">
                          <MessageCircle className="h-3 w-3" />
                          {commentCount} DISKUSI
                        </div>
                        {item.jenis === 'tugas' && (
                          <div className={`px-2 py-1 rounded text-[10px] font-bold ${isOverdue ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-600'}`}>
                            DEADLINE: {deadlineDate ? deadlineDate.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }) : '-'}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Stats & Schedule (Desktop) */}
                    <div className="hidden lg:flex flex-col items-end gap-2 w-48 shrink-0">
                      <div className="flex items-center gap-3">
                        <div className="flex shadow-sm ring-1 ring-slate-100 rounded-lg p-1 bg-white">
                          {renderRatingStars(item)}
                        </div>
                      </div>
                      {item.jenis === 'tugas' && (
                        <div className="text-right">
                          <p className={`text-[10px] font-black tracking-widest uppercase mb-0.5 ${isOverdue ? 'text-rose-500' : 'text-slate-400'}`}>
                            {isOverdue ? 'DEADLINE LEWAT' : 'DEADLINE'}
                          </p>
                          <p className={`text-xs font-black ${isOverdue ? 'text-rose-600' : 'text-slate-700'}`}>
                            {deadlineDate ? deadlineDate.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '-'}
                          </p>
                        </div>
                      )}
                      <div className="text-right">
                        <p className={`text-[10px] font-black tracking-widest uppercase mb-0.5 ${!isPublished ? 'text-amber-500' : 'text-slate-400'
                          }`}>
                          {isPublished ? 'TERBIT' : 'PENERBITAN'}
                        </p>
                        <p className={`text-xs font-black ${!isPublished ? 'text-amber-600' : 'text-slate-700'
                          }`}>
                          {item.tanggal ? new Date(item.tanggal).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }) : 'Segera'}
                          {!isPublished && ' (Terjadwal)'}
                        </p>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center justify-between lg:justify-end gap-3 pt-4 lg:pt-0 border-t lg:border-t-0 border-slate-100 lg:w-80 shrink-0">
                      <div className="flex items-center gap-1.5 lg:hidden">
                        {renderRatingStars(item)}
                      </div>

                      <div className="flex items-center gap-2">
                        {(item.jenis === 'tugas' || item.jenis === 'kuis') && (
                          <button
                            type="button"
                            onClick={() => item.jenis === 'tugas' ? setSubmissionsModalItem(item) : setQuizSubmissionsModalItem(item)}
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-orange-500 text-white hover:bg-orange-600 font-bold text-xs transition-all shadow-lg shadow-orange-500/20"
                          >
                            <Upload className="h-3.5 w-3.5" />
                            Submissions
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => openEditForm(item)}
                          className="p-2.5 rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900 transition-all group/edit"
                          title="Edit"
                        >
                          <Pencil className="h-4.5 w-4.5 group-hover/edit:rotate-12 transition-transform" />
                        </button>

                        <button
                          type="button"
                          onClick={() => setCommentsModalItem({ id: item.id, judul: item.judul })}
                          className="p-2.5 rounded-xl bg-slate-100 text-slate-600 hover:bg-teal-50 hover:text-teal-600 transition-all relative"
                          title="Diskusi"
                        >
                          <MessageCircle className="h-4.5 w-4.5" />
                          {commentCount > 0 && (
                            <span className="absolute -top-1 -right-1 w-4 h-4 bg-teal-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center ring-2 ring-white">
                              {commentCount}
                            </span>
                          )}
                        </button>

                        {linkUrl && (
                          <a
                            href={linkUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2.5 rounded-xl bg-teal-50 text-teal-600 hover:bg-teal-600 hover:text-white transition-all shadow-sm"
                            title={item.file ? 'Unduh File' : 'Buka Link'}
                          >
                            {item.file ? <Upload className="h-4.5 w-4.5 -rotate-180" /> : <ExternalLink className="h-4.5 w-4.5" />}
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )
      }

      {
        !loading && list.length > 0 && pagination.pageCount > 0 && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-white/80 backdrop-blur px-6 py-5 shadow-sm ring-1 ring-slate-200/60">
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
        )
      }

      {
        ratingModalItem && (
          <MateriAjarRatingModal
            isOpen={!!ratingModalItem}
            onClose={() => setRatingModalItem(null)}
            materiAjarId={ratingModalItem.id}
            materiJudul={ratingModalItem.judul}
            mahasiswaId={null}
            token={token}
            onSuccess={() => loadMateri()}
          />
        )
      }

      {
        commentsModalItem && (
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
        )
      }

      <MateriAjarDetailModal
        isOpen={!!detailModalItem}
        onClose={() => setDetailModalItem(null)}
        item={detailModalItem}
        strapiUrl={STRAPI_URL}
        variant="dosen"
        token={token}
        dosenId={dosen?.id}
        stats={detailModalItem ? statsMap[detailModalItem.id] : undefined}
        onOpenDiskusi={detailModalItem ? () => { setCommentsModalItem({ id: detailModalItem.id, judul: detailModalItem.judul }); setDetailModalItem(null); } : undefined}
        onOpenRating={detailModalItem ? () => { setRatingModalItem({ id: detailModalItem.id, judul: detailModalItem.judul }); setDetailModalItem(null); } : undefined}
        onDownload={detailModalItem ? (url) => { window.open(url, '_blank'); } : undefined}
        onEdit={detailModalItem ? () => { openEditForm(detailModalItem); setDetailModalItem(null); } : undefined}
      />

      {
        submissionsModalItem && dosen && token && (
          <TugasSubmissionsModal
            isOpen={!!submissionsModalItem}
            onClose={() => setSubmissionsModalItem(null)}
            materiAjar={submissionsModalItem}
            dosenId={dosen.id}
            token={token}
            strapiUrl={STRAPI_URL}
          />
        )
      }
      {
        quizSubmissionsModalItem && (
          <QuizSubmissionsModal
            isOpen={!!quizSubmissionsModalItem}
            onClose={() => setQuizSubmissionsModalItem(null)}
            materiAjar={quizSubmissionsModalItem}
            dosenId={dosen?.id as number}
            token={token as string}
            strapiUrl={STRAPI_URL}
          />
        )
      }
    </div >
  );
}
