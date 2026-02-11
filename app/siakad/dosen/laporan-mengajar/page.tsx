'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { getDosenByNidn, getLaporanMengajar } from '../../lib/api';
import { FileText, BookOpen, Users } from 'lucide-react';
import { showToast } from '../../components/Toast';

export default function DosenLaporanMengajarPage() {
  const { user, token } = useAuth();
  const [dosen, setDosen] = useState<any>(null);
  const [tahunAkademik, setTahunAkademik] = useState('2025/2026');
  const [semester, setSemester] = useState('ganjil');
  const [data, setData] = useState<{
    rows: Array<{
      jadwalId: number;
      matakuliah: any;
      displayName: string;
      tahunAkademik: string;
      semester: string;
      kelas: string;
      sks: number;
      jumlahMahasiswa: number;
    }>;
    totalSks: number;
    totalMatakuliah: number;
  } | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!token || !user?.username) return;
    getDosenByNidn(user.username, token).then(setDosen);
  }, [token, user?.username]);

  const loadLaporan = useCallback(async () => {
    if (!dosen || !token) return;
    setLoading(true);
    try {
      const res = await getLaporanMengajar(dosen.id, token, tahunAkademik, semester);
      setData(res.data);
    } catch (error: any) {
      showToast(error?.message || 'Gagal memuat laporan', 'error');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [dosen, token, tahunAkademik, semester]);

  useEffect(() => {
    if (dosen) loadLaporan();
  }, [dosen, loadLaporan]);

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
        <h1 className="text-3xl font-bold text-slate-900">Laporan Mengajar</h1>
        <p className="text-slate-600 mt-2">
          Ringkasan matakuliah yang diampu, SKS, dan jumlah mahasiswa per semester.
        </p>
      </div>

      <div className="flex flex-wrap gap-4 mb-6">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Tahun Akademik</label>
          <select
            value={tahunAkademik}
            onChange={(e) => setTahunAkademik(e.target.value)}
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
            onChange={(e) => setSemester(e.target.value)}
            className="px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500"
          >
            <option value="ganjil">Ganjil</option>
            <option value="genap">Genap</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-10 h-10 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : data ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex items-center gap-3">
              <div className="w-12 h-12 rounded-lg bg-teal-100 flex items-center justify-center">
                <BookOpen className="h-6 w-6 text-teal-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900">{data.totalMatakuliah}</p>
                <p className="text-sm text-slate-600">Matakuliah</p>
              </div>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex items-center gap-3">
              <div className="w-12 h-12 rounded-lg bg-cyan-100 flex items-center justify-center">
                <FileText className="h-6 w-6 text-cyan-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900">{data.totalSks}</p>
                <p className="text-sm text-slate-600">Total SKS</p>
              </div>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex items-center gap-3">
              <div className="w-12 h-12 rounded-lg bg-amber-100 flex items-center justify-center">
                <Users className="h-6 w-6 text-amber-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900">
                  {data.rows.reduce((sum, r) => sum + (r.jumlahMahasiswa || 0), 0)}
                </p>
                <p className="text-sm text-slate-600">Total Mahasiswa</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-200 bg-slate-50">
              <h2 className="font-semibold text-slate-900">Detail per Matakuliah</h2>
              <p className="text-sm text-slate-600">{tahunAkademik} — Semester {semester}</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-100 text-left text-slate-700">
                    <th className="py-3 px-4">No</th>
                    <th className="py-3 px-4">Matakuliah</th>
                    <th className="py-3 px-4">Kelas</th>
                    <th className="py-3 px-4 w-20">SKS</th>
                    <th className="py-3 px-4 w-28">Jumlah Mahasiswa</th>
                  </tr>
                </thead>
                <tbody>
                  {data.rows.map((r, idx) => (
                    <tr key={r.jadwalId} className="border-t border-slate-100 hover:bg-slate-50/50">
                      <td className="py-2 px-4 text-slate-500">{idx + 1}</td>
                      <td className="py-2 px-4 font-medium">{r.matakuliah?.nama ?? r.displayName}</td>
                      <td className="py-2 px-4">{r.kelas || '-'}</td>
                      <td className="py-2 px-4">{r.sks}</td>
                      <td className="py-2 px-4">{r.jumlahMahasiswa}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-sm">
          <FileText className="h-12 w-12 text-slate-300 mx-auto mb-4" />
          <p className="text-slate-600">Tidak ada data laporan untuk filter yang dipilih.</p>
        </div>
      )}
    </div>
  );
}
