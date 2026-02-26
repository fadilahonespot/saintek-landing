'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { getMahasiswaByUser, getAbsensiMahasiswa } from '../lib/api';
import { ClipboardCheck, CheckCircle, AlertCircle, XCircle, BookOpen, Calendar } from 'lucide-react';
import { showToast } from '../components/Toast';

export default function AbsensiPage() {
  const { token } = useAuth();
  const [mahasiswaId, setMahasiswaId] = useState<number | null>(null);
  const [tahunAkademik, setTahunAkademik] = useState('2025/2026');
  const [semester, setSemester] = useState('ganjil');
  const [selectedJadwalId, setSelectedJadwalId] = useState<string>('');
  const [data, setData] = useState<
    Array<{
      id: number;
      displayName: string;
      matakuliah: any;
      kelas: string;
      tahunAkademik: string;
      semester: string;
      absensi: Array<{ id: number; tanggal: string; status: string }>;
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
        if (mhs) setMahasiswaId(mhs.id);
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
        selectedJadwalId ? Number(selectedJadwalId) : undefined
      );
      setData(res.data || []);
      setJadwalList(res.jadwalList || []);
      if (!selectedJadwalId && res.jadwalList?.length) {
        setSelectedJadwalId(String((res.jadwalList[0] as any).id));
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
            <option value="2024/2025">2024/2025</option>
            <option value="2025/2026">2025/2026</option>
            <option value="2026/2027">2026/2027</option>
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
            <option value="ganjil">Ganjil</option>
            <option value="genap">Genap</option>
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
              <option key={j.id} value={j.id}>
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
              <div key={jadwal.id} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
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
                    <div className="flex items-center gap-4">
                      <div className="text-center">
                        <p className="text-2xl font-bold text-green-600">{ringkasan.hadir}</p>
                        <p className="text-xs text-slate-600">Hadir</p>
                      </div>
                      <div className="text-center">
                        <p className="text-2xl font-bold text-amber-600">{ringkasan.izin}</p>
                        <p className="text-xs text-slate-600">Izin</p>
                      </div>
                      <div className="text-center">
                        <p className="text-2xl font-bold text-red-600">{ringkasan.alfa}</p>
                        <p className="text-xs text-slate-600">Alfa</p>
                      </div>
                      <div className="text-center border-l border-slate-300 pl-4">
                        <p className="text-2xl font-bold text-slate-900">{ringkasan.total}</p>
                        <p className="text-xs text-slate-600">Total</p>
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
                          <tr key={a.id} className="border-t border-slate-100 hover:bg-slate-50/50">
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
