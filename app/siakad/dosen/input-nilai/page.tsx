'use client';

import { useCallback, useEffect, useRef, useState, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '../../contexts/AuthContext';
import { getDosenByNidn, getJadwalDosen, getNilaiInputList, getNilaiHistory, submitNilai, getTahunAkademikAktif, getDeadlineNilaiConfig, getAcademicInfo, getStrapiMediaUrl } from '../../lib/api';
import { FileText, Save, Loader2, CalendarClock, Printer, Eye, X, ClipboardList, CalendarCheck, CheckCircle, FileSpreadsheet, Upload, MessageSquareQuote, Gamepad2, Zap } from 'lucide-react';
import * as XLSX from 'xlsx';
import { showToast } from '../../components/Toast';

// ---------- Import Preview Modal ----------
function ImportPreviewModal({ data, onConfirm, onClose }: { data: any[]; onConfirm: (validData: any[]) => void; onClose: () => void }) {
  const validRows = data.filter(r => r.status === 'success');
  const invalidRows = data.filter(r => r.status === 'error');

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Preview Impor Excel</h3>
            <p className="text-sm text-slate-500">Silakan tinjau data sebelum diterapkan ke form utama</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-lg text-slate-500 transition-colors">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-auto p-6">
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="bg-emerald-50 border border-emerald-100 p-4 rounded-xl">
              <p className="text-xs font-bold text-emerald-600 uppercase tracking-wider mb-1">Data Valid</p>
              <p className="text-2xl font-bold text-emerald-700">{validRows.length} <span className="text-sm font-medium">mahasiswa</span></p>
            </div>
            <div className="bg-rose-50 border border-rose-100 p-4 rounded-xl">
              <p className="text-xs font-bold text-rose-600 uppercase tracking-wider mb-1">Data Bermasalah</p>
              <p className="text-2xl font-bold text-rose-700">{invalidRows.length} <span className="text-sm font-medium">baris/eror</span></p>
            </div>
          </div>

          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">NIM</th>
                  <th className="px-4 py-3">Nama (di Excel)</th>
                  <th className="px-4 py-3 text-center">Tugas</th>
                  <th className="px-4 py-3 text-center">UTS</th>
                  <th className="px-4 py-3 text-center">UAS</th>
                  <th className="px-4 py-3">Status Validasi</th>
                </tr>
              </thead>
              <tbody>
                {data.map((row, idx) => (
                  <tr key={idx} className={`border-b border-slate-100 ${row.status === 'error' ? 'bg-rose-50/50' : row.isOverwrite ? 'bg-amber-50/30' : 'hover:bg-slate-50'}`}>
                    <td className="px-4 py-3 font-mono font-medium">{row.nim}</td>
                    <td className="px-4 py-3">
                      <div>{row.nama}</div>
                      {row.isOverwrite && <span className="text-[10px] font-bold text-amber-600 bg-amber-100 px-1.5 py-0.5 rounded uppercase tracking-tight">Menimpa Data</span>}
                    </td>
                    <td className="px-4 py-3 text-center font-medium">
                      {row.nilaiTugas ?? '-'}
                      {row.isOverwrite && row.oldNilai?.nilaiTugas != null && (
                        <div className="text-[10px] text-slate-400">Lama: {row.oldNilai.nilaiTugas}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center font-medium">
                      {row.nilaiUts ?? '-'}
                      {row.isOverwrite && row.oldNilai?.nilaiUts != null && (
                        <div className="text-[10px] text-slate-400">Lama: {row.oldNilai.nilaiUts}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center font-medium">
                      {row.nilaiUas ?? '-'}
                      {row.isOverwrite && row.oldNilai?.nilaiUas != null && (
                        <div className="text-[10px] text-slate-400">Lama: {row.oldNilai.nilaiUas}</div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {row.status === 'success' ? (
                        <span className="inline-flex items-center gap-1 text-emerald-600 font-medium whitespace-nowrap">
                          <CheckCircle className="h-3.5 w-3.5" /> Siap impor
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-rose-600 font-medium italic">
                          <X className="h-3.5 w-3.5" /> {row.message}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex-1">
            {invalidRows.length > 0 && (
              <p className="text-sm text-rose-600 font-bold flex items-center gap-1.5">
                <X className="h-4 w-4" /> Ada {invalidRows.length} data bermasalah. Perbaiki file Excel Anda lalu unggah kembali.
              </p>
            )}
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm font-semibold text-slate-600 hover:text-slate-800"
            >
              Batal
            </button>
            <button
              onClick={() => onConfirm(validRows)}
              disabled={validRows.length === 0 || invalidRows.length > 0}
              className="px-6 py-2 bg-teal-600 text-white rounded-xl text-sm font-bold hover:bg-teal-700 disabled:opacity-50 disabled:bg-slate-400 shadow-lg shadow-teal-100 transition-all active:scale-95 whitespace-nowrap"
            >
              {invalidRows.length > 0 ? 'Fix Excel & Upload Ulang' : `Terapkan ${validRows.length} Data`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------- Detail Modal ----------
function RefDetailModal({ row, onClose }: { row: any; onClose: () => void }) {
  const [tab, setTab] = useState<'tugas' | 'kuis' | 'absensi'>(row._tab || 'tugas');
  const mhs = row.mahasiswa;
  const refTugas = row.refTugas ?? {};
  const refQuiz = row.refQuiz ?? {};
  const refAbsensi = row.refAbsensi ?? {};

  const statusColor = (s: string) =>
    s === 'hadir' ? 'bg-emerald-100 text-emerald-700' :
      s === 'izin' ? 'bg-amber-100 text-amber-700' :
        'bg-red-100 text-red-700';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl mx-4 overflow-hidden animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between bg-slate-50">
          <div>
            <p className="text-xs text-slate-500 font-medium">Referensi Nilai &amp; Kehadiran</p>
            <h3 className="font-semibold text-slate-900 mt-0.5">{mhs?.nama ?? '-'}</h3>
            <p className="text-xs text-slate-500">{mhs?.nim ?? ''}</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-500">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tab Bar */}
        <div className="flex border-b border-slate-200">
          <button
            onClick={() => setTab('tugas')}
            className={`flex-1 flex items-center justify-center gap-2 py-3 text-sm font-medium transition-colors ${tab === 'tugas' ? 'border-b-2 border-teal-500 text-teal-600' : 'text-slate-500 hover:text-slate-700'
              }`}
          >
            <ClipboardList className="h-4 w-4" />
            Nilai Tugas ({refTugas.jumlahDinilai ?? 0}/{refTugas.jumlahTotal ?? 0})
            {(refTugas.jumlahTidakDikumpulkan ?? 0) > 0 && (
              <span className="ml-1 px-1.5 py-0.5 bg-red-100 text-red-700 rounded text-xs font-semibold">
                {refTugas.jumlahTidakDikumpulkan} terlambat
              </span>
            )}
          </button>
          <button
            onClick={() => setTab('kuis')}
            className={`flex-1 flex items-center justify-center gap-2 py-3 text-sm font-medium transition-colors ${tab === 'kuis' ? 'border-b-2 border-teal-500 text-teal-600' : 'text-slate-500 hover:text-slate-700'
              }`}
          >
            <Gamepad2 className="h-4 w-4" />
            Nilai Kuis ({refQuiz.jumlahDikerjakan ?? 0}/{refQuiz.jumlahTotal ?? 0})
          </button>
          <button
            onClick={() => setTab('absensi')}
            className={`flex-1 flex items-center justify-center gap-2 py-3 text-sm font-medium transition-colors ${tab === 'absensi' ? 'border-b-2 border-teal-500 text-teal-600' : 'text-slate-500 hover:text-slate-700'
              }`}
          >
            <CalendarCheck className="h-4 w-4" />
            Kehadiran ({refAbsensi.total ?? 0} pertemuan)
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto max-h-80">
          {tab === 'tugas' ? (
            (refTugas.details ?? []).length === 0 ? (
              <div className="py-10 text-center text-slate-400 text-sm">Belum ada tugas yang dinilai</div>
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
                  <tr>
                    <th className="py-2 px-4 text-left">Tugas</th>
                    <th className="py-2 px-4 text-center w-24">Tanggal Kumpul</th>
                    <th className="py-2 px-4 text-center w-20">Nilai</th>
                  </tr>
                </thead>
                <tbody>
                  {(refTugas.details ?? []).map((d: any, i: number) => (
                    <tr
                      key={i}
                      className={`border-t border-slate-100 animate-in fade-in slide-in-from-bottom-1 duration-300 fill-mode-both ${d.tidakDikumpulkan ? 'bg-red-50' : ''}`}
                      style={{ animationDelay: `${i * 30}ms` }}
                    >
                      <td className="py-2 px-4 text-slate-700">
                        {d.judul}
                        {d.tidakDikumpulkan && (
                          <span className="ml-2 px-1.5 py-0.5 bg-red-100 text-red-600 text-xs rounded font-medium">Tidak Dikumpulkan</span>
                        )}
                      </td>
                      <td className="py-2 px-4 text-center text-slate-500 text-xs">
                        {d.tidakDikumpulkan ? '—' : (d.tanggalSubmit ? new Date(d.tanggalSubmit).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-')}
                      </td>
                      <td className="py-2 px-4 text-center">
                        {d.tidakDikumpulkan ? (
                          <span className="font-bold text-red-600">0</span>
                        ) : (
                          <span className={`font-semibold ${d.nilai >= 75 ? 'text-emerald-700' : d.nilai >= 60 ? 'text-amber-700' : 'text-red-600'
                            }`}>{d.nilai}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-amber-50 border-t-2 border-amber-200">
                  <tr>
                    <td colSpan={2} className="py-2 px-4 text-xs font-medium text-amber-800">Rata-rata</td>
                    <td className="py-2 px-4 text-center font-bold text-amber-800">
                      {refTugas.avgNilai != null ? refTugas.avgNilai.toFixed(1) : '-'}
                    </td>
                  </tr>
                </tfoot>
              </table>
            )
          ) : tab === 'kuis' ? (
            (refQuiz.details ?? []).length === 0 ? (
              <div className="py-10 text-center text-slate-400 text-sm">Belum ada kuis yang dikerjakan</div>
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
                  <tr>
                    <th className="py-2 px-4 text-left">Kuis</th>
                    <th className="py-2 px-4 text-center w-40">Tanggal / Percobaan</th>
                    <th className="py-2 px-4 text-center w-20">Nilai</th>
                  </tr>
                </thead>
                <tbody>
                  {(refQuiz.details ?? []).map((d: any, i: number) => (
                    <tr
                      key={i}
                      className={`border-t border-slate-100 animate-in fade-in slide-in-from-bottom-1 duration-300 fill-mode-both ${d.tidakDikumpulkan ? 'bg-red-50' : ''}`}
                      style={{ animationDelay: `${i * 30}ms` }}
                    >
                      <td className="py-2 px-4 text-slate-700">
                        {d.judul}
                        {d.tidakDikumpulkan && (
                          <span className="ml-2 px-1.5 py-0.5 bg-red-100 text-red-600 text-xs rounded font-medium">Belum Dikerjakan</span>
                        )}
                      </td>
                      <td className="py-2 px-4 text-center text-slate-500 text-xs">
                        {d.tidakDikumpulkan ? '—' : (
                          <div className="flex flex-col">
                            <span>{d.tanggalSubmit ? new Date(d.tanggalSubmit).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }) : '-'}</span>
                            <div className="flex flex-col mt-0.5">
                              <span className={`text-[9px] font-bold uppercase ${d.isLatest ? 'text-teal-600' : 'text-slate-400'}`}>
                                {d.isLatest ? 'Terakhir ' : ''}(ke-{d.attemptNumber})
                              </span>
                              {(d.timeSpent != null || d.quizDuration != null) && (
                                <span className="text-[8px] text-slate-400">
                                  {d.timeSpent != null ? `${Math.floor(d.timeSpent / 60)}m ${d.timeSpent % 60}s` : ''}
                                  {d.quizDuration != null ? ` / ${d.quizDuration}m` : ''}
                                </span>
                              )}
                            </div>
                          </div>
                        )}
                      </td>
                      <td className="py-2 px-4 text-center">
                        {d.tidakDikumpulkan ? (
                          <span className="font-bold text-red-600">0</span>
                        ) : (
                          <span className={`font-semibold ${d.nilai >= 75 ? 'text-emerald-700' : d.nilai >= 60 ? 'text-amber-700' : 'text-red-600'
                            }`}>{d.nilai}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-amber-50 border-t-2 border-amber-200">
                  <tr>
                    <td colSpan={2} className="py-2 px-4 text-xs font-medium text-amber-800">Rata-rata (Terakhir)</td>
                    <td className="py-2 px-4 text-center font-bold text-amber-800">
                      {refQuiz.avgNilai != null ? refQuiz.avgNilai.toFixed(1) : '-'}
                    </td>
                  </tr>
                </tfoot>
              </table>
            )
          ) : (
            (refAbsensi.details ?? []).length === 0 ? (
              <div className="py-10 text-center text-slate-400 text-sm">Belum ada data absensi</div>
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
                  <tr>
                    <th className="py-2 px-4 text-left">Tanggal</th>
                    <th className="py-2 px-4 text-center w-28">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {(refAbsensi.details ?? []).map((d: any, i: number) => (
                    <tr
                      key={i}
                      className="border-t border-slate-100 animate-in fade-in slide-in-from-bottom-1 duration-300 fill-mode-both"
                      style={{ animationDelay: `${i * 30}ms` }}
                    >
                      <td className="py-2 px-4 text-slate-600">
                        {new Date(d.tanggal).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
                      </td>
                      <td className="py-2 px-4 text-center">
                        <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${statusColor(d.status)}`}>
                          {d.status === 'hadir' ? 'Hadir' : d.status === 'izin' ? 'Izin' : 'Alfa'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-blue-50 border-t-2 border-blue-200">
                  <tr>
                    <td className="py-2 px-4 text-xs font-medium text-blue-800">
                      Kehadiran: {refAbsensi.hadir}H / {refAbsensi.izin}I / {refAbsensi.alfa}A
                    </td>
                    <td className="py-2 px-4 text-center font-bold text-blue-800">
                      {refAbsensi.persentaseHadir != null ? `${refAbsensi.persentaseHadir}%` : '-'}
                    </td>
                  </tr>
                </tfoot>
              </table>
            )
          )}
        </div>
      </div>
    </div>
  );
}

// Hitung nilai akhir berdasarkan bobot kustom dari jadwal
function hitungNilaiAkhir(tugas: number, uts: number, uas: number, bobotTugas = 30, bobotUts = 30, bobotUas = 40): number {
  const wT = (bobotTugas ?? 30) / 100;
  const wU = (bobotUts ?? 30) / 100;
  const wA = (bobotUas ?? 40) / 100;
  return Math.round((tugas * wT + uts * wU + uas * wA) * 100) / 100;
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
  const [savingId, setSavingId] = useState<string | number | null>(null);
  const [isSavingAll, setIsSavingAll] = useState(false);
  const [edits, setEdits] = useState<Record<string, { nilaiTugas?: string; nilaiUts?: string; nilaiUas?: string; statusNilai?: string; keterangan?: string }>>({});
  const [deadlineInfo, setDeadlineInfo] = useState<{ deadlineNilai: string | null; isLewatDeadline: boolean; isSemesterBerakhir: boolean } | null>(null);
  const [academicInfo, setAcademicInfo] = useState<any>(null);
  const [detailModal, setDetailModal] = useState<any | null>(null); // row data for the detail modal
  const [importPreviewData, setImportPreviewData] = useState<any[] | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const hasEdits = Object.keys(edits).length > 0;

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

  // Load academic info for printing
  useEffect(() => {
    if (!token) return;
    getAcademicInfo(token).then((res) => {
      setAcademicInfo(res.data);
    });
  }, [token]);

  const [loadingJadwal, setLoadingJadwal] = useState(false);
  const dosenIdRef = useRef<string | number | null>(null);
  useEffect(() => {
    dosenIdRef.current = dosen?.documentId || dosen?.id || null;
  }, [dosen?.documentId, dosen?.id]);

  const loadJadwal = useCallback(async () => {
    if (!dosen || !token) return;
    const loadingForId = dosen.documentId || dosen.id;
    setLoadingJadwal(true);
    try {
      const res = await getJadwalDosen(loadingForId, token, tahunAkademik, semester, { includeEnded: true });
      const list = res.data || [];
      if (dosenIdRef.current !== loadingForId) return;
      setAllJadwal(list);
      if (list.length > 0) {
        const exists = list.some((j: any) => j.documentId === selectedJadwalId);
        if (!exists) setSelectedJadwalId(list[0].documentId);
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
    const loadingForId = dosen.documentId || dosen.id;
    setLoading(true);
    try {
      const res = await getNilaiInputList(loadingForId, token, selectedJadwalId);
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
    const loadingForId = dosen.documentId || dosen.id;
    setLoadingHistory(true);
    try {
      const res = await getNilaiHistory(loadingForId, token, selectedJadwalId);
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

  const getRowEdits = (row: any) => {
    const docId = row.mahasiswa?.documentId;
    const numId = row.mahasiswa?.id != null ? String(row.mahasiswa.id) : undefined;
    const rawId = typeof row.mahasiswa === 'string' || typeof row.mahasiswa === 'number' ? String(row.mahasiswa) : undefined;

    return (
      (docId && edits[docId] ? edits[docId] : undefined) ||
      (numId && edits[numId] ? edits[numId] : undefined) ||
      (rawId && edits[rawId] ? edits[rawId] : undefined) ||
      {}
    );
  };

  const setEdit = (mahasiswaId: string, field: string, value: string) => {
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
    const mhsId = row.mahasiswa?.documentId || row.mahasiswa?.id || row.mahasiswa;
    const mkId = row.matakuliah?.documentId || row.matakuliah?.id || row.matakuliah;
    const e = getRowEdits(row);
    const n = row.nilai;
    const parseNum = (val: any) => {
      if (val === undefined || val === null || val === '') return undefined;
      const num = parseFloat(val);
      return isNaN(num) ? undefined : num;
    };

    const nilaiTugas = e.nilaiTugas !== undefined ? parseNum(e.nilaiTugas) : parseNum(n?.nilaiTugas);
    const nilaiUts = e.nilaiUts !== undefined ? parseNum(e.nilaiUts) : parseNum(n?.nilaiUts);
    const nilaiUas = e.nilaiUas !== undefined ? parseNum(e.nilaiUas) : parseNum(n?.nilaiUas);
    const statusNilai = e.statusNilai ?? n?.statusNilai;
    const keterangan = e.keterangan !== undefined ? e.keterangan : n?.keterangan;

    if (nilaiTugas === undefined && nilaiUts === undefined && nilaiUas === undefined && !statusNilai && (keterangan === undefined || keterangan === '')) {
      showToast('Isi minimal satu komponen nilai atau keterangan', 'error');
      return;
    }
    setSavingId(mhsId);
    try {
      await submitNilai(dosen.documentId || dosen.id, token, {
        mahasiswaId: mhsId,
        matakuliahId: mkId,
        tahunAkademik: row.tahunAkademik,
        semester: row.semester,
        ...(nilaiTugas !== undefined && { nilaiTugas }),
        ...(nilaiUts !== undefined && { nilaiUts }),
        ...(nilaiUas !== undefined && { nilaiUas }),
        ...(statusNilai && { statusNilai }),
        ...(keterangan !== undefined && { keterangan }),
      });
      showToast('Nilai berhasil disimpan', 'success');
      setEdits((prev) => {
        const next = { ...prev };
        delete next[mhsId];
        if (row.mahasiswa?.documentId) delete next[row.mahasiswa.documentId];
        if (row.mahasiswa?.id) delete next[row.mahasiswa.id];
        return next;
      });
      loadNilai();
      if (statusNilai === 'final') {
        loadHistory();
      }
    } catch (error: any) {
      showToast(error?.message || 'Gagal menyimpan', 'error');
    } finally {
      setSavingId(null);
    }
  };

  const handleSaveAll = async () => {
    if (!dosen || !token || !hasEdits) return;
    if (data?.isLewatDeadline) {
      showToast('Batas waktu pengisian nilai telah berakhir', 'error');
      return;
    }
    setIsSavingAll(true);
    let successCount = 0;
    try {
      const studentKeys = Object.keys(edits);
      const processedMhs = new Set<string>();

      for (const key of studentKeys) {
        const row = data?.rows.find(r =>
          (r.mahasiswa?.documentId && String(r.mahasiswa.documentId) === key) ||
          (r.mahasiswa?.id != null && String(r.mahasiswa.id) === key) ||
          String(r.mahasiswa) === key
        );
        if (!row) continue;

        const mhsId = row.mahasiswa?.documentId || row.mahasiswa?.id || row.mahasiswa;
        if (processedMhs.has(String(mhsId))) continue;
        processedMhs.add(String(mhsId));

        const mkId = row.matakuliah?.documentId || row.matakuliah?.id || row.matakuliah;
        const e = getRowEdits(row);
        const n = row.nilai;
        const parseNum = (val: any) => {
          if (val === undefined || val === null || val === '') return undefined;
          const num = parseFloat(val);
          return isNaN(num) ? undefined : num;
        };

        const nilaiTugas = e.nilaiTugas !== undefined ? parseNum(e.nilaiTugas) : parseNum(n?.nilaiTugas);
        const nilaiUts = e.nilaiUts !== undefined ? parseNum(e.nilaiUts) : parseNum(n?.nilaiUts);
        const nilaiUas = e.nilaiUas !== undefined ? parseNum(e.nilaiUas) : parseNum(n?.nilaiUas);
        const statusNilai = e.statusNilai ?? n?.statusNilai;
        const keterangan = e.keterangan !== undefined ? e.keterangan : n?.keterangan;

        if (nilaiTugas === undefined && nilaiUts === undefined && nilaiUas === undefined && !statusNilai && (keterangan === undefined || keterangan === '')) {
          continue;
        }

        await submitNilai(dosen.documentId || dosen.id, token, {
          mahasiswaId: mhsId,
          matakuliahId: mkId,
          tahunAkademik: row.tahunAkademik,
          semester: row.semester,
          ...(nilaiTugas !== undefined && { nilaiTugas }),
          ...(nilaiUts !== undefined && { nilaiUts }),
          ...(nilaiUas !== undefined && { nilaiUas }),
          ...(statusNilai && { statusNilai }),
          ...(keterangan !== undefined && { keterangan }),
        });
        successCount++;
      }
      showToast(`Berhasil menyimpan ${successCount} data nilai`, 'success');
      setEdits({});
      loadNilai();
      loadHistory();
    } catch (error: any) {
      showToast(error?.message || 'Gagal menyimpan semua data', 'error');
    } finally {
      setIsSavingAll(false);
    }
  };

  const handleDownloadTemplate = () => {
    if (!data || !data.rows || data.rows.length === 0) return;

    const templateData = data.rows.map(row => ({
      'NIM': row.mahasiswa?.nim ?? '',
      'Nama': row.mahasiswa?.nama ?? '',
      'Nilai Tugas': row.nilai?.nilaiTugas ?? '',
      'Nilai UTS': row.nilai?.nilaiUts ?? '',
      'Nilai UAS': row.nilai?.nilaiUas ?? '',
      'Status (Proses/Final)': row.nilai?.statusNilai ?? 'proses',
      'Keterangan': row.nilai?.keterangan ?? ''
    }));

    const ws = XLSX.utils.json_to_sheet(templateData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Nilai');

    const fileName = `Template_Nilai_${data.jadwal?.matakuliah?.nama || 'Kelas'}_${data.jadwal?.kelas || 'A'}.xlsx`.replace(/\s+/g, '_');
    XLSX.writeFile(wb, fileName);
    showToast('Template Excel berhasil diunduh', 'success');
  };

  const handleImportExcel = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const jsonData = XLSX.utils.sheet_to_json(ws) as any[];

        const results: any[] = [];

        jsonData.forEach((row: any) => {
          const nim = String(row['NIM'] || '').trim();
          const rawNama = row['Nama'] || 'Unknown';
          const rawTugas = row['Nilai Tugas'];
          const rawUts = row['Nilai UTS'];
          const rawUas = row['Nilai UAS'];
          const rawStatus = row['Status (Proses/Final)'];
          const rawKeterangan = row['Keterangan'];

          const targetRow = data?.rows.find(r => String(r.mahasiswa?.nim || '').trim() === nim);

          if (!nim) return;

          const res: any = {
            nim,
            nama: rawNama,
            nilaiTugas: rawTugas,
            nilaiUts: rawUts,
            nilaiUas: rawUas,
            statusNilai: rawStatus,
            keterangan: rawKeterangan,
            status: 'success',
            message: '',
            mhsId: null
          };

          // Validasi 1: Mahasiswa tidak di kelas ini
          if (!targetRow) {
            res.status = 'error';
            res.message = 'Mahasiswa tidak terdaftar di kelas ini';
          } else {
            res.mhsId = targetRow.mahasiswa?.documentId || targetRow.mahasiswa?.id || targetRow.mahasiswa;

            // Validasi 2: Nilai sudah final di DB
            if (targetRow.nilai?.statusNilai === 'final') {
              res.status = 'error';
              res.message = 'Gagal: Nilai sudah berstatus FINAL di sistem';
            } else {
              // Validasi 3: Deteksi overwrite
              if (targetRow.nilai) {
                res.isOverwrite = true;
                res.oldNilai = targetRow.nilai;
              }

              // Validasi 4: Cek format angka
              const validateNum = (val: any, label: string) => {
                if (val === undefined || val === '' || val === null) return null;
                const num = Number(val);
                if (isNaN(num)) return `${label} harus angka`;
                if (num < 0 || num > 100) return `${label} harus 0-100`;
                return null;
              };

              const errT = validateNum(rawTugas, 'Tugas');
              const errU = validateNum(rawUts, 'UTS');
              const errA = validateNum(rawUas, 'UAS');

              if (errT || errU || errA) {
                res.status = 'error';
                res.message = errT || errU || errA;
              }
            }
          }

          results.push(res);
        });

        if (results.length === 0) {
          showToast('File Excel kosong atau format kolom salah', 'error');
          return;
        }

        setImportPreviewData(results);
        if (fileInputRef.current) fileInputRef.current.value = '';
      } catch (err) {
        showToast('Gagal membaca file Excel. Pastikan format sesuai template.', 'error');
      }
    };
    reader.readAsBinaryString(file);
  };

  const confirmImport = (validData: any[]) => {
    const newEdits: Record<string, any> = { ...edits };

    validData.forEach(row => {
      newEdits[row.mhsId] = {
        ...(newEdits[row.mhsId] || {}),
        nilaiTugas: row.nilaiTugas !== undefined && row.nilaiTugas !== '' ? String(row.nilaiTugas) : undefined,
        nilaiUts: row.nilaiUts !== undefined && row.nilaiUts !== '' ? String(row.nilaiUts) : undefined,
        nilaiUas: row.nilaiUas !== undefined && row.nilaiUas !== '' ? String(row.nilaiUas) : undefined,
        statusNilai: row.statusNilai ? String(row.statusNilai).toLowerCase() : undefined,
        keterangan: row.keterangan !== undefined && row.keterangan !== '' ? String(row.keterangan) : undefined,
      };
    });

    setEdits(newEdits);
    setImportPreviewData(null);
    showToast(`Berhasil menerapkan ${validData.length} data mahasiswa`, 'success');
  };

  const handlePrint = () => {
    const activeData = activeTab === 'input' ? data : historyData;
    if (!activeData || !activeData.rows || activeData.rows.length === 0) {
      showToast('Tidak ada data untuk dicetak', 'error');
      return;
    }

    const logoUrl = getStrapiMediaUrl(academicInfo?.logoUrl) || "/Universitas_Saintek_Muhammadiyah.png";
    const namaFakultas = academicInfo?.namaFakultas || 'Sains dan Teknologi';
    const bT = activeData.jadwal?.bobotTugas || 30;
    const bU = activeData.jadwal?.bobotUts || 30;
    const bA = activeData.jadwal?.bobotUas || 40;

    const rowsHtml = activeData.rows.map((row: any, idx: number) => {
      const n = row.nilai;
      const grade = n?.grade ? String(n.grade).replace('_MINUS', '-').replace('_PLUS', '+') : '-';
      return `
        <tr>
          <td style="border: 1px solid #000; padding: 6px; text-align: center;">${idx + 1}</td>
          <td style="border: 1px solid #000; padding: 6px; text-align: center;">${row.mahasiswa?.nim ?? '-'}</td>
          <td style="border: 1px solid #000; padding: 6px;">${row.mahasiswa?.nama ?? '-'}</td>
          <td style="border: 1px solid #000; padding: 6px; text-align: center;">${n?.nilaiTugas != null ? Number(n.nilaiTugas).toFixed(2) : '-'}</td>
          <td style="border: 1px solid #000; padding: 6px; text-align: center;">${n?.nilaiUts != null ? Number(n.nilaiUts).toFixed(2) : '-'}</td>
          <td style="border: 1px solid #000; padding: 6px; text-align: center;">${n?.nilaiUas != null ? Number(n.nilaiUas).toFixed(2) : '-'}</td>
          <td style="border: 1px solid #000; padding: 6px; text-align: center; font-weight: bold;">${n?.nilaiAkhir != null ? Number(n.nilaiAkhir).toFixed(2) : '-'}</td>
          <td style="border: 1px solid #000; padding: 6px; text-align: center; font-weight: bold;">${grade}</td>
        </tr>
      `;
    }).join('');

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>DPNA - ${activeData.jadwal?.matakuliah?.nama ?? 'Nilai'}</title>
        <style>
          body { font-family: 'Times New Roman', Times, serif; padding: 30px; color: #000; line-height: 1.2; font-size: 10pt; }
          .kop-surat { display: flex; align-items: center; gap: 15px; border-bottom: 3px solid #000; padding-bottom: 10px; margin-bottom: 20px; }
          .kop-surat img { width: 70px; height: 70px; object-fit: contain; }
          .kop-surat .text { flex: 1; text-align: center; }
          .kop-surat h2 { margin: 0; font-size: 16pt; text-transform: uppercase; }
          .kop-surat h3 { margin: 2px 0; font-size: 14pt; text-transform: uppercase; }
          .kop-surat p { margin: 1px 0; font-size: 8pt; font-family: Arial, sans-serif; }
          
          .title { text-align: center; margin-bottom: 20px; }
          .title h1 { margin: 0; font-size: 12pt; text-decoration: underline; font-weight: bold; text-transform: uppercase; }
          .title p { margin: 2px 0; font-size: 10pt; font-weight: bold; }
          
          .info { margin-bottom: 15px; }
          .info table { width: 100%; border-collapse: collapse; }
          .info td { padding: 2px 0; border: none; font-size: 10pt; }
          .info td:first-child { width: 140px; font-weight: bold; }
          
          .content-table { width: 100%; border-collapse: collapse; margin-top: 5px; }
          .content-table th, .content-table td { border: 1px solid #000; padding: 5px; }
          .content-table th { background-color: #f2f2f2; font-weight: bold; text-align: center; text-transform: uppercase; font-size: 9pt; }
          
          .footer { margin-top: 30px; display: flex; justify-content: space-between; page-break-inside: avoid; }
          .signature { text-align: center; width: 220px; font-size: 10pt; }
          .signature .space { height: 70px; }
          .signature .name { font-weight: bold; text-decoration: underline; }
          
          .weight-info { font-style: italic; font-size: 9pt; margin-top: 5px; }

          @media print { 
            body { padding: 0; }
            @page { margin: 1.5cm; size: A4; }
            .no-print { display: none; }
          }
        </style>
      </head>
      <body>
        <div class="kop-surat">
          <img src="${logoUrl}" alt="Logo">
          <div class="text">
            <h2>${academicInfo?.namaKampus || 'Universitas Saintek Muhammadiyah'}</h2>
            <h3>${namaFakultas}</h3>
            <p>${academicInfo?.alamat || '-'}</p>
            <p>Telp: ${academicInfo?.telepon || '-'} | Website: ${academicInfo?.website || '-'} | Email: ${academicInfo?.email || '-'}</p>
          </div>
        </div>

        <div class="title">
          <h1>DAFTAR PESERTA DAN NILAI AKHIR (DPNA)</h1>
          <p>SEMESTER ${semester.toUpperCase()} TAHUN AKADEMIK ${tahunAkademik}</p>
        </div>

        <div class="info">
          <table style="width: 100%">
            <tr>
              <td style="width: 15%">Mata Kuliah</td><td style="width: 35%">: ${activeData.jadwal?.matakuliah?.nama ?? activeData.jadwal?.displayName}</td>
              <td style="width: 15%">Kelas / SKS</td><td>: ${activeData.jadwal?.kelas || 'A'} / ${activeData.jadwal?.matakuliah?.sks || '-'} SKS</td>
            </tr>
            <tr>
              <td>Dosen Pengampu</td><td>: ${dosen?.nama ?? user?.username}</td>
              <td>Hari / Ruang</td><td>: ${activeData.jadwal?.hari?.toUpperCase() || '-'} / ${activeData.jadwal?.ruangan || '-'}</td>
            </tr>
          </table>
          <p class="weight-info">Komposisi Penilaian: Tugas (${bT}%), UTS (${bU}%), UAS (${bA}%)</p>
        </div>

        <table class="content-table">
          <thead>
            <tr>
              <th width="4%">No</th>
              <th width="14%">NIM</th>
              <th>Nama Mahasiswa</th>
              <th width="9%">Tugas</th>
              <th width="9%">UTS</th>
              <th width="9%">UAS</th>
              <th width="9%">Akhir</th>
              <th width="8%">Grade</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>

        <div class="footer">
          <div class="signature">
            <p style="margin-bottom: 5px;">Mengetahui,</p>
            <p>Ketua Program Studi</p>
            <div class="space"></div>
            <p class="name">${activeData.jadwal?.matakuliah?.program?.namaKaprodi || '...........................................'}</p>
            <p>NIDN. ${activeData.jadwal?.matakuliah?.program?.nidnKaprodi || '...................'}</p>
          </div>
          
          <div class="signature">
            <p style="margin-bottom: 5px;">${academicInfo?.kota || 'Jakarta'}, ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
            <p>Dosen Pengampu,</p>
            <div class="space"></div>
            <p class="name">${dosen?.nama ?? user?.username}</p>
            <p>NIDN. ${dosen?.nidn ?? '-'}</p>
          </div>
        </div>
      </body>
      </html>
    `;

    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      showToast('Popup blocker mungkin mencegah jendela print. Silakan izinkan popup.', 'error');
      return;
    }

    printWindow.document.write(htmlContent);
    printWindow.document.close();
    printWindow.focus();

    setTimeout(() => {
      printWindow.print();
    }, 500);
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
      <div className="mb-10 text-center md:text-left flex flex-col lg:flex-row lg:items-start justify-between gap-6">
        <div>
          <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight mb-3">
            Penilaian <span className="text-teal-600">Akademik</span>
          </h1>
          <p className="text-lg text-slate-600 max-w-2xl">
            Kelola nilai tugas, UTS, dan UAS untuk seluruh mahasiswa Anda di setiap matakuliah.
          </p>

          {deadlineInfo?.deadlineNilai ? (
            <div className={`mt-4 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium shadow-sm border ${deadlineInfo.isLewatDeadline ? 'bg-red-50 border-red-200 text-red-700' : 'bg-teal-50 border-teal-200 text-teal-700'}`}>
              <CalendarClock className="h-5 w-5 shrink-0" />
              <span>
                {deadlineInfo.isLewatDeadline
                  ? <>Batas pengisian semester {semester === 'ganjil' ? 'Ganjil' : 'Genap'} {tahunAkademik} telah terlewat (<strong>{deadlineInfo.deadlineNilai}</strong>).</>
                  : <>Batas waktu pengisian nilai: <strong>{deadlineInfo.deadlineNilai}</strong>.</>
                }
              </span>
            </div>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center justify-center lg:justify-end gap-3 bg-white p-3 rounded-2xl border border-slate-200 shadow-sm shrink-0">
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 px-1">Tahun Akademik</label>
            <select
              value={tahunAkademik}
              onChange={(e) => setTahunAkademik(e.target.value)}
              className="px-4 py-2.5 bg-slate-50 rounded-xl border border-slate-200 text-slate-700 font-medium focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-all cursor-pointer min-w-[140px] appearance-none"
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
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 px-1">Semester</label>
            <select
              value={semester}
              onChange={(e) => setSemester(e.target.value)}
              className="px-4 py-2.5 bg-slate-50 rounded-xl border border-slate-200 text-slate-700 font-medium focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-all cursor-pointer min-w-[120px] appearance-none"
            >
              <option value="ganjil">Ganjil {activeConfig?.semester === 'ganjil' ? '(Aktif)' : ''}</option>
              <option value="genap">Genap {activeConfig?.semester === 'genap' ? '(Aktif)' : ''}</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 px-1">Kelas Matakuliah</label>
            <select
              value={selectedJadwalId}
              onChange={(e) => setSelectedJadwalId(e.target.value)}
              disabled={loadingJadwal}
              className="px-4 py-2.5 bg-slate-50 rounded-xl border border-slate-200 text-slate-700 font-medium focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-all cursor-pointer min-w-[200px] max-w-[300px] truncate disabled:opacity-50 appearance-none"
            >
              <option value="">
                {loadingJadwal ? 'Memuat...' : jadwalList.length === 0 ? 'Tidak ada kelas' : 'Pilih kelas'}
              </option>
              {jadwalList.map((j: any) => (
                <option key={j.documentId} value={j.documentId}>
                  {j.matakuliah?.nama ?? j.displayName} {j.kelas ? `(${j.kelas})` : ''} {j.sesi ? (j.sesi === 'penuh' ? '[Penuh]' : (j.sesi === 'sesi_2' || j.sesi === '2') ? '[Sesi 2]' : '[Sesi 1]') : ''}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      {
        selectedJadwalId && (
          <div className="mb-6 border-b border-slate-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="flex gap-4">
              <button
                onClick={() => setActiveTab('input')}
                className={`px-4 py-3 font-semibold text-sm border-b-2 transition-colors ${activeTab === 'input'
                  ? 'border-teal-500 text-teal-600'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
              >
                Input Nilai
              </button>
              <button
                onClick={() => setActiveTab('history')}
                className={`px-4 py-3 font-semibold text-sm border-b-2 transition-colors ${activeTab === 'history'
                  ? 'border-teal-500 text-teal-600'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
              >
                Riwayat Nilai Final
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-3 mb-2">
              <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                accept=".xlsx, .xls"
                onChange={handleImportExcel}
              />
              <button
                onClick={handleDownloadTemplate}
                className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:border-amber-300 hover:text-amber-700 hover:shadow-sm transition-all shadow-sm"
              >
                <FileSpreadsheet className="h-4 w-4" />
                Template
              </button>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:border-blue-300 hover:text-blue-700 hover:shadow-sm transition-all shadow-sm"
              >
                <Upload className="h-4 w-4" />
                Impor Excel
              </button>
              {hasEdits && (
                <button
                  onClick={handleSaveAll}
                  disabled={isSavingAll}
                  className="flex items-center gap-2 px-5 py-2.5 bg-teal-600 text-white rounded-xl text-sm font-bold hover:bg-teal-700 hover:shadow-lg hover:shadow-teal-200 active:scale-95 transition-all disabled:opacity-50"
                >
                  {isSavingAll ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  Simpan Semua
                </button>
              )}
              <button
                onClick={handlePrint}
                className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:border-teal-300 hover:text-teal-700 hover:shadow-sm transition-all shadow-sm"
              >
                <Printer className="h-4 w-4" />
                Cetak DPNA
              </button>
            </div>
          </div>
        )
      }

      {
        activeTab === 'input' ? (
          <>
            {loading ? (
              <div className="flex justify-center py-12">
                <div className="w-10 h-10 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : !data ? (
              <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
                <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
                  <FileText className="h-8 w-8 text-slate-400" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-1">Pilih Kelas Matakuliah</h3>
                <p className="text-slate-500 max-w-sm mx-auto">Silakan tentukan tahun akademik, semester, dan kelas matakuliah Anda di atas untuk mulai memasukkan nilai mahasiswa.</p>
              </div>
            ) : data.rows.length === 0 ? (
              <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
                <div className="w-16 h-16 bg-teal-50 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckCircle className="h-8 w-8 text-teal-500" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-1">Semua Nilai Telah Final</h3>
                <p className="text-slate-500 max-w-sm mx-auto">Seluruh nilai di kelas ini telah di-final-kan. Anda dapat melihat rekapannya di tab <strong>Riwayat Nilai Final</strong>.</p>
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-5 border-b border-slate-200 bg-slate-50/50">
                  <h2 className="text-lg font-bold text-slate-900">{data.jadwal?.matakuliah?.nama ?? data.jadwal?.displayName}</h2>
                  <p className="text-sm font-medium text-slate-500 mt-1">{data.jadwal?.tahunAkademik} / {data.jadwal?.semester}</p>
                  {data.deadlineNilai && (
                    <p className={`text-sm mt-3 ${data.isLewatDeadline ? 'text-red-700 bg-red-100/50 px-3 py-2 rounded-lg font-medium' : 'text-slate-600'}`}>
                      {data.isLewatDeadline
                        ? '⏱ Batas waktu pengisian nilai telah berakhir. Nilai yang belum diisi akan dipermanenkan kosong.'
                        : `📅 Batas akhir kelonggaran pengisian nilai: ${data.deadlineNilai}. Jika melewati batas, nilai dianggap final.`}
                    </p>
                  )}
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-slate-100 text-left text-slate-700">
                        <th className="py-3 px-4">NIM</th>
                        <th className="py-3 px-4">Nama</th>
                        <th className="py-3 px-3 w-32 text-center text-xs leading-tight bg-amber-50 border-x border-amber-200">Rata-rata<br />Tugas (ref)</th>
                        <th className="py-3 px-3 w-32 text-center text-xs leading-tight bg-amber-50 border-x border-amber-200">Rata-rata<br />Kuis (ref)</th>
                        <th className="py-3 px-3 w-28 text-center text-xs leading-tight bg-blue-50 border-x border-blue-200">Kehadiran<br />(ref)</th>
                        <th className="py-3 px-4 w-24">Tugas ({data.jadwal?.bobotTugas ?? 30}%)</th>
                        <th className="py-3 px-4 w-24">UTS ({data.jadwal?.bobotUts ?? 30}%)</th>
                        <th className="py-3 px-4 w-24">UAS ({data.jadwal?.bobotUas ?? 40}%)</th>
                        <th className="py-3 px-4 w-24">Akhir</th>
                        <th className="py-3 px-4 w-20">Grade</th>
                        <th className="py-3 px-4 w-28">Status</th>
                        <th className="py-3 px-4 w-24">Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.rows.map((row) => {
                        const mhsId = row.mahasiswa?.documentId || row.mahasiswa?.id || row.mahasiswa;
                        const e = getRowEdits(row);
                        const n = row.nilai;
                        const tugas = e.nilaiTugas !== undefined ? e.nilaiTugas : (n?.nilaiTugas != null ? String(n.nilaiTugas) : '');
                        const uts = e.nilaiUts !== undefined ? e.nilaiUts : (n?.nilaiUts != null ? String(n.nilaiUts) : '');
                        const uas = e.nilaiUas !== undefined ? e.nilaiUas : (n?.nilaiUas != null ? String(n.nilaiUas) : '');
                        const status = e.statusNilai ?? n?.statusNilai ?? '';
                        const isSaving = savingId === mhsId;
                        // Reference data (from API)
                        const ref = row as any;
                        const refTugas = ref.refTugas;
                        const refAbsensi = ref.refAbsensi;
                        // Nilai numerik untuk kalkulasi real-time (pakai nilai edit atau nilai tersimpan)
                        const t = tugas !== '' ? parseFloat(tugas) : (n?.nilaiTugas ?? null);
                        const u = uts !== '' ? parseFloat(uts) : (n?.nilaiUts ?? null);
                        const ua = uas !== '' ? parseFloat(uas) : (n?.nilaiUas ?? null);
                        const hasInput = t != null || u != null || ua != null;
                        const nilaiAkhirRealtime = hasInput ? hitungNilaiAkhir(Number(t ?? 0), Number(u ?? 0), Number(ua ?? 0), data.jadwal?.bobotTugas, data.jadwal?.bobotUts, data.jadwal?.bobotUas) : null;
                        const gradeRealtime = nilaiAkhirRealtime != null ? nilaiToGrade(nilaiAkhirRealtime) : null;
                        const displayAkhir = nilaiAkhirRealtime != null ? nilaiAkhirRealtime.toFixed(2) : (n?.nilaiAkhir != null ? Number(n.nilaiAkhir).toFixed(2) : '-');
                        const displayGrade = gradeRealtime ?? (n?.grade ? String(n.grade).replace('_MINUS', '-').replace('_PLUS', '+') : '-');
                        return (
                          <tr key={mhsId} className="border-t border-slate-100 hover:bg-slate-50/50">
                            <td className="py-2 px-4 font-medium">{row.mahasiswa?.nim ?? '-'}</td>
                            <td className="py-2 px-4">
                              <div className="flex flex-col">
                                <div className="flex items-center gap-2">
                                  <span className="font-bold text-slate-800">{row.mahasiswa?.nama ?? '-'}</span>
                                  {/* --- Keterangan / Note Button --- */}
                                  <button
                                    onClick={() => {
                                      const currentNote = e.keterangan ?? row.nilai?.keterangan ?? '';
                                      const newNote = prompt(`Evaluasi/Catatan untuk ${row.mahasiswa?.nama}:`, currentNote);
                                      if (newNote !== null) {
                                        setEdit(mhsId, 'keterangan', newNote);
                                      }
                                    }}
                                    className={`p-1 rounded hover:bg-slate-100 transition-colors ${(e.keterangan ?? row.nilai?.keterangan) ? 'text-teal-600' : 'text-slate-300'}`}
                                    title="Tulis Catatan Evaluasi"
                                  >
                                    <MessageSquareQuote className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                                {(e.keterangan ?? row.nilai?.keterangan) && (
                                  <div className="mt-0.5">
                                    <span className="text-[10px] bg-teal-50 text-teal-600 px-1.5 py-0.5 rounded border border-teal-100 font-medium inline-block max-w-[150px] truncate" title={e.keterangan ?? row.nilai?.keterangan}>
                                      {e.keterangan ?? row.nilai?.keterangan}
                                    </span>
                                  </div>
                                )}
                              </div>
                            </td>
                            {/* --- Referensi Tugas --- */}
                            <td className="py-2 px-3 text-center bg-amber-50/60 border-x border-amber-100">
                              <div className="flex flex-col items-center gap-0.5">
                                {refTugas?.avgNilai != null ? (
                                  <span className={`font-semibold text-sm ${refTugas.avgNilai >= 75 ? 'text-emerald-700' :
                                    refTugas.avgNilai >= 60 ? 'text-amber-700' : 'text-red-600'
                                    }`}>{refTugas.avgNilai.toFixed(1)}</span>
                                ) : (
                                  <span className="text-xs text-slate-400">
                                    {refTugas?.jumlahTotal > 0 ? `0/${refTugas.jumlahTotal}` : '-'}
                                  </span>
                                )}
                                <span className="text-xs text-slate-400">{refTugas?.jumlahDinilai ?? 0}/{refTugas?.jumlahTotal ?? 0} tugas</span>
                                <button
                                  onClick={() => setDetailModal({ ...row, _tab: 'tugas' })}
                                  className="mt-0.5 p-0.5 rounded hover:bg-amber-200 text-amber-600 transition-colors"
                                  title="Lihat detail nilai tugas"
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                            {/* --- Referensi Kuis --- */}
                            <td className="py-2 px-3 text-center bg-amber-50/60 border-x border-amber-100">
                              <div className="flex flex-col items-center gap-0.5">
                                {(row as any).refQuiz?.avgNilai != null ? (
                                  <span className={`font-semibold text-sm ${(row as any).refQuiz.avgNilai >= 75 ? 'text-emerald-700' :
                                    (row as any).refQuiz.avgNilai >= 60 ? 'text-amber-700' : 'text-red-600'
                                    }`}>{(row as any).refQuiz.avgNilai.toFixed(1)}</span>
                                ) : (
                                  <span className="text-xs text-slate-400">
                                    {(row as any).refQuiz?.jumlahTotal > 0 ? `0/${(row as any).refQuiz.jumlahTotal}` : '-'}
                                  </span>
                                )}
                                <span className="text-xs text-slate-400">{(row as any).refQuiz?.jumlahDikerjakan ?? 0}/{(row as any).refQuiz?.jumlahTotal ?? 0} kuis</span>
                                <button
                                  onClick={() => setDetailModal({ ...row, _tab: 'kuis' })}
                                  className="mt-0.5 p-0.5 rounded hover:bg-amber-200 text-amber-600 transition-colors"
                                  title="Lihat detail nilai kuis"
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                            {/* --- Referensi Kehadiran --- */}
                            <td className="py-2 px-3 text-center bg-blue-50/60 border-x border-blue-100">
                              <div className="flex flex-col items-center gap-0.5">
                                {refAbsensi?.total > 0 ? (
                                  <span className={`font-semibold text-sm ${(refAbsensi.persentaseHadir ?? 0) >= 75 ? 'text-emerald-700' :
                                    (refAbsensi.persentaseHadir ?? 0) >= 50 ? 'text-amber-700' : 'text-red-600'
                                    }`}>{refAbsensi.persentaseHadir}%</span>
                                ) : (
                                  <span className="text-xs text-slate-400">-</span>
                                )}
                                {refAbsensi?.total > 0 && (
                                  <span className="text-xs text-slate-400">H:{refAbsensi.hadir} I:{refAbsensi.izin} A:{refAbsensi.alfa}</span>
                                )}
                                <button
                                  onClick={() => setDetailModal({ ...row, _tab: 'absensi' })}
                                  className="mt-0.5 p-0.5 rounded hover:bg-blue-200 text-blue-600 transition-colors"
                                  title="Lihat detail kehadiran"
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                            <td className="py-2 px-4 group">
                              <div className="relative flex items-center gap-1">
                                <input
                                  type="number"
                                  min={0}
                                  max={100}
                                  step={0.01}
                                  value={tugas}
                                  onChange={(ev) => setEdit(mhsId, 'nilaiTugas', ev.target.value)}
                                  disabled={data.isLewatDeadline}
                                  className={`w-full px-2 py-1.5 border rounded-lg text-center font-medium focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500 transition-all ${data.isLewatDeadline ? 'border-slate-200 bg-slate-50 cursor-not-allowed text-slate-400' : 'border-slate-300 text-slate-800'}`}
                                />
                                {(!data.isLewatDeadline && ((row as any).refTugas?.avgNilai != null || (row as any).refQuiz?.avgNilai != null)) && (
                                  <button
                                    onClick={() => {
                                      const tRef = (row as any).refTugas?.avgNilai ?? 0;
                                      const qRef = (row as any).refQuiz?.avgNilai ?? 0;
                                      let autoVal = 0;
                                      if ((row as any).refTugas?.avgNilai != null && (row as any).refQuiz?.avgNilai != null) {
                                        autoVal = Math.round((tRef + qRef) / 2);
                                      } else {
                                        autoVal = Math.round(tRef || qRef);
                                      }
                                      setEdit(mhsId, 'nilaiTugas', String(autoVal));
                                    }}
                                    className="absolute -right-2 hidden group-hover:flex p-1 bg-teal-50 text-teal-600 rounded-full border border-teal-200 hover:bg-teal-100 transition-colors shadow-sm z-10"
                                    title="Auto-fill dari rata-rata (Tugas+Kuis)"
                                  >
                                    <Zap className="h-3 w-3" />
                                  </button>
                                )}
                              </div>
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
                                className={`w-full px-2 py-1.5 border rounded-lg text-center font-medium focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500 transition-all ${data.isLewatDeadline ? 'border-slate-200 bg-slate-50 cursor-not-allowed text-slate-400' : 'border-slate-300 text-slate-800'}`}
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
                                className={`w-full px-2 py-1.5 border rounded-lg text-center font-medium focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500 transition-all ${data.isLewatDeadline ? 'border-slate-200 bg-slate-50 cursor-not-allowed text-slate-400' : 'border-slate-300 text-slate-800'}`}
                              />
                            </td>
                            <td className="py-2 px-4 text-slate-600">{displayAkhir}</td>
                            <td className="py-2 px-4 font-medium">{displayGrade}</td>
                            <td className="py-2 px-4">
                              <select
                                value={status}
                                onChange={(ev) => setEdit(mhsId, 'statusNilai', ev.target.value)}
                                disabled={data.isLewatDeadline}
                                className={`w-full px-2 py-1.5 border rounded-lg text-center text-sm font-medium focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500 transition-all cursor-pointer appearance-none ${data.isLewatDeadline ? 'border-slate-200 bg-slate-50 cursor-not-allowed text-slate-400' : 'border-slate-300 text-slate-800'}`}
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
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-teal-600 text-white rounded-lg text-xs font-bold tracking-wide hover:bg-teal-700 active:scale-95 transition-all shadow-sm shadow-teal-200 disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                {isSaving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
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
                  <p><strong>Kolom referensi (kuning & biru)</strong>: Rata-rata tugas dari pengumpulan mahasiswa dan kehadiran — <em>hanya sebagai referensi</em>, tidak dikirim ke server.</p>
                  <p><strong>Nilai akhir</strong> = {data.jadwal?.bobotTugas ?? 30}% Tugas + {data.jadwal?.bobotUts ?? 30}% UTS + {data.jadwal?.bobotUas ?? 40}% UAS. Akhir dan grade dihitung otomatis saat diisi (realtime).</p>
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
              <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
                <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
                  <FileText className="h-8 w-8 text-slate-400" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-1">Riwayat Nilai Final Kosong</h3>
                <p className="text-slate-500 max-w-sm mx-auto">Pilih tahun, semester, dan kelas matakuliah di atas untuk melihat nilai-nilai yang telah diterbitkan (final).</p>
              </div>
            ) : historyData?.rows?.length === 0 ? (
              <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
                <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-3xl font-mono text-slate-300">-</span>
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-1">Belum Ada Nilai Final</h3>
                <p className="text-slate-500 max-w-sm mx-auto">Belum ada mahasiswa di kelas ini yang nilainya diatur menjadi Final.</p>
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-5 border-b border-slate-200 bg-slate-50/50">
                  <h2 className="text-lg font-bold text-slate-900">{historyData?.jadwal?.matakuliah?.nama ?? historyData?.jadwal?.displayName}</h2>
                  <p className="text-sm font-medium text-slate-500 mt-1">{historyData?.jadwal?.tahunAkademik} / {historyData?.jadwal?.semester}</p>
                  <p className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-50 text-blue-700 text-xs font-bold rounded-lg mt-3 border border-blue-100">
                    <CheckCircle className="h-3 w-3" />
                    Nilai final adalah permanen dan tidak dapat diubah di sini
                  </p>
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
                      {historyData?.rows?.map((row) => {
                        const mhsId = row.mahasiswa?.documentId || row.mahasiswa?.id || row.mahasiswa;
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
        )
      }

      {/* Detail Modal */}
      {detailModal && <RefDetailModal row={detailModal} onClose={() => setDetailModal(null)} />}

      {/* Import Preview Modal */}
      {importPreviewData && (
        <ImportPreviewModal
          data={importPreviewData}
          onClose={() => setImportPreviewData(null)}
          onConfirm={confirmImport}
        />
      )}
    </div >
  );
}
