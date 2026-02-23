'use client';

import { useCallback, useEffect, useRef, useState, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '../../contexts/AuthContext';
import { getDosenByNidn, getJadwalDosen, getNilaiInputList, getNilaiHistory, submitNilai, getTahunAkademikAktif, getDeadlineNilaiConfig } from '../../lib/api';
import { FileText, Save, Loader2, CalendarClock } from 'lucide-react';
import { showToast } from '../../components/Toast';

// 30% Tugas + 30% UTS + 40% UAS (sama dengan backend)
function hitungNilaiAkhir(tugas: number, uts: number, uas: number): number {
  return Math.round((tugas * 0.3 + uts * 0.3 + uas * 0.4) * 100) / 100;
}

function nilaiToGrade(nilai: number): string {
  if (nilai >= 85) return 'A';
  if (nilai >= 80) return 'A-';
  if (nilai >= 75) return 'B+';
  if (nilai >= 70) return 'B';
  if (nilai >= 65) return 'B-';
  if (nilai >= 60) return 'C+';
  if (nilai >= 55) return 'C';
  if (nilai >= 50) return 'C-';
  if (nilai >= 40) return 'D';
  return 'E';
}

export default function DosenInputNilaiPage() {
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
  const [allJadwal, setAllJadwal] = useState<any[]>([]);
  const jadwalList = allJadwal.filter(
    (j: any) =>
      (!tahunAkademik || j.tahunAkademik === tahunAkademik) &&
      (!semester || String(j.semester).toLowerCase() === String(semester).toLowerCase())
  );
  const [selectedJadwalId, setSelectedJadwalId] = useState<string>(() => searchParams.get('jadwalId') || '');
  const [data, setData] = useState<{ jadwal: any; rows: any[]; deadlineNilai?: string; isLewatDeadline?: boolean } | null>(null);
  const [historyData, setHistoryData] = useState<{ jadwal: any; rows: any[] } | null>(null);
  const [activeTab, setActiveTab] = useState<'input' | 'history'>('input');
  const [loading, setLoading] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [edits, setEdits] = useState<Record<number, { nilaiTugas?: string; nilaiUts?: string; nilaiUas?: string; statusNilai?: string }>>({});
  const [deadlineInfo, setDeadlineInfo] = useState<{ deadlineNilai: string | null; isLewatDeadline: boolean; isSemesterBerakhir: boolean } | null>(null);

  useEffect(() => {
    if (!token || !user?.username) {
      setDosen(null);
      setAllJadwal([]);
      setSelectedJadwalId('');
      setData(null);
      setHistoryData(null);
      return;
    }
    let cancelled = false;
    setDosen(null);
    setAllJadwal([]);
    setSelectedJadwalId('');
    getDosenByNidn(user.username, token).then((d) => {
      if (cancelled) return;
      setDosen(d);
      if (!d) {
        setData(null);
        setHistoryData(null);
      }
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

  // Fetch deadline dari backend — satu sumber kebenaran
  useEffect(() => {
    if (!token || !tahunAkademik || !semester) return;
    getDeadlineNilaiConfig(token, tahunAkademik, semester).then((res) => {
      setDeadlineInfo(res.data as any);
    });
  }, [token, tahunAkademik, semester]);

  const [loadingJadwal, setLoadingJadwal] = useState(false);
  const dosenIdRef = useRef<number | null>(null);
  useEffect(() => {
    dosenIdRef.current = dosen?.id ?? null;
  }, [dosen?.id]);

  const loadJadwal = useCallback(async () => {
    if (!dosen || !token) return;
    const loadingForId = dosen.id;
    setLoadingJadwal(true);
    try {
      const res = await getJadwalDosen(loadingForId, token, tahunAkademik, semester, { includeEnded: true });
      const list = res.data || [];
      if (dosenIdRef.current !== loadingForId) return;
      setAllJadwal(list);
      if (list.length > 0) {
        const exists = list.some((j: any) => String(j.id) === selectedJadwalId);
        if (!exists) setSelectedJadwalId(String(list[0].id));
      } else {
        setSelectedJadwalId('');
      }
    } catch {
      if (dosenIdRef.current !== loadingForId) return;
      setAllJadwal([]);
      setSelectedJadwalId('');
    } finally {
      if (dosenIdRef.current === loadingForId) setLoadingJadwal(false);
    }
  }, [dosen, token, tahunAkademik, semester]);

  useEffect(() => {
    if (dosen) loadJadwal();
  }, [dosen, tahunAkademik, semester, loadJadwal]);

  const loadNilai = useCallback(async () => {
    if (!dosen || !token || !selectedJadwalId) {
      setData(null);
      return;
    }
    const loadingForId = dosen.id;
    setLoading(true);
    try {
      const res = await getNilaiInputList(loadingForId, token, Number(selectedJadwalId));
      if (dosenIdRef.current !== loadingForId) return;
      setData(res.data);
      setEdits({});
    } catch (error: any) {
      if (dosenIdRef.current !== loadingForId) return;
      showToast(error?.message || 'Gagal memuat data', 'error');
      setData(null);
    } finally {
      if (dosenIdRef.current === loadingForId) setLoading(false);
    }
  }, [dosen, token, selectedJadwalId]);

  const loadHistory = useCallback(async () => {
    if (!dosen || !token || !selectedJadwalId) {
      setHistoryData(null);
      return;
    }
    const loadingForId = dosen.id;
    setLoadingHistory(true);
    try {
      const res = await getNilaiHistory(loadingForId, token, Number(selectedJadwalId));
      if (dosenIdRef.current !== loadingForId) return;
      setHistoryData(res.data);
    } catch (error: any) {
      if (dosenIdRef.current !== loadingForId) return;
      showToast(error?.message || 'Gagal memuat history', 'error');
      setHistoryData(null);
    } finally {
      if (dosenIdRef.current === loadingForId) setLoadingHistory(false);
    }
  }, [dosen, token, selectedJadwalId]);

  useEffect(() => {
    if (selectedJadwalId) {
      if (activeTab === 'input') {
        loadNilai();
      } else {
        loadHistory();
      }
    } else {
      setData(null);
      setHistoryData(null);
    }
  }, [selectedJadwalId, activeTab, loadNilai, loadHistory]);

  const setEdit = (mahasiswaId: number, field: string, value: string) => {
    setEdits((prev) => ({
      ...prev,
      [mahasiswaId]: {
        ...prev[mahasiswaId],
        [field]: value === '' ? undefined : value,
      },
    }));
  };

  const handleSave = async (row: any) => {
    if (!dosen || !token) return;
    if (data?.isLewatDeadline) {
      showToast('Batas waktu pengisian nilai telah berakhir', 'error');
      return;
    }
    const mhsId = row.mahasiswa?.id ?? row.mahasiswa;
    const mkId = row.matakuliah?.id ?? row.matakuliah;
    const e = edits[mhsId] || {};
    const nilaiTugas = e.nilaiTugas !== undefined ? parseFloat(e.nilaiTugas) : row.nilai?.nilaiTugas;
    const nilaiUts = e.nilaiUts !== undefined ? parseFloat(e.nilaiUts) : row.nilai?.nilaiUts;
    const nilaiUas = e.nilaiUas !== undefined ? parseFloat(e.nilaiUas) : row.nilai?.nilaiUas;
    const statusNilai = e.statusNilai ?? row.nilai?.statusNilai;
    if (nilaiTugas === undefined && nilaiUts === undefined && nilaiUas === undefined && !statusNilai) {
      showToast('Isi minimal satu komponen nilai (Tugas/UTS/UAS) atau status', 'error');
      return;
    }
    setSavingId(mhsId);
    try {
      await submitNilai(dosen.id, token, {
        mahasiswaId: mhsId,
        matakuliahId: mkId,
        tahunAkademik: row.tahunAkademik,
        semester: row.semester,
        ...(nilaiTugas !== undefined && { nilaiTugas }),
        ...(nilaiUts !== undefined && { nilaiUts }),
        ...(nilaiUas !== undefined && { nilaiUas }),
        ...(statusNilai && { statusNilai }),
      });
      showToast('Nilai berhasil disimpan', 'success');
      setEdits((prev) => {
        const next = { ...prev };
        delete next[mhsId];
        return next;
      });
      loadNilai();
      // Jika status final, reload history juga
      if (statusNilai === 'final') {
        loadHistory();
      }
    } catch (error: any) {
      showToast(error?.message || 'Gagal menyimpan', 'error');
    } finally {
      setSavingId(null);
    }
  };

  if (!dosen) {
    return (
      <div className="flex justify-center py-12">
        <div className="w-10 h-10 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">Input Nilai</h1>
        <p className="text-slate-600 mt-2">
          Isi nilai (Tugas, UTS, UAS) untuk matakuliah yang Anda ampu. Nilai akhir dan grade dihitung otomatis.
        </p>
        {deadlineInfo?.deadlineNilai ? (
          <div className={`mt-3 flex items-center gap-2 px-4 py-2 rounded-lg text-sm ${deadlineInfo.isLewatDeadline ? 'bg-red-50 border border-red-200 text-red-800' : 'bg-teal-50 border border-teal-200 text-teal-800'}`}>
            <CalendarClock className="h-4 w-4 shrink-0" />
            <span>
              {deadlineInfo.isLewatDeadline
                ? <>Batas pengisian nilai semester {semester === 'ganjil' ? 'Ganjil' : 'Genap'} {tahunAkademik} (<strong>{deadlineInfo.deadlineNilai}</strong>) telah terlewat. Nilai yang belum diisi tercatat kosong (E).</>
                : <>Batas pengisian nilai semester {semester === 'ganjil' ? 'Ganjil' : 'Genap'} {tahunAkademik}: <strong>{deadlineInfo.deadlineNilai}</strong>. Jika terlewat, nilai akan tercatat kosong (E).</>
              }
            </span>
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap gap-4 mb-6">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Tahun Akademik</label>
          <select
            value={tahunAkademik}
            onChange={(e) => setTahunAkademik(e.target.value)}
            className="px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500 bg-white"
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
          <label className="block text-sm font-medium text-slate-700 mb-1">Semester</label>
          <select
            value={semester}
            onChange={(e) => setSemester(e.target.value)}
            className="px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500 bg-white"
          >
            <option value="ganjil">Ganjil {activeConfig?.semester === 'ganjil' ? '(Aktif)' : ''}</option>
            <option value="genap">Genap {activeConfig?.semester === 'genap' ? '(Aktif)' : ''}</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Kelas / Matakuliah</label>
          <select
            value={selectedJadwalId}
            onChange={(e) => setSelectedJadwalId(e.target.value)}
            disabled={loadingJadwal}
            className="px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500 min-w-[240px] disabled:opacity-60"
          >
            <option value="">
              {loadingJadwal ? 'Memuat...' : jadwalList.length === 0 ? 'Tidak ada kelas' : 'Pilih kelas'}
            </option>
            {jadwalList.map((j: any) => (
              <option key={j.id} value={j.id}>
                {j.matakuliah?.nama ?? j.displayName} {j.kelas ? `(${j.kelas})` : ''}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Tab Navigation */}
      {selectedJadwalId && (
        <div className="mb-6 border-b border-slate-200">
          <div className="flex gap-4">
            <button
              onClick={() => setActiveTab('input')}
              className={`px-4 py-2 font-medium text-sm border-b-2 transition-colors ${activeTab === 'input'
                ? 'border-teal-500 text-teal-600'
                : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
            >
              Input Nilai
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`px-4 py-2 font-medium text-sm border-b-2 transition-colors ${activeTab === 'history'
                ? 'border-teal-500 text-teal-600'
                : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
            >
              History Nilai Final
            </button>
          </div>
        </div>
      )}

      {activeTab === 'input' ? (
        <>
          {loading ? (
            <div className="flex justify-center py-12">
              <div className="w-10 h-10 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : !data ? (
            <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-sm">
              <FileText className="h-12 w-12 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-600">Pilih tahun, semester, dan kelas untuk menampilkan daftar mahasiswa.</p>
            </div>
          ) : data.rows.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-sm">
              <p className="text-slate-600">Semua nilai sudah final. Lihat di tab History Nilai Final.</p>
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-200 bg-slate-50">
                <h2 className="font-semibold text-slate-900">{data.jadwal?.matakuliah?.nama ?? data.jadwal?.displayName}</h2>
                <p className="text-sm text-slate-600">{data.jadwal?.tahunAkademik} / {data.jadwal?.semester}</p>
                {data.deadlineNilai && (
                  <p className={`text-sm mt-2 ${data.isLewatDeadline ? 'text-amber-700 bg-amber-50 px-3 py-2 rounded-lg' : 'text-slate-600'}`}>
                    {data.isLewatDeadline
                      ? '⏱ Batas waktu pengisian nilai telah berakhir. Nilai yang belum diisi akan tercatat kosong.'
                      : `📅 Batas pengisian nilai: ${data.deadlineNilai}. Jika terlewat, nilai akan tercatat kosong.`}
                  </p>
                )}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-slate-100 text-left text-slate-700">
                      <th className="py-3 px-4">NIM</th>
                      <th className="py-3 px-4">Nama</th>
                      <th className="py-3 px-4 w-24">Tugas</th>
                      <th className="py-3 px-4 w-24">UTS</th>
                      <th className="py-3 px-4 w-24">UAS</th>
                      <th className="py-3 px-4 w-24">Akhir</th>
                      <th className="py-3 px-4 w-20">Grade</th>
                      <th className="py-3 px-4 w-28">Status</th>
                      <th className="py-3 px-4 w-24">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.rows.map((row) => {
                      const mhsId = row.mahasiswa?.id ?? row.mahasiswa;
                      const e = edits[mhsId] || {};
                      const n = row.nilai;
                      const tugas = e.nilaiTugas !== undefined ? e.nilaiTugas : (n?.nilaiTugas != null ? String(n.nilaiTugas) : '');
                      const uts = e.nilaiUts !== undefined ? e.nilaiUts : (n?.nilaiUts != null ? String(n.nilaiUts) : '');
                      const uas = e.nilaiUas !== undefined ? e.nilaiUas : (n?.nilaiUas != null ? String(n.nilaiUas) : '');
                      const status = e.statusNilai ?? n?.statusNilai ?? '';
                      const isSaving = savingId === mhsId;
                      // Nilai numerik untuk kalkulasi real-time (pakai nilai edit atau nilai tersimpan)
                      const t = tugas !== '' ? parseFloat(tugas) : (n?.nilaiTugas ?? null);
                      const u = uts !== '' ? parseFloat(uts) : (n?.nilaiUts ?? null);
                      const ua = uas !== '' ? parseFloat(uas) : (n?.nilaiUas ?? null);
                      const hasInput = t != null || u != null || ua != null;
                      const nilaiAkhirRealtime = hasInput ? hitungNilaiAkhir(Number(t ?? 0), Number(u ?? 0), Number(ua ?? 0)) : null;
                      const gradeRealtime = nilaiAkhirRealtime != null ? nilaiToGrade(nilaiAkhirRealtime) : null;
                      const displayAkhir = nilaiAkhirRealtime != null ? nilaiAkhirRealtime.toFixed(2) : (n?.nilaiAkhir != null ? Number(n.nilaiAkhir).toFixed(2) : '-');
                      const displayGrade = gradeRealtime ?? (n?.grade ? String(n.grade).replace('_MINUS', '-').replace('_PLUS', '+') : '-');
                      return (
                        <tr key={mhsId} className="border-t border-slate-100 hover:bg-slate-50/50">
                          <td className="py-2 px-4 font-medium">{row.mahasiswa?.nim ?? '-'}</td>
                          <td className="py-2 px-4">{row.mahasiswa?.nama ?? '-'}</td>
                          <td className="py-2 px-4">
                            <input
                              type="number"
                              min={0}
                              max={100}
                              step={0.01}
                              value={tugas}
                              onChange={(ev) => setEdit(mhsId, 'nilaiTugas', ev.target.value)}
                              disabled={data.isLewatDeadline}
                              className={`w-full px-2 py-1 border rounded text-center ${data.isLewatDeadline ? 'border-slate-200 bg-slate-100 cursor-not-allowed' : 'border-slate-300'}`}
                            />
                          </td>
                          <td className="py-2 px-4">
                            <input
                              type="number"
                              min={0}
                              max={100}
                              step={0.01}
                              value={uts}
                              onChange={(ev) => setEdit(mhsId, 'nilaiUts', ev.target.value)}
                              disabled={data.isLewatDeadline}
                              className={`w-full px-2 py-1 border rounded text-center ${data.isLewatDeadline ? 'border-slate-200 bg-slate-100 cursor-not-allowed' : 'border-slate-300'}`}
                            />
                          </td>
                          <td className="py-2 px-4">
                            <input
                              type="number"
                              min={0}
                              max={100}
                              step={0.01}
                              value={uas}
                              onChange={(ev) => setEdit(mhsId, 'nilaiUas', ev.target.value)}
                              disabled={data.isLewatDeadline}
                              className={`w-full px-2 py-1 border rounded text-center ${data.isLewatDeadline ? 'border-slate-200 bg-slate-100 cursor-not-allowed' : 'border-slate-300'}`}
                            />
                          </td>
                          <td className="py-2 px-4 text-slate-600">{displayAkhir}</td>
                          <td className="py-2 px-4 font-medium">{displayGrade}</td>
                          <td className="py-2 px-4">
                            <select
                              value={status}
                              onChange={(ev) => setEdit(mhsId, 'statusNilai', ev.target.value)}
                              disabled={data.isLewatDeadline}
                              className={`w-full px-2 py-1 border rounded text-center text-sm ${data.isLewatDeadline ? 'border-slate-200 bg-slate-100 cursor-not-allowed' : 'border-slate-300'}`}
                            >
                              <option value="">-</option>
                              <option value="proses">Proses</option>
                              <option value="final">Final</option>
                            </select>
                          </td>
                          <td className="py-2 px-4">
                            <button
                              type="button"
                              onClick={() => handleSave(row)}
                              disabled={isSaving || data.isLewatDeadline}
                              className="inline-flex items-center gap-1 px-2 py-1 bg-teal-500 text-white rounded text-xs font-medium hover:bg-teal-600 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                              Simpan
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="p-3 bg-slate-50 border-t border-slate-200 text-xs text-slate-600 space-y-1">
                <p><strong>Nilai akhir</strong> = 30% Tugas + 30% UTS + 40% UAS. Akhir dan grade dihitung otomatis saat diisi (realtime) dan disimpan ke server saat klik Simpan.</p>
                <p><strong>Konversi grade:</strong> A (≥85), A− (≥80), B+ (≥75), B (≥70), B− (≥65), C+ (≥60), C (≥55), C− (≥50), D (≥40), E (&lt;40).</p>
              </div>
            </div>
          )}
        </>
      ) : (
        <>
          {loadingHistory ? (
            <div className="flex justify-center py-12">
              <div className="w-10 h-10 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : !historyData ? (
            <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-sm">
              <FileText className="h-12 w-12 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-600">Pilih tahun, semester, dan kelas untuk menampilkan history nilai final.</p>
            </div>
          ) : historyData.rows.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-sm">
              <p className="text-slate-600">Belum ada nilai final untuk kelas ini.</p>
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-200 bg-slate-50">
                <h2 className="font-semibold text-slate-900">{historyData.jadwal?.matakuliah?.nama ?? historyData.jadwal?.displayName}</h2>
                <p className="text-sm text-slate-600">{historyData.jadwal?.tahunAkademik} / {historyData.jadwal?.semester}</p>
                <p className="text-xs text-slate-500 mt-1">Nilai final tidak dapat diubah</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-slate-100 text-left text-slate-700">
                      <th className="py-3 px-4">NIM</th>
                      <th className="py-3 px-4">Nama</th>
                      <th className="py-3 px-4 w-24">Tugas</th>
                      <th className="py-3 px-4 w-24">UTS</th>
                      <th className="py-3 px-4 w-24">UAS</th>
                      <th className="py-3 px-4 w-24">Akhir</th>
                      <th className="py-3 px-4 w-20">Grade</th>
                      <th className="py-3 px-4 w-28">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {historyData.rows.map((row) => {
                      const mhsId = row.mahasiswa?.id ?? row.mahasiswa;
                      const n = row.nilai;
                      const tugas = n?.nilaiTugas != null ? Number(n.nilaiTugas).toFixed(2) : '-';
                      const uts = n?.nilaiUts != null ? Number(n.nilaiUts).toFixed(2) : '-';
                      const uas = n?.nilaiUas != null ? Number(n.nilaiUas).toFixed(2) : '-';
                      const akhir = n?.nilaiAkhir != null ? Number(n.nilaiAkhir).toFixed(2) : '-';
                      const grade = n?.grade ? String(n.grade).replace('_MINUS', '-').replace('_PLUS', '+') : '-';
                      const status = n?.statusNilai === 'final' ? 'Final' : n?.statusNilai === 'kosong' ? 'Kosong' : '-';
                      return (
                        <tr key={mhsId} className="border-t border-slate-100 hover:bg-slate-50/50">
                          <td className="py-2 px-4 font-medium">{row.mahasiswa?.nim ?? '-'}</td>
                          <td className="py-2 px-4">{row.mahasiswa?.nama ?? '-'}</td>
                          <td className="py-2 px-4 text-center text-slate-600">{tugas}</td>
                          <td className="py-2 px-4 text-center text-slate-600">{uts}</td>
                          <td className="py-2 px-4 text-center text-slate-600">{uas}</td>
                          <td className="py-2 px-4 text-center font-medium text-slate-700">{akhir}</td>
                          <td className="py-2 px-4 text-center font-medium text-slate-700">{grade}</td>
                          <td className="py-2 px-4 text-center">
                            <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${status === 'Final' ? 'bg-green-100 text-green-800' : status === 'Kosong' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'
                              }`}>
                              {status}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="p-3 bg-slate-50 border-t border-slate-200 text-xs text-slate-600">
                <p><strong>Catatan:</strong> Nilai final tidak dapat diubah. Untuk mengubah nilai, ubah status menjadi "Proses" di tab Input Nilai terlebih dahulu.</p>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
