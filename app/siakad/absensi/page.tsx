'use client';

import { useCallback, useEffect, useState, useMemo } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { getMahasiswaByUser, getAbsensiMahasiswa, getTahunAkademikAktif } from '../lib/api';
import { ClipboardCheck, CheckCircle, AlertCircle, XCircle, BookOpen, Calendar } from 'lucide-react';
import { showToast } from '../components/Toast';

export default function AbsensiPage() {
  const { token } = useAuth();
  const [mahasiswaId, setMahasiswaId] = useState<string | null>(null);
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
  const [semester, setSemester] = useState('');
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

  const [selectedJadwalId, setSelectedJadwalId] = useState<string>('');
  const [data, setData] = useState<
    Array<{
      id: number;
      documentId: string;
      displayName: string;
      matakuliah: any;
      kelas: string;
      tahunAkademik: string;
      semester: string;
      absensi: Array<{ id: number; documentId: string; tanggal: string; status: string }>;
      ringkasan: { total: number; hadir: number; izin: number; alfa: number };
    }>
  >([]);
  const [jadwalList, setJadwalList] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function loadMahasiswa() {
      if (!token) return;
      try {
        const mhs = await getMahasiswaByUser(token);
        if (mhs) {
          setMahasiswaId(mhs.documentId || mhs.id);
          setMahasiswaData(mhs);
        }
      } catch (error: any) {
        showToast(error?.message || 'Gagal memuat data mahasiswa', 'error');
      }
    }
    loadMahasiswa();
  }, [token]);

  const loadAbsensi = useCallback(async () => {
    if (!mahasiswaId || !token) {
      setData([]);
      setJadwalList([]);
      return;
    }
    setLoading(true);
    try {
      const res = await getAbsensiMahasiswa(
        mahasiswaId,
        token,
        tahunAkademik,
        semester,
        selectedJadwalId || undefined
      );
      setData(res.data || []);
      setJadwalList(res.jadwalList || []);
      if (!selectedJadwalId && res.jadwalList?.length) {
        setSelectedJadwalId((res.jadwalList[0] as any).documentId || String((res.jadwalList[0] as any).id));
      }
    } catch (error: any) {
      showToast(error?.message || 'Gagal memuat absensi', 'error');
      setData([]);
      setJadwalList([]);
    } finally {
      setLoading(false);
    }
  }, [mahasiswaId, token, tahunAkademik, semester, selectedJadwalId]);

  useEffect(() => {
    if (mahasiswaId) loadAbsensi();
  }, [mahasiswaId, loadAbsensi]);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'hadir':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'izin':
        return <AlertCircle className="h-4 w-4 text-amber-600" />;
      case 'alfa':
        return <XCircle className="h-4 w-4 text-red-600" />;
      default:
        return null;
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'hadir':
        return 'Hadir';
      case 'izin':
        return 'Izin';
      case 'alfa':
        return 'Alfa';
      default:
        return status;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'hadir':
        return 'bg-green-100 text-green-700';
      case 'izin':
        return 'bg-amber-100 text-amber-700';
      case 'alfa':
        return 'bg-red-100 text-red-700';
      default:
        return 'bg-slate-100 text-slate-700';
    }
  };

  if (!mahasiswaId) {
    return (
      <div className="flex justify-center py-12">
        <div className="w-10 h-10 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-10">
        <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight">
          Riwayat <span className="text-teal-600">Kehadiran</span>
        </h1>
        <p className="text-lg text-slate-500 font-medium mt-2">
          Pantau daftar kehadiran Anda pada setiap pertemuan perkuliahan.
        </p>
      </div>

      <div className="flex flex-wrap gap-4 mb-6">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Tahun Akademik</label>
          <select
            value={tahunAkademik}
            onChange={(e) => {
              setTahunAkademik(e.target.value);
              setSelectedJadwalId('');
            }}
            className="px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500"
          >
            {!tahunAkademik && <option value="">Memuat...</option>}
            {availableYears.map((year: string) => (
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
            onChange={(e) => {
              setSemester(e.target.value);
              setSelectedJadwalId('');
            }}
            className="px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500"
          >
            {!semester && <option value="">Memuat...</option>}
            <option value="ganjil">Ganjil {activeConfig?.semester === 'ganjil' ? '(Aktif)' : ''}</option>
            <option value="genap">Genap {activeConfig?.semester === 'genap' ? '(Aktif)' : ''}</option>
            <option value="antara">Antara {activeConfig?.semester === 'antara' ? '(Aktif)' : ''}</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Matakuliah (opsional)</label>
          <select
            value={selectedJadwalId}
            onChange={(e) => setSelectedJadwalId(e.target.value)}
            className="px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500 min-w-[240px]"
          >
            <option value="">Semua matakuliah</option>
            {jadwalList.map((j: any) => (
              <option key={j.documentId || j.id} value={j.documentId || j.id}>
                {j.matakuliah?.nama ?? j.displayName} {j.kelas ? `(${j.kelas})` : ''}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-10 h-10 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : data.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-sm">
          <ClipboardCheck className="h-12 w-12 text-slate-300 mx-auto mb-4" />
          <p className="text-slate-600">
            {selectedJadwalId
              ? 'Belum ada data absensi untuk matakuliah ini.'
              : 'Belum ada data absensi untuk semester yang dipilih.'}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {data.map((jadwal) => {
            const { matakuliah, absensi, ringkasan } = jadwal;
            return (
              <div key={jadwal.documentId || jadwal.id} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-4 border-b border-slate-200 bg-slate-50">
                  <div className="flex items-center justify-between flex-wrap gap-4">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <BookOpen className="h-5 w-5 text-teal-600" />
                        <h2 className="font-semibold text-slate-900">
                          {matakuliah?.nama ?? jadwal.displayName}
                        </h2>
                      </div>
                      <p className="text-sm text-slate-600">
                        {jadwal.kelas && `Kelas ${jadwal.kelas} • `}
                        {jadwal.tahunAkademik} — Semester {jadwal.semester === 'ganjil' ? 'Ganjil' : 'Genap'}
                      </p>
                    </div>
                    <div className="flex items-center gap-6">
                      {/* Persentase Kehadiran Visual */}
                      <div className="flex items-center gap-3 pr-6 border-r border-slate-200">
                        <div className="relative w-16 h-16">
                          <svg className="w-full h-full transform -rotate-90">
                            <circle
                              cx="32"
                              cy="32"
                              r="28"
                              stroke="currentColor"
                              strokeWidth="6"
                              fill="transparent"
                              className="text-slate-200"
                            />
                            <circle
                              cx="32"
                              cy="32"
                              r="28"
                              stroke="currentColor"
                              strokeWidth="6"
                              fill="transparent"
                              strokeDasharray={175.9}
                              strokeDashoffset={175.9 - (175.9 * Math.min(100, (ringkasan.hadir / Math.max(1, ringkasan.total)) * 100)) / 100}
                              className={`${(ringkasan.hadir / Math.max(1, ringkasan.total)) * 100 >= 75 ? 'text-teal-500' : 'text-rose-500'}`}
                            />
                          </svg>
                          <div className="absolute inset-0 flex items-center justify-center">
                            <span className="text-sm font-black text-slate-800">
                              {Math.round((ringkasan.hadir / Math.max(1, ringkasan.total)) * 100)}%
                            </span>
                          </div>
                        </div>
                        <div>
                          <p className={`text-xs font-black uppercase tracking-wider ${(ringkasan.hadir / Math.max(1, ringkasan.total)) * 100 >= 75 ? 'text-teal-600' : 'text-rose-600'
                            }`}>
                            {(ringkasan.hadir / Math.max(1, ringkasan.total)) * 100 >= 75 ? 'Memenuhi' : 'Peringatan'}
                          </p>
                          <p className="text-[10px] text-slate-500 font-medium">Syarat UAS min. 75%</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-4">
                        <div className="text-center">
                          <p className="text-xl font-black text-emerald-600">{ringkasan.hadir}</p>
                          <p className="text-[10px] font-bold text-slate-500 uppercase">Hadir</p>
                        </div>
                        <div className="text-center">
                          <p className="text-xl font-black text-amber-600">{ringkasan.izin}</p>
                          <p className="text-[10px] font-bold text-slate-500 uppercase">Izin</p>
                        </div>
                        <div className="text-center">
                          <p className="text-xl font-black text-rose-600">{ringkasan.alfa}</p>
                          <p className="text-[10px] font-bold text-slate-500 uppercase">Alfa</p>
                        </div>
                        <div className="text-center border-l border-slate-200 pl-4">
                          <p className="text-xl font-black text-slate-900">{ringkasan.total}</p>
                          <p className="text-[10px] font-bold text-slate-500 uppercase">Total</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                {absensi.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-slate-100 text-left text-slate-700">
                          <th className="py-3 px-4">No</th>
                          <th className="py-3 px-4">Tanggal</th>
                          <th className="py-3 px-4 w-32">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {absensi.map((a, idx) => (
                          <tr key={a.documentId || a.id} className="border-t border-slate-100 hover:bg-slate-50/50">
                            <td className="py-2 px-4 text-slate-500">{idx + 1}</td>
                            <td className="py-2 px-4">
                              {new Date(a.tanggal).toLocaleDateString('id-ID', {
                                day: 'numeric',
                                month: 'long',
                                year: 'numeric',
                                weekday: 'long',
                              })}
                            </td>
                            <td className="py-2 px-4">
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium ${getStatusColor(
                                  a.status
                                )}`}
                              >
                                {getStatusIcon(a.status)}
                                {getStatusLabel(a.status)}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="p-6 text-center text-slate-500 text-sm">
                    Belum ada data absensi untuk matakuliah ini.
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
